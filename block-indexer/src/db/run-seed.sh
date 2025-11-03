#!/bin/sh
set -eu

echo "[seeder] Listing /ops:"
ls -la /ops || true

echo "[seeder] Checking psql in PATH…"
command -v psql || { echo "[seeder] psql NOT FOUND in PATH"; exit 127; }
psql --version || true

if [ -f /ops/seed.sql ]; then
  echo "[seeder] Seeding from /ops/seed.sql"
  env PGPASSWORD="${POSTGRES_PASSWORD}" psql \
    -v ON_ERROR_STOP=1 \
    -h "${POSTGRES_HOST:-db}" \
    -U "${POSTGRES_USER}" \
    -d "${POSTGRES_DB}" \
    -f /ops/seed.sql
  echo "[seeder] Seed completed."
else
  echo "[seeder] No /ops/seed.sql found."
fi
