#!/bin/sh

# Copy default logo to the frontend public folder if it doesn't exist
cp -rn /tmp/img/* /opt/app/frontend/public/img

# Auto-rename legacy Pingvin Share database on upgrade
DB_DIR="/opt/app/backend/data"
NEW_DB="$DB_DIR/gnome-share.db"
LEGACY_DB="$DB_DIR/pingvin-share.db"

if [ -z "$DATABASE_URL" ] && [ ! -f "$NEW_DB" ] && [ -f "$LEGACY_DB" ]; then
  echo "[entrypoint] Renaming pingvin-share.db -> gnome-share.db"
  for suffix in "" "-wal" "-shm" "-journal"; do
    if [ -f "${LEGACY_DB}${suffix}" ]; then
      if ! mv "${LEGACY_DB}${suffix}" "${NEW_DB}${suffix}"; then
        echo "[entrypoint] Warning: failed to rename ${LEGACY_DB}${suffix} -> ${NEW_DB}${suffix}" >&2
      fi
    fi
  done
fi

if [ "$CADDY_DISABLED" != "true" ]; then
  # Start Caddy
  echo "Starting Caddy..."
  if [ "$TRUST_PROXY" = "true" ]; then
    caddy run --adapter caddyfile --config /opt/app/reverse-proxy/Caddyfile.trust-proxy &
  else
    caddy run --adapter caddyfile --config /opt/app/reverse-proxy/Caddyfile &
  fi
  caddy=$!
else
  echo "Caddy is disabled. Skipping..."
fi

# Run the frontend server
PORT=3333 HOSTNAME=0.0.0.0 node frontend/server.js &
frontend=$!

# Run the backend server
(cd backend && exec npm run prod) &
backend=$!

# Docker restarts the container when this script ends. That happens straight away
# if a server has crashed. If the backend is running but not answering, it gets
# two minutes to recover first. The clock only starts after its first good answer,
# so that a long database upgrade at startup isn't interrupted.
last_answer=
while kill -0 $caddy $frontend $backend 2>/dev/null; do
  now=$(date +%s)
  if curl -fs -m 5 -o /dev/null "http://localhost:${BACKEND_PORT:-${PORT:-8080}}/api/health"; then
    last_answer=$now
  elif [ -n "$last_answer" ] && [ $((now - last_answer)) -ge 120 ]; then
    break
  fi
  sleep 5
done

echo "[entrypoint] A server has crashed or stopped answering. Exiting so that Docker restarts the container." >&2
exit 1
