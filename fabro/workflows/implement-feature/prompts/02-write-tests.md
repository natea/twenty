# Write Failing Tests (TDD red phase)

You are writing **unit and integration tests** for `{{ inputs.feature }}` BEFORE the feature exists. The tests must fail now and pass once the implementation is done. This is the **red** phase of red-green-refactor.

## Input

- `fabro-artifacts/reports/01-change-summary.md` — what the feature does
- `openspec/changes/{{ inputs.feature }}/specs/*/spec.md` — the authoritative list of requirements and scenarios. **Each `#### Scenario:` block is a potential test case.**
- `openspec/changes/{{ inputs.feature }}/design.md` — design decisions that inform test structure

## Steps

1. Open each `specs/*/spec.md` in the change. Enumerate all `### Requirement:` blocks and their `#### Scenario:` WHEN/THEN pairs.
2. For every scenario, write at least one unit or integration test. Follow the existing test conventions in the affected package(s):
   - **twenty-front**: `*.test.tsx` next to the component or hook, using `@testing-library/react` + `@testing-library/user-event`. Story files are separate; this step is for unit tests, not Storybook stories.
   - **twenty-server**: `*.spec.ts` next to the service/resolver, using Jest. For resolver tests, use the existing NestJS test harness patterns.
3. Organize tests under `describe('<Requirement name>', () => { it('<Scenario name>', ...) })` so the test output maps 1:1 onto spec requirements.
4. Where the scenario describes a DOM interaction (e.g. "click chip → list updates"), write it as a React Testing Library integration test — assert on visible text, ARIA roles, or the rendered DOM, not on implementation details like class names or internal state.
5. After writing, produce a plain-text file at `fabro-artifacts/tests-to-run.txt` listing one test file/pattern per line in the format `twenty-front::<relative path or test name pattern>` or `twenty-server::<pattern>`. The `run-unit-tests.sh` script reads this file to run just these tests, which is much faster than the full suite. Example:
   ```
   twenty-front::src/modules/views/components/__tests__/SavedViewChips.test.tsx
   twenty-front::src/modules/views/utils/__tests__/isViewStateEqual.test.ts
   twenty-server::src/engine/.../updateUserLastViewedView.resolver.spec.ts
   ```

## Guardrails

- **The implementation does not exist yet.** Your tests MUST reference imports/components/functions that you expect to exist. If a test can pass without the feature existing, it's not a real test — rewrite it.
- **Do NOT stub out the feature** under test. Mock external dependencies (network, DB clients) but not the code being specified.
- **Do NOT edit production source** in this phase. Only create `*.test.tsx` / `*.spec.ts` files and the `fabro-artifacts/tests-to-run.txt` manifest.
- **Do NOT modify `package.json`, `tsconfig.*.json`, `jest.config.*`**, etc. — use the existing test infrastructure unchanged.
- If you discover a scenario that is untestable at the unit level (e.g. purely visual, multi-page flows), SKIP it here and add it to `fabro-artifacts/reports/02-e2e-candidates.md` — the e2e phase will cover it.

## Output

- New `*.test.tsx` / `*.spec.ts` files in the right package directories.
- `fabro-artifacts/tests-to-run.txt` with the ordered list.
- `fabro-artifacts/reports/02-tests-written.md` — one line per test with the requirement name it maps to.
- `fabro-artifacts/reports/02-e2e-candidates.md` — scenarios deferred to e2e (optional, can be empty).

When done, these tests MUST fail (because the feature doesn't exist yet). The next stage verifies that.
