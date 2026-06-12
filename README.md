# Appifylab Social Feed — Buddy Script

Social-feed application (auth, posts with images, likes, comments + replies, public/private
visibility) built with **Laravel 13 + React (TypeScript) + PostgreSQL 18**, running entirely on
Docker. *(Full feature docs and architecture notes land with the final submission.)*

## Requirements

- Docker Desktop (Compose v2) — nothing else; PHP/Node/Postgres all run in containers.

## First boot

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app php artisan migrate --seed
# open http://localhost:8080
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

## Services

| Service | URL / port | Notes |
|---|---|---|
| App (nginx → Laravel) | http://localhost:8080 | API + built SPA in demo mode |
| Vite dev server | http://localhost:5173 | Hot reload (dev mode only) |
| MinIO console | http://localhost:9001 | Object storage UI (`minio` / `minio12345`) |
| MinIO S3 API | http://localhost:9000 | Post images are served from here |
| PostgreSQL | localhost:5432 | Direct access for `psql` / `EXPLAIN` (app traffic goes via pgBouncer) |
| Redis | localhost:6379 | Cache, sessions, queues |

## Make targets

```bash
make up      # boot the full stack (build if needed)
make down    # stop everything (volumes survive)
make fresh   # drop + remigrate + seed the database
make test    # backend test suite (Pest)
make pint    # PHP code style check
make stan    # static analysis (Larastan)
make logs    # tail all service logs
make sh      # shell into the app container
make psql    # direct Postgres session
```
