# Twenty — Local Startup

## 1. Start the database (and Redis)

Twenty's Postgres runs in Docker on host port **5433** (5432 is in use by another project's Postgres).

```bash
docker compose -f packages/twenty-docker/docker-compose.dev.yml up -d
```

This starts Postgres (on `localhost:5433`) and Redis (on `localhost:6381`). Both ports are remapped to avoid conflicts with the elstats3 devenv (which holds 5432 and 6379). Idempotent — safe to run if already up.

## 2. Start Twenty

```bash
npx nx start
```

Frontend: http://localhost:3001 — Backend: http://localhost:3000

## 3. Sign in

On the sign-in page, click **Continue with Email**. Credentials are prefilled in dev mode:

- **Email:** `tim@apple.dev`
- **Password:** `tim@apple.dev`

## Stop

```bash
docker compose -f packages/twenty-docker/docker-compose.dev.yml down
```

Add `-v` to also wipe the database volume.

## Notes

- Connection strings live in `packages/twenty-server/.env`:
  - `PG_DATABASE_URL=postgres://postgres:postgres@localhost:5433/default`
  - `REDIS_URL=redis://localhost:6381`
- Don't use `packages/twenty-utils/setup-dev-env.sh` — it has ports `5432`/`6379` hardcoded and won't work with the overrides.
