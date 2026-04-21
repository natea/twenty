#!/usr/bin/env bash
# TDD red-phase check: run the tests and REQUIRE at least one failure.
# Exit 0 means "tests are red as expected" (workflow continues).
# Exit non-zero means either (a) tests unexpectedly pass or (b) infra error.
set -u

LOG=fabro-artifacts/reports/verify-red.log
mkdir -p fabro-artifacts/reports
: > "$LOG"

echo "=== TDD red-phase verification ===" | tee -a "$LOG"
bash fabro/workflows/implement-feature/scripts/run-unit-tests.sh 2>&1 | tee -a "$LOG"
RC=${PIPESTATUS[0]}

if [ "$RC" -ne 0 ]; then
  echo "PASS — tests are red (exit $RC). Feature not yet implemented, as expected." | tee -a "$LOG"
  exit 0
else
  echo "FAIL — tests passed on red phase. Either (a) the test you wrote doesn't actually exercise the new behavior, or (b) the feature is already implemented. Inspect fabro-artifacts/reports/unit-tests.log." | tee -a "$LOG"
  exit 1
fi
