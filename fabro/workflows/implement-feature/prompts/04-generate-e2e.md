# Generate E2E Test Plan (Vibium)

The feature is implemented, unit-tested, and lint-clean. Now produce a plan and concrete script for end-to-end browser testing with Vibium. This stage does NOT run the browser — it just writes the plan. The next stage (`run_e2e`) will start the dev stack and execute it.

## Input

- `fabro-artifacts/reports/01-change-summary.md` — feature summary
- `openspec/changes/{{ inputs.feature }}/specs/*/spec.md` — scenarios; any of them marked as e2e candidates in step 2 belong here
- `fabro-artifacts/reports/02-e2e-candidates.md` (if it exists) — scenarios deliberately deferred from unit tests

## Scope

Write e2e scenarios that exercise:

1. **Happy path**: the primary user flow the feature enables (e.g. "user creates a saved view and switches to it").
2. **Cross-page persistence**: behaviour that only surfaces across reload/navigation (e.g. "last-used view restored after reload").
3. **Visible regressions in adjacent flows**: sanity-check that the feature didn't break a related screen. Keep this minimal — 1-2 checks.
4. **Scope guardrails from the spec**: any explicit "must NOT change" scenarios (e.g. "People list header must look identical to pre-change").

Skip:

- Pure unit-testable logic (validation rules, pure utilities, state reducers) — those live in Jest.
- Permutations that don't change UI — test one representative, not ten variants.
- Anything requiring data you can't generate via the UI and API (the seed tim@apple.dev account's existing data is what you have).

## Auth assumption

Twenty dev login uses `tim@apple.dev` / `tim@apple.dev` (per https://docs.twenty.com/developers/contribute/capabilities/local-setup#step-8-use-twenty). The fields are usually prefilled on `/welcome` — but explicitly re-fill both then click Sign in in your scripts so a stale-session case doesn't break you.

## Output

Write a single runnable script to `fabro-artifacts/e2e-tests.sh` with:

- `set -eu`
- A `RUN_ID=$(date +%Y-%m-%d_%H-%M-%S)` at the top
- `mkdir -p fabro-artifacts/screenshots fabro-artifacts/recordings`
- `vibium record start` early and `vibium record stop -o fabro-artifacts/recordings/$RUN_ID-e2e.zip` at the end
- One `vibium` invocation per step, named clearly via echo before each step
- `vibium screenshot -o fabro-artifacts/screenshots/<step-id>.png --annotate` on every meaningful UI state
- `vibium stop` in a `trap` on exit so the browser always cleans up
- Each step's exit code is meaningful — the script exits non-zero if any step fails

Also write a plan doc to `fabro-artifacts/reports/04-e2e-plan.md` listing the scenarios the script covers, one per bullet, cross-referenced to the requirement name from the spec.

## Guardrails

- **Do NOT run the script yourself.** Just write it. The next stage runs it.
- **Do NOT start `yarn start`, `nx start`, or any dev-server yourself.** The workflow's `start_services` stage handles that.
- **Do NOT install software.** `vibium` is already on PATH (installed in the `install_deps` stage).
- **Do NOT write the script to poll indefinitely** waiting for anything (`until grep ... ; do sleep ...`) — use bounded waits like `vibium wait "<selector>" 10s`.
- All paths in the script MUST be relative to the worktree root (where fabro runs commands from).
