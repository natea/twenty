# Implementation Plan B — twenty-contact-sync

> Pinned source of truth: `openspec/changes/twenty-contact-sync/` (proposal, design, tasks, specs).
> Design decisions D1–D7 are authoritative. Where this plan diverges from the OpenSpec `tasks.md`
> (which assumes a standalone Bun app), the divergence is justified by the **actual** structure
> of the `twenty/` monorepo and is called out explicitly.
>
> Branch: `fabro/twenty-contact-sync` (already checked out).
> No `postmortem_latest.md` present — no prior-run lessons to incorporate.

---

## 0. Reality Check vs. tasks.md

`tasks.md` says: scaffold `apps/twenty-contact-sync/` with `bun init`, install `@twenty/app-sdk`,
embed a Hono webhook receiver in the app process.

What the repo actually looks like:

| Assumption in tasks.md      | Reality in `twenty/`                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| `apps/` directory           | Monorepo uses `packages/twenty-apps/community/` (e.g. `mailchimp-synchronizer`)          |
| Bun + npm                   | Yarn 4.9.2 + Nx; every existing community app uses `yarn` and `node ^24`                 |
| `@twenty/app-sdk`           | Published name is `twenty-sdk` (currently `0.2.4` in community apps)                     |
| App hosts an HTTP server    | SDK pattern is `FunctionConfig` handlers triggered by `ObjectRecordCreateEvent` /        |
|                             | `ObjectRecordUpdateEvent` payloads — there is no in-process HTTP receiver                |
| `manifest.ts`               | Convention is `application.config.ts` exporting `ApplicationConfig` from `twenty-sdk`    |

**Consequence:** the system has to be split into **two** components, not one.

```
packages/twenty-apps/community/twenty-contact-sync/   ← The Twenty App (yarn/twenty-sdk)
  • application.config.ts: schema (custom fields + objects) + secrets/variables
  • src/index.ts: outbound handlers (Person.updated → Chatwoot/Ghost)
  • Driven by `twenty app dev` / `twenty app sync`

packages/twenty-apps/community/twenty-contact-sync/receiver/   ← Sidecar webhook receiver
  • Long-running Node process (Hono + BullMQ + ioredis)
  • Receives Chatwoot + Ghost webhooks, enqueues SyncEvents
  • Worker calls Twenty GraphQL API via twenty-sdk's typed client
  • Backfill CLI lives here (uses the same queue + worker)
```

The two halves share `types/` and `engine/` modules via a small `tsconfig` paths reference.
The split satisfies all OpenSpec scenarios; the spec language ("the engine SHALL …") doesn't
care which process owns the code, only that the behavior is delivered.

CORE/Kai stack note: the user prefers Bun, but the monorepo it must integrate with is yarn.
Following monorepo conventions wins here — yarn is correct.

---

## 1. Project Layout (paths under `twenty/`)

```
packages/twenty-apps/community/twenty-contact-sync/
├── application.config.ts            # ApplicationConfig: name, vars, custom schema
├── package.json                     # yarn, twenty-sdk, @tryghost/admin-api, axios, hono, bullmq, ioredis, zod
├── tsconfig.json
├── README.md
├── compose.dev.yaml                 # sidecar receiver + Redis (joins existing networks)
├── .env.example
├── generated/                       # Created by `twenty app sync` — typed Twenty client
│   └── index.ts
├── src/                             # — Twenty App side (event handlers only) —
│   └── index.ts                     # exports outbound handlers as FunctionConfig
├── shared/                          # — Code reused by both sides —
│   ├── types/
│   │   ├── sync-event.ts            # SyncEvent type + deterministic ID
│   │   ├── chatwoot.ts              # ChatwootContact, ChatwootConversation, webhook payloads
│   │   └── ghost.ts                 # GhostMember, webhook payloads
│   ├── engine/
│   │   ├── resolver.ts              # identity resolution (D3)
│   │   ├── conflict.ts              # field-class policy (D2)
│   │   ├── echo-guard.ts            # self-echo suppression (D5)
│   │   ├── idempotency.ts           # Redis SETNX (D5)
│   │   ├── retry.ts                 # backoff config + SyncIssue on exhaustion
│   │   ├── ghost-status-map.ts      # subscribed/status → newsletterStatus enum
│   │   └── twenty-client.ts         # upsertPerson, upsertSupportConversation, createSyncIssue
│   ├── clients/
│   │   ├── chatwoot.ts              # axios-based REST client
│   │   └── ghost.ts                 # @tryghost/admin-api wrapper
│   └── config/
│       └── env.ts                   # zod-validated env loader
└── receiver/                        # — Sidecar service —
    ├── package.json                 # depends on shared/* via tsconfig paths
    ├── tsconfig.json
    ├── Dockerfile
    └── src/
        ├── server.ts                # Hono app: /webhooks/chatwoot, /webhooks/ghost, /healthz
        ├── webhooks/
        │   ├── chatwoot-verify.ts   # HMAC-SHA256 middleware
        │   ├── chatwoot-handler.ts  # contact_* + conversation_* → SyncEvent
        │   ├── ghost-verify.ts      # X-Ghost-Signature middleware
        │   └── ghost-handler.ts     # member.* → SyncEvent
        ├── queue/
        │   ├── queue.ts             # BullMQ queue setup
        │   └── worker.ts            # consumes events, dispatches to engine handlers
        ├── handlers/
        │   ├── chatwoot-contact.ts  # contact_created/updated → upsertPerson
        │   ├── chatwoot-conversation.ts # conversation_* → upsertSupportConversation
        │   └── ghost-member.ts      # member.added/edited/deleted → upsertPerson
        ├── backfill/
        │   ├── cli.ts               # entry: `twenty-contact-sync backfill --source=…`
        │   ├── chatwoot-backfill.ts # paginate + enqueue
        │   └── ghost-backfill.ts
        └── __tests__/               # Vitest, mirrors src/ + spec scenarios 1:1
```

Outbound flow: SDK handlers in `src/index.ts` import from `../shared/clients/*` and write
directly to Chatwoot/Ghost — they **do not** go through the queue, because the `Person.updated`
event itself is the trigger and Twenty's SDK retries failed handlers.

Inbound flow: receiver enqueues; worker pulls; worker calls `shared/engine/twenty-client.ts`
which uses the GraphQL API exposed by Twenty (the same one `twenty-sdk` generated client targets).

---

## 2. Module Interfaces

### 2.1 `shared/types/sync-event.ts`
```ts
export type SyncSource = 'chatwoot' | 'ghost';
export type SyncEvent<T = unknown> = {
  id: string;                  // sha256(source:type:externalId:payloadHash)
  source: SyncSource;
  type: string;                // 'contact_created' | 'conversation_resolved' | 'member.added' | ...
  externalId: string;          // contact.id or member.id, used as queue grouping key
  payload: T;
  receivedAt: string;          // ISO
};
export const deriveEventId = (e: Omit<SyncEvent,'id'|'receivedAt'>) => /* sha256 */;
```

### 2.2 `shared/engine/resolver.ts`
```ts
export type ResolverInput = { source: SyncSource; sourceId: string; email?: string };
export type ResolverResult =
  | { kind: 'matched'; personId: string }
  | { kind: 'created'; personId: string }
  | { kind: 'duplicate'; candidates: string[] }   // → SyncIssue
  | { kind: 'no-email' };                          // → SyncIssue (chatwoot only)
export const resolvePerson: (i: ResolverInput, twenty: TwentyClient) => Promise<ResolverResult>;
```

### 2.3 `shared/engine/conflict.ts`
```ts
export const IDENTITY_FIELDS = ['firstName','lastName','primaryEmail','companyName'] as const;
export const STATE_FIELDS    = ['newsletterStatus','membershipTier','lastSyncedAt', /* convo state */] as const;
export type ApplyDecision =
  | { kind: 'apply'; fields: Partial<Person> }
  | { kind: 'apply+pushBack'; fields: Partial<Person>; pushBack: Partial<Person> };
export const decide: (current: Person, incoming: Partial<Person>) => ApplyDecision;
```

### 2.4 `shared/engine/twenty-client.ts`
Wraps the generated `twenty-sdk` GraphQL client + a small `executeMutation` helper.
```ts
upsertPerson(resolverResult, fields): Promise<Person>
upsertSupportConversation(chatwootConversationId, fields, personId): Promise<void>
createSyncIssue(kind, payload, error?): Promise<void>
findPersonByChatwootId(id): Promise<Person|null>
findPersonByGhostId(id): Promise<Person|null>
findPeopleByEmail(email): Promise<Person[]>
```

### 2.5 `receiver/src/queue/queue.ts`
Single queue `contact-sync`. Per-contact ordering via BullMQ "groups" feature
(group id = `${source}:${externalId}`). Concurrency 10 across groups, 1 within a group.
`attempts: 5`, `backoff: { type: 'exponential', delay: 1000 }`. Removes completed jobs
older than 1h, keeps failed for debug.

### 2.6 `receiver/src/queue/worker.ts`
Single worker. Top-of-job: idempotency check (`SETNX sync:event:{id} 1 EX 86400`); if
already seen → skip. Then: dispatch to a handler keyed on `(source, type)`. Handler returns
either success or throws — BullMQ retries; on final failure, `createSyncIssue('downstream_error', …)`.

### 2.7 `application.config.ts` (Twenty App side)
```ts
import type { ApplicationConfig } from 'twenty-sdk';
const config: ApplicationConfig = {
  universalIdentifier: '<generate uuid v4 once, never change>',
  displayName: 'Contact Sync',
  description: 'Bidirectional contact sync with Chatwoot and Ghost',
  icon: 'IconUsers',
  applicationVariables: {
    CHATWOOT_BASE_URL: { universalIdentifier: '<uuid>', isSecret: false, description: '…' },
    CHATWOOT_ACCOUNT_ID: { universalIdentifier: '<uuid>', isSecret: false },
    CHATWOOT_API_TOKEN: { universalIdentifier: '<uuid>', isSecret: true },
    CHATWOOT_WEBHOOK_SECRET: { universalIdentifier: '<uuid>', isSecret: true },
    GHOST_BASE_URL: { universalIdentifier: '<uuid>', isSecret: false },
    GHOST_ADMIN_API_KEY: { universalIdentifier: '<uuid>', isSecret: true },
    GHOST_WEBHOOK_SECRET: { universalIdentifier: '<uuid>', isSecret: true },
  },
  // Custom schema lives here too — fields under existing `Person`, plus new objects
  // SupportConversation and SyncIssue. Exact shape per twenty-sdk 0.2.4 API; verify via
  // Context7 (`mcp__context7__resolve-library-id` then `query-docs`) at impl time.
};
```

### 2.8 `src/index.ts` (Twenty App side — outbound)
Two `FunctionConfig` exports, both wired to `Person` `ObjectRecordUpdateEvent`:
- `pushPersonToChatwoot`: when `chatwootContactId` is set AND identity field changed →
  `chatwootClient.updateContact(id, { name, email })` with `lastSyncSource=twenty` custom attribute.
- `pushPersonToGhost`: when `ghostMemberId` is set AND identity field changed →
  `ghostClient.updateMember(id, { name, email })` with the `synced-from-twenty` label.
Both short-circuit if neither identity field changed (compare `previousObject` vs `record`).

This satisfies design D7 ("subscribe to Person.updated") natively — no polling fallback
needed because `ObjectRecordUpdateEvent` is the SDK's first-class primitive.

---

## 3. Dependency Order (build sequence)

```
Phase A — bedrock (no deps)
  A1. Create package skeleton at packages/twenty-apps/community/twenty-contact-sync/
       (yarn workspace, application.config.ts stub, tsconfig, .env.example)
  A2. Use Context7 to fetch twenty-sdk 0.2.4 docs — lock down:
       (a) custom-object/field declaration shape in ApplicationConfig (or imperative API?)
       (b) FunctionConfig event types available on Person
       (c) GraphQL client surface for upsert + query
  A3. Use Context7 to fetch Chatwoot v3 API + webhook signature spec
       and Ghost Admin API + X-Ghost-Signature spec
  A4. Run `yarn` at repo root to install + verify the new workspace is picked up

Phase B — schema (depends on A)
  B1. application.config.ts: declare all 7 Person custom fields + SupportConversation
       + SyncIssue per design D4 (uuid v4 for every universalIdentifier)
  B2. Run `yarn workspace twenty-contact-sync twenty app sync` against a local Twenty
       instance to verify schema lands. Inspect via the Postgres MCP server (from CLAUDE.md).

Phase C — shared engine (depends on A; can run parallel with B)
  C1. shared/types/* — SyncEvent, Chatwoot, Ghost types (zod schemas for runtime parsing)
  C2. shared/engine/resolver.ts (D3) + unit tests
  C3. shared/engine/conflict.ts (D2) + unit tests
  C4. shared/engine/idempotency.ts + retry.ts + echo-guard.ts (D5) + unit tests
  C5. shared/engine/ghost-status-map.ts + unit tests
  C6. shared/clients/chatwoot.ts (axios) + shared/clients/ghost.ts (admin-api wrapper)
  C7. shared/engine/twenty-client.ts — wraps generated/index.ts produced by `twenty app sync`

Phase D — receiver inbound (depends on B + C)
  D1. receiver/src/server.ts (Hono) + healthz
  D2. webhooks/chatwoot-verify.ts + chatwoot-handler.ts
  D3. webhooks/ghost-verify.ts + ghost-handler.ts
  D4. queue/queue.ts + queue/worker.ts
  D5. handlers/chatwoot-contact.ts (uses resolver + conflict + twenty-client)
  D6. handlers/chatwoot-conversation.ts
  D7. handlers/ghost-member.ts (uses ghost-status-map)

Phase E — outbound (depends on B + C; parallel with D)
  E1. src/index.ts — pushPersonToChatwoot + pushPersonToGhost FunctionConfigs
  E2. Self-echo markers wired into both outbound paths

Phase F — backfill (depends on D)
  F1. backfill/chatwoot-backfill.ts — paginate `/api/v1/accounts/{id}/contacts`,
       synthesize contact_created + conversation_created events, enqueue
  F2. backfill/ghost-backfill.ts — paginate `/ghost/api/admin/members/`
  F3. backfill/cli.ts — argv parser, cursor read/write, summary output, exit code
  F4. Resumability: cursor stored in Redis (`backfill:chatwoot:cursor`, `backfill:ghost:cursor`)

Phase G — demo + docs (depends on D + E + F)
  G1. compose.dev.yaml — receiver + Redis joined to existing twenty/chatwoot/ghost networks
  G2. .env.example
  G3. README.md (install, configure, register webhooks, backfill, uninstall)
  G4. Mermaid sequence diagrams (inbound, outbound, loop suppression) in README
  G5. Manual smoke tests per tasks 7.3–7.5
```

---

## 4. Configuration & Environment

### 4.1 App secrets (live in Twenty workspace, not env vars)
Declared in `application.config.ts` under `applicationVariables` (Section 2.7).
Set via Twenty UI's app settings page after install. The receiver process reads them
via `twenty app dev` injection at runtime.

### 4.2 Receiver-only env (`.env.example`)
```
APP_PORT=3100
REDIS_URL=redis://redis:6379
TWENTY_GRAPHQL_URL=http://twenty-server:3000/graphql
TWENTY_API_KEY=                       # Twenty API key for the GraphQL client
LOG_LEVEL=info
```
Chatwoot/Ghost creds are read from the Twenty app secrets, not from `.env`.

### 4.3 `compose.dev.yaml`
Starts the receiver + a Redis instance, joins the existing `twenty/`, `chatwoot/`, `ghost/`
docker networks (verify network names by `docker network ls`). The Twenty App side runs
inside the Twenty workspace — not in compose.

---

## 5. Testing Strategy

**70/20/10 per CLAUDE.md.** Vitest in `__tests__/` directories (matches twenty-apps existing style).

### 5.1 Unit (70%) — pure logic, no IO
For every spec scenario in `openspec/changes/twenty-contact-sync/specs/`, write a named test:

| Spec file                     | Test target                                       |
| ----------------------------- | ------------------------------------------------- |
| `contact-sync-engine`         | `resolver.test.ts`, `conflict.test.ts`, `idempotency.test.ts`, `echo-guard.test.ts`, `retry.test.ts` |
| `chatwoot-contact-sync`       | `chatwoot-handler.test.ts`, `chatwoot-conversation.test.ts`, `chatwoot-verify.test.ts` |
| `ghost-member-sync`           | `ghost-handler.test.ts`, `ghost-status-map.test.ts`, `ghost-verify.test.ts` |
| `contact-sync-backfill`       | `chatwoot-backfill.test.ts`, `ghost-backfill.test.ts`, `cli.test.ts` (cursor + summary) |
| `twenty-app-bootstrap`        | `application-config.test.ts` (schema declared correctly) |

Test naming: `should [behavior] when [condition]` (CLAUDE.md). Mocks: in-memory Redis
(`ioredis-mock`), `nock` for axios, hand-rolled fakes for the GraphQL client.

### 5.2 Integration (20%) — receiver against real Redis + mocked external APIs
- `receiver-e2e.test.ts`: spin up Hono app + real Redis (testcontainers); fire a signed
  Chatwoot webhook; assert the queue contains the right event; run worker; assert the
  fake `twenty-client` saw the right mutation call.
- `idempotency-redelivery.test.ts`: fire same webhook twice within 60s; assert worker runs once.
- `ordering.test.ts`: fire `conversation_created` then `conversation_resolved` for the same
  contact; assert serialized processing order.
- `backfill-vs-live.test.ts`: enqueue both a backfill `contact_created` and a live
  `contact_updated` for the same external id; assert per-contact ordering preserved
  and final state matches "Twenty wins for identity" rule (covers backfill spec scenario).

### 5.3 Manual smoke (10%) — wired-up local stack
Tasks 7.3–7.5: create contact in each system, watch it propagate within 30s, verify deep
links, verify newsletter status round-trip. Uses the URLs already in `tasks.md`.

### 5.4 Commands
```bash
# Single test file (preferred — fast)
cd packages/twenty-apps/community/twenty-contact-sync && yarn vitest run shared/engine/resolver.test.ts

# Whole package
yarn workspace twenty-contact-sync test

# Type check
yarn workspace twenty-contact-sync typecheck

# Lint diff with main (per CLAUDE.md)
npx nx lint:diff-with-main twenty-contact-sync
```

---

## 6. Deployment Approach

### 6.1 Local demo
1. `cd packages/twenty-apps/community/twenty-contact-sync && yarn`
2. `yarn twenty auth login` against local Twenty
3. `yarn twenty app sync` — provisions custom fields + objects in workspace, generates
   typed client at `generated/`
4. Open Twenty app settings UI, fill in Chatwoot + Ghost creds (the configurable variables
   declared in `application.config.ts`)
5. `docker compose -f compose.dev.yaml up -d` — starts receiver + Redis
6. `curl -X POST localhost:3100/admin/register-chatwoot-webhooks` and same for ghost
   (small admin endpoints in receiver that read app secrets and call source-system APIs)
7. `yarn workspace twenty-contact-sync backfill --source=all` for the one-time reconciliation
8. Smoke tests per Section 5.3

### 6.2 Rollback
- Stop the receiver compose service → no inbound processing
- `yarn twenty app uninstall` → removes outbound handlers; secrets are wiped
- Optionally `yarn twenty app uninstall --remove-schema` to drop custom fields/objects
  (data is lost — not the default per spec)
- Webhooks left registered at Chatwoot/Ghost are deleted by the uninstall hook (it calls
  the same DELETE endpoints the register flow created)

### 6.3 Production note (out of scope but design-aware)
For non-demo: receiver becomes a real service (k8s deployment + managed Redis), Twenty App
side remains in-workspace. Both halves share an image built from the same package; the
entrypoint switches based on `RUN_MODE=app|receiver|backfill`.

---

## 7. Risk Register (carried from design.md, sharpened)

| Risk                                          | Plan B mitigation                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| `twenty-sdk 0.2.4` lacks declarative custom-object support in `ApplicationConfig` | Confirm via Context7 in A2; fall back to imperative GraphQL mutations in an install-only function (idempotent — checks before create) |
| `ObjectRecordUpdateEvent` doesn't expose previous-vs-current diff | Same Context7 check in A2; if no diff payload, store `lastSyncedAt` on Person and short-circuit handlers when only state fields changed |
| Webhook loop                                   | `lastSyncSource=twenty` on Chatwoot custom attr; `synced-from-twenty` label on Ghost; receiver short-circuits if marker timestamp <60s old |
| Conversation arrives before contact            | Handler does an inline `chatwootClient.getContact(meta.sender.id)`, runs the contact-create path, then proceeds |
| Email-less Chatwoot contact                    | `SyncIssue { kind: missing_email }`; receiver returns 200 (do not retry) |
| Duplicate Twenty People by email               | `SyncIssue { kind: duplicate_person, payload: candidates }`; no auto-merge |
| Redis loss                                     | Idempotency keys are 24h; backfill cursor is rebuildable; on cold start the only damage is potential duplicate processing within the 24h gap, which is absorbed by Twenty-side upserts being idempotent (source ID + email lookup is stable) |
| Network names in compose                       | Receiver compose snippet reads `${TWENTY_NETWORK:-twenty_default}` etc. so it works whether networks were created by docker compose or by hand |

---

## 8. Definition of Done (per phase)

- **Phase A**: `yarn` resolves the new workspace; `yarn workspace twenty-contact-sync typecheck` passes.
- **Phase B**: `yarn twenty app sync` exits 0; Postgres MCP query confirms 7 new columns on `person` + 2 new tables.
- **Phase C**: Every test in §5.1 passes locally (`yarn vitest run`).
- **Phase D**: `receiver-e2e.test.ts` passes; manual `curl` of a signed webhook produces a queued job and a Twenty record (verify via Postgres MCP).
- **Phase E**: Editing a Person's name in the Twenty UI triggers a Chatwoot PATCH (observable via Chatwoot API GET) — and the resulting `contact_updated` webhook is short-circuited (receiver logs "self-echo, skipping").
- **Phase F**: Backfill against a Chatwoot account with ≥10 contacts produces matching Twenty People and a summary line; killing it mid-run and restarting resumes from the cursor.
- **Phase G**: All smoke tests in tasks 7.3–7.5 pass; README explains install→config→register→backfill→uninstall in that order.

---

## 9. Open Questions for Impl Time

These are deferred until the relevant phase begins; answered via Context7 / SDK source / actual API responses.

1. **(A2)** Does `twenty-sdk 0.2.4` accept custom objects + fields inside `ApplicationConfig`, or only the secrets/variables block? If only the latter, schema goes in an imperative install function (Phase B becomes a script, not config).
2. **(A2)** Does `ObjectRecordUpdateEvent` carry both `record` and `previousObject`? If not, conflict policy needs to query Twenty for the prior values before deciding.
3. **(D3)** Soft-delete vs hard-delete for `SupportConversation` when a Chatwoot conversation is deleted. Default per design: soft-delete via `deletedAt` field — add to D4 schema in Phase B.
4. **(F3)** Does `@tryghost/admin-api` paginate by cursor or page number? Affects cursor format.

---

## 10. What This Plan Does NOT Do

- No multi-workspace support (design non-goal).
- No auto-merge of duplicate Twenty People (design non-goal — `SyncIssue` only).
- No real-time conversation message streaming — only summary + deep link (design non-goal).
- No backwards-compat shims for older `twenty-sdk` versions.
- No CI workflow changes (the package's tests run under the existing repo `nx test` machinery).
