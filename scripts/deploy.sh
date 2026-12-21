#!/bin/sh
# Deploys a release without taking the site down.
#
# The site runs in two slots of docker-compose.yml, the same image: `mlbb` on
# port 3003 (the primary) and `mlbb-b` on port 3004 (a standby). nginx proxies
# to the primary and falls back to the standby, and the bot reaches the site as
# `mlbb`: so a release always ends with the primary serving. The script builds
# the image, starts the release in the standby while the primary keeps
# serving, then recreates the primary on the release (the standby answers in
# the meantime) and stops the standby once the primary answers on
# /api/health. If a release never answers, the slot already serving keeps
# serving.
#
#   sh scripts/deploy.sh             build, then roll the release out
#   sh scripts/deploy.sh --no-build  roll out again only (after a .env change)
#
# The database and the bot, when the `bot` profile is on, are updated with a
# plain `up -d`: the bot reconnects on its own and Postgres only restarts
# when its definition changes.
set -eu

cd "$(dirname "$0")/.."

BUILD=1
[ "${1:-}" = "--no-build" ] && BUILD=0

PORT_A="${PORT:-3003}"
PORT_B="${PORT_B:-3004}"
WAIT_SECONDS="${DEPLOY_WAIT_SECONDS:-180}"

running() {
  [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null || echo false)" = "true" ]
}

answers() {
  curl -fsS -o /dev/null --max-time 3 "http://127.0.0.1:$1/api/health"
}

if [ "$BUILD" = 1 ]; then
  docker compose build mlbb
fi

# The other services of the active profiles (the database and the bot with
# COMPOSE_PROFILES=bot) follow the usual way: `up -d` only recreates what
# changed.
OTHERS="$(docker compose config --services | grep -vx -e mlbb -e mlbb-b || true)"
if [ -n "$OTHERS" ]; then
  if [ "$BUILD" = 1 ]; then
    # shellcheck disable=SC2086
    docker compose up -d --build $OTHERS
  else
    # shellcheck disable=SC2086
    docker compose up -d $OTHERS
  fi
fi

# Waits until the slot answers on its port; on failure, stops it and exits.
wait_for() {
  slot="$1" port="$2" fallback="$3"
  elapsed=0
  until answers "$port"; do
    if ! running "$slot" || [ "$elapsed" -ge "$WAIT_SECONDS" ]; then
      echo "The release in $slot does not answer: it is stopped, $fallback keeps serving." >&2
      docker compose logs --tail 60 "$slot" >&2 || true
      docker compose stop "$slot" >/dev/null 2>&1 || true
      exit 1
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  echo "$slot answers after ${elapsed}s."
}

if ! running mlbb && ! running mlbb-b; then
  # Nothing running (first start, or after a reboot without restart): start
  # the primary slot and stop there.
  docker compose up -d --no-deps mlbb
  echo "Started mlbb (no slot was running)."
  exit 0
fi

# 1. The standby takes the release while the primary keeps serving. Skipped
#    when only the standby is running (an earlier run stopped half-way): it
#    keeps serving the previous release while the primary is recreated.
if running mlbb; then
  echo "Serving: mlbb. Starting the release in mlbb-b (port $PORT_B)."
  docker compose up -d --no-deps --force-recreate mlbb-b
  wait_for mlbb-b "$PORT_B" mlbb
  # A few seconds for the requests the primary is serving to finish.
  sleep 5
fi

# 2. The primary is recreated on the release; nginx sends the traffic to the
#    standby until it answers again (it retries the primary every 2 s).
echo "Starting the release in mlbb (port $PORT_A)."
docker compose up -d --no-deps --force-recreate -t 20 mlbb
wait_for mlbb "$PORT_A" mlbb-b

# 3. The standby is no longer needed.
sleep 5
docker compose stop -t 20 mlbb-b
echo "Done: mlbb serves, mlbb-b is stopped."
