#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${POSTGRES_ROOT:-$SCRIPT_DIR/.postgres}"
DATA="$ROOT/data"
PORT="${DB_PORT:-5440}"
PG_BIN="${PG_BIN:-}"
LOG_FILE="$ROOT/postgres.log"

mkdir -p "$ROOT"

if [[ -z "$PG_BIN" ]]; then
  for candidate in /usr/lib/postgresql/*/bin; do
    if [[ -x "$candidate/pg_ctl" && -x "$candidate/initdb" ]]; then
      PG_BIN="$candidate"
    fi
  done
fi

if [[ -z "$PG_BIN" && -x "$(command -v pg_ctl 2>/dev/null || true)" ]]; then
  PG_BIN="$(dirname "$(command -v pg_ctl)")"
fi

if [[ -z "$PG_BIN" || ! -x "$PG_BIN/pg_ctl" || ! -x "$PG_BIN/initdb" ]]; then
  echo "PostgreSQL binaries not found. Install postgresql or set PG_BIN=/path/to/postgresql/bin." >&2
  exit 1
fi

if [[ ! -d "$DATA/base" ]]; then
  "$PG_BIN/initdb" -D "$DATA" --encoding=UTF8 --locale=C --auth-local=trust --auth-host=trust
fi

if ! "$PG_BIN/pg_isready" -h 127.0.0.1 -p "$PORT" -d postgres >/dev/null 2>&1; then
  "$PG_BIN/pg_ctl" -D "$DATA" -l "$LOG_FILE" -o "-p ${PORT} -h 127.0.0.1 -k ${ROOT}" start
fi

touch "$LOG_FILE"
tail -n 80 -F "$LOG_FILE"
