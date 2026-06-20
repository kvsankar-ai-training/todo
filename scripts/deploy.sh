#!/usr/bin/env bash
#
# RUN stage: install dependencies and start the app from a release package.
#
# Meant to be run on the target host after extracting a todo-app-<version>.tar.gz
# produced by build.sh. It installs the backend's production dependencies with
# uv and starts both servers in production mode (the frontend is served as
# static files, so Node is not required at runtime).
#
# Requires uv on the host: https://docs.astral.sh/uv/
#
# Usage:
#   ./scripts/deploy.sh [--backend-port N] [--frontend-port N] [--db-path PATH]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PACKAGE_ROOT/backend"

BACKEND_PORT=8000
FRONTEND_PORT=5173
DB_PATH=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --backend-port) BACKEND_PORT="$2"; shift 2 ;;
        --frontend-port) FRONTEND_PORT="$2"; shift 2 ;;
        --db-path) DB_PATH="$2"; shift 2 ;;
        *) echo "Unknown option: $1" >&2; exit 2 ;;
    esac
done

# Default the DB to <parent-of-package>/data/todos.db. Releases unzipped as
# siblings then share one persistent database outside the versioned dirs.
if [[ -z "$DB_PATH" ]]; then
    DB_PATH="$(dirname "$PACKAGE_ROOT")/data/todos.db"
fi
mkdir -p "$(dirname "$DB_PATH")"

VERSION="unknown"
[[ -f "$PACKAGE_ROOT/VERSION" ]] && VERSION="$(cat "$PACKAGE_ROOT/VERSION")"
echo "==> Deploying todo-app $VERSION"
echo "==> Database: $DB_PATH"

# Install only runtime dependencies (creates backend/.venv on this host).
echo "==> Backend: uv sync --no-dev..."
(cd "$BACKEND_DIR" && uv sync --no-dev)

# Start both servers in production mode.
echo "==> Starting servers (prod)..."
"$SCRIPT_DIR/servers.sh" start --mode prod \
    --backend-port "$BACKEND_PORT" --frontend-port "$FRONTEND_PORT" --db-path "$DB_PATH"

echo
echo "Deployed. Manage with: ./scripts/servers.sh status --mode prod  (or stop|restart)"
