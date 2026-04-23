# Implement Feature (TDD green phase)

You are the implementing engineer. The tests for `{{ inputs.feature }}` have been written and are currently **red** (failing). Your job is to make them **green** — without weakening the tests.

## Input

- `fabro-artifacts/reports/01-change-summary.md` — the feature summary
- `openspec/changes/{{ inputs.feature }}/proposal.md`, `design.md`, `tasks.md`, `specs/*/spec.md` — full change specification
- `fabro-artifacts/reports/02-tests-written.md` — inventory of new tests
- `fabro-artifacts/reports/unit-tests.log` — last test run output (will be a failure on your first visit; should become a pass)
- **If you have been invoked more than once** (retry after a failing test run), re-read `fabro-artifacts/reports/unit-tests.log` to see exactly which tests are still failing and why.

## Steps

1. Read the test files from `fabro-artifacts/tests-to-run.txt` and understand what they expect.
2. Walk the `tasks.md` checklist. Implement the production code required to satisfy the tests, following the decisions in `design.md` and the conventions in the surrounding codebase.
3. Prefer minimal, spec-driven changes — no refactoring of unrelated code, no speculative generality.
4. Follow Twenty's conventions (from `CLAUDE.md`):
   - Functional components only, named exports, types over interfaces, no `any`.
   - Use existing helpers from `twenty-shared` (`isDefined`, `isNonEmptyString`, `isNonEmptyArray`) instead of hand-rolling type guards.
   - Linaria for styling; Jotai for global state; Apollo for GraphQL cache.
   - kebab-case filenames, PascalCase types (component props get `Props` suffix).
5. If you change entities, generate an instance command via `npx nx run twenty-server:database:migrate:generate --name <name> --type fast` (or `--type slow` for data migrations). Include both `up` and `down`.
6. If you change GraphQL schema, remember to note it — the workflow runs `graphql:generate` downstream; you can run it manually (`npx nx run twenty-front:graphql:generate --configuration=metadata`) if your tests depend on regenerated types.
7. As tasks in `openspec/changes/{{ inputs.feature }}/tasks.md` get done, check them off by replacing `- [ ]` with `- [x]` in that file.

## Retry behaviour

The `check_green` diamond after this step will loop back here if tests fail. You may be invoked up to 6 times.

- Each retry: re-read `fabro-artifacts/reports/unit-tests.log` and fix only the specific failures reported — do not undo work that already passed.
- If after 3 retries the same test is failing for the same reason, the test may be wrong. In that case write an analysis to `fabro-artifacts/reports/03-stuck-test.md` explaining why the test should be revised and proposing a fix, then still attempt to change the test to make it correct (not weaker — correct). Rare.

## Guardrails

- **Never weaken the tests.** Do not delete assertions, mock the feature itself, relax conditions, or stub to always-pass. If a test's expectation is wrong, update it to what it SHOULD assert, not to what the current implementation happens to emit.
- **Never change `jest.config.*`, `tsconfig.*.json`, `package.json` dependencies** unless the spec explicitly calls for it. Those are structural and have their own review path.
- **Do NOT commit or push** — fabro checkpoints each stage for you.
- **Do NOT run `yarn start`, `nx start`, or background watchers.** Unit tests run synchronously via `npx jest`. The workflow's own `start_services` stage handles the dev stack later, in isolation.
- **Scope guard:** only touch files the change's `tasks.md` or `design.md` references (or obvious consequences of those). If you find yourself wanting to edit something far from the spec, stop and write the reason to `fabro-artifacts/reports/03-scope-creep-flag.md` instead of doing it.

## Output

- New/modified production code implementing the feature.
- Updated `openspec/changes/{{ inputs.feature }}/tasks.md` with completed items checked off.
- `fabro-artifacts/reports/03-implementation-notes.md` — what you built, any design decisions you resolved from `design.md`'s open questions, any follow-ups for human review.

When you stop, the next stage runs the unit tests. Target: 0 failing, 0 errors.
