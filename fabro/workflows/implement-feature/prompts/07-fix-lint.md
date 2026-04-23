# Fix Lint & Typecheck Issues

The unit tests pass but `lint:diff-with-main` or `typecheck` reported problems. Fix them.

## Input

- `fabro-artifacts/reports/lint-typecheck.log` — full output of the last lint + typecheck run

## Steps

1. Read the log. Issues come in two buckets:
   - **Lint errors/warnings** (ESLint + Linaria rules). Autofixable ones can be resolved with `npx nx lint:diff-with-main twenty-front --configuration=fix` (or `twenty-server`).
   - **Type errors** (tsc). Must be fixed by hand in the source.
2. For each issue, open the file, understand the cause, and apply a minimal targeted fix.
3. Prefer fixing the root cause over adding suppressions (`eslint-disable`, `@ts-expect-error`). Only suppress if you have a documented reason and leave a comment explaining it.
4. Do NOT change product behaviour — the unit tests passed, they must still pass after your edits.

## Guardrails

- **Do NOT disable entire rules** in config files. Per-line suppressions only, with a justification comment.
- **Do NOT downgrade TypeScript strictness.** Twenty bans `any`; use proper types or `unknown` + narrowing.
- **Do NOT pull in new dependencies** to dodge a lint rule. Use what's already installed.
- **Do NOT modify test files** to paper over issues — if a test has a lint error, fix the test properly.

## Output

- Edited source files with the minimal fixes.
- `fabro-artifacts/reports/07-fixes.md` — one bullet per issue you resolved, with the rule name and the fix.

This node will loop back to `lint_typecheck` automatically. It runs at most 3 times before the workflow bails with an error state.
