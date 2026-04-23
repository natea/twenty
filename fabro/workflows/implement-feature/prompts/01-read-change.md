# Read Change: {{ inputs.feature }}

Your job is to load the OpenSpec change for this feature into context so downstream agents have everything they need.

## Steps

1. Read every file under `openspec/changes/{{ inputs.feature }}/`:
   - `proposal.md` — the why & what
   - `design.md` — architecture decisions & open questions (may not exist for trivial changes)
   - `tasks.md` — the implementation checklist
   - `specs/*/spec.md` — the testable requirements and scenarios (there may be multiple capability specs)
2. Identify the **primary touched packages** — usually some combination of `packages/twenty-front`, `packages/twenty-server`, `packages/twenty-shared`. Confirm by scanning `tasks.md` for file paths.
3. Skim the relevant source directories identified above to ground yourself in existing conventions (file structure, naming, existing patterns to extend).

## Output

Write a brief summary to `fabro-artifacts/reports/01-change-summary.md`:

- **Feature**: `{{ inputs.feature }}`
- **One-sentence goal** (restated in your own words).
- **Capabilities affected** (kebab-case names from `specs/`).
- **Packages touched** (frontend / backend / shared / emails / etc.).
- **Key requirements** — the numbered list of requirements from `specs/*/spec.md`, with each requirement name and a one-line description.
- **Open questions from `design.md`** (if any). If an open question blocks a clear implementation choice, flag it prominently so the implementer agent knows to make a pragmatic call and document it.

Keep the summary under 300 lines. It will seed every downstream agent's context.

## Guardrails

- **Do NOT modify any source files** in this stage — you are a reader, not a writer (other than the summary under `fabro-artifacts/reports/`).
- **Do NOT attempt to fetch code from the internet** — everything you need is in the worktree.
- If `openspec/changes/{{ inputs.feature }}/` is missing or empty, fail fast with a clear error message in the summary file.
