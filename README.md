# Appifylab Social Feed — Buddy Script

A social feed application — authentication, posts with images, likes, threaded comments (one level of
replies), public/private visibility, and author-only delete — built against a frozen API contract and
running entirely on Docker. A Laravel REST API backs a React + TypeScript single-page app, designed
for read-heavy load (see [ARCHITECTURE.md](ARCHITECTURE.md)).

## Features

- **Authentication** — register / login / logout via Sanctum SPA cookie auth (session + CSRF); the
  session is restored on reload.
- **Feed** — infinite scroll, newest-first: all public posts plus your own private posts, cursor
  (keyset) paginated.
- **Posts** — text and/or image, with a public/private visibility toggle. Images upload to object
  storage and get a queued resize/optimize conversion.
- **Likes** — toggle on posts and comments with optimistic UI; a "who liked" modal with the full,
  paginated liker list.
- **Comments** — top-level comments with one level of replies, plus likes on comments.
- **Delete** — author-only post delete (cascades comments, likes, and the stored image).
- **Theme** — light/dark toggle.

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript (strict), Vite, TanStack Query, React Router, Zustand, Zod, Tailwind CSS v4, Axios |
| **Backend** | Laravel 13, PHP 8.4, Laravel Sanctum (SPA cookie auth), Spatie Media Library, Laravel Horizon |
| **Database** | PostgreSQL 18 (via pgBouncer, transaction-mode pooling) |
| **Cache / Queue / Sessions** | Redis 8 |
| **Object storage** | MinIO (S3-compatible) |
| **Web server** | nginx → PHP-FPM |
| **Tooling** | Docker Compose, Pest, Larastan (level 6), Laravel Pint (PSR-12), ESLint |

## Project Structure

```
.
├── backend/                       # Laravel API
│   ├── app/
│   │   ├── Console/Commands/       # counters:reconcile
│   │   ├── Contracts/              # repository interfaces
│   │   ├── Data/                   # readonly DTOs
│   │   ├── Enums/                  # PostVisibility
│   │   ├── Http/
│   │   │   ├── Controllers/Api/    # single-action controllers (Auth, Posts, Comments, Likes)
│   │   │   ├── Requests/           # FormRequest validation
│   │   │   └── Resources/          # API response shapes
│   │   ├── Models/                 # User, Post, Comment, Like
│   │   ├── Policies/               # PostPolicy (visibility + ownership)
│   │   ├── Repositories/           # BaseRepository + per-model repos (all DB access)
│   │   ├── Services/               # business logic (Auth, Post, Comment, Like, Feed)
│   │   └── Support/                # Cursor (keyset pagination)
│   ├── database/                   # migrations, factories, seeders (~10k-post seed)
│   ├── routes/                     # api.php, web.php (auth), console.php (schedule)
│   └── tests/Feature/              # Pest
│
├── frontend/                      # React + TypeScript SPA
│   ├── public/assets/              # template images
│   └── src/
│       ├── api/                    # types, ApiClient interface, axios + mock implementations
│       ├── components/             # shared UI (Avatar, Modal, Dropdown, ThemeToggle, …)
│       ├── features/
│       │   ├── auth/               # login / register
│       │   └── feed/               # feed, post card, comments, composer, likers, hooks
│       ├── lib/                    # auth store, helpers
│       └── routes/                 # route guards
│
├── docker/                        # php/Dockerfile, nginx/default.conf
├── docker-compose.yml             # + docker-compose.override.yml (dev: Vite container)
├── Makefile
├── README.md
└── ARCHITECTURE.md                # design + scaling roadmap
```

## Requirements

- Docker Desktop (Compose v2). PHP, Node, PostgreSQL, Redis, and MinIO all run in containers — nothing
  else to install.

## Getting Started

```bash
cp .env.example .env                                  # compose vars (DB / MinIO creds)
cp backend/.env.example backend/.env                  # Laravel app config
docker compose up -d --build
docker compose exec app composer install              # install PHP deps (creates backend/vendor)
docker compose exec app php artisan key:generate      # set APP_KEY
docker compose exec app php artisan migrate --seed    # schema + ~10k-post seed
```

> `backend/` is bind-mounted into the PHP containers, so dependencies live on the host and must be
> installed once with `composer install`. Until that runs, the `horizon` and `scheduler` containers
> crash-loop on a missing `vendor/autoload.php` — that's expected before first boot, not a broken image.

Then open the app:

| | URL |
|---|---|
| **App (dev — Vite)** | http://localhost:5173 |
| API | http://localhost:8080 |

> First boot installs the frontend dependencies inside the `node` container, so the Vite dev server
> may take a minute to come up. Watch progress with `make logs`.

**Demo accounts** (password `password`): `alice@example.com`, `bob@example.com` — or register a new one.

## Run Modes

- **Dev (default).** `docker compose up` runs the Vite dev server (HMR) at `:5173`; it calls the API
  at `:8080` cross-origin (Sanctum cookie auth + CORS are pre-configured).
- **Demo (same-origin).** Build the SPA into `backend/public` so nginx serves it at `:8080` with no
  CORS.

## Services

| Service | URL / port | Notes |
|---|---|---|
| App (nginx → Laravel) | http://localhost:8080 | REST API; serves the SPA in demo mode |
| Vite dev server | http://localhost:5173 | The app in dev mode (HMR) |
| Horizon dashboard | http://localhost:8080/horizon | Queue monitoring |
| MinIO console | http://localhost:9001 | Object storage UI (`minio` / `minio12345`) |
| MinIO S3 API | http://localhost:9000 | Serves post images |
| PostgreSQL | localhost:5432 | Direct access for `psql` / `EXPLAIN` (app traffic goes via pgBouncer) |
| Redis | localhost:6379 | Cache, sessions, queues |

## Testing & Quality

```bash
# Backend (in the app container)
make test    # Pest feature tests
make pint    # Pint --test (PSR-12)
make stan    # Larastan level 6

# Frontend (in the node container)
docker compose exec node npm run build   # tsc strict + vite build
docker compose exec node npm run lint    # ESLint
```

## Make Commands

```bash
make up      # boot the full stack (build if needed)
make down    # stop everything (named volumes survive)
make fresh   # drop + remigrate + seed the db
make seed    # re-run seeders only
make test    # backend test suite (Pest)
make pint    # PHP code style check
make stan    # static analysis (Larastan)
make logs    # tail all service logs
make sh      # shell into the app container
make psql    # direct Postgres session
```

## Documentation

- **[ARCHITECTURE.md](ARCHITECTURE.md)** — system design, data model and indexes, the keyset-paginated
  feed, the race-safe like toggle, and the scaling roadmap toward millions of reads.

## Stop & Start

| Action | Command |
|---|---|
| Stop (keep containers — fastest restart) | `docker compose stop` |
| Resume after a stop | `docker compose start` |
| Stop + remove containers (data volumes survive) | `docker compose down` (or `make down`) |
| Start after a `down` | `docker compose up -d` (or `make up`) |
| Status / logs | `docker compose ps` · `make logs` |

> Data lives in named volumes and survives `down` — only `docker compose down -v` wipes it. The
> `minio-init` container showing *Exited (0)* is normal: a one-shot job that creates the storage bucket.
