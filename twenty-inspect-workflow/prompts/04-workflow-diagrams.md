# Create User Workflow Diagrams

Create Excalidraw diagrams showing common user workflows and process flows in Twenty CRM.

## Context

Read the following files first:
- `analysis.md` (from the inspection phase)
- Any files in `openspec/changes/reverse-engineer-twenty/specs/` (the specifications)
- The codebase structure to understand actual user-facing features

## Diagrams to Create

Use the `.excalidraw__*` skill tools to create each diagram. For each:

### Workflow 1: Salesperson Daily Flow
- Login to CRM
- Review today's tasks
- Check pipeline/deals
- Log a call or email activity
- Create a follow-up task
- Update a deal stage
- Check notifications

### Workflow 2: Lead-to-Customer Pipeline
- New lead enters the system (email, form, import)
- Lead is assigned to a salesperson
- Salesperson schedules a meeting (task created)
- Meeting happens, notes are recorded
- Lead is converted to a deal
- Deal moves through pipeline stages (Discovery → Proposal → Negotiation → Won/Lost)
- If Won: deal closes, company contact info updated
- If Lost: reason recorded, deal archived

### Workflow 3: Workspace Setup (Admin)
- Create a new workspace
- Invite team members (email invites sent, users accept)
- Configure workspace settings (name, logo, timezone)
- Create custom objects or fields
- Set up integrations (Zapier, email sync)
- Configure workflow automation rules

### Workflow 4: Data Import
- User decides to migrate data from another CRM
- Downloads CSV template
- Fills in data and uploads
- System validates imports (dedup, format checks)
- User maps fields to Twenty objects
- Data is imported and verified
- Post-import: data quality report generated

## Excalidraw Instructions

For each workflow:
1. Use `rectangle` boxes for each step
2. Use `arrow` elements to show flow direction
3. Use `diamond` shapes for decision points (e.g., "Deal won or lost?")
4. Use `text` elements with descriptions under each step
5. Color-code by actor (salesperson = blue, system = green, admin = orange)
6. Add a title text at the top of each workflow
7. Arrange workflows side-by-side on the canvas (use different Y positions)

## Deliverables

- Save all workflow diagrams in the Excalidraw scene
- Export/save `.excalidraw` files in `diagrams/` directory
- Write `diagrams/workflows-index.md` explaining each workflow

**IMPORTANT: Do not use AskUserQuestion** — make all decisions yourself.