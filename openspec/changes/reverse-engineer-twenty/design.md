## Context

Twenty CRM is a production-grade open-source CRM (AGPL-3.0) built as an Nx 22 monorepo with 19 packages. It is in active development (version 0.2.1 at time of inspection). This design document captures the technical architecture as observed in the source code, covering the backend module system, data model, frontend architecture, API surface, authentication, and infrastructure — for the purpose of producing accurate per-feature specifications.

The key architectural challenge Twenty solves is **metadata-driven multi-tenancy**: each workspace gets its own PostgreSQL schema, and all CRM object definitions (what objects exist, what fields they have) are defined dynamically via a metadata layer and materialized into real database columns at runtime.

For visual summaries, see `openspec/changes/reverse-engineer-twenty/architecture-diagrams.md`.

---

## Goals / Non-Goals

**Goals:**
- Document the monorepo package structure and inter-package dependencies
- Document backend module organization, domain layer, and engine layer
- Document the metadata-driven data model (objects, fields, views)
- Document GraphQL schema generation (code-first, metadata-driven)
- Document frontend component architecture and state management
- Document the authentication and session flow
- Document the database migration system (instance + workspace commands)
- Document deployment infrastructure (Docker, CI/CD, environment variables)

**Non-Goals:**
- Proposing architectural changes
- Documenting deprecated packages (`twenty-cli`, `twenty-companion`)
- Documenting the Next.js website (`twenty-website`, `twenty-website-new`) in depth
- Performance benchmarking or capacity planning

---

## Decisions

### Decision 1: Metadata-Driven Object System (not code-gen)

**Choice**: CRM objects (standard and custom) are defined in `objectMetadata` and `fieldMetadata` tables in PostgreSQL. A background service reads this metadata and generates the TypeORM schema + GraphQL resolvers at workspace boot time.

**Why**: This allows workspace admins to create custom objects and fields without any code changes or deployments. The metadata layer (`packages/twenty-server/src/engine/metadata-modules/`) drives:
- PostgreSQL table creation in workspace schemas
- GraphQL type generation (both queries and mutations)
- REST/OpenAPI schema generation
- Frontend field rendering

**Alternative considered**: Code generation (generate TypeScript at build time). Rejected because it prevents runtime customization.

**Key files**:
- `src/engine/metadata-modules/object-metadata/object-metadata.entity.ts`
- `src/engine/metadata-modules/field-metadata/field-metadata.entity.ts`
- `src/engine/workspace-manager/` — handles schema sync from metadata to PG

---

### Decision 2: Dual GraphQL API (Core + Metadata)

**Choice**: Two separate GraphQL endpoints:
1. `/graphql` — Core API for workspace data (CRM records, queries, mutations, subscriptions)
2. `/metadata` — Metadata API for schema management (create/update/delete object and field definitions)

**Why**: Separating metadata management from data operations keeps the APIs focused and allows different auth scopes. The metadata API is used by the settings UI; the core API is used by the CRM views.

**OpenAPI**: Both APIs also expose OpenAPI/Swagger schemas at `/open-api/core` and `/open-api/metadata`.

---

### Decision 3: Per-Workspace PostgreSQL Schemas

**Choice**: Each workspace gets a dedicated PostgreSQL schema (e.g. `workspace_abc123`). The `core` schema holds system data (users, workspaces, billing, auth tokens).

**Why**: Full data isolation between tenants. No cross-workspace data leakage. Enables per-workspace schema evolution without affecting other workspaces.

**Trade-off**: PostgreSQL schema count grows with workspace count. Migrations must iterate over all schemas (workspace commands).

---

### Decision 4: BullMQ for Background Jobs

**Choice**: BullMQ (Redis-backed) with 18 named queues for background processing.

**Queues include**: messaging sync, calendar sync, workflow execution, email sending, contact creation, record CRUD operations, file processing, analytics, code interpretation.

**Key directory**: `src/engine/core-modules/message-queue/`

---

### Decision 5: SSE-Based GraphQL Subscriptions

**Choice**: GraphQL subscriptions delivered via Server-Sent Events (SSE), not WebSocket.

**Why**: Simpler infrastructure (no WebSocket upgrades, works through HTTP/2, no need for sticky sessions with most load balancers). Redis pub/sub is used to broadcast events to SSE connections.

**Key files**: `src/engine/subscriptions/`

---

### Decision 6: Jotai for Frontend State Management

**Choice**: Jotai atoms for global state, Apollo Client for server cache.

**Pattern**:
- Jotai atoms for UI state (selected records, open panels, keyboard navigation)
- Atom families (`atomFamily`) for per-record and per-view state
- Apollo reactive variables bridge Apollo cache and Jotai atoms where needed

**Key directories**: `packages/twenty-front/src/modules/` — each feature module has its own atoms

---

### Decision 7: Linaria for Styling

**Choice**: Linaria CSS-in-JS (zero-runtime, build-time extraction).

**Why**: Zero runtime overhead vs. styled-components; type-safe styled components API; CSS custom properties for theming. Theme tokens (colors, spacing, typography) are defined as CSS variables and switched via root-level class names (`theme-light` / `theme-dark`).

---

### Decision 8: Instance + Workspace Commands for Migrations

**Choice**: Two migration command types:
1. **Instance commands** (`@RegisteredInstanceCommand`) — run once per instance. `fast` type: DDL-only; `slow` type: includes `runDataMigration` step.
2. **Workspace commands** (`@RegisteredWorkspaceCommand`) — iterate over all active/suspended workspaces, run per-workspace logic.

**Why**: Distinguishing DDL changes (fast, safe to run during hot upgrades) from data backfills (slow, must run during maintenance window or gradually).

**Key directory**: `src/database/commands/` (instance commands), `src/modules/*/commands/` (workspace commands)

---

## Package Structure (Detailed)

```
packages/
├── twenty-server/       NestJS backend (port 3000)
│   src/
│   ├── app.module.ts    Root module
│   ├── main.ts          Bootstrap (port 3000)
│   ├── engine/
│   │   ├── api/
│   │   │   ├── graphql/   Core + Metadata GraphQL modules
│   │   │   ├── rest/      REST controllers (core + metadata)
│   │   │   └── mcp/       MCP (Model Context Protocol) API
│   │   ├── core-modules/  ~50 feature modules (auth, billing, email, ...)
│   │   ├── metadata-modules/  Object/field/view/permission metadata
│   │   ├── twenty-orm/    Custom ORM layer wrapping TypeORM
│   │   ├── workspace-manager/  Schema sync, workspace creation/deletion
│   │   ├── subscriptions/ SSE real-time event streaming
│   │   └── dataloaders/   DataLoader (GraphQL N+1 mitigation)
│   └── modules/
│       ├── person/        Contact (Person) workspace module
│       ├── company/       Company workspace module
│       ├── opportunity/   Deal/Opportunity workspace module
│       ├── task/          Task workspace module
│       ├── note/          Note workspace module
│       ├── workflow/      Workflow engine
│       ├── messaging/     Email/calendar messaging integration
│       ├── calendar/      Google/Microsoft calendar sync
│       └── workspace-member/  Workspace member management
│
├── twenty-front/        React SPA (port 3001)
│   src/
│   ├── pages/           Top-level pages (auth, object-record, settings, ...)
│   ├── modules/
│   │   ├── object-record/  Record views (table, kanban, calendar, detail)
│   │   ├── views/          View definitions, filters, sorts
│   │   ├── settings/       All settings pages
│   │   ├── workflow/       Workflow builder UI
│   │   ├── auth/           Auth pages (sign in, sign up, workspace select)
│   │   ├── object-metadata/ Object + field metadata store
│   │   └── command-menu/   Cmd+K command palette
│   ├── generated/       GraphQL-generated TypeScript types
│   └── generated-metadata/ Metadata GraphQL types
│
├── twenty-ui/           Design system (Storybook)
│   src/
│   ├── components/      Reusable UI components
│   ├── theme/           Design tokens, colors, typography
│   └── icons/           Icon set (Tabler-based)
│
├── twenty-shared/       Cross-package types + utilities
│   src/types/           FieldMetadataType, CoreObjectNameSingular, ...
│   src/utils/           isDefined, isNonEmptyString, isNonEmptyArray
│
├── twenty-emails/       React Email templates
│   emails/              All transactional email templates
│
├── twenty-zapier/       Zapier integration app
│   src/triggers/        Record-level triggers
│   src/creates/         Record creation actions
│
└── twenty-e2e-testing/  Playwright E2E tests
    src/tests/           Test suites by feature
    src/lib/             Page object models
```

---

## Data Model (Core Entities)

### Core Schema (system, cross-workspace)

| Entity | Purpose |
|---|---|
| `User` | Individual user (email, name, avatar) |
| `Workspace` | Tenant workspace (name, logo, subdomain) |
| `UserWorkspace` | Many-to-many join (user ↔ workspace with role) |
| `AppToken` | Short-lived tokens (login, refresh, transient) |
| `ApiKey` | Workspace API keys |
| `FeatureFlag` | Per-workspace feature toggles |
| `BillingSubscription` | Stripe subscription data |
| `WorkspaceSSOIdentityProvider` | SAML/OIDC SSO config per workspace |

### Metadata Schema (per-workspace metadata, in `core` schema)

| Entity | Purpose |
|---|---|
| `ObjectMetadataEntity` | CRM object type definition (name, label, icon, isCustom) |
| `FieldMetadataEntity` | Field definition (type, name, label, options, defaultValue) |
| `IndexMetadataEntity` | Database index definitions for workspace objects |
| `ViewEntity` | Saved view (filter + sort + field visibility) per object |
| `ViewFieldEntity` | Field visibility/position in a view |
| `ViewFilterEntity` | Filter condition in a view |
| `ViewSortEntity` | Sort condition in a view |
| `ObjectPermissionEntity` | Role-level CRUD permissions on objects |
| `FieldPermissionEntity` | Role-level read/write permissions on fields |

### Workspace Schema (CRM data, per-workspace PG schema)

Standard objects defined via `CoreObjectNameSingular` enum (31 types):

| Object | Key Fields |
|---|---|
| `Person` | name (FULL_NAME), emails (EMAILS), phones (PHONES), city (TEXT), jobTitle (TEXT), avatarUrl (TEXT) |
| `Company` | name (TEXT), domainName (LINKS), employees (NUMBER), annualRecurringRevenue (CURRENCY), address (ADDRESS) |
| `Opportunity` | name (TEXT), amount (CURRENCY), closeDate (DATE), stage (SELECT), probability (NUMBER) |
| `Task` | title (TEXT), body (RICH_TEXT), dueAt (DATE_TIME), status (SELECT), assignee (RELATION) |
| `Note` | title (TEXT), body (RICH_TEXT) |
| `Workflow` | name (TEXT), statuses (MULTI_SELECT), trigger (RAW_JSON), steps (RAW_JSON) |
| `WorkflowVersion` | name (TEXT), trigger (RAW_JSON), steps (RAW_JSON), status (SELECT) |
| `WorkflowRun` | name (TEXT), status (SELECT), context (RAW_JSON), output (RAW_JSON) |
| `WorkspaceMember` | name (FULL_NAME), avatarUrl (TEXT), userEmail (EMAILS), locale (TEXT) |
| `ConnectedAccount` | provider (TEXT), accessToken (TEXT), refreshToken (TEXT), scopes (ARRAY) |
| `MessageThread` | subject (TEXT) |
| `Message` | subject (TEXT), text (TEXT), receivedAt (DATE_TIME), direction (SELECT) |
| `CalendarEvent` | title (TEXT), startsAt (DATE_TIME), endsAt (DATE_TIME), isFullDay (BOOLEAN) |
| `Attachment` | name (TEXT), fullPath (TEXT), type (SELECT) |
| `Note` | title (TEXT), body (RICH_TEXT) |
| `View` | name (TEXT), type (SELECT: TABLE/KANBAN/CALENDAR), objectMetadataId (UUID) |
| `Favorite` | position (POSITION), relation to target object |
| `TimelineActivity` | name (TEXT), properties (RAW_JSON), linkedObjectMetadataId (UUID) |

---

## Authentication Flow

```
1. User visits /auth/sign-in
2. Frontend sends signInWithPassword (or OAuth redirect) mutation
3. Server validates credentials → issues loginToken (short-lived JWT)
4. Frontend exchanges loginToken for accessToken + refreshToken
5. accessToken (JWT, ~20min expiry) stored in memory + sent as Bearer
6. refreshToken (opaque, stored in HttpOnly cookie) used to rotate access tokens
7. All authenticated requests include Authorization: Bearer <accessToken>
8. On workspace switch: new workspace-scoped accessToken issued
9. API keys: static tokens that bypass JWT flow, scope to workspace
```

**SSO flow** (SAML/OIDC): User redirected to IdP → callback to `/auth/sso/callback` → server validates assertion → issues tokens same as password flow.

---

## GraphQL Schema Generation

1. Server boots → loads all `ObjectMetadataEntity` records for a workspace
2. For each object: generates TypeORM entity class (columns = fields), registers in workspace schema
3. GraphQL schema generated: CRUD operations (find, findOne, create, update, delete, upsert, search), aggregate queries, field-level types from FieldMetadataType
4. Schema cached in Redis; invalidated on metadata change
5. DataLoaders prevent N+1 for relations

---

## Frontend Component Architecture

```
App
└── Router (react-router-dom v7)
    ├── /auth/*          AuthLayout → Sign in / Sign up pages
    ├── /object/*        ObjectRecordLayout → Table / Kanban / Calendar / Detail views
    ├── /settings/*      SettingsLayout → 60+ settings pages
    ├── /workflows/*     WorkflowLayout → Workflow builder canvas
    └── /onboarding/*    Onboarding flow

State:
- Apollo InMemoryCache → server data (records, metadata)
- Jotai atoms → UI state (selection, open panels, navigation)
- Context7-style command palette (Cmd+K) with 100+ commands
```

**View system**: Each object has multiple saved views. A view stores: object type, layout type (TABLE/KANBAN/CALENDAR), visible fields, active filters, active sorts. Views are stored in the metadata schema and loaded by the frontend on navigation.

---

## Migration System

### Instance Commands (DDL-first)

```bash
npx nx run twenty-server:database:migrate:generate --name <name> --type fast|slow
```

Generated file location: `src/database/commands/upgrade-version/`

- `fast` commands: DDL only (ALTER TABLE, CREATE INDEX, etc.)
- `slow` commands: include a `runDataMigration()` step for backfills
- Both require `up()` and `down()` implementations
- Discovered via `@RegisteredInstanceCommand` decorator

### Workspace Commands

```bash
npx nx run twenty-server:database:migrate:prod
```

- Iterate over all `active` + `suspended` workspaces
- Apply per-workspace schema changes
- Use TwentyORM within workspace context
- Discovered via `@RegisteredWorkspaceCommand` decorator

---

## Risks / Trade-offs

- **Schema proliferation**: With many workspaces, the number of PG schemas grows linearly. PostgreSQL handles this well but monitoring schema count is important.
  → Mitigation: Workspace deletion triggers schema cleanup. Soft-deleted workspaces retain schemas for a grace period.

- **Metadata cache staleness**: Workspace GraphQL schema is cached in Redis. If cache eviction happens mid-request, schema resolution may fail temporarily.
  → Mitigation: Cache TTL + version-stamped invalidation on metadata changes.

- **Custom code execution risk**: Workflow CODE actions and LOGIC_FUNCTION actions execute user-provided JavaScript in a Lambda (AWS) or E2B sandbox.
  → Mitigation: `LOGIC_FUNCTION_LAMBDA_*` config required; sandbox isolation. `OUTBOUND_HTTP_SAFE_MODE_ENABLED=true` by default blocks private IPs.

- **BullMQ queue depth**: 18 queues with no documented rate limits in source. Under high load, queue workers may lag behind, especially for messaging sync.
  → Mitigation: Queue-specific concurrency and retry settings per queue config.

- **i18n coverage**: 32 languages supported but translation completeness varies. Community-contributed via Crowdin.
  → Mitigation: English is always complete; other languages fall back to English strings.
