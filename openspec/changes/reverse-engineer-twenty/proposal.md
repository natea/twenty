## Why

Twenty CRM is a complex, multi-tenant open-source CRM with 19 packages, ~50 backend modules, and 31 standard CRM object types. Before deploying or building on top of it, we need a complete, accurate specification of every feature area derived directly from the source code — not from marketing materials or outdated documentation.

## What Changes

- Capture full reverse-engineered specifications for all Twenty CRM feature areas
- Document the data model, API surface, frontend architecture, and backend module organization
- Produce per-feature specs grounded in actual code (packages/twenty-server, packages/twenty-front, packages/twenty-shared)
- Provide a deployment-ready understanding of the system including Docker setup, environment configuration, and CI/CD pipelines

## Capabilities

### New Capabilities

- `contacts`: Person/contact management — CRUD, standard fields (name, email, phone, city, avatar, job title), search, filter, relations to companies and activities
- `companies`: Company management — CRUD, domain-based logo resolution, relations to contacts and deals, industry/size fields
- `deals-pipeline`: Opportunity/deal tracking — pipeline stages (kanban), probability, close date, amount, relations to people and companies
- `tasks`: Task management — creation, assignment, due date, completion state, relation to any CRM record via activity targeting
- `notes`: Rich-text note creation on any record — block-based editor (TipTap), activity feed, threading
- `custom-objects`: Admin-configurable custom object types — name, icon, description; materialized as PostgreSQL tables in workspace schema
- `custom-fields`: 25 field metadata types — TEXT, NUMBER, BOOLEAN, DATE, DATE_TIME, SELECT, MULTI_SELECT, PHONE, EMAIL, LINK, LINKS, CURRENCY, FULL_NAME, ADDRESS, RELATION, UUID, JSON, ACTOR, RATING, POSITION, ARRAY, RICH_TEXT, etc.
- `workflows`: Visual workflow automation engine — 4 trigger types (DatabaseEvent, Manual, Cron, Webhook), 17 action types (code, HTTP, AI, send email, create/update/find/delete record, record CRUD)
- `integrations`: Zapier integration (10 triggers, 3 creates), n8n community node, email provider connectors (Gmail, Microsoft, IMAP), API key management
- `auth-session`: Workspace-based multi-tenant auth — 6 auth methods (password, Google OAuth, Microsoft OAuth, SAML, OIDC, API key), JWT sessions, workspace switching
- `api`: Dual GraphQL APIs (core + metadata), REST API with OpenAPI schema, MCP API, SSE subscriptions for real-time updates
- `search`: Full-text search across all objects, per-object filtering with 17 filter operands, sorting, pagination (cursor-based)
- `localization`: 32 supported languages via Lingui + Crowdin, locale-aware date/number formatting
- `theming`: Light/dark mode, accent color customization, Linaria CSS-in-JS design tokens
- `data-migration`: Instance commands (fast schema-change + slow data-backfill), workspace commands for per-workspace upgrades, TypeORM migrations for core schema
- `devops`: Nx monorepo tooling, Docker Compose for production, 35+ GitHub Actions workflows, Sentry error tracking, ClickHouse analytics
- `ai-features`: AI-powered enrichment, 5 provider support (OpenAI, Anthropic, Google, Mistral, xAI), AI workflow actions, agent mode (MCP API)
- `testing`: Jest + Testing Library (frontend unit), Jest + Supertest (backend integration), Playwright E2E, Storybook + Chromatic visual regression

### Modified Capabilities

<!-- No existing capabilities — this is a net-new reverse-engineering exercise -->

## Impact

- **Code**: Spans all packages — primarily `packages/twenty-server/src/`, `packages/twenty-front/src/`, `packages/twenty-shared/src/`, `packages/twenty-ui/src/`
- **APIs**: Core GraphQL (`/graphql`), Metadata GraphQL (`/metadata`), REST (`/rest/*`), OpenAPI schemas (`/open-api/*`), MCP (`/mcp`)
- **Database**: PostgreSQL `core` schema (system data) + per-workspace schemas (CRM data), Redis (cache/queues/SSE), optional ClickHouse (analytics)
- **Dependencies**: NestJS 10, TypeORM, GraphQL Yoga, Apollo Client, React 18, Jotai, Linaria, BullMQ, Nx 22, TypeScript 5.9
- **Deployment**: Docker Compose (single-server), Kubernetes-ready (stateless server + worker), GitHub Actions CI/CD pipeline
