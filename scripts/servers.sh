#!/usr/bin/env bash
#
# Start, stop, restart, or check the Todo app's servers (Linux / WSL).
#
# Controls two processes:
#   - backend:  FastAPI via uvicorn (uv run)
#   - frontend: Vite dev server (--mode dev) or Vite preview of the built
#               dist/ (--mode prod)
#
# PIDs and logs live in scripts/.run/. Stopping kills the whole process tree
# (uvicorn's reloader, Vite's child process).
#
# Usage:
#   ./scripts/servers.sh start|stop|restart|status
#                        [--mode dev|prod]
#                        [--backend-port N] [--frontend-port N]
#
# Examples:
#   ./scripts/servers.sh start
#   ./scripts/servers.sh status
#   ./scripts/servers.sh restart --mode prod
#   ./scripts/servers.sh stop

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$REPO_ROOT/backend"
FRONTEND_DIR="$REPO_ROOT/frontend"
RUN_DIR="$SCRIPT_DIR/.run"
mkdir -p "$RUN_DIR"

MODE="dev"
BACKEND_PORT=8000
FRONTEND_PORT=5173
DB_PATH=""

ACTION="${1:-}"
[[ $# -gt 0 ]] && shift || true

while [[ $# -gt 0 ]]; do
    case "$1" in
        --mode) MODE="$2"; shift 2 ;;
        --backend-port) BACKEND_PORT="$2"; shift 2 ;;
        --frontend-port) FRONTEND_PORT="$2"; shift 2 ;;
        --db-path) DB_PATH="$2"; shift 2 ;;
        *) echo "Unknown option: $1" >&2; exit 2 ;;
    esac
done

pid_file() { echo "$RUN_DIR/$1.pid"; }
log_file() { echo "$RUN_DIR/$1.log"; }

# Echo the live PID for a server, or nothing. Cleans up stale pid files.
server_pid() {
    local file; file="$(pid_file "$1")"
    [[ -f "$file" ]] || return 0
    local pid; pid="$(<"$file")"
    [[ -n "$pid" ]] || return 0
    if kill -0 "$pid" 2>/dev/null; then
        echo "$pid"
    else
        rm -f "$file"
    fi
}

# Recursively terminate a process and all of its descendants.
kill_tree() {
    local pid="$1" sig="${2:-TERM}" child
    for child in $(pgrep -P "$pid" 2>/dev/null || true); do
        kill_tree "$child" "$sig"
    done
    kill "-$sig" "$pid" 2>/dev/null || true
}

port_listening() {
    local port="$1"
    if command -v ss >/dev/null 2>&1; then
        ss -ltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]${port}\$"
    elif command -v lsof >/dev/null 2>&1; then
        lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
    else
        return 1
    fi
}

start_server() {
    local name="$1" dir="$2"; shift 2
    local existing; existing="$(server_pid "$name")"
    if [[ -n "$existing" ]]; then
        echo "$name already running (PID $existing)."
        return
    fi
    local log; log="$(log_file "$name")"
    # exec inside the subshell so $! is the real command PID (no extra wrapper).
    ( cd "$dir" && exec "$@" >"$log" 2>&1 </dev/null ) &
    local pid=$!
    echo "$pid" > "$(pid_file "$name")"
    echo "Started $name (PID $pid) -> $log"
}

stop_server() {
    local name="$1"
    local pid; pid="$(server_pid "$name")"
    if [[ -z "$pid" ]]; then
        echo "$name is not running."
        return
    fi
    kill_tree "$pid" TERM
    rm -f "$(pid_file "$name")"
    echo "Stopped $name (PID $pid)."
}

start_all() {
    # The backend process inherits TODO_DB_PATH; main.py reads it to locate the
    # database, so data can live outside the versioned package dir.
    if [[ -z "$DB_PATH" && "$MODE" == "prod" ]]; then
        # Match deploy's default: a data/ dir beside the package, shared across
        # releases, so a manual restart points at the same persistent DB.
        DB_PATH="$(dirname "$REPO_ROOT")/data/todos.db"
    fi
    if [[ -n "$DB_PATH" ]]; then
        export TODO_DB_PATH="$DB_PATH"
        echo "Database: $DB_PATH"
    fi

    # Disable the interactive API docs in production. main.py reads this env var;
    # an explicit TODO_ENABLE_DOCS set by the caller is respected.
    if [[ "$MODE" == "prod" && -z "${TODO_ENABLE_DOCS:-}" ]]; then
        export TODO_ENABLE_DOCS=0
        echo "API docs: disabled (prod)"
    fi

    # Fail fast if the environment isn't prepared or a port is already taken, so
    # we never report a server as "Started" when it is about to die immediately.
    if [[ ! -d "$BACKEND_DIR/.venv" ]]; then
        echo "Error: backend venv not found. Run ./scripts/deploy.sh (prod) or 'uv sync' in backend/ (dev) first." >&2
        exit 1
    fi
    for p in "$BACKEND_PORT" "$FRONTEND_PORT"; do
        if port_listening "$p"; then
            echo "Error: port $p is already in use. Stop the other process or choose another port." >&2
            exit 1
        fi
    done

    # --no-sync: run in the already-prepared venv without mutating it. Syncing
    # is the job of setup (uv sync) and deploy (uv sync --no-dev), so starting
    # never reinstalls deps or collides with the concurrent frontend start.
    local backend_cmd=(uv run --no-sync uvicorn main:app --port "$BACKEND_PORT")
    [[ "$MODE" == "dev" ]] && backend_cmd+=(--reload)
    start_server backend "$BACKEND_DIR" "${backend_cmd[@]}"

    if [[ "$MODE" == "dev" ]]; then
        # Dev: Vite dev server with hot reload.
        start_server frontend "$FRONTEND_DIR" \
            npm run dev -- --port "$FRONTEND_PORT" --strictPort
    else
        # Prod: serve the pre-built static bundle with Python's stdlib server
        # (no Node needed at runtime). Uses the backend's uv-managed Python.
        if [[ ! -d "$FRONTEND_DIR/dist" ]]; then
            echo "Error: frontend/dist not found. Run ./scripts/build.sh first." >&2
            exit 1
        fi
        start_server frontend "$FRONTEND_DIR" \
            uv run --no-sync --project "$BACKEND_DIR" python -m http.server "$FRONTEND_PORT" \
            --directory "$FRONTEND_DIR/dist"
    fi

    echo
    echo "Backend:  http://localhost:$BACKEND_PORT"
    echo "Frontend: http://localhost:$FRONTEND_PORT"
}

stop_all() {
    stop_server frontend
    stop_server backend
}

show_status() {
    printf '%-9s %-8s %-7s %-5s %-9s\n' Server Status PID Port Listening
    for entry in "backend:$BACKEND_PORT" "frontend:$FRONTEND_PORT"; do
        local name="${entry%%:*}" port="${entry##*:}" pid st lst
        pid="$(server_pid "$name")"
        if [[ -n "$pid" ]]; then st=running; else st=stopped; pid='-'; fi
        if port_listening "$port"; then lst=yes; else lst=no; fi
        printf '%-9s %-8s %-7s %-5s %-9s\n' "$name" "$st" "$pid" "$port" "$lst"
    done
}

case "$ACTION" in
    start) start_all ;;
    stop) stop_all ;;
    restart)
        stop_all
        sleep 0.5   # let the ports free up
        start_all
        ;;
    status) show_status ;;
    *)
        echo "Usage: $0 start|stop|restart|status [--mode dev|prod] [--backend-port N] [--frontend-port N] [--db-path PATH]" >&2
        exit 2
        ;;
esac
