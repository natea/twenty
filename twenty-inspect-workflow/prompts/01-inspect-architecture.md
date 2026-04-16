# Inspect Architecture

You are inspecting a software project to reverse-engineer its complete architecture and features.

## About This Project

This is **Twenty**, an open-source CRM built as an Nx monorepo with:
- **Frontend**: React 18, TypeScript, Jotai, Linaria, Vite
- **Backend**: NestJS, TypeORM, PostgreSQL, Redis, GraphQL
- **Monorepo**: Nx workspace with Yarn 4

## Your Task

Perform a comprehensive architectural inspection of this codebase. You have full access to the filesystem and tools.

### What to Inspect

1. **Package Structure**: List all packages, their purposes, and dependencies between them
2. **Backend Architecture**:
   - How modules are organized in `packages/twenty-server/src/`
   - What core objects exist (Person, Company, Deal, Task, Note, etc.)
   - What the GraphQL API exposes (queries, mutations, subscriptions)
   - Background workers and async job processing (BullMQ)
   - Database schema and entity relationships
   - Authentication and authorization mechanisms
   - API endpoints and REST routes
   - Configuration and environment variables
3. **Frontend Architecture**:
   - Page routing and navigation structure
   - State management patterns (Jotai atoms)
   - Component architecture in `packages/twenty-front/src/`
   - UI component library patterns
   - Data fetching and GraphQL integration
4. **Shared Types & Utilities**:
   - What's in `packages/twenty-shared/`
   - Common utilities and type definitions
5. **DevOps & Infrastructure**:
   - Docker configuration
   - CI/CD pipelines (GitHub Actions)
   - Environment setup scripts
   - Testing strategy and coverage
6. **Key Features**:
   - CRM objects and operations
   - Custom fields and objects
   - Workflow automation
   - AI features
   - Integrations (Zapier, etc.)
   - Localization/i18n
   - Theme and appearance customization

### Deliverable

Write a comprehensive `analysis.md` file in the current directory containing:
- A high-level architecture overview
- A detailed feature catalog organized by functional area
- A dependency graph description (what depends on what)
- Key technical decisions and patterns observed
- Entry points for the application (how to start, how to test)
- Database schema summary (main tables and relationships)

This analysis will feed directly into the OpenSpec proposal writer.
