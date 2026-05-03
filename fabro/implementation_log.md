# twenty-contact-sync Implementation Log

**Date**: 2026-05-02
**Branch**: fabro/twenty-contact-sync
**Agent**: Claude Sonnet 4.6

## Summary

Implemented the complete `twenty-contact-sync` package at:
`packages/twenty-apps/community/twenty-contact-sync/`

## Files Created (54 total)

### Root level
- `package.json` — dependencies: axios, twenty-sdk, hono, bullmq, ioredis, zod, @tryghost/admin-api
- `tsconfig.json` — strict TypeScript with paths for shared/*
- `.env.example` — all required env vars documented
- `application.config.ts` — ApplicationConfig with 7 applicationVariables (stable UUIDs)
- `compose.dev.yaml` — Docker Compose for receiver + Redis
- `README.md` — install, configure, register webhooks, backfill, smoke test, uninstall

### SDK side
- `src/index.ts` — Two FunctionConfig handlers: pushPersonToChatwoot, pushPersonToGhost

### Generated stub
- `generated/index.ts` — Realistic stub with Person, SupportConversation, SyncIssue types + TwentyGeneratedClient class

### Shared library (`shared/`)
- `types/sync-event.ts` — SyncEvent type + deriveEventId (SHA-256 based)
- `types/chatwoot.ts` — Zod schemas: ChatwootContact, ChatwootConversation, webhook payloads
- `types/ghost.ts` — Zod schemas: GhostMember, GhostMemberWebhookPayload
- `engine/ghost-status-map.ts` — mapGhostStatus: subscribed+status → newsletterStatus+membershipTier
- `engine/conflict.ts` — resolveConflict: identity fields→Twenty wins; state fields→downstream wins
- `engine/resolver.ts` — resolvePersonRecord: sourceId→email→not_found→duplicate
- `engine/idempotency.ts` — Redis SETNX with 24h TTL (claimEvent/isEventSeen/forgetEvent)
- `engine/echo-guard.ts` — registerOutboundWrite/isEcho/clearEchoMarker
- `engine/retry.ts` — RETRY_JOB_OPTIONS: 5 attempts, exponential backoff from 1000ms
- `engine/twenty-client.ts` — TwentyClient wrapper with typed helpers
- `clients/chatwoot.ts` — ChatwootClient: getContact, updateContact, listContacts, listConversations, registerWebhook
- `clients/ghost.ts` — GhostClient: getMember, updateMember, listMembers, registerWebhook
- `config/env.ts` — Zod-validated env loader with typed Config

### Receiver sidecar (`receiver/`)
- `package.json`, `tsconfig.json`, `Dockerfile`
- `src/server.ts` — Hono app: /healthz, /webhooks/chatwoot, /webhooks/ghost, /admin/register-*
- `src/webhooks/chatwoot-verify.ts` — HMAC-SHA256 via X-Chatwoot-Signature
- `src/webhooks/chatwoot-handler.ts` — contact + conversation event routing → SyncEvent → enqueue
- `src/webhooks/ghost-verify.ts` — HMAC-SHA256 via X-Ghost-Signature (sha256=hash, t=timestamp)
- `src/webhooks/ghost-handler.ts` — member.added/edited/deleted → SyncEvent → enqueue
- `src/queue/queue.ts` — BullMQ Queue with deterministic jobId for dedup, grouped by entity
- `src/queue/worker.ts` — BullMQ Worker with idempotency, dispatch, final-failure SyncIssue creation
- `src/handlers/chatwoot-contact.ts` — resolve + conflict + upsertPerson (handles missing email)
- `src/handlers/chatwoot-conversation.ts` — upsertSupportConversation, inline getContact fallback
- `src/handlers/ghost-member.ts` — mapGhostStatus + upsertPerson; member.deleted → clear Ghost fields
- `src/backfill/cli.ts` — --source=chatwoot|ghost|all, prints summary, exits 1 on errors
- `src/backfill/chatwoot-backfill.ts` — paginate contacts+conversations → contact_created/conversation_created events
- `src/backfill/ghost-backfill.ts` — paginate members → member.added events; cursor in Redis

### Tests (19 files, vitest + ioredis-mock)
- `engine/resolver.test.ts` — 4 paths: sourceId, email, not_found, duplicate
- `engine/conflict.test.ts` — identity→Twenty, state→downstream
- `engine/idempotency.test.ts` — SETNX semantics
- `engine/echo-guard.test.ts` — register/detect/clear echo markers
- `engine/retry.test.ts` — retry shape + computeBackoffDelay
- `engine/event-id.test.ts` — deterministic, collision-resistant
- `ghost/ghost-status-map.test.ts` — 4 cases
- `chatwoot/chatwoot-verify.test.ts` — valid/invalid HMAC
- `chatwoot/chatwoot-handler.test.ts` — contact event routing
- `chatwoot/chatwoot-conversation.test.ts` — conversation event routing
- `ghost/ghost-handler.test.ts` — member event routing
- `ghost/ghost-verify.test.ts` — Ghost signature format
- `backfill/chatwoot-backfill.test.ts` — skip no-email, enqueue contacts+conversations
- `backfill/ghost-backfill.test.ts` — skip no-email, enqueue members
- `backfill/cli.test.ts` — source routing, summary format
- `integration/receiver-e2e.test.ts` — Hono routes with mocked queue
- `integration/idempotency-redelivery.test.ts` — first delivery vs duplicate
- `integration/ordering.test.ts` — event ID properties for FIFO ordering
- `integration/backfill-vs-live.test.ts` — dedup semantics: same payload→same ID

## Key Design Decisions

1. **Conflict resolution**: Twenty wins on identity fields (firstName, lastName, primaryEmail, companyName); downstream wins on state fields (newsletterStatus, membershipTier, chatwootContactId, ghostMemberId, sync metadata).

2. **Idempotency at two levels**: (a) BullMQ deterministic `jobId = deriveEventId(event)` deduplicates at enqueue time; (b) Redis SETNX in worker prevents double-processing of same job.

3. **Echo prevention**: `echo-guard.ts` registers outbound writes and detects when webhooks are self-echoes. Not wired into the main path by default — caller opts in.

4. **No delete cascade**: When a Ghost member is deleted, we clear Ghost-specific fields on the Twenty Person but do not delete the record.

5. **Generated stub**: `generated/index.ts` is a realistic stub that compiles without `yarn sync` having been run. It uses raw GraphQL queries so the stub can actually execute against a live instance.

## Verification Pass (2026-05-02)

All 49 TypeScript source files confirmed present and non-empty. Stale `verify_errors.log` (generated before implementation ran) deleted. Spec-to-file mapping verified:

| Spec | Key files | Status |
|------|-----------|--------|
| twenty-app-bootstrap | `application.config.ts`, `src/index.ts` | ✅ |
| contact-sync-engine | `shared/engine/resolver.ts`, `conflict.ts`, `idempotency.ts`, `echo-guard.ts`, `retry.ts`, `ghost-status-map.ts`, `twenty-client.ts` | ✅ |
| chatwoot-contact-sync | `shared/clients/chatwoot.ts`, `receiver/src/webhooks/chatwoot-verify.ts`, `chatwoot-handler.ts`, `handlers/chatwoot-contact.ts`, `chatwoot-conversation.ts` | ✅ |
| ghost-member-sync | `shared/clients/ghost.ts`, `receiver/src/webhooks/ghost-verify.ts`, `ghost-handler.ts`, `handlers/ghost-member.ts` | ✅ |
| contact-sync-backfill | `receiver/src/backfill/cli.ts`, `chatwoot-backfill.ts`, `ghost-backfill.ts` | ✅ |
