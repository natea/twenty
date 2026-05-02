# Deployment Plan (Self-Host)

## 1. Choose topology
- Single-node Docker Compose (server + worker + postgres + redis) for simplest deployment.
- Multi-node (separate server/worker + managed Postgres/Redis + S3) for scale.

## 2. Required configuration
Set in `.env` used by `packages/twenty-docker/docker-compose.yml`:
- `APP_SECRET`: strong random secret for JWT signing.
- `SERVER_URL`: public base URL (e.g., https://crm.example.com).
- `PG_DATABASE_URL` (or user/password/host vars used in compose).
- `REDIS_URL`.
- `STORAGE_TYPE` (local or s3) and S3 vars if applicable.

Optional but common:
- OAuth providers (Google/Microsoft) for SSO + calendar/email.
- SMTP settings for transactional email.
- `IS_MULTIWORKSPACE_ENABLED` + wildcard DNS for SaaS-style multi-tenant.

## 3. Deployment steps (Docker Compose)
1. Copy `.env.example` to `.env` in `packages/twenty-docker/`.
2. Fill required variables (`APP_SECRET`, `SERVER_URL`, database/redis). 
3. Run `docker compose up -d` from `packages/twenty-docker/`.
4. Verify `http://<host>:3000/healthz` returns 200.
5. Open `http://<host>:3000` and complete initial workspace setup.

## 4. Storage
- Default uses local filesystem volume `server-local-data`.
- For production, set `STORAGE_TYPE=s3` and provide:
  - `STORAGE_S3_REGION`, `STORAGE_S3_NAME`, `STORAGE_S3_ENDPOINT`.

## 5. Observability
- Configure `SENTRY_DSN` for server-side error tracking.
- Optionally enable ClickHouse for audit/analytics if supported in your environment.

## 6. Scaling
- Run multiple `server` instances behind a load balancer.
- Keep a separate `worker` pool for workflows + background jobs.
- Use managed Postgres + Redis for reliability.
- Use S3-compatible storage for shared file access.

## 7. Security checklist
- Rotate `APP_SECRET` on breach.
- Configure HTTPS + HSTS at the reverse proxy.
- Restrict admin panel access and use role-based permissions.
- Lock down `IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS` if multi-workspace.
