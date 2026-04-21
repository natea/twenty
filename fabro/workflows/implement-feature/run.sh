#!/usr/bin/env bash
# Run the implement-feature workflow with a chosen feature.
# Usage: ./fabro/workflows/implement-feature/run.sh <feature> [extra fabro args]
# Example: ./fabro/workflows/implement-feature/run.sh companies-saved-views --no-retro
set -eu

if [ $# -lt 1 ]; then
  echo "Usage: $0 <feature-name> [extra fabro run args]" >&2
  echo "  <feature-name> is the folder under openspec/changes/" >&2
  exit 2
fi

FEATURE="$1"; shift

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TOML="$SCRIPT_DIR/workflow.toml"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ ! -d "$REPO_ROOT/openspec/changes/$FEATURE" ]; then
  echo "ERROR: openspec/changes/$FEATURE does not exist." >&2
  echo "Available changes:" >&2
  ls "$REPO_ROOT/openspec/changes" | sed 's/^/  /' >&2
  exit 2
fi

# Rewrite the feature line in the TOML. This is idempotent — always writes the
# current requested feature.
if grep -qE '^feature = "' "$TOML"; then
  # macOS sed needs -i '' ; GNU sed accepts -i without arg. Pick the right one.
  if sed --version >/dev/null 2>&1; then
    sed -i "s/^feature = \".*\"/feature = \"$FEATURE\"/" "$TOML"
  else
    sed -i '' "s/^feature = \".*\"/feature = \"$FEATURE\"/" "$TOML"
  fi
else
  echo "ERROR: no [run.inputs].feature line in $TOML" >&2
  exit 3
fi

echo "--- feature set to: $FEATURE"
echo "--- running: fabro run $TOML $*"
exec fabro run "$TOML" "$@"
