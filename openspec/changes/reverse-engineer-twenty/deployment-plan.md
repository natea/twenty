# Deployment Plan (Derived from repo)

This plan is grounded in `packages/twenty-docker/docker-compose.yml`, `packages/twenty-docker/docker-compose.dev.yml`, and server config variables in `packages/twenty-server/src/engine/core-modules/config/`.

## 1) Baseline Production (Docker Compose)

**Services**
- `server` (HTTP API + GraphQL + SSE)
- `worker` (BullMQ queues)
- `db` (Postgres 16)
- `redis` (queues + pub/sub)

**Minimal environment**
- `APP_SECRET`: random, long secret for JWT signing
- `SERVER_URL`: public URL of the server (used in auth callbacks)
- `PG_DATABASE_*`: connection params (compose uses defaults)
- `REDIS_URL`: connection string for Redis
- Optional: `STORAGE_*` (S3 or local)

**Runtime notes**
- Migrations run in `server` container by default; `worker` disables migrations.
- `DISABLE_DB_MIGRATIONS` and `DISABLE_CRON_JOBS_REGISTRATION` can be set for controlled rollouts.

## 2) Production Hardening Checklist

- Set `APP_SECRET` to a unique, high-entropy value.
- Configure HTTPS termination and set `SERVER_URL` to the HTTPS base URL.
- Add persistent volumes for Postgres and server local storage.
- Configure outbound email (SMTP or provider) and OAuth providers if needed.
- For multi-instance server: enable sticky routing for SSE or route SSE through a single instance.
- Enable Sentry (`SENTRY_DSN`) for error monitoring.
- If using analytics or audit logs at scale, configure ClickHouse (`CLICKHOUSE_URL`).

## 3) Scaling Model

- **Server**: stateless HTTP/SSE layer; can be scaled horizontally.
- **Worker**: scale independently for background jobs; binds to Redis queues.
- **Database**: single Postgres instance for core + workspace schemas; scale vertically or via managed Postgres.
- **Redis**: single instance or managed Redis; ensure persistence and memory policy.

## 4) Deployment Steps (Compose)

1. Copy `.env.example` from `packages/twenty-docker/` to `.env`.
2. Set `APP_SECRET`, `SERVER_URL`, and any provider credentials.
3. Run `docker-compose up -d` from `packages/twenty-docker/`.
4. Verify health at `GET /healthz` on port 3000.

## 5) CI/CD Integration (Repo)

- `ci-*` workflows cover lint, typecheck, tests, Storybook, and Docker Compose validation.
- `cd-deploy-*` workflows dispatch deployments on `main` or tag pushes.

## 6) Open Questions (for production)

- What are the target RPO/RTO expectations?
- Managed Postgres/Redis providers or self-hosted?
- Required auth providers (Google/Microsoft/SAML/OIDC)?
- Any custom object / field limits for tenants?
- Expected background job load (email sync, workflows, AI actions)?

