#!/usr/bin/env bash
# Creates/refreshes a LOCAL Postgres database that emulates Supabase for tests and dev.
# Usage: DATABASE_URL=postgres://postgres@127.0.0.1:54329/bootcamp scripts/setup-local-db.sh [--reset]
set -euo pipefail
: "${DATABASE_URL:?set DATABASE_URL to a local postgres database}"
export PGOPTIONS="-c client_min_messages=warning"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ADMIN_URL="${DATABASE_URL%/*}/postgres"
DB_NAME="${DATABASE_URL##*/}"
if [[ "${1:-}" == "--reset" ]]; then
  psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -q -c "drop database if exists \"$DB_NAME\" with (force)"
fi
psql "$ADMIN_URL" -tAc "select 1 from pg_database where datname='$DB_NAME'" | grep -q 1 || psql "$ADMIN_URL" -q -c "create database \"$DB_NAME\""
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT/supabase/local-shim.sql"
# Fresh database: every migration in order, then the seed (the reading-only
# migration finds nothing to remove before the seed exists).
for f in "$ROOT"/supabase/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"; done
for f in "$ROOT"/supabase/seed/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"; done
echo "Local database ready: $DATABASE_URL"
