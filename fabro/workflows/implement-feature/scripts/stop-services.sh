#!/usr/bin/env bash
# Kill the processes started by start-services.sh. Idempotent — no-op if nothing
# is running.
set -u

PIDFILE=fabro-artifacts/service-pids
if [ ! -f "$PIDFILE" ]; then
  echo "No $PIDFILE — nothing to stop"
  exit 0
fi

while read -r PID NAME; do
  [ -z "${PID:-}" ] && continue
  if kill -0 "$PID" 2>/dev/null; then
    echo "Killing $NAME (PID $PID) and descendants"
    # Send TERM to the whole process group (nx spawns children)
    pkill -TERM -P "$PID" 2>/dev/null || true
    kill -TERM "$PID" 2>/dev/null || true
  else
    echo "$NAME (PID $PID) already gone"
  fi
done < "$PIDFILE"

# Give them 5s to exit gracefully, then SIGKILL survivors
sleep 5
while read -r PID NAME; do
  [ -z "${PID:-}" ] && continue
  if kill -0 "$PID" 2>/dev/null; then
    echo "Force-killing $NAME (PID $PID)"
    pkill -KILL -P "$PID" 2>/dev/null || true
    kill -KILL "$PID" 2>/dev/null || true
  fi
done < "$PIDFILE"

rm -f "$PIDFILE"
echo "Stack stopped"
