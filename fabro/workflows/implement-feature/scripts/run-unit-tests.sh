#!/usr/bin/env bash
# Run unit tests across the packages touched by the feature.
# Gets a list from fabro-artifacts/tests-to-run.txt if present,
# otherwise runs the whole twenty-front + twenty-server suites.
set -u

LOG=fabro-artifacts/reports/unit-tests.log
mkdir -p fabro-artifacts/reports

run() {
  echo "+ $*" | tee -a "$LOG"
  "$@" 2>&1 | tee -a "$LOG"
  return ${PIPESTATUS[0]}
}

: > "$LOG"

if [ -s fabro-artifacts/tests-to-run.txt ]; then
  echo "Running targeted tests from fabro-artifacts/tests-to-run.txt" | tee -a "$LOG"
  FAIL=0
  while IFS= read -r pattern; do
    [ -z "$pattern" ] && continue
    case "$pattern" in
      twenty-front::*)
        p="${pattern#twenty-front::}"
        (cd packages/twenty-front && run npx jest "$p") || FAIL=1
        ;;
      twenty-server::*)
        p="${pattern#twenty-server::}"
        (cd packages/twenty-server && run npx jest "$p") || FAIL=1
        ;;
      *)
        # bare pattern: try both packages, OR'd success
        (cd packages/twenty-front && run npx jest "$pattern") || \
          (cd packages/twenty-server && run npx jest "$pattern") || FAIL=1
        ;;
    esac
  done < fabro-artifacts/tests-to-run.txt
  exit $FAIL
fi

# Fallback: full suite diff against main (fast subset)
echo "No tests-to-run.txt; running npx nx test for both packages" | tee -a "$LOG"
run npx nx test twenty-front || RC=$?
run npx nx test twenty-server || RC=${RC:-$?}
exit "${RC:-0}"
