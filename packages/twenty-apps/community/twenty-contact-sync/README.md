# twenty-contact-sync

Bidirectional contact sync: **Twenty CRM ↔ Chatwoot ↔ Ghost**.

## How it works

- **Outbound (Twenty → downstream)**: Two `FunctionConfig` handlers in `src/index.ts` listen for `person.UPDATED` events via the Twenty SDK. When identity fields (name, email, company) change, the handlers push updates to Chatwoot and Ghost.
- **Inbound (downstream → Twenty)**: A Hono HTTP receiver (`receiver/`) accepts webhooks from Chatwoot and Ghost, enqueues jobs via BullMQ, and a worker processes them against Twenty's GraphQL API.

## Install

```bash
cd packages/twenty-apps/community/twenty-contact-sync
yarn install
```

## Configure secrets

Copy `.env.example` to `.env` and fill in all values:

```bash
cp .env.example .env
```

Required variables:
- `TWENTY_API_KEY` — Twenty API key with read/write access
- `CHATWOOT_API_TOKEN` — Chatwoot user access token
- `CHATWOOT_WEBHOOK_SECRET` — HMAC secret for Chatwoot webhook verification
- `GHOST_ADMIN_API_KEY` — Ghost Admin API key (`id:secret` format)
- `GHOST_WEBHOOK_SECRET` — Secret for Ghost webhook verification

## Register webhooks

Start the receiver, then call the admin endpoints:

```bash
# Start receiver
docker compose -f compose.dev.yaml up

# Register Chatwoot webhooks
curl -X POST http://localhost:3100/admin/register-chatwoot-webhooks

# Register Ghost webhooks
curl -X POST http://localhost:3100/admin/register-ghost-webhooks
```

## Backfill existing data

```bash
# Backfill all sources
yarn backfill --source=all

# Backfill only Chatwoot contacts + conversations
yarn backfill --source=chatwoot

# Backfill only Ghost members
yarn backfill --source=ghost
```

## Smoke test

```bash
# Health check
curl http://localhost:3100/healthz

# Run unit tests
yarn test
```

## Deploy to Twenty

```bash
# Authenticate
yarn auth

# Sync schema (generates custom fields in Twenty)
yarn sync

# Start app in dev mode
yarn dev
```

## Uninstall

```bash
yarn uninstall
```

This removes the app and all custom fields from Twenty. It does **not** delete Person records.
