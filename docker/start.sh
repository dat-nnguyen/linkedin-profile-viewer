#!/bin/sh
set -eu

memcached_pid=""
if [ "${PROFILE_CACHE_ENABLED:-}" = "true" ]; then
  memcached -l 127.0.0.1 -p 11211 -U 0 -m 32 -c 64 &
  memcached_pid=$!
fi

node src/server.ts &
server_pid=$!

stop_server() {
  kill -TERM "$server_pid" 2>/dev/null || true
}
trap stop_server INT TERM

status=0
wait "$server_pid" || status=$?
if [ -n "$memcached_pid" ]; then
  kill -TERM "$memcached_pid" 2>/dev/null || true
  wait "$memcached_pid" 2>/dev/null || true
fi
exit "$status"
