# Final Report

Synthesize a single, human-readable summary of the implementation run so a reviewer can decide whether to merge.

## Input (all under `fabro-artifacts/reports/`)

- `01-change-summary.md` — what was asked
- `02-tests-written.md` — unit tests added
- `03-implementation-notes.md` — what was built & design calls made
- `03-stuck-test.md` (if exists) — flags on tests that went through multiple retries
- `03-scope-creep-flag.md` (if exists) — code the implementer thought should change but stayed out of scope
- `07-fixes.md` (if exists) — lint/type fixes applied
- `unit-tests.log`, `lint-typecheck.log` — raw logs (last run only)
- `04-e2e-plan.md`, `05-e2e-result.md`, `05-e2e-output.log` — e2e outcomes

## Output

Write a single `fabro-artifacts/reports/00-final-report.md`. Target 1-2 pages. Sections:

1. **Feature**: `{{ inputs.feature }}` and a one-sentence restatement of its goal.
2. **Status** at a glance — PASS / PARTIAL / FAIL, with the three gates:
   - Unit tests (green?)
   - Lint + typecheck (clean?)
   - E2E (pass?)
3. **What was built** — 3-5 bullets. Point to the key files. Be concrete (paths + names), not abstract.
4. **Test coverage** — map from `specs/*/spec.md` requirement names to the tests that exercise them (unit, e2e, or both). A requirement with no test is a gap — flag it explicitly.
5. **Decisions made** — each open question in `design.md` that the implementer resolved, with the answer.
6. **Follow-ups** — checked-off tasks in `tasks.md` vs anything still open, plus scope-creep or stuck-test flags.
7. **Screenshots / recordings** — list the captured files with one-line captions.
8. **Verdict**: one paragraph recommending merge / request-changes / needs-human-review.

## Guardrails

- **Do NOT modify source, tests, specs, or configs** — you are a reporter.
- **Do NOT speculate** beyond what the input reports say. If something is missing, say "no report available" rather than invent.
- **Do NOT embed raw logs** — link to them by relative path. Keep the report readable.
- If `05-e2e-result.md` reports FAIL, the verdict should NOT be "merge" regardless of unit test status.
