#!/usr/bin/env bash
# Runs lint:diff-with-main + typecheck on both twenty-front and twenty-server.
# Fast because lint:diff-with-main only scans files changed vs main.
set -u

LOG=fabro-artifacts/reports/lint-typecheck.log
mkdir -p fabro-artifacts/reports
: > "$LOG"

run() {
  echo "+ $*" | tee -a "$LOG"
  "$@" 2>&1 | tee -a "$LOG"
  return ${PIPESTATUS[0]}
}

FAIL=0
run npx nx lint:diff-with-main twenty-front || FAIL=1
run npx nx lint:diff-with-main twenty-server || FAIL=1
run npx nx typecheck twenty-front || FAIL=1
run npx nx typecheck twenty-server || FAIL=1

if [ "$FAIL" -eq 0 ]; then
  echo "ALL GREEN" | tee -a "$LOG"
else
  echo "ISSUES FOUND — see log" | tee -a "$LOG"
fi
exit "$FAIL"
