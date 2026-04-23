# Reverse-Engineer with OpenSpec

You will use the `openspec` CLI to create and complete a comprehensive specification of Twenty CRM by reading the codebase.

## About the Tool

The openspec CLI provides these commands:
```
openspec new change "<name>"          # Creates openspec/changes/<name>/ directory
openspec status --change "<name>" --json  # Shows artifact status (ready/blocked/done)
openspec instructions <id> --change "<name>" --json  # Template + guidance for an artifact
```

Artifacts have dependencies. Run status to see which artifact is `ready` first, then create it, then re-check status for the next one.

## Phase 1: Create the Change

```bash
openspec new change "reverse-engineer-twenty" --description "Reverse-engineer Twenty CRM and capture complete specifications"
openspec status --change "reverse-engineer-twenty" --json
```

## Phase 2: Write the Proposal

Follow `openspec instructions proposal --change "reverse-engineer-twenty" --json` for the template. In the proposal, capture what you learned from the architecture inspection (read `analysis.md` from the previous phase for context). The proposal should describe:

- What Twenty is (open-source CRM, alternative to Salesforce, powered by the community)
- Tech stack (React/TypeScript/Vite/Jotai frontend, NestJS/TypeORM/PostgreSQL/GraphQL backend, Nx monorepo)
- Key capabilities: contacts, companies, deals/pipeline, tasks, notes, workflows, AI features, custom objects/fields, integrations (Zapier, n8n), localization, theming, API
- The scope: reverse-engineer and document the complete feature set and architecture

Write proposal.md, then run status to see next ready artifact.

## Phase 3: Write Design

Follow `openspec instructions design --change "reverse-engineer-twenty" --json`. In the design, document:

- Monorepo package structure (twenty-front, twenty-server, twenty-ui, twenty-shared, twenty-emails, etc.)
- Backend module organization (modules for each CRM entity, metadata system, auth, workers)
- Data model details (standard objects: Person, Company, Deal, Task, Note, Workflow; field types: TEXT, PHONE, EMAIL, NUMBER, SELECT, RELATION, etc.)
- GraphQL schema generation (code-first approach, automatic generation from metadata)
- Frontend component architecture (pages, components, state management via Jotai)
- Database migration system (fast + slow instance commands)
- Authentication flow (workspace-based, with session management)

Write design.md, then run status.

## Phase 4: Write Specs (THE CRITICAL STEP)

This is where you document every feature. For each spec:

1. Run `openspec instructions specs --change "reverse-engineer-twenty" --json`
2. Create individual spec files under `openspec/changes/reverse-engineer-twenty/specs/` for each major feature area. You should create **at least these specs** (create more if you discover additional features during code inspection):
   - `contacts.md` - Person/contact management (CRUD, fields, search, filter)
   - `companies.md` - Company management (CRUD, relations to contacts, fields)
   - `deals-pipeline.md` - Deal/opportunity tracking, pipeline stages, kanban view
   - `tasks.md` - Task creation, assignment, completion, scheduling
   - `notes.md` - Notes on records, activity feed
   - `custom-objects.md` - Custom object creation, management via settings
   - `custom-fields.md` - Field types, custom field creation, relations
   - `workflows.md` - Workflow automation engine, triggers, actions
   - `integrations.md` - Zapier, n8n, email provider, API access
   - `auth-session.md` - Workspace authentication, session management, user management
   - `api.md` - GraphQL API, REST endpoints, API documentation
   - `search.md` - Search functionality, filtering, sorting
   - `localization.md` - i18n, translation system, locale support
   - `theming.md` - Theme customization, appearance settings
   - `data-migration.md` - Database migrations, upgrade commands
   - `devops.md` - Docker, CI/CD, monorepo tooling
   - `ai-features.md` - AI capabilities, AI agents, smart fields
   - `testing.md` - Test strategy, test suites, CI test execution

For each spec file, describe:
- The feature description
- User interactions (how a user uses it)
- Technical implementation (key files, patterns, code locations)
- Data structures (database tables, GraphQL types)
- Configuration options
- Edge cases and limitations discovered during inspection

**IMPORTANT: Actually read the codebase to fill in specs.** Use tools like `bash`, `ls`, `find`, `grep`, `cat` to explore. Key directories:
- `packages/twenty-server/src/modules/` — backend modules per entity
- `packages/twenty-front/src/` — frontend source
- `packages/twenty-shared/` — shared types
- `packages/twenty-server/src/engine/metadata-modules/` — custom objects system
- `packages/twenty-emails/` — email templates
- `packages/twenty-zapier/` — Zapier integration

Do NOT invent features — document only what exists in the codebase.

## Phase 5: Write Tasks

Follow `openspec instructions tasks --change "reverse-engineer-twenty" --json`. Document the tasks needed to fully understand and use this project (the tasks are for someone trying to replicate the same reverse engineering process or build a similar system).

## Phase 6: Verify

```bash
openspec status --change "reverse-engineer-twenty"
```

Confirm all artifacts (proposal, design, specs/**, tasks) are `status: "done"`.

## Important

- **Do NOT use AskUserQuestion** — you have full authority. Make all decisions yourself.
- **Read the codebase thoroughly** — this is a reverse-engineering exercise. The specs should be accurate and grounded in actual code.
- **Use the Context7 MCP** if you need additional Twenty documentation. The library ID is `/twentyhq/twenty`.
- **Create multiple spec files** — don't cram everything into one. Each major feature area gets its own spec.
- **The openspec directory structure matters** — follow the templates exactly. Specs go in `specs/` subdirectory.
