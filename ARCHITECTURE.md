# Architecture

How this social feed is built to stay fast under read-heavy load, and the staged path from a
single Postgres node to "millions of reads." Sections 1–8 describe **what is implemented today**;
section 9 is the **forward-looking roadmap**, with the trigger that justifies each step.

---

## 1. The core bet: a global timeline, no fan-out

The product has **no follow graph**. Every viewer's feed is the same global, newest-first timeline
of public posts, plus their own private posts. That single fact is the most important architectural
decision here, because it removes the hardest scaling problem in social apps:

- **No fan-out-on-write.** Twitter/Facebook copy each new post into millions of follower timelines
  (or fan-out-on-read merge N authors). We do neither — there is one timeline, ordered by time, the
  same for everyone. A new post is a single row insert; nobody's precomputed timeline needs touching.
- **The feed is viewer-agnostic.** The list of posts on page 1 does not depend on who is asking
  (modulo the cheap "my own private posts" arm). Per-viewer state (`liked_by_me`) is layered on
  *after* the shared query, which is what makes the timeline **cacheable once for all readers**
  (§9.2).

Everything below follows from this: the read path is a time-ordered scan of one table with the
right indexes, and scaling it is the well-understood problem of scaling time-ordered reads.

---

## 2. System topology

```
browser ──┬─ /api, /sanctum ─→ nginx :8080 ─→ PHP-FPM (Laravel) ─┐
          └─ image URLs ─────→ MinIO :9000                       │
                                                                 ├─→ pgBouncer :6432 ─→ Postgres :5432
                                          Redis :6379 ◀──────────┤      (transaction pooling)
                                   (cache · sessions ·           │
                                    queue · rate limit)          │
                                          Horizon (queue worker) ┘  ─→ image conversions ─→ MinIO
                                          scheduler ─→ counters:reconcile (nightly)
```

| Concern | Choice | Why |
|---|---|---|
| App | Laravel 13 / PHP 8.4, PHP-FPM behind nginx | — |
| DB | PostgreSQL 18 via **pgBouncer** (transaction mode, `:6432`) | Connection multiplexing; PHP-FPM opens many short-lived connections, the DB sees few |
| Cache / sessions / queue / rate-limit | Redis 8 | One dependency, four jobs |
| Object storage | MinIO (S3 API) via Laravel `s3` disk | Images never touch the app disk; swappable for real S3 by env only |
| Async | Horizon | Image conversions off the request path |
| SPA | React 19 + TS (strict), Vite | Talks to the API through one typed `ApiClient` seam |

**pgBouncer caveat:** transaction-mode pooling breaks PDO prepared statements before pgBouncer
1.21; we run ≥1.21 with `max_prepared_statements=200`. `db:5432` stays exposed for direct
`psql`/`EXPLAIN`.

**MinIO two-endpoint split:** `AWS_ENDPOINT=http://minio:9000` is what PHP-in-Docker uses;
`AWS_URL=http://localhost:9000/<bucket>` is what gets embedded in API responses for the browser
(the `minio` hostname doesn't resolve outside the compose network). Same split maps cleanly to
"internal S3 endpoint + public CDN URL" in production (§9.4).

---

## 3. Application layering

Request flow, one class per responsibility:

```
Route → single-action Controller (__invoke) → FormRequest (validate) → DTO (readonly)
      → Service (business logic, transactions) → Repository (all DB access) → Eloquent/Builder
      → API Resource (response shape)         ← Policy (authorization)
```

- **Contracts + Repositories.** Every DB operation lives behind a `*Contract` interface implemented
  by a repository extending a generic `BaseRepository<TModel>`. Services depend on the contract, not
  Eloquent, so the data layer is swappable and unit-testable.
- **Services hold logic and own transactions** — `LikeService::toggle`, `CommentService::create`,
  `PostService::delete`. Controllers are thin.
- **DTOs** (`app/Data/*`) cross the FormRequest→Service boundary as readonly value objects.
- **API Resources** are the single source of the response shape, and they back the frozen contract
  the SPA's TypeScript `ApiClient` compiles against — drift becomes a build error, not a runtime bug.
- **Policies** express the only authorization rules that exist (ownership/visibility); there are no
  roles, so no RBAC package.

---

## 4. Data model & indexes

Four tables. Every index maps to exactly one hot access path; nothing redundant.

```
users     id, first_name, last_name, email (unique, lowercased), password, avatar_path (nullable)
posts     id, user_id→users, body (nullable), visibility ('public'|'private', CHECK),
          like_count, comment_count (denormalized), timestamps
comments  id, post_id→posts (cascade), user_id→users, parent_id→comments (cascade, null=top-level),
          body, like_count, timestamps
likes     id, user_id→users, likeable_type, likeable_id, created_at
          UNIQUE(user_id, likeable_type, likeable_id)        -- polymorphic: post | comment
media     (Spatie Media Library) polymorphic model_type/model_id → post images + conversions
```

```sql
-- public feed arm (hot path): PARTIAL index → smaller, only public rows
CREATE INDEX posts_public_feed_idx ON posts (created_at DESC, id DESC) WHERE visibility = 'public';
-- "my own posts" arm (+ future profile pages)
CREATE INDEX posts_author_feed_idx ON posts (user_id, created_at DESC, id DESC);
-- per-post comment tree
CREATE INDEX comments_post_parent_idx ON comments (post_id, parent_id, created_at);
-- double-like guard; user_id-leading also serves the batched liked_by_me lookup
CREATE UNIQUE INDEX likes_unique_idx ON likes (user_id, likeable_type, likeable_id);
-- "who liked", newest-first keyset pagination baked into the index order
CREATE INDEX likes_target_idx ON likes (likeable_type, likeable_id, created_at DESC, id DESC);
```

### The feed query — `UNION ALL`, never `OR`

`WHERE visibility='public' OR user_id=:me` cannot cleanly use either index (Postgres won't OR across
two strategies). Splitting into two index-pinned arms keeps each on its own index:

```sql
(SELECT * FROM posts WHERE visibility = 'public'
   AND (created_at, id) < (:ts, :id)            -- keyset cursor; omitted on page 1
   ORDER BY created_at DESC, id DESC LIMIT 11)   -- public arm  → posts_public_feed_idx
UNION ALL
(SELECT * FROM posts WHERE user_id = :me AND visibility = 'private'
   AND (created_at, id) < (:ts, :id)
   ORDER BY created_at DESC, id DESC LIMIT 11)   -- own-private  → posts_author_feed_idx
ORDER BY created_at DESC, id DESC LIMIT 11;       -- merge, re-limit (PAGE_SIZE + 1)
```

Arm 2 **must** filter `private`, or the author's own public posts appear in both arms and duplicate.
`LIMIT 11` (PAGE_SIZE + 1) is the has-next-page probe. `EXPLAIN ANALYZE` against the ~10k-row seed:
the **public arm is a clean index scan** on `posts_public_feed_idx` — no sort, no seq scan, ~0.2 ms.
The **own-private arm** rides `posts_author_feed_idx` over only the *viewer's own* posts (a small,
user-bounded set), so it stays cheap even though the planner adds a top-N sort at this trivial scale;
the index order `(user_id, created_at DESC, id DESC)` lets that sort drop out once a user has enough
posts that the ordered index scan becomes the cheaper plan. The hot, table-sized path is the public
arm, and it is pure index.

### Why the read path is already cheap

- **Keyset pagination only, never `OFFSET`.** The cursor is an opaque base64 of `(created_at, id)`;
  page N costs the same as page 1 (`OFFSET` re-scans and discards N rows). The cursor decoder
  rejects malformed tokens so a tampered cursor falls back to page 1 rather than erroring.
- **Denormalized counters.** `like_count`/`comment_count` are columns updated on write; reads never
  `COUNT(*)`. The counter columns are **deliberately unindexed** so updates stay HOT (heap-only
  tuples) — no index churn per like.
- **`liked_by_me` is one batched query per page** (`WHERE likeable_id IN (...) AND user_id = :me`,
  served by `likes_unique_idx`), hydrated *onto* the shared timeline. No N+1, and the timeline rows
  themselves stay viewer-agnostic → cacheable (§9.2).
- **`likers_preview`** (the avatar stack) is one windowed query per page (`ROW_NUMBER() … PARTITION
  BY likeable_id`), not one per post.
- **Eager loading everywhere** (`author`, `media`) — no lazy N+1; `Model::shouldBeStrict()` makes a
  missed eager-load throw in dev.
- **Comments** keyset-paginate top-level rows newest-first; the 1-level replies batch-load via
  `comments_post_parent_idx` (the reply fetch is pinned to `post_id` so it actually uses the index).

---

## 5. Write path & consistency

**Like toggle — race-safe and Postgres-correct.** A naive read-modify-write double-counts under
concurrency. Instead the row insert/delete *is* the serialization point:

```
BEGIN
  added = INSERT ... ON CONFLICT DO NOTHING   (insertOrIgnore)
  if added == 1:  increment(like_count)        -- counter moves ONLY when a row actually changed
  else:           removed = DELETE
                  if removed == 1: decrement(like_count)
  return { liked, fresh like_count }
COMMIT
```

The counter moves exactly once per real state change, so repeat/concurrent calls are idempotent and
can never drift the counter from the row count. (Catch-inside-transaction was rejected: a failed
statement aborts the whole transaction on Postgres.)

**Reconciliation backstop.** `counters:reconcile` recomputes every counter from source rows
(`UPDATE … SET like_count = (SELECT COUNT(*) …)`), run nightly by the scheduler and as the seeder's
final step (chunked bulk inserts bypass the increment path). At demo scale it's a full pass.

**Polymorphic-like cleanup.** `likeable_id` carries no FK, so deleting a post removes its likes and
its comments' likes **in the same transaction** (`PostService::delete`); comments cascade via their
`post_id` FK, and Media Library purges the image + conversions on model deletion.

---

## 6. Media pipeline

Images go through **Spatie Media Library**, not the app filesystem:

- Upload → `Post`'s single-file `image` collection on the `s3` (MinIO) disk; the original is always
  kept.
- A **queued** `display` conversion (Horizon) resizes to ≤1600px and losslessly optimizes — off the
  request path. GIFs skip the conversion so animation is preserved.
- The resource serves `getAvailableUrl(['display'])`: the optimized conversion once ready, the
  original as a fallback while the job is still queued — so an image is never broken in the UI.
- Browser-facing URLs use `AWS_URL` (§2), which maps directly to a CDN origin in production (§9.4).

---

## 7. Auth & security

- **Sanctum SPA cookie mode.** Auth routes (`/api/register|login|logout`) ride the web session +
  CSRF stack; data routes use `auth:sanctum` over the same session. No tokens in JS, so no XSS token
  theft. CSRF via the `XSRF-TOKEN` cookie → `X-XSRF-TOKEN` header; the SPA primes it once via
  `/sanctum/csrf-cookie`.
- **Authorization on every per-object endpoint:** `PostPolicy::view` (private posts 404 for
  non-owners — existence never confirmed), `PostPolicy::delete` (author only). Comment/like/likers
  endpoints all gate through the parent post's visibility.
- **Rate limiting (Redis):** `login` 5/min per email+IP (brute-force guard), `writes` 30/min,
  `likes` 60/min, default API 120/min — per user, falling back to IP.
- **Enforced morph map** (`'post'`/`'comment'`) — smaller index keys, refactor-safe, and unmapped
  morphs throw instead of silently writing class names.
- **Mass-assignment safe:** services pass explicit field arrays; models declare `#[Fillable]`.

---

## 8. Where it would break first

Honest current limits at the single-node, ~10k-row demo scale:

| Limit | When it bites |
|---|---|
| One Postgres node serves reads + writes | Read QPS saturates a single primary |
| `posts` is one physical table | Tens of millions of rows: index/vacuum cost, cold-cache scans |
| Feed page 1 is recomputed every request | Same hot query run by every reader |
| `counters:reconcile` is a full-table correlated `UPDATE` | Minutes at tens of millions of rows |
| Replies returned in full (1 level) | A comment with thousands of replies |
| Image upload streams through PHP | Upload throughput tied to app workers |
| Likes are polymorphic (no FK) | Cleanup leans on app-transaction + reconcile, not the DB |

None block the assessment; each has a planned, ordered fix below.

---

## 9. Scaling roadmap

Staged by the load that justifies each step — earliest/cheapest first. The point is that **the data
model already supports all of these without a rewrite**, because the timeline is global and
time-ordered.

### 9.1 Read replicas — *trigger: read QPS saturates the primary*
Send the feed/show/comments/likers reads to streaming replicas, writes to the primary (Laravel
read/write connections, each behind its own pgBouncer). The feed is the bulk of traffic and tolerates
the few-ms replica lag (a just-posted item appearing a beat late is fine). Near-linear read scaling
by adding replicas. Cost: read-your-writes needs care — pin the author's own just-written post to the
primary briefly, or merge it client-side (already done optimistically).

### 9.2 Redis timeline-head cache — *trigger: page 1 dominates read load*
Because the timeline is **global and viewer-agnostic**, the first page (or two) of the public feed is
identical for everyone — cache it once in Redis and serve nearly all feed-opens from memory.
`liked_by_me`/`likers_preview` stay per-viewer and are hydrated on top of the cached page (the read
path already separates them). Invalidate on new public post, or refresh on a short TTL. This is
the single biggest read win and is only possible because there's no fan-out.

### 9.3 Monthly range partitioning of `posts` — *trigger: tens of millions of rows*
`PARTITION BY RANGE (created_at)`, one partition per month. The newest-first feed touches only the
current (hot) partition, whose partial index stays small and cache-resident; the keyset cursor
`(created_at, id)` aligns with partition pruning so deep scrolls touch one partition at a time. Old
partitions detach/archive cheaply. Apply the same to `comments` and `likes` as they grow.

### 9.4 CDN + pre-signed direct uploads — *trigger: media bandwidth / upload throughput*
Put a CDN in front of object storage (swap `AWS_URL` for the CDN origin — no code change) so images
never hit the app. For uploads, issue **pre-signed PUT URLs** so the browser uploads straight to S3,
with the app only recording metadata and enqueuing the conversion — removing image bytes from the
PHP request path entirely.

### 9.5 Counter durability at extreme write rates — *trigger: a viral post's like row contention*
Hot-row `UPDATE` contention on a single post's `like_count`: move to Redis `INCR` with periodic
flush, or sharded counter rows summed on read. Switch `counters:reconcile` to the **chunked,
keyset-ranged** variant (batch over id ranges) so it never locks the whole table.

### 9.6 Reply pagination — *trigger: comments with thousands of replies*
Today replies (1 level) return in full. Add keyset pagination on replies (by `created_at`) with a
lazy "view more replies" affordance, mirroring the top-level comment pagination already in place.

### 9.7 `post_likes` / `comment_likes` split — *trigger: likes dominate write volume / cleanup pain*
The polymorphic `likes` table is idiomatic and serves one model + one toggle. The stricter
alternative is two typed tables with real FKs: `ON DELETE CASCADE` removes the app-transaction
cleanup and the reconcile backstop, lets each table be indexed/partitioned independently, and tightens
referential integrity. The trade-off is two code paths instead of one — worth it once likes are the
dominant write.

### 9.8 Search — *trigger: users need to find posts/people*
No search today. Postgres FTS + `pg_trgm` covers it initially without new infrastructure; graduate to
a dedicated engine (Meilisearch/Typesense/Elasticsearch) via Laravel Scout when ranking/typo-tolerance
matter. Indexing rides the existing Horizon queue.

### 9.9 Real-time updates — *trigger: users expect new posts, likes, and comments without a refresh*
Today the UI is pull-based: a user's own actions patch the local TanStack Query cache optimistically,
but another user's new post/like/comment only shows on the next refetch. To go live, broadcast domain
events (`PostCreated`, `PostLiked`, `CommentCreated`) from the services over WebSockets — **Laravel
Reverb** (first-party) or Pusher/Soketi — with **Laravel Echo** on the client. Incoming events feed
the *same* cache-patch helpers the optimistic path already uses (`patchPost`, `patchCommentTree`), so
the rendering layer doesn't change.

Channel design follows the same no-fan-out logic as the feed (§1):
- **Per-post activity** (likes, comments) → a private `post.{id}` channel a client subscribes to only
  while that thread is open. Traffic is bounded by the concurrent viewers of one post, and Sanctum
  authorizes the channel against the post's visibility.
- **The global feed** is the hard case — pushing every new public post to every connected client is a
  fan-out on the socket. Instead push a lightweight "N new posts" signal and let the client refetch
  the head on demand (the Twitter "show new posts" pill): the socket carries a cheap invalidation, not
  the payload.

Broadcasts dispatch through the queue (Horizon) so the request path stays fast, and the WebSocket tier
scales horizontally behind a load balancer with Redis as the pub/sub backplane.

---

## 10. Conscious trade-offs

- **Contract + Repository + Service layering.** Heavier than a four-model app strictly needs, but it
  keeps every DB call behind a testable contract and the business logic in services rather than
  controllers. The cost is more files; the benefit is thin controllers and a data layer you can mock
  or swap without touching callers.
- **Polymorphic likes** over typed tables — kept for idiomatic simplicity now, with the typed-table
  split documented as the scale path (§9.7).
- **Replies in full** (1 level) — bounded and simple now; reply pagination is the documented scale path (§9.6).
- **Full-scan reconciliation** — correct and trivial at demo scale; the chunked, keyset-ranged variant
  is the scale path (§9.5).
- **Larastan level 6** added in dev (the source project has no static analysis) — cheap type-drift
  insurance.

---

## 11. Operations

- **Run modes.** Dev: Vite `:5173` + API `:8080` cross-origin (Sanctum stateful domains + CORS
  pre-configured). Demo: SPA built into `backend/public`, served same-origin on `:8080` (no CORS).
- **Async.** Horizon runs image conversions; the scheduler runs `counters:reconcile` nightly.
- **Make targets.** `make up | fresh | test | pint | stan | logs | psql` — see the README.
- **Quality gates.** Pest (feature tests on a dedicated Postgres test DB), Pint (PSR-12), Larastan
  level 6; the frontend's strict TypeScript + `ApiClient` interface is the contract test layer.
