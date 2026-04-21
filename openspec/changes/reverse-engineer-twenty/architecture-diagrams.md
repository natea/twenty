# Architecture Diagrams

These diagrams reflect the current code layout under `packages/twenty-server/src/` and `packages/twenty-front/src/` and the deployment artifacts in `packages/twenty-docker/`.

## 1) System Context (Runtime)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                                 Users                                   │
└─────────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         Browser (SPA)                                   │
│  packages/twenty-front                                                   │
│  - React pages + modules                                                 │
│  - Apollo Client (GraphQL)                                               │
│  - Jotai state                                                           │
└─────────────────────────────────────────────────────────────────────────┘
                 │ GraphQL (core + metadata), REST, SSE
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        twenty-server (NestJS)                            │
│  packages/twenty-server                                                  │
│  - /graphql  (core)                                                      │
│  - /metadata (metadata)                                                  │
│  - /rest/*, /open-api/*                                                  │
│  - /mcp (agent / tool access)                                            │
│  - /healthz                                                              │
└─────────────────────────────────────────────────────────────────────────┘
        │                    │                     │              │
        │                    │                     │              │
        ▼                    ▼                     ▼              ▼
┌──────────────┐      ┌──────────────┐      ┌──────────────┐  ┌──────────────┐
│ Postgres     │      │ Redis        │      │ Object Storage│  │ ClickHouse   │
│ core +       │      │ BullMQ queues│      │ local or S3   │  │ (optional)   │
│ workspace    │      │ + pub/sub    │      │               │  │ analytics    │
│ schemas      │      │              │      │               │  │              │
└──────────────┘      └──────────────┘      └──────────────┘  └──────────────┘
        │                    │
        │                    ▼
        │            ┌───────────────────┐
        │            │ Worker (BullMQ)   │
        │            │ packages/twenty-  │
        │            │ server: worker    │
        │            └───────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ External Providers                                                       │
│ - OAuth: Google / Microsoft / SAML / OIDC                                │
│ - Email: Gmail / IMAP / SMTP                                             │
│ - Calendar: Google / Microsoft                                           │
│ - AI: OpenAI / Anthropic / Google / Mistral / xAI                        │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2) Backend Layering (twenty-server)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ API Layer                                                                │
│ - engine/api/graphql (core + metadata)                                   │
│ - engine/api/rest                                                        │
│ - engine/api/mcp                                                         │
│ - engine/subscriptions (SSE)                                             │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Engine Layer                                                             │
│ - engine/core-modules (auth, messaging, workflow, etc.)                  │
│ - engine/metadata-modules (object, field, view, permission metadata)     │
│ - engine/workspace-manager (schema sync, workspace lifecycle)            │
│ - engine/twenty-orm (TypeORM wrapper)                                    │
│ - engine/dataloaders                                                     │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Workspace Modules (domain)                                               │
│ - modules/person, company, opportunity, task, note, workflow, ...        │
│ - workspace entities, resolvers, services                                │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Data Layer                                                               │
│ - Postgres core schema + per-workspace schemas                           │
│ - Redis queues + pub/sub                                                 │
└─────────────────────────────────────────────────────────────────────────┘
```

## 3) Metadata-Driven Data Model

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Core schema (system-wide)                                                │
│ - objectMetadata, fieldMetadata, viewMetadata, permissionMetadata        │
│ - workspace, user, memberships, auth tokens                              │
└─────────────────────────────────────────────────────────────────────────┘
                 │
                 │ workspace-manager reads metadata
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Workspace schema (per tenant)                                            │
│ - materialized tables for standard + custom objects                      │
│ - columns for custom fields                                              │
│ - triggers / search vectors / indexes                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

## 4) Frontend Architecture (twenty-front)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ pages/ (routing)                                                         │
│ - auth, object-record, settings, workflow, ...                           │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ modules/                                                                 │
│ - object-record: table/kanban/calendar/detail views                       │
│ - views: filters, sorts, saved views                                     │
│ - command-menu                                                           │
│ - settings (metadata + workspace config)                                 │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Data + State                                                              │
│ - Apollo Client (GraphQL core + metadata)                                │
│ - Jotai atoms (UI state, per-record state)                               │
└─────────────────────────────────────────────────────────────────────────┘
                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Design System                                                            │
│ - packages/twenty-ui components + theme tokens                           │
│ - Linaria CSS-in-JS                                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

## 5) Request + Event Flow (CRUD + realtime)

```
User action
  │
  ▼
React UI -> Apollo mutation (core GraphQL)
  │
  ▼
Resolver -> service -> twenty-orm -> Postgres workspace schema
  │
  ├─> Redis pub/sub emits event
  │
  ▼
SSE subscription pushes update -> UI updates cached queries
```

