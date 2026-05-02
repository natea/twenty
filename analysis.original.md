# Twenty CRM — Comprehensive Architecture Analysis

> Reverse-engineered from source code on 2026-04-16. Version: 0.2.1. License: AGPL-3.0.

---

## Table of Contents

1. [High-Level Architecture Overview](#1-high-level-architecture-overview)
2. [Package Structure & Dependency Graph](#2-package-structure--dependency-graph)
3. [Backend Architecture](#3-backend-architecture)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Database Schema Summary](#5-database-schema-summary)
6. [Feature Catalog](#6-feature-catalog)
7. [Key Technical Decisions & Patterns](#7-key-technical-decisions--patterns)
8. [API Surface](#8-api-surface)
9. [DevOps & Infrastructure](#9-devops--infrastructure)
10. [Entry Points & How to Run](#10-entry-points--how-to-run)

---

## 1. High-Level Architecture Overview

Twenty is a **multi-tenant open-source CRM** built as an Nx monorepo. Its architecture follows a clean separation between:

- A **NestJS backend** (`twenty-server`) that exposes both GraphQL (primary) and REST APIs, runs background workers via BullMQ, and manages a multi-tenant PostgreSQL database.
- A **React frontend** (`twenty-front`) that uses Apollo Client for GraphQL, Jotai for global state, and communicates with the backend via GraphQL Subscriptions (SSE-based) for real-time updates.
- A **shared type layer** (`twenty-shared`) that exports TypeScript types, Zod schemas, and enums consumed by both ends.
- An **app extension platform** (`twenty-sdk`, `twenty-apps`, `twenty-client-sdk`) that allows third-party developers to build and publish apps for the Twenty marketplace.

```
Browser (React + Apollo)
        │  GraphQL / REST / SSE
        ▼
  NestJS Server (port 3000)
  ├── Core GraphQL API  (/graphql)
  ├── Metadata GraphQL API  (/metadata)
  ├── REST API  (/rest/*)
  ├── OpenAPI schema  (/open-api/core, /open-api/metadata)
  ├── MCP API  (/mcp)
  ├── File serving  (/files/*)
  └── Health check  (/healthz)
        │
  ┌─────┴──────┐
  │            │
PostgreSQL   Redis
(core schema +  (cache, pub/sub,
 workspace     BullMQ queues,
 schemas)      SSE sessions)
        │
   ClickHouse (analytics, optional)
```

**Multi-tenancy model**: Each workspace gets its own PostgreSQL schema (e.g. `workspace_abc123`). The `core` schema holds cross-workspace system data (users, workspaces, billing, auth). All workspace-level objects are defined via a metadata layer and materialized as actual PostgreSQL tables/columns.

---

## 2. Package Structure & Dependency Graph

### Packages (19 total)

| Package | Type | Purpose |
|---|---|---|
| `twenty-server` | Backend | NestJS API + background workers |
| `twenty-front` | Frontend | Main React SPA |
| `twenty-ui` | Library | Shared UI component library (design system) |
| `twenty-shared` | Library | Types, enums, Zod schemas shared across all packages |
| `twenty-emails` | Library | React Email templates (transactional emails) |
| `twenty-sdk` | Tool | CLI + SDK for building and publishing Twenty apps |
| `twenty-client-sdk` | Library | TypeScript client for the Twenty API (used by apps) |
| `twenty-apps` | Library | Example/standard app implementations |
| `twenty-zapier` | Integration | Zapier integration (triggers + creates) |
| `twenty-e2e-testing` | Testing | Playwright E2E tests with page-object model |
| `twenty-website` | Website | Next.js documentation/marketing site |
| `twenty-website-new` | Website | Next.js (new docs site iteration) |
| `twenty-docs` | Tool | Documentation generation scripts |
| `twenty-utils` | Tool | Dev environment setup scripts |
| `twenty-front-component-renderer` | Service | Standalone renderer for custom React components |
| `twenty-oxlint-rules` | Tool | Custom oxlint rules for the monorepo |
| `twenty-cli` | Tool | **Deprecated** — replaced by `twenty-sdk` |
| `create-twenty-app` | Tool | `npx create-twenty-app` scaffolding |
| `twenty-companion` | POC | Desktop app (Recall.ai integration, PoC/not production) |

### Dependency Graph (simplified)

```
twenty-front ──────────────────────────────► twenty-shared
twenty-front ──────────────────────────────► twenty-ui
twenty-server ─────────────────────────────► twenty-shared
twenty-server ─────────────────────────────► twenty-emails
twenty-sdk ────────────────────────────────► twenty-client-sdk
twenty-apps ───────────────────────────────► twenty-client-sdk
twenty-zapier ─────────────────────────────► (standalone Zapier app)
twenty-e2e-testing ─────────────────────── ► (dev dep only: Playwright)
twenty-front-component-renderer ───────────► twenty-ui, twenty-shared
```

**Root-level shared dev dependencies** (all packages): TypeScript 5.9.2, Nx 22.5.4, Jest 29 / Vitest 4, ESLint (via oxlint), Prettier, Storybook 10.

---

## 3. Backend Architecture

### 3.1 Module Organization (`packages/twenty-server/src/`)

```
src/
├── app.module.ts              # Root NestJS module
├── main.ts                    # Bootstrap entry point (port 3000)
├── instrument.ts              # Sentry initialization
├── engine/
│   ├── api/
│   │   ├── graphql/           # Core + Metadata GraphQL API modules
│   │   ├── rest/              # REST API (core + metadata controllers)
│   │   └── mcp/               # Model Context Protocol API
│   ├── core-modules/          # ~50 feature modules (auth, billing, workspace, ...)
│   ├── metadata-modules/      # Metadata schema modules (objects, fields, views, roles, AI)
│   ├── twenty-orm/            # Custom ORM layer on top of TypeORM
│   ├── workspace-manager/     # Workspace schema migration & management
│   ├── subscriptions/         # SSE-based real-time event streaming
│   └── dataloaders/           # DataLoader instances for GraphQL N+1 optimization
├── modules/                   # Domain modules (CRM objects: person, company, ...)
│   ├── person/
│   ├── company/
│   ├── opportunity/
│   ├── task/
│   ├── note/
│   ├── attachment/
│   ├── workflow/
│   ├── messaging/
│   ├── calendar/
│   ├── dashboard/
│   ├── timeline/
│   ├── workspace-member/
│   ├── connected-account/
│   └── blocklist/
├── database/
│   ├── typeorm/core/          # TypeORM DataSource config + migrations (core schema)
│   ├── clickHouse/            # ClickHouse client for analytics
│   └── commands/              # Upgrade instance/workspace commands
└── queue-worker/              # BullMQ worker entry point (separate process)
```

### 3.2 Core Engine Modules

| Module | Responsibility |
|---|---|
| `AuthModule` | Sign-in/up, JWT tokens, OAuth (Google, Microsoft), SSO (OIDC, SAML), 2FA (TOTP), password reset |
| `BillingModule` | Stripe integration, subscriptions, entitlements, usage metering, credit rollover |
| `WorkspaceModule` | Workspace CRUD, activation status, invitation handling |
| `UserModule` | User profile, workspace membership |
| `FeatureFlagModule` | Per-workspace feature toggling |
| `FileStorageModule` | File upload/download (local disk or S3) |
| `MessageQueueModule` | BullMQ queue registration and worker management |
| `SearchModule` | Full-text search across all workspace objects using PostgreSQL `tsvector` |
| `AuditModule` | Analytics/event tracking (workspace, object, pageview events) |
| `AdminPanelModule` | Admin panel (health status, queue management, config, impersonation) |
| `OpenApiModule` | OpenAPI schema generation for core + metadata REST APIs |
| `SSOModule` | SAML/OIDC identity provider configuration |
| `TwentyConfigModule` | Config management — reads from env OR database (hot-reloads every 30s from DB) |
| `TelemetryModule` | OpenTelemetry + Sentry error tracking |
| `MetricsModule` | Prometheus / OpenTelemetry / Console metrics |
| `ClickHouseModule` | ClickHouse analytics integration |
| `ImpersonationModule` | Admin impersonation of workspace users |
| `LogicFunctionModule` | Serverless function execution (Local, AWS Lambda, or Disabled) |
| `CodeInterpreterModule` | Code interpreter (Local, E2B sandbox, or Disabled) |
| `WebSearchModule` | Web search via Exa API |
| `CaptchaModule` | Google reCAPTCHA v3 or Cloudflare Turnstile |
| `GeoMapModule` | Geo-coding / address autocomplete (Google Maps) |
| `PostgresCredentialsModule` | Read-only Postgres credentials per workspace (analytics access) |
| `DashboardModule` | Dashboard chart data, tools for AI agents |
| `EventLogsModule` | Security/audit event log (SSO, access events) |
| `PageLayoutModule` | Configurable page layouts (record pages, dashboards, standalone pages) |
| `TrashCleanupModule` | Background job to permanently delete soft-deleted records |
| `ChannelSyncModule` | Email + calendar channel sync orchestration |

### 3.3 Metadata Modules

The metadata system is the heart of Twenty's customizability:

| Module | Entity / Purpose |
|---|---|
| `ObjectMetadataModule` | Objects (standard + custom), their fields, indexes |
| `FieldMetadataModule` | Field definitions (type, options, settings) per object |
| `ViewModule` | Saved views per object |
| `ViewFieldModule` | Field configurations within a view |
| `ViewFilterModule` | Saved filters per view |
| `ViewSortModule` | Saved sorts per view |
| `ViewGroupModule` | Kanban grouping per view |
| `IndexMetadataModule` | Database indexes on fields |
| `RoleModule` | Roles for RBAC permissions |
| `ObjectPermissionModule` | Per-role, per-object permission (CRUD flags) |
| `FieldPermissionModule` | Per-role, per-field visibility/edit restrictions |
| `RowLevelPermissionModule` | Row-level permission predicates (RLS) |
| `PageLayoutModule` (metadata) | Page layout configurations, tabs, widgets |
| `WebhookModule` | Outbound webhook configurations |
| `NavigationMenuItemModule` | Custom sidebar navigation items |
| `CommandMenuItemModule` | Command menu entries |
| `AiAgentModule` | AI Agent definitions (prompt, model, skills) |
| `SkillModule` | Reusable skills (tool definitions) for AI agents |
| `LogicFunctionModule` (metadata) | Logic function code/config per workspace |

### 3.4 Standard CRM Workspace Objects (Entities)

These are the built-in "standard" workspace objects (tables in each workspace schema):

| Object | Key Fields | Key Relations |
|---|---|---|
| **Person** | name (FullName), emails, phones, jobTitle, city, linkedinLink, xLink, avatarFile | company, pointOfContactForOpportunities, tasks, notes, messages, calendarEvents |
| **Company** | name, domainName (Links), employees, annualRecurringRevenue (Currency), address, idealCustomerProfile | people, accountOwner (WorkspaceMember), opportunities, tasks, notes |
| **Opportunity** | name, amount (Currency), closeDate, stage, position | company, pointOfContact (Person), owner (WorkspaceMember), tasks, notes |
| **Task** | (standard polymorphic) | taskTargets (any object) |
| **Note** | (rich text body) | noteTargets (polymorphic) |
| **Attachment** | (file reference) | belongs to any object |
| **WorkspaceMember** | name, avatarUrl, locale, colorScheme | user (auth entity), companies, opportunities |
| **Message** | subject, body, receivedAt, direction | messageThread, messageParticipants, messageChannelAssociations |
| **MessageThread** | (groups messages) | messages, subscribers |
| **MessageChannel** | type (email), handle, visibility, syncStatus | connectedAccount, messageChannelMessageAssociations |
| **MessageFolder** | name, type, path | messages |
| **MessageParticipant** | displayName, handle, role | message, person, workspaceMember |
| **CalendarEvent** | title, startsAt, endsAt, isFullDay, visibility | calendarEventParticipants, calendarChannelEventAssociations |
| **CalendarChannel** | handle, syncStatus, visibility | connectedAccount, calendarChannelEventAssociations |
| **ConnectedAccount** | provider, handle, accessToken, refreshToken, syncStatus | workspaceMember, messageChannels, calendarChannels |
| **Blocklist** | handle | workspaceMember |
| **Timeline Activity** | name, properties (JSON), happenedAt | belongs to any CRM object |
| **Workflow** | name, statuses, lastPublishedVersionId | versions, runs, automatedTriggers |
| **WorkflowVersion** | name, trigger, steps (JSON array), status | workflow, runs |
| **WorkflowRun** | status, startedAt, endedAt, context (JSON), output (JSON) | workflowVersion |
| **WorkflowAutomatedTrigger** | type, settings (JSON) | workflow |
| **Dashboard** | title, pageLayoutId | timelineActivities, attachments |

### 3.5 Field Metadata Types

All 25 supported field types:

```
ACTOR | ADDRESS | ARRAY | BOOLEAN | CURRENCY | DATE | DATE_TIME |
EMAILS | FILES | FULL_NAME | LINKS | MORPH_RELATION | MULTI_SELECT |
NUMBER | NUMERIC | PHONES | POSITION | RATING | RAW_JSON | RELATION |
RICH_TEXT | SELECT | TEXT | TS_VECTOR | UUID
```

### 3.6 Background Job Queues (BullMQ)

18 named queues, each processed by the worker process:

| Queue | Purpose |
|---|---|
| `messaging-queue` | Email sync (import, clean, participant matching) |
| `calendar-queue` | Calendar event sync |
| `workflow-queue` | Workflow step execution |
| `trigger-queue` | Workflow trigger evaluation |
| `delayed-jobs-queue` | Delay actions in workflows |
| `cron-queue` | Scheduled/cron-based workflow triggers |
| `webhook-queue` | Outbound webhook delivery |
| `contact-creation-queue` | Auto-create Person/Company from messages |
| `email-queue` | Transactional email sending |
| `entity-events-to-db-queue` | Persist workspace events to ClickHouse |
| `task-assigned-queue` | Task assignment notifications |
| `billing-queue` | Stripe webhook processing |
| `workspace-queue` | Workspace lifecycle (cleanup, deletion) |
| `delete-cascade-queue` | Cascading soft-delete + hard-delete |
| `logic-function-queue` | Serverless logic function execution |
| `ai-queue` | AI agent task execution |
| `ai-stream-queue` | AI streaming response handling |

### 3.7 Workflow System

**Triggers** (how workflows start):
- `DATABASE_EVENT` — fires when a CRM record is created/updated/deleted
- `MANUAL` — user-triggered from UI; can target: global, single record, or bulk records
- `CRON` — scheduled (days/hours/minutes/custom cron pattern)
- `WEBHOOK` — HTTP GET or POST from external system, optionally authenticated via API key

**Action Steps** (what workflows do):
```
CODE            — Execute inline TypeScript via Logic Function runner
LOGIC_FUNCTION  — Execute a workspace-registered logic function
SEND_EMAIL      — Send email via connected account or SMTP
DRAFT_EMAIL     — Draft an email for user review
CREATE_RECORD   — Create a CRM record
UPDATE_RECORD   — Update a CRM record
DELETE_RECORD   — Delete a CRM record
UPSERT_RECORD   — Create or update a CRM record
FIND_RECORDS    — Query CRM records (filter + sort)
FORM            — Collect user input via a form
FILTER          — Conditionally stop the workflow
IF_ELSE         — Branch the workflow
HTTP_REQUEST    — Make an outbound HTTP call (safe mode protects against internal IPs)
AI_AGENT        — Invoke an AI agent
ITERATOR        — Loop over a list and execute nested steps for each item
DELAY           — Wait for a specified duration
EMPTY           — No-op placeholder step
```

**Workflow versioning**: Every workflow has versioned snapshots (`WorkflowVersion`). Only one version can be `ACTIVE` at a time; others are `DRAFT`, `DEACTIVATED`, or `ARCHIVED`.

### 3.8 Authentication & Authorization

**Authentication methods**:
- Password-based (email + bcrypt password)
- Google OAuth (sign-in + API scope for Gmail/Calendar)
- Microsoft OAuth (sign-in + API scope for Outlook/Calendar)
- SAML SSO (enterprise, `@license Enterprise`)
- OIDC SSO (enterprise, `@license Enterprise`)
- API Key (for programmatic access)

**Token types**:
- `access_token` (30 min default) — JWT for authenticated API calls
- `refresh_token` (60 days) — opaque token for rotating access tokens; 1-min reuse grace period
- `login_token` (15 min) — short-lived token exchanged after successful auth for the access+refresh pair
- `file_token` (1 day) — signed token for file download URLs
- `invitation_token` (30 days) — workspace invitation links
- `workspace_agnostic_token` (30 min) — cross-workspace token
- `transient_token` (5 min) — very short-lived for sensitive flows

**Authorization**:
- **RBAC**: Roles with flags (`canUpdateAllSettings`, `canAccessAllTools`, `canReadAllObjectRecords`, `canUpdateAllObjectRecords`, `canSoftDeleteAllObjectRecords`, `canDestroyAllObjectRecords`)
- **Object-level permissions**: per-role, per-object overrides for CRUD
- **Field-level permissions**: per-role, per-field read/write restrictions
- **Row-Level Security (RLS)**: predicate-based filtering so roles can only see rows matching conditions
- **Permission flags**: feature-gated capabilities (settings sections, specific tools)
- Guards: `JwtAuthGuard`, `WorkspaceAuthGuard`, `CustomPermissionGuard`, `SettingsPermissionGuard`, `FeatureFlagGuard`, `AdminPanelGuard`, `ImpersonatePermissionGuard`, etc.

**Two-Factor Authentication**: TOTP (Time-based One-Time Password) via authenticator apps.

### 3.9 TwentyORM

A custom ORM layer built on top of TypeORM that supports dynamic workspace schemas:
- `BaseWorkspaceEntity` — base class for all workspace entities (id, createdAt, updatedAt, deletedAt)
- `TwentyORM.getRepository(Entity, workspaceId)` — returns a TypeORM repository pointing at the correct workspace schema
- Entities are registered via TypeScript decorators mirroring TypeORM but with workspace-aware scaffolding
- Migrations are handled by the metadata-driven `WorkspaceMigrationBuilder` + `WorkspaceMigrationRunner`

### 3.10 Real-Time (SSE + GraphQL Subscriptions)

- The frontend opens a **Server-Sent Events (SSE)** connection per session
- When workspace records change, the server broadcasts events via Redis pub/sub
- The `WorkspaceEventBroadcaster` service routes events to active SSE streams
- The frontend's `SSEProvider` listens and invalidates Apollo cache selectively
- GraphQL subscriptions also exist for live query updates (workspace events, metadata updates)

---

## 4. Frontend Architecture

### 4.1 Tech Stack

| Concern | Technology |
|---|---|
| Framework | React 18 (functional components, hooks only) |
| Routing | React Router v6 (lazy-loaded routes) |
| State management | Jotai (atoms + selectors + atom families) |
| Data fetching | Apollo Client v4 (GraphQL + normalized cache) |
| Styling | Linaria (zero-runtime CSS-in-JS, styled-components API) |
| Build | Vite 7 + SWC |
| Internationalization | Lingui (PO files, 32 languages) |
| Form handling | React Hook Form + Zod |
| Icons | Tabler Icons |
| Rich text | BlockNote + TipTap |

### 4.2 Application Entry Points

```
/welcome              → SignInUp page (email/password, Google, Microsoft, SSO)
/verify               → Verify login token (after OAuth redirect)
/verify-email         → Verify email address
/invite/:hash         → Workspace invitation acceptance
/reset-password/:token → Password reset
/create/workspace     → Workspace creation (onboarding)
/create/profile       → Profile setup (onboarding)
/sync/emails          → Email sync setup (onboarding)
/invite-team          → Invite team members (onboarding)
/plan-required        → Billing plan selection
/objects/:namePlural  → Record index (list/table/kanban/calendar view)
/object/:name/:id     → Record detail (show page with page layout)
/page/:pageLayoutId   → Standalone page layout (dashboards, etc.)
/settings/*           → Settings (many sub-routes — see SettingsPath enum)
/authorize            → OAuth app authorization
```

### 4.3 Frontend Module Organization

```
src/modules/
├── accounts/            # Connected accounts display
├── activities/          # Activity feed
├── ai/                  # AI agent chat, context
├── analytics/           # Frontend analytics events
├── apollo/              # Apollo client setup, optimistic effects
├── app/                 # App shell, router, providers, hotkeys
├── auth/                # Auth state, sign-in/up forms, token handling
├── billing/             # Billing UI, plan selection
├── command-menu/        # Command palette (Cmd+K)
├── command-menu-item/   # Configurable command items
├── companies/           # Company-specific UI helpers
├── context-store/       # Selected records context (for bulk actions)
├── dashboards/          # Dashboard components + hooks
├── geo-map/             # Map display + address autocomplete
├── localization/        # Date/number formatting, timezone
├── marketplace/         # App marketplace browsing + install
├── navigation/          # Sidebar navigation drawer
├── object-metadata/     # Object metadata fetching + caching
├── object-record/       # Core record system (table, board, calendar, filters, sorts...)
│   ├── record-board/       # Kanban board
│   ├── record-calendar/    # Calendar view
│   ├── record-field/       # Field renderers + editors
│   ├── record-filter/      # Filter logic + UI
│   ├── record-group/       # Grouping (Kanban columns)
│   ├── record-index/       # Record list page
│   ├── record-show/        # Record detail page
│   ├── record-sort/        # Sort logic + UI
│   ├── record-table/       # Table view (virtualized)
│   └── spreadsheet-import/ # CSV/spreadsheet import wizard
├── onboarding/          # Onboarding flow
├── page-layout/         # Page layout system (tabs, widgets, drag-drop)
│   └── widgets/            # Widget types: fields, calendar, email-thread, notes, tasks, timeline, graph, ...
├── people/              # People-specific helpers
├── settings/            # All settings pages
│   ├── ai/                 # AI agents, skills, models
│   ├── billing/            # Billing & usage
│   ├── data-model/         # Object + field schema editing
│   ├── roles/              # Role-based permissions editor
│   ├── security/           # SSO, 2FA, event logs
│   ├── members/            # Workspace members management
│   └── developers/         # API keys, webhooks, GraphQL/REST playground
├── side-panel/          # Global side panel overlay
├── sse-db-event/        # SSE client, real-time cache invalidation
├── ui/                  # Generic UI components (layout, forms, navigation, theme)
├── users/               # User profile management
├── views/               # View management (filter/sort chips, view picker)
├── workflow/            # Workflow builder + runner UI
│   ├── workflow-diagram/   # Visual node-based workflow editor
│   ├── workflow-steps/     # Step configuration panels
│   └── workflow-trigger/   # Trigger configuration
└── workspace/           # Workspace settings + info
```

### 4.4 State Management (Jotai Patterns)

- **Global atoms**: `currentUserState`, `currentWorkspaceState`, `tokenPairState`, `currentWorkspaceMembersState`
- **Component-scoped atoms** (using `atomFamily`): record filters, sorts, views, table selection, inline cell editing
- **Derived selectors**: computed from atoms (e.g. `objectPermissionsFamilySelector`)
- **Effect components**: side-effect-only React components (e.g. `ClientConfigProviderEffect`, `SSEClientEffect`) rather than `useEffect` inside business components

### 4.5 Data Fetching (Apollo)

- Dual Apollo clients: one for Core API (`/graphql`), one for Metadata API (`/metadata`)
- Query results are cached with normalized IDs
- Optimistic updates applied on mutations
- SSE events trigger targeted cache invalidations (not full refetches)
- `@graphql-codegen` generates typed hooks from the schema

### 4.6 Page Layout System

The page layout system allows customizable record pages and dashboards:

- **Page Layout Types**: `RECORD_INDEX`, `RECORD_PAGE`, `DASHBOARD`, `STANDALONE_PAGE`
- **Widgets** available: `fields`, `calendar`, `email-thread`, `emails`, `field-rich-text`, `files`, `front-component`, `graph`, `iframe`, `notes`, `record-table`, `standalone-rich-text`, `tasks`, `timeline`, `workflow`
- Layouts are stored in the `pageLayout` + `pageLayoutTab` + `pageLayoutWidget` metadata entities
- Drag-and-drop editing mode for rearranging widgets
- Responsive breakpoints tracked per component state

---

## 5. Database Schema Summary

### Two-Database-Schema Architecture

**`core` schema** (system-level, shared across all workspaces):

| Table | Purpose |
|---|---|
| `workspace` | Tenant/workspace records (name, logo, domain, billing, roles) |
| `user` | Global user accounts |
| `userWorkspace` | Membership linking users to workspaces (roles, invitation state) |
| `featureFlag` | Per-workspace feature flags |
| `apiKey` | API key credentials |
| `appToken` | App OAuth tokens |
| `billingCustomer` | Stripe customer records |
| `billingSubscription` | Active Stripe subscriptions |
| `billingSubscriptionItem` | Subscription line items |
| `billingProduct` / `billingPrice` | Stripe product/price catalog |
| `billingMeter` | Usage meter records |
| `billingEntitlement` | Feature entitlements per workspace |
| `workspaceSSOIdentityProvider` | SAML/OIDC IdP config per workspace |
| `file` | File metadata (references to local/S3 storage) |
| `keyValuePair` | Generic key-value store (config variables, etc.) |
| `postgresCredentials` | Read-only Postgres credential records |
| `approvedAccessDomain` | Email domain allowlist for workspace access |
| `emailingDomain` | Custom sending domain config |
| `publicDomain` | Public custom domain config |
| `application` | Installed third-party apps |
| `applicationRegistration` | Registered OAuth app clients |

**`metadata` tables** (also in `core` schema, workspace-scoped by `workspaceId`):

| Table | Purpose |
|---|---|
| `objectMetadata` | Object definitions (standard + custom) |
| `fieldMetadata` | Field definitions per object |
| `indexMetadata` / `indexFieldMetadata` | Index definitions |
| `view` | Saved views |
| `viewField` | Field config per view |
| `viewFilter` / `viewFilterGroup` | Filter config per view |
| `viewSort` | Sort config per view |
| `viewGroup` | Grouping config per view |
| `role` | RBAC roles |
| `roleTarget` | Role assignments (user to role) |
| `objectPermission` | Per-role object CRUD permissions |
| `fieldPermission` | Per-role field permissions |
| `permissionFlag` | Feature permission flags per role |
| `rowLevelPermissionPredicateGroup` / `rowLevelPermissionPredicate` | RLS conditions |
| `webhook` | Outbound webhook configs |
| `pageLayout` / `pageLayoutTab` / `pageLayoutWidget` | UI layout configs |
| `navigationMenuItem` | Sidebar nav item configs |
| `commandMenuItem` | Command menu entries |
| `logicFunction` / `logicFunctionLayer` | Serverless function code + config |
| `agent` | AI Agent definitions |
| `skill` | AI skill/tool definitions |
| `agentChatThread` | AI conversation threads |
| `agentTurn` | Individual turns in AI conversations |
| `agentMessage` / `agentMessagePart` | AI messages |
| `agentTurnEvaluation` | Agent output evaluations |
| `messageChannel` / `calendarChannel` | Channel metadata per workspace |
| `connectedAccount` | OAuth account connections |
| `messageFolder` | Email folder metadata |

**Per-workspace schemas** (e.g. `workspace_<id>`):
Each workspace has its own schema containing tables for all workspace objects:
`person`, `company`, `opportunity`, `task`, `taskTarget`, `note`, `noteTarget`, `attachment`, `workspaceMember`, `message`, `messageThread`, `messageChannelMessageAssociation`, `messageParticipant`, `calendarEvent`, `calendarChannelEventAssociation`, `calendarEventParticipant`, `blocklist`, `timelineActivity`, `workflow`, `workflowVersion`, `workflowRun`, `workflowAutomatedTrigger`, `dashboard`, plus any custom objects created by workspace admins.

### Search Architecture
Full-text search uses PostgreSQL `tsvector` columns. Each searchable object has a `searchVector` column that is a weighted concatenation of key text fields (e.g. Person: name + emails + phones + jobTitle). Search is exposed via the `SearchResolver` GraphQL query.

---

## 6. Feature Catalog

### 6.1 Core CRM

| Feature | Details |
|---|---|
| People management | Contact records with full name, emails, phones, job title, city, avatar, LinkedIn/X links |
| Company management | Company records with domain, employee count, ARR (Currency), address, ICP flag |
| Opportunity pipeline | Deal records with amount, close date, stage (configurable), owner |
| Tasks | Task assignment, due dates, polymorphic targets (any object) |
| Notes | Rich text notes linked to any record |
| Attachments | File attachments to any record |
| Timeline | Activity history per record (events + messages + calendar) |

### 6.2 Views & Filtering

| Feature | Details |
|---|---|
| Table view | Virtualized, sortable, resizable columns; inline editing; column groups |
| Kanban board | Grouping by any Select field; drag-and-drop cards |
| Calendar view | Event display by date; month view |
| Fields widget view | Compact field list layout |
| Table widget view | Embedded table in dashboard |
| Filters | 17 operands: IS, IS_NOT, CONTAINS, DOES_NOT_CONTAIN, IS_EMPTY, IS_NOT_EMPTY, LESS_THAN_OR_EQUAL, GREATER_THAN_OR_EQUAL, IS_BEFORE, IS_AFTER, IS_RELATIVE, IS_IN_PAST, IS_IN_FUTURE, IS_TODAY, VECTOR_SEARCH, IS_NOT_NULL + filter groups (AND/OR) |
| Sorts | Multi-column sort with ASC/DESC |
| Saved views | Persist filter/sort/column config per workspace |
| Record groups | Aggregate statistics per Kanban column |
| View permissions | View-level visibility controls |

### 6.3 Custom Data Model

| Feature | Details |
|---|---|
| Custom objects | Create new CRM entities (name, label, icon, description) |
| Custom fields | 25 field types; standard objects also extensible |
| Relations | Many-to-one, one-to-many, morph (polymorphic) relations |
| Unique indexes | Per-object uniqueness constraints |
| Field settings | Options for Select/MultiSelect, precision for numbers, display format for currencies |
| Standard overrides | Override labels, icons, descriptions of standard objects/fields per workspace |

### 6.4 Messaging & Calendar

| Feature | Details |
|---|---|
| Gmail integration | OAuth scope, IMAP sync, thread matching, contact auto-creation |
| Microsoft Outlook | OAuth scope, Graph API sync |
| IMAP/SMTP/CalDAV | Generic email (IMAP read + SMTP send) and calendar (CalDAV) connections |
| Email sending | Compose and send emails from within Twenty |
| Draft emails | AI-assisted email drafting (workflow action) |
| Calendar sync | Google Calendar + Microsoft Calendar OAuth + CalDAV |
| Blocklist | Prevent auto-creating contacts from certain domains/addresses |
| Message participants | Auto-link email participants to Person/Company records |
| Thread display | Timeline widget shows email threads in context of a record |

### 6.5 Workflow Automation

See §3.7 for full trigger and action type lists.

Additional features:
- **Visual workflow builder**: Node-based drag-and-drop editor in the frontend
- **Workflow versioning**: Draft → Active lifecycle with history
- **Automated triggers**: Cron or database-event based (stored in `WorkflowAutomatedTrigger`)
- **Workflow runs**: Full execution history with step-by-step status and output
- **Soft throttling**: 100 executions / 60s per workspace (configurable)
- **Hard throttling**: 5000 executions / 1h per workspace
- **Iterator**: Loop-based fan-out over arrays
- **If/Else branching**: Conditional execution paths
- **Form step**: Pause workflow and collect user input
- **Delay step**: Pause for a specified duration

### 6.6 AI Features

| Feature | Details |
|---|---|
| AI Agents | Configurable agents with: name, prompt, model, skills, response format (text/JSON) |
| AI Skills | Reusable tool definitions (JavaScript/TypeScript `content` field) assigned to agents |
| AI Models | Multi-provider: OpenAI, Anthropic, Google, Mistral, xAI (grok) |
| Auto model selection | `AUTO_SELECT_FAST_MODEL_ID` and `AUTO_SELECT_SMART_MODEL_ID` workspace defaults |
| AI Chat | In-app chat threads with agents (`AgentChatThread`, `AgentTurn`, `AgentMessage`) |
| AI Billing | Token usage tracking and credit metering per workspace |
| Agent monitoring | Turn-level evaluation scores for quality tracking |
| AI in workflows | `AI_AGENT` action type — invoke any agent as a workflow step |
| AI in dashboards | Agent tools for reading/writing dashboard data |
| Web search | Exa API integration for agents to search the web |
| Code interpreter | E2B sandbox or local for running code in agents |
| Text generation | `AI_GENERATE_TEXT` capability (standalone) |

### 6.7 Settings & Administration

| Area | Settings |
|---|---|
| Profile | Name, avatar, password, 2FA (TOTP setup/delete) |
| Experience | Locale, date format, time format, timezone, color theme |
| Workspace | Name, logo, allow workspace creation limits |
| Members | Invite, manage, remove workspace members; role assignment |
| Roles | Create/edit roles, set global permissions, object permissions, field permissions, RLS predicates |
| Accounts | Connected email/calendar accounts, channel visibility settings |
| Billing | Plan selection (Stripe Checkout), usage dashboard, credit balance |
| Data Model | Create/edit/delete objects and fields, manage relationships |
| AI | AI provider keys, model configuration, agent management, skill management |
| Developers | API keys (CRUD), webhooks (CRUD + endpoint config), GraphQL playground, REST playground |
| Security | SSO (SAML/OIDC) IdP setup, event logs, approved access domains |
| Domains | Custom subdomain, custom domain (Cloudflare managed), public domain, emailing domain |
| Applications | Marketplace browsing, installed app management, custom app registration |
| Admin Panel | Instance-level: user management, workspace management, queue health, config variables, AI provider setup, impersonation |

### 6.8 Developer Platform

| Feature | Details |
|---|---|
| REST API | Full CRUD on all workspace objects at `/rest/*`; GET, POST, PATCH, DELETE, batch POST, duplicates, merge, groupBy, restore |
| GraphQL API (core) | Auth, workspace management, billing, search, event streaming |
| GraphQL API (metadata) | Object/field schema management, view management, role management |
| GraphQL API (workspace) | Dynamic API generated per workspace from its object/field metadata |
| OpenAPI schema | Auto-generated at `/open-api/core` and `/open-api/metadata` |
| API Keys | Workspace-scoped JWT-less API keys |
| Webhooks | Outbound POST webhooks triggered by record events |
| MCP API | Model Context Protocol endpoint for AI tooling integration |
| Zapier integration | Triggers (record events) + Creates (CRUD records) |
| SDK (`twenty-sdk`) | CLI + TypeScript SDK for building marketplace apps |
| Logic Functions | Custom serverless functions (TypeScript) executed in Lambda or locally |
| Custom Objects | Full metadata API to define new entities |
| Custom Fields | Full metadata API to add fields to any object |

### 6.9 Localization / i18n

- **32 languages** via Lingui PO files: Arabic, Catalan, Czech, Danish, German, Greek, English, Spanish, Finnish, French, Hebrew, Hungarian, Italian, Japanese, Korean, Dutch, Norwegian, Polish, Pseudo-English, Portuguese (BR), Portuguese (PT), Romanian, Russian, Serbian (Cyrillic), Swedish, Turkish, Ukrainian, Vietnamese, Chinese (Simplified), Chinese (Traditional), Afrikaans, Apertium Esperanto
- Date/number formatting respects locale
- Timezone support via `temporal-polyfill`

### 6.10 Theme & Appearance

- Dark/light/system color schemes
- Radix UI color system for semantic color tokens
- Linaria zero-runtime CSS-in-JS (no runtime overhead)
- Per-workspace logo and branding
- Custom subdomain support

---

## 7. Key Technical Decisions & Patterns

### 7.1 Metadata-Driven Schema Generation

Rather than hardcoding database columns, Twenty uses a **metadata system** where object and field definitions are stored in the `core` schema. The `WorkspaceMigrationBuilder` translates metadata changes into PostgreSQL DDL statements that are applied to workspace schemas. This allows:
- Workspace admins to create custom objects/fields without developer involvement
- Standard objects to be extended with custom fields
- Zero-downtime schema changes via the migration system

### 7.2 TwentyORM (Custom ORM Layer)

TwentyORM sits on top of TypeORM and adds workspace-awareness. It:
- Routes queries to the correct workspace schema based on `workspaceId`
- Supports TypeScript-decorated workspace entity classes (`BaseWorkspaceEntity`)
- Has specialized repositories with soft-delete, position management, and search vector support
- Bridges the gap between static TypeScript types and dynamic runtime schema

### 7.3 Workspace Cache

To avoid expensive metadata queries on every API request, Twenty caches workspace metadata (all objects, fields, views, roles, permissions) in Redis via `WorkspaceCacheStorage`. Cache is invalidated on every metadata mutation and versioned via `workspaceMetadataVersion`.

### 7.4 SSE for Real-Time (vs. WebSockets)

Server-Sent Events rather than WebSockets for real-time updates. This simplifies load balancing (HTTP/2 supports SSE multiplexing without sticky sessions) and is more compatible with serverless-style deployments.

### 7.5 GraphQL Yoga (Not Apollo Server)

The backend uses **@graphql-yoga/nestjs** (GraphQL Yoga) instead of Apollo Server. This provides:
- Built-in support for GraphQL subscriptions over SSE
- Better streaming support
- Smaller overhead

### 7.6 Permission Guard Architecture

Multiple stacked NestJS guards enforce layered authorization:
1. `JwtAuthGuard` — validates JWT token
2. `WorkspaceAuthGuard` — ensures workspace is active and user is a member
3. `CustomPermissionGuard` — checks role-based object/field permissions
4. Specialized guards: `SettingsPermissionGuard`, `FeatureFlagGuard`, `AdminPanelGuard`, `ImpersonatePermissionGuard`

### 7.7 Config Variable System

`TwentyConfigService` provides a **dual-source config system**:
- Environment variables (always available, some are env-only via `isEnvOnly` flag)
- Database-stored config (`keyValuePair` table) — overrides env vars, hot-reloads every 30 seconds via a cron
- Enables runtime config changes without restart for non-sensitive settings

### 7.8 Instance Command Pattern (DB Migrations)

Instead of raw TypeORM migrations, Twenty uses two types of upgrade commands:
- **Fast instance commands**: Schema changes (ALTER TABLE) with `up`/`down` — run during every deploy
- **Slow instance commands**: Data migrations (backfills) — run with explicit `--include-slow` flag
- **Workspace commands**: Per-workspace changes iterating over all active workspaces
- All registered via decorators, auto-discovered by the upgrade pipeline

### 7.9 Logic Functions (Serverless Code)

Workspace-registered TypeScript functions that can be:
- Executed **locally** in the same Node.js process (dev mode)
- Deployed to **AWS Lambda** (production)
- Disabled (zero code execution policy)
- Used as: workflow steps, AI skills, or custom logic

### 7.10 React Architecture Principles (Enforced)

- No class components, no default exports, no `any` type
- Types over interfaces (except when extending 3rd-party)
- String literals over enums (except for GraphQL enums)
- No abbreviations in variable names
- Event handlers over `useEffect` for state updates
- Jotai atoms over context for global state
- Components < 300 lines; services < 500 lines
- Linaria (zero-runtime CSS) exclusively for styling
- Named component props types suffixed with `Props`

---

## 8. API Surface

### 8.1 REST API (`/rest/*`)

All workspace objects are accessible via REST. Pattern:
```
GET    /rest/{objectNamePlural}              → list (paginated)
GET    /rest/{objectNamePlural}/{id}         → get one
POST   /rest/{objectNamePlural}              → create one
POST   /rest/batch/{objectNamePlural}        → create many
PATCH  /rest/{objectNamePlural}/{id}         → update one
PUT    /rest/{objectNamePlural}/{id}         → update one (legacy alias)
DELETE /rest/{objectNamePlural}/{id}         → soft-delete
PATCH  /rest/restore/{objectNamePlural}/{id} → restore soft-deleted
GET    /rest/{objectNamePlural}/groupBy      → aggregate by field
POST   /rest/{objectNamePlural}/duplicates   → find duplicates
PATCH  /rest/{objectNamePlural}/merge        → merge records

GET    /open-api/core                        → OpenAPI JSON schema (core objects)
GET    /open-api/metadata                    → OpenAPI JSON schema (metadata objects)
```

### 8.2 GraphQL APIs

**Core API** (`/graphql`):
- Auth: signUp, signIn, verifyEmail, refreshToken, renewToken, signOut, resetPassword, SSO URLs, 2FA
- Workspace: create, update, delete workspace; invitations
- User: current user, profile updates
- Billing: checkout session, subscription management, usage query
- Search: full-text search across objects
- Event Stream: subscribe/unsubscribe to real-time events, SSE stream mutations

**Metadata API** (`/metadata`):
- Objects: CRUD on objectMetadata, fieldMetadata, indexMetadata
- Views: CRUD on views, viewFields, viewFilters, viewSorts, viewGroups
- Roles: CRUD on roles, objectPermissions, fieldPermissions, rowLevelPermissions
- Webhooks: CRUD on webhook configs
- Agents: CRUD on AI agents, skills, chat threads
- Logic functions: CRUD on logic functions
- Page layouts: CRUD on layouts, tabs, widgets

**Workspace API** (`/graphql`, context-switched by workspace):
- Dynamic resolvers generated for every object (both standard and custom)
- findMany, findOne, findDuplicates, createMany, createOne, updateMany, updateOne, deleteMany, deleteOne, restoreManyRecords, destroyMany
- Subscriptions for real-time record changes

### 8.3 MCP API (`/mcp`)

Model Context Protocol endpoint — allows AI systems to introspect and interact with Twenty's API surface as structured tools.

### 8.4 SSE Endpoint

```
GET /event-stream   → Server-Sent Events stream for real-time workspace events
```

### 8.5 Health Check

```
GET /healthz        → Health check (returns 200 OK when server is up)
```

---

## 9. DevOps & Infrastructure

### 9.1 Docker

**Production**: Single image `twentycrm/twenty:latest` runs both server and worker.
- `server` container: NestJS API (port 3000)
- `worker` container: `yarn worker:prod` (same image, different entrypoint)
- `db` container: PostgreSQL 15
- `redis` container: Redis 6

**Dev**: `packages/twenty-docker/docker-compose.dev.yml`

**Kubernetes**: Helm charts at `packages/twenty-docker/helm/`

**Podman**: Alternative compose at `packages/twenty-docker/podman/`

### 9.2 Environment Variables (Key)

| Variable | Purpose |
|---|---|
| `PG_DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `APP_SECRET` | JWT signing secret |
| `SERVER_URL` | Public URL of the server |
| `FRONTEND_URL` | Public URL of the frontend |
| `STORAGE_TYPE` | `LOCAL` or `S_3` |
| `STORAGE_S3_*` | S3 bucket config |
| `AUTH_GOOGLE_*` | Google OAuth app credentials |
| `AUTH_MICROSOFT_*` | Microsoft OAuth app credentials |
| `OPENAI_API_KEY` | OpenAI API key |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GOOGLE_API_KEY` | Google Gemini API key |
| `XAI_API_KEY` | xAI Grok API key |
| `MISTRAL_API_KEY` | Mistral API key |
| `EMAIL_DRIVER` | `SMTP`, `SENDGRID`, `SES`, or `LOGGER` (dev) |
| `BILLING_STRIPE_API_KEY` | Stripe secret key |
| `ENTERPRISE_KEY` | Enterprise license key |
| `CLICKHOUSE_URL` | ClickHouse analytics DB URL |
| `EXA_API_KEY` | Exa web search API key |
| `E2B_API_KEY` | E2B sandbox API key |
| `LOGIC_FUNCTION_TYPE` | `LOCAL`, `LAMBDA`, or `DISABLED` |
| `CODE_INTERPRETER_TYPE` | `LOCAL`, `E_2_B`, or `DISABLED` |
| `IS_MULTIWORKSPACE_ENABLED` | Allow multiple workspaces per server |
| `IS_WORKSPACE_CREATION_LIMITED_TO_SERVER_ADMINS` | Restrict workspace creation |
| `CAPTCHA_DRIVER` | `GOOGLE_RECAPTCHA` or `CLOUDFLARE_TURNSTILE` |
| `GOOGLE_MAP_API_KEY` | Google Maps API key for address autocomplete |

### 9.3 CI/CD (GitHub Actions)

| Workflow | Trigger | Purpose |
|---|---|---|
| `ci-server` | PR, merge_group | Build, lint, typecheck, unit tests, integration tests |
| `ci-front` | PR, merge_group | Build Storybook, lint, typecheck, unit tests, visual regression |
| `ci-shared` | PR, merge_group | Build, lint, test `twenty-shared` |
| `ci-ui` | PR, merge_group | Build, lint, test `twenty-ui` |
| `ci-sdk` | PR, merge_group | Build, test `twenty-sdk` |
| `ci-zapier` | PR | Test Zapier integration |
| `ci-emails` | PR | Build email templates |
| `ci-docs` | PR | Validate documentation |
| `ci-test-docker-compose` | PR | Validate Docker Compose config |
| `ci-create-app` | PR | Test `create-twenty-app` CLI |
| `ci-merge-queue` | merge_group | Fast-path checks |
| `cd-deploy-main` | push to main | Deploy main branch (dispatch to infra repo) |
| `cd-deploy-tag` | push tag `v*` | Deploy tagged release (dispatch to infra repo) |
| `i18n-push/pull` | schedule | Sync translations with Crowdin |

### 9.4 Testing Strategy

| Layer | Tool | Location |
|---|---|---|
| Frontend unit/integration | Jest + @testing-library/react | `*.test.ts(x)` files |
| Frontend Storybook | Storybook 10 + Vitest | `*.stories.tsx` files |
| Backend unit | Jest | `*.spec.ts` files |
| Backend integration | Jest + Supertest + live PG | `*.integration-spec.ts` |
| E2E | Playwright | `packages/twenty-e2e-testing/` |
| Visual regression | Chromatic (Storybook) | CI workflow |

---

## 10. Entry Points & How to Run

### 10.1 Local Development (Quickest)

```bash
# 1. Setup Postgres + Redis (auto-detects local vs Docker)
bash packages/twenty-utils/setup-dev-env.sh

# 2. Install dependencies
yarn install

# 3. Build twenty-shared (required by both server and front)
npx nx build twenty-shared

# 4. Initialize database
npx nx database:reset twenty-server

# 5. Start everything (server + worker + frontend)
yarn start
```

- Frontend: http://localhost:3001 (default)
- Backend:  http://localhost:3000
- GraphQL:  http://localhost:3000/graphql
- Metadata: http://localhost:3000/metadata
- REST API: http://localhost:3000/rest

**Default dev credentials** (when `SIGN_IN_PREFILLED=true`): `tim@apple.dev` (prefilled in login form)

### 10.2 Docker Compose (Production-like)

```bash
cd packages/twenty-docker
cp .env.example .env
# Edit .env: set APP_SECRET and SERVER_URL
docker-compose up -d
```

### 10.3 Individual Package Commands

```bash
npx nx start twenty-server           # Backend only (port 3000)
npx nx start twenty-front            # Frontend only (port 3001)
npx nx run twenty-server:worker      # Background worker

npx nx test twenty-front             # Frontend unit tests
npx nx test twenty-server            # Backend unit tests
npx nx run twenty-server:test:integration:with-db-reset  # Integration tests

npx nx lint:diff-with-main twenty-front   # Lint changed files (fast)
npx nx lint:diff-with-main twenty-server  # Lint changed files (fast)
npx nx typecheck twenty-front             # TypeScript type check
npx nx typecheck twenty-server

npx nx build twenty-front            # Production frontend build
npx nx build twenty-server           # Production backend build

npx nx run twenty-front:graphql:generate          # Regenerate frontend GQL types
npx nx run twenty-front:graphql:generate --configuration=metadata

npx nx database:migrate:generate twenty-server --name <name> --type fast|slow
```

### 10.4 Key Configuration Files

| File | Purpose |
|---|---|
| `nx.json` | Nx task definitions, cache config, target defaults |
| `package.json` | Root workspace, yarn config, all dependencies |
| `tsconfig.base.json` | Base TypeScript path aliases |
| `packages/twenty-server/.env` | Server env vars (from `.env.example`) |
| `packages/twenty-front/.env` | Frontend env vars (VITE_* prefix) |
| `packages/twenty-docker/docker-compose.yml` | Production Docker Compose |
| `packages/twenty-server/src/engine/core-modules/twenty-config/config-variables.ts` | All supported env vars with inline docs |

---

## Summary: Key Numbers

| Metric | Value |
|---|---|
| Total packages | 19 |
| Backend modules (core engine) | ~50 |
| Standard CRM object types | 31 (CoreObjectNameSingular) |
| Field metadata types | 25 |
| Workflow action types | 17 |
| Workflow trigger types | 4 |
| Message queues (BullMQ) | 18 |
| AI providers supported | 5 (OpenAI, Anthropic, Google, Mistral, xAI) |
| Supported languages | 32 |
| Auth methods | 6 (password, Google, Microsoft, SAML, OIDC, API key) |
| View types | 5 (table, kanban, calendar, fields widget, table widget) |
| Settings routes | 60+ (SettingsPath enum) |
| Filter operands | 17 (ViewFilterOperand enum) |
| Feature flags | 15 (FeatureFlagKey enum) |
| CI/CD workflows | 35+ GitHub Actions workflows |
