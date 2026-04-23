#!/usr/bin/env bash
# Start twenty-front + twenty-server + worker in the background, log to files,
# and wait up to TIMEOUT seconds for both ports to be listening.
# Writes PIDs to fabro-artifacts/service-pids so stop-services.sh can clean up.
set -u

LOG_DIR=fabro-artifacts/logs
mkdir -p "$LOG_DIR" fabro-artifacts

TIMEOUT=${TIMEOUT:-300}  # seconds to wait for readiness; 5 min default

echo "=== Starting Twenty dev stack (front + server + worker) ==="

# Start each in the background with nohup + setsid so they detach from this shell
nohup yarn nx start twenty-server \
  > "$LOG_DIR/twenty-server.log" 2>&1 &
SERVER_PID=$!
echo "$SERVER_PID server" > fabro-artifacts/service-pids

nohup yarn nx run twenty-server:worker \
  > "$LOG_DIR/twenty-worker.log" 2>&1 &
WORKER_PID=$!
echo "$WORKER_PID worker" >> fabro-artifacts/service-pids

nohup yarn nx start twenty-front \
  > "$LOG_DIR/twenty-front.log" 2>&1 &
FRONT_PID=$!
echo "$FRONT_PID front" >> fabro-artifacts/service-pids

echo "server=$SERVER_PID worker=$WORKER_PID front=$FRONT_PID"

# Poll for readiness with a finite timeout — never infinite. Exit fast on
# fatal errors in the child logs.
START=$(date +%s)
while :; do
  ELAPSED=$(($(date +%s) - START))
  if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
    echo "TIMEOUT after ${TIMEOUT}s — services did not come up"
    echo "--- last 30 lines of twenty-server.log ---"
    tail -30 "$LOG_DIR/twenty-server.log" 2>/dev/null
    echo "--- last 30 lines of twenty-front.log ---"
    tail -30 "$LOG_DIR/twenty-front.log" 2>/dev/null
    exit 1
  fi

  # Bail if either child has already died
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "twenty-server exited prematurely"; tail -30 "$LOG_DIR/twenty-server.log"; exit 1
  fi
  if ! kill -0 "$FRONT_PID" 2>/dev/null; then
    echo "twenty-front exited prematurely"; tail -30 "$LOG_DIR/twenty-front.log"; exit 1
  fi

  FRONT_OK=0; SERVER_OK=0
  curl -sf --max-time 2 http://localhost:3001/ >/dev/null 2>&1 && FRONT_OK=1
  curl -sf --max-time 2 http://localhost:3000/healthz >/dev/null 2>&1 && SERVER_OK=1

  if [ "$FRONT_OK" = 1 ] && [ "$SERVER_OK" = 1 ]; then
    echo "READY after ${ELAPSED}s (front=3001 server=3000)"
    exit 0
  fi

  sleep 3
done
