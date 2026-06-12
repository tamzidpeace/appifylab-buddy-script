.PHONY: up build down fresh seed test test-db pint stan logs sh psql

up:            ## Boot the full stack (dev mode incl. Vite HMR)
	docker compose up -d --build

build:         ## Rebuild images
	docker compose build

down:          ## Stop everything (volumes survive)
	docker compose down

fresh:         ## Drop + remigrate + seed (~10k posts, counters reconciled)
	docker compose exec app php artisan migrate:fresh --seed

seed:          ## Re-run seeders only
	docker compose exec app php artisan db:seed

test-db:       ## Ensure the dedicated Postgres test database exists
	docker compose exec -T db sh -c "psql -U app -d social_feed -tc \"SELECT 1 FROM pg_database WHERE datname = 'social_feed_test'\" | grep -q 1 || createdb -U app social_feed_test"

test: test-db  ## Backend test suite (Pest, runs on social_feed_test)
	docker compose exec app php artisan test

pint:          ## PHP code style check
	docker compose exec app ./vendor/bin/pint --test

stan:          ## Static analysis (Larastan)
	docker compose exec app ./vendor/bin/phpstan analyse --memory-limit=1G

logs:          ## Tail all service logs
	docker compose logs -f --tail=50

sh:            ## Shell into the app container
	docker compose exec app sh

psql:          ## Direct Postgres session (bypasses pgBouncer, for EXPLAIN etc.)
	docker compose exec db psql -U app -d social_feed
