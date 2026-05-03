# Final Implementation Plan — twenty-contact-sync

> **Authoritative source:** `openspec/changes/twenty-contact-sync/` (proposal, design, tasks, specs).
> Design decisions D1–D7 are canonical. Where this plan diverges from `tasks.md` (which assumes
> a standalone Bun app), the divergence is justified by the actual monorepo structure and called out.
>
> **Branch:** `fabro/twenty-contact-sync`
> **No postmortem found** — no prior-run lessons to incorporate.
> **Synthesized from:** plan_a.md + plan_b.md. Plan B's architecture is the base; Plan A contributes
> detailed SDK code patterns, Ghost status mapping, and self-echo suppression design.

---

## 0. Reality Check vs. tasks.md

`tasks.md` assumes: `apps/twenty-contact-sync/` (bun init), `@twenty/app-sdk`, Hono embedded in app.

| Assumption in tasks.md | Reality in `twenty/` monorepo |
|------------------------|-------------------------------|
| `apps/` directory | `packages/twenty-apps/community/` (e.g. `mailchimp-synchronizer`) |
| `bun` + npm | Yarn 4.9.2 + Nx; all community apps use `yarn` and `node ^24` |
| `@twenty/app-sdk` | Package name is `twenty-sdk` (community apps pin `0.2.4`; verify at impl time) |
| App hosts HTTP server | SDK pattern uses `FunctionConfig` triggered by record events — no in-process HTTP server |
| `manifest.ts` | Convention is `application.config.ts` exporting `ApplicationConfig` from `twenty-sdk` |
| One process | Must split: Twenty App (SDK handlers) + Sidecar receiver (Hono + BullMQ worker) |

**Stack note:** Kai/CORE prefers Bun, but the monorepo forces Yarn. Monorepo conventions win here.

---

## 1. Two-Component Architecture

```
packages/twenty-apps/community/twenty-contact-sync/
│
├── application.config.ts     ← Twenty App: schema (custom fields + objects) + secrets
├── src/index.ts              ← Twenty App: outbound FunctionConfig handlers (Person.updated)
│   (runs inside Twenty workspace via `twenty app dev` / `twenty app sync`)
│
├── shared/                   ← Shared engine: types, resolver, clients (no IO deps)
│   ├── types/
│   ├── engine/
│   └── clients/
│
└── receiver/                 ← Sidecar: Hono webhook receiver + BullMQ worker + backfill CLI
    (runs as a separate long-lived process via compose.dev.yaml)
```

**Why the split satisfies D1 ("Build as a Twenty App"):**
The Twenty App side handles schema provisioning, outbound sync, and credential management —
everything that belongs "inside" the workspace. The sidecar handles the portions the SDK
runtime cannot: persistent BullMQ workers and HTTP webhook ingestion. Together they appear
as a unified app to the operator.

---

## 2. Complete File Map

```
packages/twenty-apps/community/twenty-contact-sync/
├── application.config.ts          # ApplicationConfig: schema + vars declaration
├── package.json                   # yarn workspace; twenty-sdk, hono, bullmq, ioredis, zod, axios, @tryghost/admin-api
├── tsconfig.json                  # extends ../../tsconfig.json; paths: shared/*
├── .env.example
├── compose.dev.yaml               # receiver + Redis; joins twenty/chatwoot/ghost networks
├── README.md
│
├── generated/                     # Created by `twenty app sync` — typed GQL client
│   └── index.ts
│
├── src/                           # Twenty App side (event handlers only)
│   └── index.ts                   # FunctionConfig: pushPersonToChatwoot, pushPersonToGhost
│
├── shared/                        # Code reused by both App + Receiver
│   ├── types/
│   │   ├── sync-event.ts          # SyncEvent<T>, SyncSource, deriveEventId (sha256)
│   │   ├── chatwoot.ts            # ChatwootContact, ChatwootConversation, webhook payload schemas
│   │   └── ghost.ts               # GhostMember, webhook payload schemas
│   ├── engine/
│   │   ├── resolver.ts            # resolvePerson: source-id → email → create → issue (D3)
│   │   ├── conflict.ts            # IDENTITY_FIELDS / STATE_FIELDS + decide() (D2)
│   │   ├── echo-guard.ts          # self-echo suppression (D5 / Risk)
│   │   ├── idempotency.ts         # Redis SETNX, 24h TTL (D5)
│   │   ├── retry.ts               # backoff config; SyncIssue on exhaustion
│   │   ├── ghost-status-map.ts    # Ghost subscribed+status → Twenty newsletterStatus (D4)
│   │   └── twenty-client.ts       # upsertPerson, upsertSupportConversation, createSyncIssue
│   ├── clients/
│   │   ├── chatwoot.ts            # axios: getContact, updateContact, listContacts, listConversations
│   │   └── ghost.ts               # @tryghost/admin-api: getMember, updateMember, listMembers
│   └── config/
│       └── env.ts                 # zod-validated env loader (shared by both halves)
│
└── receiver/                      # Sidecar service
    ├── package.json               # depends on shared/* via tsconfig paths
    ├── tsconfig.json
    ├── Dockerfile
    └── src/
        ├── server.ts              # Hono: /webhooks/chatwoot, /webhooks/ghost, /healthz, /admin/*
        ├── webhooks/
        │   ├── chatwoot-verify.ts # HMAC-SHA256 middleware (401 on bad sig)
        │   ├── chatwoot-handler.ts # contact_* + conversation_* → SyncEvent → enqueue
        │   ├── ghost-verify.ts    # X-Ghost-Signature middleware
        │   └── ghost-handler.ts   # member.* → SyncEvent → enqueue
        ├── queue/
        │   ├── queue.ts           # BullMQ queue 'contact-sync'; groups by source:externalId
        │   └── worker.ts          # consumes; idempotency check; dispatch to handler
        ├── handlers/
        │   ├── chatwoot-contact.ts   # contact_created/updated → resolver + conflict + upsertPerson
        │   ├── chatwoot-conversation.ts # conversation_* → upsertSupportConversation; soft-delete on deletion
        │   └── ghost-member.ts     # member.added/edited/deleted → ghost-status-map → upsertPerson
        ├── backfill/
        │   ├── cli.ts             # `twenty-contact-sync backfill --source=chatwoot|ghost|all`
        │   ├── chatwoot-backfill.ts # paginate contacts + conversations → synthesize SyncEvents
        │   └── ghost-backfill.ts  # paginate members → synthesize SyncEvents; cursor in Redis
        └── __tests__/
            ├── engine/
            │   ├── resolver.test.ts
            │   ├── conflict.test.ts
            │   ├── idempotency.test.ts
            │   ├── echo-guard.test.ts
            │   ├── retry.test.ts
            │   └── event-id.test.ts
            ├── chatwoot/
            │   ├── chatwoot-verify.test.ts
            │   ├── chatwoot-handler.test.ts
            │   └── chatwoot-conversation.test.ts
            ├── ghost/
            │   ├── ghost-verify.test.ts
            │   ├── ghost-handler.test.ts
            │   └── ghost-status-map.test.ts
            ├── backfill/
            │   ├── chatwoot-backfill.test.ts
            │   ├── ghost-backfill.test.ts
            │   └── cli.test.ts
            └── integration/
                ├── receiver-e2e.test.ts          # Hono + real Redis; signed webhook → queued event
                ├── idempotency-redelivery.test.ts # same webhook twice → worker runs once
                ├── ordering.test.ts               # conversation_created then resolved → serial order
                └── backfill-vs-live.test.ts       # backfill + live event for same contact → correct final state
```

---

## 3. Module Interfaces

### 3.1 `shared/types/sync-event.ts`
```ts
export type SyncSource = 'chatwoot' | 'ghost';
export type SyncEvent<T = unknown> = {
  id: string;          // sha256(source:type:externalId:payloadHash)
  source: SyncSource;
  type: string;        // 'contact_created' | 'conversation_resolved' | 'member.added' | ...
  externalId: string;  // contact.id or member.id — used as BullMQ group key
  payload: T;
  receivedAt: string;  // ISO 8601
};
export const deriveEventId: (e: Omit<SyncEvent, 'id' | 'receivedAt'>) => string;
```

### 3.2 `shared/engine/resolver.ts`
```ts
export type ResolverInput = { source: SyncSource; sourceId: string; email?: string };
export type ResolverResult =
  | { kind: 'matched'; personId: string }
  | { kind: 'created'; personId: string }
  | { kind: 'duplicate'; candidates: string[] }  // → SyncIssue
  | { kind: 'no-email' };                         // → SyncIssue (chatwoot only)
export const resolvePerson: (i: ResolverInput, client: TwentyClient) => Promise<ResolverResult>;
```

Resolution order (D3):
1. Lookup by `chatwootContactId` / `ghostMemberId` (strongest — survives email changes)
2. Fallback to `emails.primaryEmail` (normalized: `trim().toLowerCase()`)
3. No match → create Person, stamp source-system ID
4. Multiple matches → `DuplicatePersonConflict`, write `SyncIssue`, do not merge

### 3.3 `shared/engine/conflict.ts`
```ts
export const IDENTITY_FIELDS = ['firstName', 'lastName', 'primaryEmail', 'companyName'] as const;
export const STATE_FIELDS    = ['newsletterStatus', 'membershipTier', 'lastSyncedAt'] as const;
// Identity: Twenty wins (D2). State: downstream wins.
export type ApplyDecision =
  | { kind: 'apply'; fields: Partial<Person> }
  | { kind: 'apply+pushBack'; fields: Partial<Person>; pushBack: Partial<Person> };
export const decide: (current: Person, incoming: Partial<Person>) => ApplyDecision;
```

### 3.4 `shared/engine/twenty-client.ts`
```ts
// Wraps the generated GQL client from `twenty app sync`
upsertPerson(result: ResolverResult, fields: Partial<Person>): Promise<Person>
upsertSupportConversation(chatwootConversationId: string, fields: unknown, personId: string): Promise<void>
createSyncIssue(kind: 'duplicate_person' | 'missing_email' | 'downstream_error', payload: unknown): Promise<void>
findPersonByChatwootId(id: string): Promise<Person | null>
findPersonByGhostId(id: string): Promise<Person | null>
findPeopleByEmail(email: string): Promise<Person[]>
```

### 3.5 `receiver/src/queue/queue.ts`
Single queue `contact-sync`. Per-contact ordering via BullMQ job groups (id = `${source}:${externalId}`).
Concurrency 10 across groups, 1 within a group. `attempts: 5`, `backoff: { type: 'exponential', delay: 1000 }`.
Completed jobs removed after 1 hour; failed jobs retained for inspection.

### 3.6 `receiver/src/queue/worker.ts`
Top-of-job: idempotency check (`SETNX sync:event:{id} 1 EX 86400`); already-seen → ack, skip.
Dispatch to handler keyed on `(source, type)`. Handler throws on error → BullMQ retries.
On final failure → `createSyncIssue('downstream_error', job.data, error)`.

### 3.7 `application.config.ts` (schema declaration)
```ts
import type { ApplicationConfig } from 'twenty-sdk';
const config: ApplicationConfig = {
  universalIdentifier: '<generate-uuid-v4-once-never-change>',
  displayName: 'Contact Sync',
  description: 'Bidirectional contact sync: Twenty ↔ Chatwoot ↔ Ghost',
  icon: 'IconUsers',
  applicationVariables: {
    CHATWOOT_BASE_URL:       { universalIdentifier: '<uuid>', isSecret: false },
    CHATWOOT_ACCOUNT_ID:     { universalIdentifier: '<uuid>', isSecret: false },
    CHATWOOT_API_TOKEN:      { universalIdentifier: '<uuid>', isSecret: true },
    CHATWOOT_WEBHOOK_SECRET: { universalIdentifier: '<uuid>', isSecret: true },
    GHOST_BASE_URL:          { universalIdentifier: '<uuid>', isSecret: false },
    GHOST_ADMIN_API_KEY:     { universalIdentifier: '<uuid>', isSecret: true },
    GHOST_WEBHOOK_SECRET:    { universalIdentifier: '<uuid>', isSecret: true },
  },
  // Custom fields on Person (D4) + SupportConversation + SyncIssue objects
  // Exact API shape: verify via Context7 (resolve twenty-sdk library, then query-docs) in Phase A2
};
```

> **Open question Q1** (resolve in Phase A2): Does `twenty-sdk 0.2.4` accept custom objects and
> fields inside `ApplicationConfig`, or only `applicationVariables`? If only the latter, schema
> goes in a one-time install function (idempotent: check-before-create via GraphQL API).

### 3.8 `src/index.ts` (outbound handlers)
Two `FunctionConfig` exports, both triggered by `Person` `ObjectRecordUpdateEvent`:
- **`pushPersonToChatwoot`**: when `chatwootContactId` set AND an identity field changed
  (compare `record` vs `previousObject`) → `chatwootClient.updateContact(id, { name, email })`
  with `lastSyncSource=twenty` + `lastSyncSourceAt=<ISO>` custom attribute (self-echo tag).
- **`pushPersonToGhost`**: when `ghostMemberId` set AND identity field changed →
  `ghostClient.updateMember(id, { name, email })` appending `synced-from-twenty` label (self-echo tag).

> **Open question Q2** (resolve in Phase A2): Does `ObjectRecordUpdateEvent` expose `previousObject`?
> If not, both handlers must query Twenty for prior values before deciding to push.

---

## 4. Schema Additions (D4)

### On `Person`
| Field | SDK type | Notes |
|-------|----------|-------|
| `chatwootContactId` | `TEXT` (indexed) | nullable; source-system link |
| `chatwootProfileUrl` | `LINKS` | verify `LINKS` vs `LINK` in SDK enum at impl time (Q3) |
| `ghostMemberId` | `TEXT` (indexed) | nullable |
| `ghostProfileUrl` | `LINKS` | |
| `newsletterStatus` | `SELECT` | `subscribed \| unsubscribed \| complimentary \| paid \| none` |
| `membershipTier` | `TEXT` | |
| `lastSyncedAt` | `DATE_TIME` | |

### Custom object `SupportConversation`
| Field | SDK type | Notes |
|-------|----------|-------|
| `chatwootConversationId` | `TEXT` | unique; label identifier |
| `subject` | `TEXT` | |
| `status` | `SELECT` | `open \| resolved \| pending \| snoozed` |
| `inboxName` | `TEXT` | |
| `lastMessageAt` | `DATE_TIME` | |
| `chatwootUrl` | `LINKS` | deep link into Chatwoot conversation |
| `deletedAt` | `DATE_TIME` | soft-delete: set on Chatwoot conversation deletion (do not hard-delete) |
| `person` | `RELATION` | `MANY_TO_ONE → Person`; `onDelete: SET_NULL`; paired with `supportConversations` on Person |

### Custom object `SyncIssue`
| Field | SDK type | Notes |
|-------|----------|-------|
| `kind` | `SELECT` | `duplicate_person \| missing_email \| downstream_error` |
| `payload` | `TEXT` | JSON string |
| `resolvedAt` | `DATE_TIME` | nullable |

---

## 5. Ghost Newsletter Status Mapping

| Ghost `subscribed` | Ghost `status` | `newsletterStatus` | `membershipTier` |
|--------------------|----------------|--------------------|-----------------|
| `true` | `free` | `subscribed` | `free` |
| `true` | `paid` | `paid` | `paid` |
| `true` | `comped` | `complimentary` | `comped` |
| `false` | any | `unsubscribed` | (unchanged) |

Implemented as a pure function in `shared/engine/ghost-status-map.ts`, covered by four unit tests.

---

## 6. Self-Echo Suppression

- **Chatwoot outbound write:** add custom attributes `lastSyncSource=twenty`, `lastSyncSourceAt=<ISO>` on every PATCH.
- **Chatwoot inbound guard:** if `lastSyncSource === 'twenty'` AND `Date.now() - lastSyncSourceAt < 60_000` → ack 200, skip.
- **Ghost outbound write:** append `synced-from-twenty` to member `labels` on every PUT; set Redis key `echo:ghost:<memberId>` with 60s TTL.
- **Ghost inbound guard:** if labels contains `synced-from-twenty` AND Redis key `echo:ghost:<memberId>` exists → ack 200, skip.

---

## 7. Phased Build Sequence

Dependencies must be respected. Work within a phase may proceed in parallel.

```
Phase A — Bedrock (no deps)
  A1. Scaffold package at packages/twenty-apps/community/twenty-contact-sync/
       (yarn workspace, application.config.ts stub, tsconfig with `shared/*` path alias,
        receiver/package.json + tsconfig, .env.example)
  A2. Context7: resolve `twenty-sdk` library ID, fetch docs
       → lock down (a) custom-object/field declaration shape in ApplicationConfig,
         (b) FunctionConfig event types + payload structure for Person,
         (c) GraphQL client surface for upsert + query.
       → DECIDE Q1: does ApplicationConfig accept objects/fields or only applicationVariables?
       → DECIDE Q2: does ObjectRecordUpdateEvent carry previousObject?
  A3. Context7: Chatwoot v3 API + HMAC webhook signature spec
       Context7: Ghost Admin API + X-Ghost-Signature webhook spec
  A4. `yarn` at repo root → verify new workspace resolves; `yarn workspace twenty-contact-sync typecheck` passes

Phase B — Schema (depends on A)
  B1. application.config.ts: declare all 7 Person custom fields + SupportConversation
       (including `deletedAt`) + SyncIssue per D4. Generate UUID v4 for each universalIdentifier.
       If SDK requires imperative approach (Q1 answer) → write a one-time install function instead.
  B2. `yarn workspace twenty-contact-sync twenty app sync` against local Twenty instance.
       Verify via Postgres MCP: 7 new columns on `person`, `supportConversation` table, `syncIssue` table.
  B3. `generated/index.ts` is produced by `app sync` — commit it as the typed GQL client.

Phase C — Shared Engine (depends on A; parallel with B)
  C1. shared/types/sync-event.ts, chatwoot.ts, ghost.ts (zod schemas for runtime parsing)
  C2. shared/engine/resolver.ts + resolver.test.ts (4 resolution paths: source-id, email, create, duplicate)
  C3. shared/engine/conflict.ts + conflict.test.ts (identity vs state field policy)
  C4. shared/engine/idempotency.ts + echo-guard.ts + retry.ts + unit tests
  C5. shared/engine/ghost-status-map.ts + ghost-status-map.test.ts (4 mapping cases)
  C6. shared/clients/chatwoot.ts (axios) + shared/clients/ghost.ts (@tryghost/admin-api)
  C7. shared/engine/twenty-client.ts — wraps generated/index.ts; implements upsert + find helpers

Phase D — Receiver Inbound (depends on B + C)
  D1. receiver/src/server.ts (Hono) + /healthz + /admin/register-chatwoot-webhooks + /admin/register-ghost-webhooks
  D2. webhooks/chatwoot-verify.ts (HMAC middleware) + chatwoot-verify.test.ts
  D3. webhooks/chatwoot-handler.ts (contact_* + conversation_*) + chatwoot-handler.test.ts
       → handle "conversation before contact": inline getContact → contact-create path → proceed
       → handle missing email: SyncIssue {kind: missing_email}; return 200 (no retry)
  D4. webhooks/ghost-verify.ts + ghost-handler.ts + ghost-handler.test.ts
  D5. queue/queue.ts + queue/worker.ts (idempotency check top-of-job; dispatch; SyncIssue on exhaustion)
  D6. handlers/chatwoot-contact.ts — resolver + conflict + upsertPerson
  D7. handlers/chatwoot-conversation.ts — upsertSupportConversation; set deletedAt on deletion
  D8. handlers/ghost-member.ts — ghost-status-map + upsertPerson; clear Ghost fields on member.deleted

Phase E — Outbound (depends on B + C; parallel with D)
  E1. src/index.ts — pushPersonToChatwoot + pushPersonToGhost FunctionConfig handlers
  E2. Self-echo markers wired into both outbound paths (chatwoot custom attr, ghost label + Redis TTL key)
  E3. Short-circuit: if neither identity field changed between previousObject → record, return early

Phase F — Backfill (depends on D)
  F1. backfill/chatwoot-backfill.ts — paginate /api/v1/accounts/{id}/contacts;
       for each contact synthesize contact_created; fetch conversations, synthesize conversation_created.
       Store cursor in Redis: `backfill:chatwoot:cursor`
  F2. backfill/ghost-backfill.ts — paginate /ghost/api/admin/members/ (cursor or page per Q5);
       synthesize member.added events. Store cursor: `backfill:ghost:cursor`
  F3. backfill/cli.ts — argv parser (--source), cursor read/resume, final summary
       { source, scanned, enqueued, succeeded, syncIssues }; exit 0 if no issues, else 1
  F4. backfill-vs-live.test.ts — enqueue live + backfill event for same externalId; assert ordering + idempotency

Phase G — Demo Wiring + Docs (depends on D + E + F)
  G1. compose.dev.yaml — receiver + Redis; network refs use ${TWENTY_NETWORK:-twenty_default} etc.
       (run `docker network ls` to verify actual network names before writing)
  G2. .env.example (see Section 8)
  G3. README.md: install → app sync → configure secrets → register webhooks → backfill → smoke tests → uninstall
  G4. Mermaid sequence diagrams: inbound flow, outbound flow, self-echo suppression
  G5. Manual smoke tests 7.3–7.5 from tasks.md
```

---

## 8. Environment Configuration

### `.env.example` (receiver process)
```
APP_PORT=3100
REDIS_URL=redis://redis:6379
TWENTY_GRAPHQL_URL=http://twenty-server:3000/graphql
TWENTY_API_KEY=                    # from workspace Settings → API
LOG_LEVEL=info
```
Chatwoot/Ghost credentials are read from Twenty app secrets (set via app settings UI after install) — not from `.env`.

### `compose.dev.yaml` key points
- `receiver` service: node image, mounts receiver/, ports `3100:3100`
- `redis` service: `redis:7-alpine` with volume for persistence
- Both join `${TWENTY_NETWORK:-twenty_default}`, `${CHATWOOT_NETWORK:-chatwoot_default}`, `${GHOST_NETWORK:-ghost_default}`
- Receiver `depends_on` redis with healthcheck

---

## 9. Testing Strategy (70/20/10 per CLAUDE.md)

### 9.1 Unit (70%) — pure logic, no IO
| Spec / Capability | Test Files |
|-------------------|-----------|
| contact-sync-engine | `resolver.test.ts`, `conflict.test.ts`, `idempotency.test.ts`, `echo-guard.test.ts`, `retry.test.ts`, `event-id.test.ts` |
| chatwoot-contact-sync | `chatwoot-handler.test.ts`, `chatwoot-conversation.test.ts`, `chatwoot-verify.test.ts` |
| ghost-member-sync | `ghost-handler.test.ts`, `ghost-status-map.test.ts`, `ghost-verify.test.ts` |
| contact-sync-backfill | `chatwoot-backfill.test.ts`, `ghost-backfill.test.ts`, `cli.test.ts` |
| twenty-app-bootstrap | `application-config.test.ts` (schema shape correct) |

Test mocks: `ioredis-mock` for Redis, `nock` for axios, hand-rolled fakes for the GQL client.
Naming: `should [behavior] when [condition]`.

### 9.2 Integration (20%) — real Redis + mocked external APIs
- `receiver-e2e.test.ts`: Hono + real Redis (testcontainers); fire signed Chatwoot webhook → assert queued event → run worker → assert fake twenty-client mutation
- `idempotency-redelivery.test.ts`: same webhook twice within 60s → worker runs once
- `ordering.test.ts`: `conversation_created` then `conversation_resolved` for same contact → serialized
- `backfill-vs-live.test.ts`: concurrent backfill + live event for same externalId → correct final state (Twenty wins for identity)

### 9.3 Manual Smoke (10%)
Per tasks.md 7.3–7.5: create contact in each system, verify propagation to Twenty within 30s,
verify deep links, verify `newsletterStatus` round-trip.

### 9.4 Commands
```bash
# Single test file (fastest)
cd packages/twenty-apps/community/twenty-contact-sync
yarn vitest run receiver/src/__tests__/engine/resolver.test.ts

# Whole package
yarn workspace twenty-contact-sync test

# Type check
yarn workspace twenty-contact-sync typecheck

# Lint diff with main (always prefer over full lint)
npx nx lint:diff-with-main twenty-contact-sync
```

---

## 10. Key Commands

### Setup
```bash
# From packages/twenty-apps/community/
mkdir twenty-contact-sync && cd twenty-contact-sync
# Author package.json matching mailchimp-synchronizer as reference
cd ../../..    # back to monorepo root
yarn           # resolve workspace
```

### Install dependencies
```bash
cd packages/twenty-apps/community/twenty-contact-sync
yarn add twenty-sdk hono bullmq ioredis zod axios @tryghost/admin-api
yarn add -D typescript vitest @types/node ioredis-mock nock
```

### Twenty SDK
```bash
yarn twenty auth login            # authenticate to local workspace
yarn twenty app sync              # push manifest + schema; generates typed client at generated/
yarn twenty app dev               # hot-reload dev mode
yarn twenty app logs              # tail app logs
yarn twenty app uninstall         # uninstall; add --remove-schema to drop custom fields/objects
```

### Run receiver sidecar
```bash
docker compose -f compose.dev.yaml up -d    # starts receiver + Redis
curl localhost:3100/healthz                  # verify
curl -X POST localhost:3100/admin/register-chatwoot-webhooks
curl -X POST localhost:3100/admin/register-ghost-webhooks
```

### Backfill
```bash
yarn workspace twenty-contact-sync backfill --source=chatwoot
yarn workspace twenty-contact-sync backfill --source=ghost
yarn workspace twenty-contact-sync backfill --source=all
```

---

## 11. Integration Points Between Components

```
application.config.ts
  → schema consumed by shared/engine/twenty-client.ts (typed against generated/)
  → post-app-sync: generated/index.ts is the typed GQL client for the receiver worker

src/index.ts (outbound FunctionConfigs)
  → imports shared/clients/chatwoot.ts + shared/clients/ghost.ts
  → imports shared/engine/echo-guard.ts for self-echo tagging
  → does NOT go through the queue (SDK handles outbound handler retries natively)

receiver/src/queue/worker.ts
  → imports shared/engine/resolver.ts + conflict.ts + idempotency.ts + twenty-client.ts
  → imports receiver/src/handlers/* for dispatch

receiver/src/backfill/
  → imports shared/clients/chatwoot.ts + shared/clients/ghost.ts
  → synthesizes SyncEvents and pushes to same queue (reuses production code path per D6)
  → uses same ioredis for cursor persistence
```

### Critical Ordering Invariants
1. `twenty app sync` must succeed before `generated/index.ts` exists — C7 depends on B3.
2. Both relation fields on `SupportConversation ↔ Person` reference each other's `universalIdentifier` — declare together in B1.
3. Redis must be running before the BullMQ queue or worker is initialized.
4. Webhook endpoints must be Docker-network reachable before webhook registration (D1 admin endpoints handle this).

---

## 12. Risk Register

| Risk | Mitigation |
|------|------------|
| `twenty-sdk 0.2.4` lacks declarative custom-object support in `ApplicationConfig` | Confirm via Context7 in A2; fall back to imperative GQL mutations in a one-time install function (idempotent: check-before-create) |
| `ObjectRecordUpdateEvent` doesn't expose `previousObject` diff | Confirm in A2; if no diff, query Twenty for prior Person values inside the handler before applying conflict policy |
| Webhook loop (outbound write triggers inbound webhook) | `lastSyncSource=twenty` on Chatwoot; `synced-from-twenty` label + Redis TTL key on Ghost; receiver short-circuits within 60s window |
| Conversation webhook arrives before contact | Inline `chatwootClient.getContact(meta.sender.id)` → run contact-create path → proceed |
| Email-less Chatwoot contact (phone-only) | `SyncIssue { kind: missing_email }`; return 200 (no retry) |
| Duplicate Twenty People by email | `SyncIssue { kind: duplicate_person, payload: candidates }`; no auto-merge (design non-goal) |
| Redis loss | Idempotency keys 24h; backfill cursor rebuildable; upserts are idempotent on source-id + email |
| Docker network name mismatch | `compose.dev.yaml` uses `${TWENTY_NETWORK:-twenty_default}` etc. — verify with `docker network ls` at G1 |
| Ghost pagination format unknown | Confirm at F2 whether `@tryghost/admin-api` paginates by cursor or page number |

---

## 13. Definition of Done (per Phase)

- **Phase A**: `yarn` resolves the workspace; `yarn workspace twenty-contact-sync typecheck` passes (even with stubs).
- **Phase B**: `yarn twenty app sync` exits 0; Postgres MCP confirms 7 new columns on `person`, `supportConversation` table, `syncIssue` table.
- **Phase C**: All unit tests in §9.1 pass (`yarn vitest run`); `typecheck` still passes.
- **Phase D**: `receiver-e2e.test.ts` passes; manual `curl` of a signed Chatwoot webhook produces a queued job and a Twenty Person record (verified via Postgres MCP).
- **Phase E**: Editing a Person's name in the Twenty UI triggers a Chatwoot PATCH observable via `GET /api/v1/accounts/1/contacts/{id}`; the resulting `contact_updated` webhook is logged as "self-echo, skipping".
- **Phase F**: Backfill against a Chatwoot account with ≥10 contacts creates matching Twenty People and emits a summary line. Killing mid-run and restarting resumes from cursor.
- **Phase G**: All smoke tests 7.3–7.5 pass; README explains install → config → webhooks → backfill → uninstall in order.

---

## 14. Open Questions (Resolve at Impl Time via Context7)

| # | Question | Decides |
|---|----------|---------|
| Q1 | Does `twenty-sdk 0.2.4` accept custom objects + fields inside `ApplicationConfig`, or only `applicationVariables`? | Phase B: config declaration vs imperative install function |
| Q2 | Does `ObjectRecordUpdateEvent` carry `previousObject`? | Phase E: diff at event vs query prior state |
| Q3 | Is `FieldType.LINKS` or `FieldType.LINK` the correct SDK enum value for URL fields? | Phase B schema declaration |
| Q4 | Does `bullmq` v5+ support `JobsOptions.group` for per-contact ordering? | Phase D: `queue.ts` |
| Q5 | Does `@tryghost/admin-api` paginate by cursor or page number? | Phase F: cursor format |
| Q6 | Does `twenty app dev` serve HTTP trigger logic-functions on a public port, or is the sidecar always needed? | Architecture validation (sidecar assumed; confirm unconditionally needed) |

---

## 15. What This Plan Does NOT Include

- Multi-workspace support (design non-goal)
- Auto-merge of duplicate Twenty People (design non-goal — SyncIssue only)
- Real-time conversation message streaming (design non-goal — summary + deep link only)
- Bidirectional newsletter subscribe/unsubscribe from Twenty UI (design non-goal)
- CI workflow changes (tests run under existing `nx test` machinery)
- Backwards-compat shims for older `twenty-sdk` versions
