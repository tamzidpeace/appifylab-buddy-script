# Appifylab Social Feed — Buddy Script

A social-feed app — authentication, posts with images, likes, comments + one level of replies,
public/private visibility, and author-only delete — built to a frozen API contract and running
entirely on Docker.

**Stack:** Laravel 13 (PHP 8.4) · React 19 + TypeScript (strict) · PostgreSQL 18 · Redis 8 ·
MinIO (S3) · nginx — with pgBouncer connection pooling, Horizon queues, and Sanctum cookie auth.

- **Backend:** Laravel 13.8, Sanctum (SPA cookie + CSRF), Spatie Media Library (images → MinIO,
  queued conversions), Horizon, Pest, Larastan (level 6), Pint (PSR-12).
- **Frontend:** React 19, TypeScript strict, Vite, TanStack Query, React Router, Axios, Zod,
  Zustand, Tailwind CSS v4.
- **Data path:** Laravel → pgBouncer (transaction pooling) → PostgreSQL; Redis for cache, sessions
  and queues; post images on MinIO via the `s3` disk.

## Requirements

- Docker Desktop (Compose v2) — nothing else. PHP, Node, Postgres, Redis and MinIO all run in
  containers.

## Quick start

```bash
cp .env.example .env
docker compose up -d --build                          # or: make up
docker compose exec app php artisan migrate --seed    # or: make fresh  (seeds ~10k posts, counters reconciled)
```

Then open the app:

| | URL |
|---|---|
| **App (dev — Vite)** | **http://localhost:5173** |
| API (nginx → Laravel) | http://localhost:8080 |

> First boot also installs the frontend dependencies inside the `node` container, so the Vite dev
> server at `:5173` may take a minute to come up. Watch it with `make logs`.

**Demo accounts** (seeded, password `password`):

- `alice@example.com`
- `bob@example.com`

Or register a new account from the UI.

## Features

- **Auth** — register / login / logout over Sanctum SPA cookie auth (session + CSRF), with a boot
  probe that restores the session on reload.
- **Feed** — infinite scroll, newest-first; shows all public posts **plus your own private posts**,
  cursor (keyset) paginated over the ~10k-post seed.
- **Posts** — text and/or image, with a public/private visibility toggle. Images upload to MinIO
  and get a queued resize + optimize conversion (Horizon); the original is always kept.
- **Likes** — toggle on posts and comments with optimistic UI; a "who liked" modal shows the
  avatar-stack preview and the full, paginated liker list.
- **Comments** — top-level comments newest-first with one level of replies (oldest-first), plus
  likes on comments.
- **Delete** — author-only delete of a post; comments, likes and the stored image are cleaned up.
- **Extras** — dark/light theme toggle, denormalized like/comment counters with a reconciliation
  command, and polymorphic likes behind an enforced morph map.

## Run modes

- **Dev (default).** `docker compose up -d --build` merges `docker-compose.override.yml`, which
  runs the Vite dev server (HMR) at `:5173`. The SPA calls the API at `:8080` cross-origin; Sanctum
  cookie auth + CORS are pre-configured for this (`SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL`,
  `SESSION_DOMAIN=localhost`).
- **Demo (same-origin).** Building the SPA into `backend/public` lets nginx serve it same-origin at
  `:8080` (no CORS); the relative `/api` base resolves there. nginx already has the SPA fallback
  wired — the static build step is the remaining integration task.

## Services

| Service | URL / port | Notes |
|---|---|---|
| App (nginx → Laravel) | http://localhost:8080 | REST API; serves the SPA in demo mode |
| Vite dev server | http://localhost:5173 | The app in dev mode (hot reload) |
| MinIO console | http://localhost:9001 | Object storage UI (`minio` / `minio12345`) |
| MinIO S3 API | http://localhost:9000 | Post images are served from here |
| PostgreSQL | localhost:5432 | Direct access for `psql` / `EXPLAIN` (app traffic goes via pgBouncer) |
| Redis | localhost:6379 | Cache, sessions, queues |

## Make targets

```bash
make up      # boot the full stack (build if needed)
make down    # stop everything (named volumes survive)
make fresh   # drop + remigrate + seed the db (~10k posts, counters reconciled)
make seed    # re-run seeders only
make test    # backend test suite (Pest, on social_feed_test)
make pint    # PHP code style check (PSR-12)
make stan    # static analysis (Larastan, level 6)
make logs    # tail all service logs
make sh      # shell into the app container
make psql    # direct Postgres session (bypasses pgBouncer)
```

## Testing & quality

```bash
# Backend (inside the app container)
make test                                   # Pest
make pint                                   # Pint --test (PSR-12)
make stan                                   # Larastan level 6

# Frontend (inside the node container)
docker compose exec node npm run build      # tsc strict + vite build
docker compose exec node npm run lint       # ESLint
```

## Project layout

```
backend/    Laravel app — Contracts, Repositories, Services, single-action Controllers,
            Requests, Resources, Policies, Data DTOs, Enums; migrations / factories / seeders;
            Pest tests under tests/{Feature,Unit}
frontend/   Vite + React SPA (TypeScript strict)
            src/api/   types.ts (frozen contract) · client.ts (ApiClient) · axiosApi.ts (live) ·
                       mockApi.ts (offline fallback) · api.ts (the swap point)
            src/{components,features,routes,lib}
docker/     PHP + nginx Dockerfiles and config
```

## Stop & start

| What you want | Command |
|---|---|
| Stop (keep containers — fastest restart) | `docker compose stop` |
| Resume after a stop | `docker compose start` |
| Stop + remove containers (data volumes survive) | `docker compose down` or `make down` |
| Start after a `down` (recreates containers, rebuilds if needed) | `docker compose up -d` or `make up` |
| Restart one service | `docker compose restart app` (or `web`, `horizon`, …) |
| Status / logs | `docker compose ps` · `make logs` |

Rules of thumb:
- Day-to-day: `stop` / `start`.
- After editing `docker-compose.yml`, `.env`, or anything in `docker/`: `docker compose up -d`
  (recreates only what changed).
- Postgres, Redis, and MinIO data live in **named volumes** and survive `down`.
  Only `docker compose down -v` deletes them — **avoid `-v`** unless you mean to wipe the database.
- `minio-init` showing as *Exited (0)* is normal — it's a one-shot job that creates the storage
  bucket and exits.
