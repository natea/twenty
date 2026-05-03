# Implementation Plan A — twenty-contact-sync

**Source of truth:** `openspec/changes/twenty-contact-sync/`
**Feature branch:** `fabro/twenty-contact-sync`
**App root:** `packages/twenty-apps/community/twenty-contact-sync/`

---

## 1. Toolchain

| Tool | Version / Notes |
|------|----------------|
| **Language** | TypeScript 5.x (strict mode) |
| **Package manager** | `yarn` v4 (mandatory — the twenty monorepo uses Yarn 4 Berry, not bun/npm) |
| **Runtime** | Node ≥ 24.5.0 (same constraint as other twenty-apps) |
| **SDK** | `twenty-sdk` 0.9.0 + `twenty-client-sdk` 0.9.0 (workspace packages) |
| **Test runner** | `vitest` v3 (consistent with hello-world example) |
| **Linter** | `oxlint` (consistent with hello-world example) |
| **HTTP receiver** | `hono` — lightweight, edge-compatible, easy middleware |
| **Queue** | `bullmq` + `ioredis` |
| **Validation** | `zod` |
| **Ghost client** | `@tryghost/admin-api` |
| **Chatwoot client** | Direct `fetch` / `axios` — no official SDK |

> **Note on BullMQ in a Twenty app:** Twenty logic functions run inside Twenty's serverless-style runtime; they cannot host a persistent BullMQ worker directly. For the demo, the queue worker runs as a **separate Bun/Node process** (`src/worker/index.ts`) started alongside the app via Docker Compose. The logic functions registered with Twenty handle HTTP triggers (webhook receiver), and they enqueue work onto the BullMQ queue. The long-lived worker process consumes from that queue.

---

## 2. Dependency Build Order

```
[1] Project scaffold + package.json + tsconfig
        ↓
[2] twenty-app-bootstrap — schema declarations (manifest, objects, fields)
        ↓
[3] contact-sync-engine — core identity resolver, queue, worker skeleton, idempotency
        ↓
[4] chatwoot-contact-sync — inbound webhook handlers + outbound client  ┐
[5] ghost-member-sync     — inbound webhook handlers + outbound client  ┘ (parallel)
        ↓
[6] contact-sync-backfill — CLI that reuses engine + both clients
        ↓
[7] Local demo wiring (Docker Compose, .env.example, smoke tests)
        ↓
[8] Docs & handoff
```

Capabilities 4 and 5 share no internal dependencies and can be developed in parallel once the engine core (capability 3) is complete.

---

## 3. File Map

### 3.1 App Root

```
packages/twenty-apps/community/twenty-contact-sync/
├── package.json
├── tsconfig.json
├── .oxlintrc.json
├── vitest.config.ts
├── .env.example
└── src/
    ├── application-config.ts          # defineApplication(...)
    ├── objects/
    │   ├── support-conversation.object.ts   # capability: twenty-app-bootstrap
    │   └── sync-issue.object.ts             # capability: twenty-app-bootstrap
    ├── fields/                              # capability: twenty-app-bootstrap
    │   ├── chatwoot-contact-id.field.ts
    │   ├── chatwoot-profile-url.field.ts
    │   ├── ghost-member-id.field.ts
    │   ├── ghost-profile-url.field.ts
    │   ├── newsletter-status.field.ts       # SELECT enum
    │   ├── membership-tier.field.ts
    │   ├── last-synced-at.field.ts
    │   ├── support-conversations-on-person.field.ts  # ONE_TO_MANY relation
    │   └── person-on-support-conversation.field.ts   # MANY_TO_ONE relation
    ├── logic-functions/
    │   ├── post-install.logic-function.ts   # definePostInstallLogicFunction
    │   ├── pre-install.logic-function.ts    # definePreInstallLogicFunction
    │   ├── webhook-chatwoot.logic-function.ts  # POST /webhooks/chatwoot
    │   ├── webhook-ghost.logic-function.ts     # POST /webhooks/ghost
    │   └── on-person-updated.logic-function.ts # databaseEventTrigger: person.updated
    ├── engine/                              # capability: contact-sync-engine
    │   ├── sync-event.type.ts
    │   ├── event-id.ts                      # deterministic ID derivation
    │   ├── identity-resolver.ts
    │   ├── conflict-policy.ts
    │   ├── self-echo-guard.ts
    │   ├── twenty-client.ts                 # wrapper: upsertPerson, upsertSupportConversation, createSyncIssue
    │   ├── queue.ts                         # BullMQ queue definition
    │   └── worker/
    │       ├── index.ts                     # worker entry point (separate process)
    │       └── processor.ts                 # job processor
    ├── clients/
    │   ├── chatwoot.client.ts               # getContact, updateContact, listContacts, listConversations
    │   └── ghost.client.ts                  # getMember, updateMember, listMembers
    ├── webhooks/
    │   ├── chatwoot/
    │   │   ├── verify-signature.ts          # HMAC verification middleware
    │   │   ├── contact-event.mapper.ts      # contact_created / contact_updated → SyncEvent
    │   │   └── conversation-event.mapper.ts # conversation_* → SyncEvent
    │   └── ghost/
    │       ├── verify-signature.ts          # X-Ghost-Signature verification
    │       └── member-event.mapper.ts       # member.added / member.edited / member.deleted → SyncEvent
    ├── outbound/
    │   ├── chatwoot-push.ts                 # PATCH Chatwoot contact on Person.updated
    │   └── ghost-push.ts                   # PUT Ghost member on Person.updated
    ├── backfill/
    │   ├── cli.ts                           # entry: twenty-contact-sync backfill
    │   ├── chatwoot-backfill.ts
    │   └── ghost-backfill.ts
    └── __tests__/
        ├── engine/
        │   ├── identity-resolver.test.ts
        │   ├── conflict-policy.test.ts
        │   ├── self-echo-guard.test.ts
        │   ├── event-id.test.ts
        │   └── idempotency.test.ts
        ├── chatwoot/
        │   ├── signature-verify.test.ts
        │   ├── contact-event.mapper.test.ts
        │   └── conversation-event.mapper.test.ts
        ├── ghost/
        │   ├── signature-verify.test.ts
        │   ├── member-event.mapper.test.ts
        │   └── newsletter-status-mapping.test.ts
        └── backfill/
            └── backfill-idempotency.test.ts
```

### 3.2 Spec → Test → File Mapping

| Spec | Key scenarios → test files |
|------|---------------------------|
| `twenty-app-bootstrap/spec.md` | Fresh install, re-install, credential config, webhook registration | `post-install.logic-function.ts` (integration smoke) |
| `contact-sync-engine/spec.md` | Identity resolution (4 paths), idempotency, retry/backoff, conflict policy, self-echo, ordering | `__tests__/engine/*.test.ts` |
| `chatwoot-contact-sync/spec.md` | contact_created, contact_updated (state-only), missing email, conversation CRUD, outbound name/email, HMAC 401 | `__tests__/chatwoot/*.test.ts` |
| `ghost-member-sync/spec.md` | member.added, member.edited, member.deleted, status enum mapping (4 paths), outbound identity, X-Ghost-Signature 401 | `__tests__/ghost/*.test.ts` |
| `contact-sync-backfill/spec.md` | Chatwoot paging, Ghost paging, cursor resumability, concurrent live+backfill ordering | `__tests__/backfill/backfill-idempotency.test.ts` |

---

## 4. Key SDK Patterns

### Declaring custom fields on Person

```typescript
// src/fields/chatwoot-contact-id.field.ts
import { defineField, FieldType, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk';

export default defineField({
  universalIdentifier: '<uuid-v4>',
  objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.TEXT,
  name: 'chatwootContactId',
  label: 'Chatwoot Contact ID',
  description: 'Linked Chatwoot contact record',
  icon: 'IconMessage',
});
```

### Declaring a custom object (SupportConversation)

```typescript
// src/objects/support-conversation.object.ts
import { defineObject, FieldType } from 'twenty-sdk';

export const SUPPORT_CONVERSATION_UNIVERSAL_IDENTIFIER = '<uuid-v4>';
export const CHATWOOT_CONVERSATION_ID_FIELD_UID = '<uuid-v4>';

export default defineObject({
  universalIdentifier: SUPPORT_CONVERSATION_UNIVERSAL_IDENTIFIER,
  nameSingular: 'supportConversation',
  namePlural: 'supportConversations',
  labelSingular: 'Support Conversation',
  labelPlural: 'Support Conversations',
  icon: 'IconHeadset',
  labelIdentifierFieldMetadataUniversalIdentifier: CHATWOOT_CONVERSATION_ID_FIELD_UID,
  fields: [
    { universalIdentifier: CHATWOOT_CONVERSATION_ID_FIELD_UID, type: FieldType.TEXT, name: 'chatwootConversationId', label: 'Chatwoot Conversation ID', icon: 'IconHash' },
    { universalIdentifier: '<uuid>', type: FieldType.TEXT,      name: 'subject',               label: 'Subject',      icon: 'IconLetterCase' },
    { universalIdentifier: '<uuid>', type: FieldType.SELECT,    name: 'status',                label: 'Status',       icon: 'IconStatusChange',
      options: [
        { value: 'open',     label: 'Open',     color: 'green',  position: 0 },
        { value: 'resolved', label: 'Resolved', color: 'sky',    position: 1 },
        { value: 'pending',  label: 'Pending',  color: 'yellow', position: 2 },
        { value: 'snoozed',  label: 'Snoozed',  color: 'gray',   position: 3 },
      ],
    },
    { universalIdentifier: '<uuid>', type: FieldType.TEXT,      name: 'inboxName',            label: 'Inbox',          icon: 'IconInbox' },
    { universalIdentifier: '<uuid>', type: FieldType.DATE_TIME, name: 'lastMessageAt',        label: 'Last Message',   icon: 'IconClock' },
    { universalIdentifier: '<uuid>', type: FieldType.LINKS,     name: 'chatwootUrl',          label: 'Chatwoot Link',  icon: 'IconLink' },
  ],
});
```

### Relation: SupportConversation MANY_TO_ONE → Person

Two paired field files (mirrors postcard example):

```typescript
// src/fields/person-on-support-conversation.field.ts — MANY_TO_ONE on SupportConversation
export default defineField({
  universalIdentifier: PERSON_ON_CONV_UID,
  objectUniversalIdentifier: SUPPORT_CONVERSATION_UNIVERSAL_IDENTIFIER,
  type: FieldType.RELATION,
  name: 'person',
  label: 'Person',
  icon: 'IconUser',
  relationTargetObjectMetadataUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier: CONVS_ON_PERSON_UID,
  universalSettings: { relationType: RelationType.MANY_TO_ONE, onDelete: OnDeleteAction.SET_NULL, joinColumnName: 'personId' },
});

// src/fields/support-conversations-on-person.field.ts — ONE_TO_MANY on Person
export default defineField({
  universalIdentifier: CONVS_ON_PERSON_UID,
  objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  type: FieldType.RELATION,
  name: 'supportConversations',
  label: 'Support Conversations',
  icon: 'IconHeadset',
  relationTargetObjectMetadataUniversalIdentifier: SUPPORT_CONVERSATION_UNIVERSAL_IDENTIFIER,
  relationTargetFieldMetadataUniversalIdentifier: PERSON_ON_CONV_UID,
  universalSettings: { relationType: RelationType.ONE_TO_MANY },
});
```

### Webhook receiver (HTTP trigger logic function)

```typescript
// src/logic-functions/webhook-chatwoot.logic-function.ts
export default defineLogicFunction({
  universalIdentifier: '<uuid>',
  name: 'webhook-chatwoot',
  handler: async (req) => {
    // 1. verify HMAC signature — 401 if invalid
    // 2. normalize payload → SyncEvent
    // 3. enqueue onto BullMQ
    return { status: 200 };
  },
  httpRouteTriggerSettings: {
    path: '/webhooks/chatwoot',
    httpMethod: HTTPMethod.POST,
    isAuthRequired: false,
  },
});
```

### Outbound sync (database event trigger)

```typescript
// src/logic-functions/on-person-updated.logic-function.ts
export default defineLogicFunction({
  universalIdentifier: '<uuid>',
  name: 'on-person-updated',
  handler: async (event) => {
    // if chatwootContactId set → enqueue chatwoot outbound event
    // if ghostMemberId set → enqueue ghost outbound event
  },
  databaseEventTriggerSettings: {
    eventName: 'person.updated',
    updatedFields: ['name', 'emails'],
  },
});
```

---

## 5. Exact Commands

### Initial setup

```bash
# From twenty repo root — create the app package
cd packages/twenty-apps/community
mkdir twenty-contact-sync && cd twenty-contact-sync
yarn init -y
# then manually author package.json to match hello-world template
```

### Install dependencies

```bash
# From packages/twenty-apps/community/twenty-contact-sync/
yarn add twenty-sdk twenty-client-sdk hono bullmq ioredis zod @tryghost/admin-api
yarn add -D typescript vitest oxlint @types/node
```

### Type-check

```bash
npx tsc --noEmit
```

### Lint

```bash
yarn lint          # oxlint -c .oxlintrc.json .
yarn lint:fix      # oxlint --fix -c .oxlintrc.json .
```

### Test

```bash
yarn test          # vitest run
yarn test:watch    # vitest
```

### Twenty SDK commands

```bash
yarn twenty auth login          # authenticate to local Twenty workspace
yarn twenty app sync            # push manifest + schema to workspace
yarn twenty app dev             # dev mode with hot-reload
yarn twenty app logs            # tail app logs
yarn twenty app uninstall       # uninstall from workspace
```

### Backfill

```bash
node dist/backfill/cli.js --source=chatwoot
node dist/backfill/cli.js --source=ghost
node dist/backfill/cli.js --source=all
```

### Worker (separate long-lived process)

```bash
node dist/engine/worker/index.js
```

---

## 6. Integration Points Between Capabilities

```
twenty-app-bootstrap
  → defines objects/fields consumed by engine/twenty-client.ts
  → post-install registers webhook URLs in Chatwoot + Ghost

contact-sync-engine
  → identity-resolver.ts calls twenty-client.ts (lookupPersonBySourceId, lookupPersonByEmail, createPerson)
  → queue.ts is shared by webhook logic-functions AND backfill CLI
  → worker/processor.ts calls chatwoot-push.ts and ghost-push.ts for outbound

chatwoot-contact-sync
  → webhook-chatwoot logic-function enqueues onto engine queue
  → on-person-updated logic-function calls outbound/chatwoot-push.ts

ghost-member-sync
  → webhook-ghost logic-function enqueues onto engine queue
  → on-person-updated logic-function calls outbound/ghost-push.ts

contact-sync-backfill
  → imports chatwoot.client.ts and ghost.client.ts
  → synthesizes SyncEvents and pushes onto the same engine queue
  → uses same Redis (ioredis) for cursor persistence
```

### Critical ordering invariants

1. `SupportConversation` object must be declared (schema) before the engine tries to upsert into it.
2. Both relation fields (`person-on-support-conversation` and `support-conversations-on-person`) must be declared together — they reference each other's `universalIdentifier`.
3. The webhook endpoints must be publicly reachable before webhook registration (use ngrok or Docker networking; document in `.env.example`).
4. Redis must be running before starting the BullMQ worker or the webhook receiver.

---

## 7. Environment Variables (.env.example)

```
# Twenty
TWENTY_API_KEY=<from workspace settings>
TWENTY_API_URL=http://localhost:3000

# Chatwoot
CHATWOOT_BASE_URL=http://localhost:18000
CHATWOOT_ACCOUNT_ID=1
CHATWOOT_API_TOKEN=<from chatwoot settings>
CHATWOOT_WEBHOOK_SECRET=<random 32-char hex>

# Ghost
GHOST_ADMIN_URL=http://localhost:2368
GHOST_ADMIN_API_KEY=<id:secret from Ghost Admin API settings>
GHOST_WEBHOOK_SECRET=<random 32-char hex>

# Redis
REDIS_URL=redis://localhost:6379

# App networking (used when registering webhooks)
APP_PUBLIC_URL=http://host.docker.internal:3456
APP_PORT=3456
```

---

## 8. Ghost Newsletter Status Mapping Table

| Ghost `subscribed` | Ghost `status` | Twenty `newsletterStatus` | `membershipTier` |
|--------------------|---------------|--------------------------|-----------------|
| `true` | `free` | `subscribed` | `free` |
| `true` | `paid` | `paid` | `paid` |
| `true` | `comped` | `complimentary` | `comped` |
| `false` | any | `unsubscribed` | (unchanged) |
| — | `paid` | `paid` | `paid` |

Implemented in `webhooks/ghost/member-event.mapper.ts` as a pure mapping function covered by unit tests.

---

## 9. Self-Echo Suppression Design

- **Chatwoot outbound write:** add custom attribute `lastSyncSource=twenty` + `lastSyncSourceAt=<ISO timestamp>` to every PATCH.
- **Chatwoot inbound guard:** if `lastSyncSource === 'twenty'` AND `Date.now() - lastSyncSourceAt < 60_000`, acknowledge and skip.
- **Ghost outbound write:** include `synced-from-twenty` in the member's `labels` array on every PUT.
- **Ghost inbound guard:** if `labels` contains `synced-from-twenty` AND event arrived within 60s of last known outbound write (tracked in Redis key `echo:ghost:<memberId>`), acknowledge and skip.

---

## 10. Open Questions (Decide During Impl)

| # | Question | Decision point |
|---|----------|---------------|
| Q1 | Does `twenty-sdk` 0.9.0 support `databaseEventTriggerSettings.updatedFields` filtering? Check at impl time. | `on-person-updated.logic-function.ts` |
| Q2 | Is `FieldType.LINKS` the right type for `chatwootProfileUrl`/`ghostProfileUrl`? (Design says `LINK`; SDK enum has `LINKS`.) | Schema declarations |
| Q3 | Hard-delete vs soft-delete `SupportConversation` on Chatwoot conversation deletion — use `deletedAt: DATE_TIME` (soft) per design comment. | `conversation-event.mapper.ts` |
| Q4 | BullMQ job grouping API for per-contact ordering — verify `JobsOptions.group` is available in `bullmq` v5+. | `queue.ts` |
| Q5 | App hosting: does `twenty app dev` serve HTTP trigger logic-functions on a public port, or does the worker need to be registered separately? Check SDK CLI docs. | `docker-compose.dev.yaml` |
