# Create Architecture Diagrams

Create Excalidraw diagrams (using the Excalidraw MCP tools) showing the technical architecture of Twenty CRM.

## What to Document

Read the following files for context:
- `analysis.md` (from the codebase inspection phase)
- Any files under `openspec/changes/reverse-engineer-twenty/specs/`
- Key project files and directories in the repository

Create Excalidraw drawings showing:

### Diagram 1: System Architecture (High-Level)
Show the overall system architecture including:
- **Frontend** (React 18 / TypeScript / Vite / Jotai / Linaria in `twenty-front`)
- **Backend API** (NestJS / GraphQL / TypeORM in `twenty-server`)
- **Database** (PostgreSQL)
- **Cache** (Redis)
- **Background Workers** (BullMQ)
- **External Services** (Zapier, Email sync, AI providers, SSO)
- How data flows between components

### Diagram 2: Monorepo Package Structure
Show the Nx monorepo packages and their relationships:
- `twenty-front` (React frontend)
- `twenty-server` (NestJS backend API)
- `twenty-ui` (Shared UI component library)
- `twenty-shared` (Common types and utilities)
- `twenty-emails` (Email templates)
- `twenty-website` (Next.js documentation site)
- `twenty-zapier` (Zapier integration)
- `twenty-e2e-testing` (Playwright E2E tests)
- Show: which packages depend on which.

### Diagram 3: Backend Module Architecture (Detailed)
Show how the NestJS backend is organized:
- Core modules (Auth, Users, Workspaces, Metadata)
- CRM entity modules (Person, Company, Deal, Task, Note, Workflow)
- Engine modules (Metadata system, GraphQL generation, Object/Field metadata)
- Data flow: Client -> GraphQL API -> NestJS Modules -> TypeORM -> PostgreSQL

### Diagram 4: Data Model ERD
Show the main entities and their relationships:
- Person -> Company (many-to-one)
- Deal -> Company (many-to-one)
- Task -> Person/Deal (many-to-one or polymorphic)
- Note -> any record (polymorphic)
- Custom objects and their relation to the metadata system
- User -> Workspace (many-to-many)

## Excalidraw Instructions

Use the `.excalidraw__*` skill tools to build each diagram:

1. Start with `get_resource` on "scene" to see the current canvas
2. Use `create_element` to build boxes, labels, and connectors
3. Use `text` elements for labels with descriptive names
4. Use `arrow` elements to show relationships and data flow
5. Use `rectangle` with different background colors to group related components
6. Use `group_elements` to create logical groupings

**Naming convention for labels:**
- Component names in bold
- Data flow labels in regular text
- Color-code by layer (e.g., blue for frontend, green for backend, orange for database)

## Deliverables

- Create one Excalidraw scene file per diagram (or combine them in one scene if they fit well)
- Save them as `.excalidraw` files in the `diagrams/` directory within the project root
- Write a brief `diagrams/diagrams-index.md` file explaining what each diagram shows and how to open the files

**IMPORTANT: Do not use AskUserQuestion** — make all design decisions yourself. Focus on clarity over visual polish. The diagrams should communicate how the software is structured and how its components interact.