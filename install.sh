#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT/backend"
FRONTEND_DIR="$ROOT/frontend"

copy_env_if_missing() {
  local example_file="$1"
  local env_file="$2"

  if [[ ! -f "$env_file" ]]; then
    cp "$example_file" "$env_file"
    echo "Created $env_file from example."
  else
    echo "Keeping existing $env_file."
  fi
}

load_backend_env() {
  set -a
  # shellcheck disable=SC1091
  . "$BACKEND_DIR/.env"
  set +a
}

require_command() {
  local command_name="$1"
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Missing command: $command_name" >&2
    exit 1
  fi
}

wait_for_postgres() {
  local attempts="${DB_WAIT_ATTEMPTS:-30}"
  local sleep_seconds="${DB_WAIT_SLEEP_SECONDS:-2}"

  for attempt in $(seq 1 "$attempts"); do
    if pg_isready -h "${DB_HOST:-127.0.0.1}" -p "${DB_PORT:-5440}" -d postgres >/dev/null 2>&1; then
      return 0
    fi

    echo "Waiting for PostgreSQL (${attempt}/${attempts})..."
    sleep "$sleep_seconds"
  done

  echo "PostgreSQL did not become ready." >&2
  exit 1
}

sql_escape() {
  printf "%s" "$1" | sed "s/'/''/g"
}

ensure_database() {
  local db_name="${DB_NAME:-whaticket_segundo}"
  local db_user="${DB_USER:-whaticket}"
  local db_pass="${DB_PASS:-whaticket}"
  local escaped_pass

  escaped_pass="$(sql_escape "$db_pass")"

  psql -h "${DB_HOST:-127.0.0.1}" -p "${DB_PORT:-5440}" -U postgres -d postgres -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${db_user}') THEN
    CREATE ROLE "${db_user}" LOGIN PASSWORD '${escaped_pass}';
  ELSE
    ALTER ROLE "${db_user}" WITH LOGIN PASSWORD '${escaped_pass}';
  END IF;
END
\$\$;
SELECT 'CREATE DATABASE "${db_name}" OWNER "${db_user}"'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${db_name}')\gexec
SQL
}

install_dependencies() {
  echo "Installing backend dependencies..."
  (cd "$BACKEND_DIR" && npm ci)

  echo "Installing frontend dependencies..."
  (cd "$FRONTEND_DIR" && npm ci)
}

build_if_requested() {
  if [[ "${BUILD:-false}" != "true" ]]; then
    echo "Skipping build because BUILD is not true. Existing dist/build will be used."
    return
  fi

  echo "Building backend..."
  (cd "$BACKEND_DIR" && npm run build)

  echo "Building frontend..."
  (cd "$FRONTEND_DIR" && NODE_OPTIONS=--max-old-space-size=6144 npx craco build)
}

run_migrations() {
  echo "Running database migrations..."
  (cd "$BACKEND_DIR" && npx sequelize db:migrate)
}

start_pm2() {
  local backend_port="${PORT:-8091}"
  local frontend_port="${SERVER_PORT:-3251}"
  local db_port="${DB_PORT:-5440}"
  local postgres_name="whaticket-pro-postgres-${db_port}"
  local backend_name="whaticket-pro-backend-${backend_port}"
  local frontend_name="whaticket-pro-frontend-${frontend_port}"

  pm2 delete "$postgres_name" >/dev/null 2>&1 || true
  pm2 delete "$backend_name" >/dev/null 2>&1 || true
  pm2 delete "$frontend_name" >/dev/null 2>&1 || true

  pm2 start "$ROOT/ecosystem.local.config.js" --only "$postgres_name"
  wait_for_postgres
  ensure_database
  run_migrations
  pm2 start "$ROOT/ecosystem.local.config.js" --only "$backend_name"
  pm2 start "$ROOT/ecosystem.local.config.js" --only "$frontend_name"
  pm2 save
}

main() {
  require_command node
  require_command npm
  require_command pm2
  require_command psql
  require_command pg_isready
  require_command redis-cli

  copy_env_if_missing "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  copy_env_if_missing "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"

  chmod +x "$ROOT/start-local-postgres.sh"

  load_backend_env

  if ! redis-cli -u "${REDIS_URI:-redis://127.0.0.1:6379/2}" ping >/dev/null 2>&1; then
    echo "Redis is not responding. Start Redis before continuing." >&2
    exit 1
  fi

  install_dependencies
  build_if_requested
  start_pm2

  echo
  echo "Install complete."
  echo "Frontend: ${FRONTEND_URL:-http://localhost:3251}"
  echo "Backend health: ${BACKEND_URL:-http://localhost:8091}/health"
  echo "PM2 status: pm2 list"
}

main "$@"
