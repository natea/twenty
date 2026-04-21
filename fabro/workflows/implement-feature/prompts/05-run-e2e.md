# Run Vibium E2E Tests

The dev stack (twenty-front, twenty-server, twenty-worker) is already running — the `start_services` stage launched it and confirmed ports 3000 and 3001 are listening before handing off to you.

Your job is to execute the e2e script written in the previous stage and report results.

## Input

- `fabro-artifacts/e2e-tests.sh` — the executable test script from `generate_e2e`
- `fabro-artifacts/reports/04-e2e-plan.md` — the human-readable plan of what it tests

## Steps

1. Sanity-check that the dev stack is up:
   ```
   curl -sf http://localhost:3001/ && echo "front OK"
   curl -sf http://localhost:3000/healthz && echo "server OK"
   ```
   If either fails, abort — don't try to start the stack yourself (see guardrails). Write the failure to `fabro-artifacts/reports/05-e2e-result.md` and finish.
2. Execute `bash fabro-artifacts/e2e-tests.sh 2>&1 | tee fabro-artifacts/reports/05-e2e-output.log`.
3. If the script exits non-zero:
   - Read the log and identify which step failed.
   - Look at the screenshots in `fabro-artifacts/screenshots/` for visual confirmation of the failure.
   - Do NOT re-run the script silently. Record the failure in your report instead.
4. If the script exits zero:
   - Confirm the recording `.zip` was produced and has non-zero size.
   - Confirm the expected screenshots were created (compare to the list in `04-e2e-plan.md`).

## Guardrails

- **Do NOT start the dev stack.** It's already up. If it's down, something upstream broke and the right response is to report and exit, not to paper over it.
- **Do NOT spawn background shells** (`yarn start &`, `until grep ...`). The script from stage 4 doesn't need any, and fabro's run can deadlock if you leave orphan children.
- **Do NOT modify `fabro-artifacts/e2e-tests.sh`** — if it's buggy, report that; a human will revise the generator prompt for next time.
- **Do NOT edit production code** in this stage — you're running tests, not fixing them.
- **Do NOT retry flaky steps indefinitely.** If the script produced a bad test, the right move is to record that and finish.

## Login credentials

Twenty dev: `tim@apple.dev` for both email and password. Both fields are usually already prefilled on `/welcome`; the script should re-fill explicitly as a precaution.

## Output

- Populated `fabro-artifacts/screenshots/*.png` (annotated where the spec requested)
- Populated `fabro-artifacts/recordings/*.zip`
- `fabro-artifacts/reports/05-e2e-output.log` — raw script stdout+stderr
- `fabro-artifacts/reports/05-e2e-result.md` — summary:
  - Overall status (PASS / FAIL / PARTIAL)
  - One bullet per planned scenario, with ✅ / ❌ / ⏭ and a one-line note
  - For failures, point at the screenshot(s) that show the state
  - Any environment observations (slow responses, console errors via `vibium eval "console.log"`, etc.)
