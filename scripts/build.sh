#!/usr/bin/env bash
#
# BUILD stage: produce a versioned, self-contained release package (Linux / WSL).
#
# Builds the frontend (Vite) and assembles an immutable artifact containing the
# backend source, the built frontend, and the run scripts, then tars it to
# dist/todo-app-<version>.tar.gz.
#
# This does NOT touch any server. To run the app, copy the tarball to the
# target host, extract it, and run the in-package ./scripts/deploy.sh.
#
# Usage:
#   ./scripts/build.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$REPO_ROOT/backend"
FRONTEND_DIR="$REPO_ROOT/frontend"
DIST_DIR="$REPO_ROOT/dist"
STAGE_ROOT="$REPO_ROOT/build"

# --- Version (single source of truth: backend/pyproject.toml) ---------------
VERSION="$(grep -m1 -E '^\s*version\s*=' "$BACKEND_DIR/pyproject.toml" \
    | sed -E 's/.*"([^"]+)".*/\1/' | tr -d '[:space:]')"
if [[ -z "$VERSION" ]]; then
    echo "Could not read version from backend/pyproject.toml" >&2
    exit 1
fi
NAME="todo-app-$VERSION"
echo "==> Building $NAME"

# --- Frontend build ---------------------------------------------------------
echo "==> Frontend: install + build (Vite)..."
cd "$FRONTEND_DIR"
if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
npm run build
cd "$REPO_ROOT"

# --- Assemble the staging tree ----------------------------------------------
echo "==> Assembling package..."
STAGE="$STAGE_ROOT/$NAME"
rm -rf "$STAGE"
mkdir -p "$STAGE/backend" "$STAGE/frontend" "$STAGE/scripts"

# Backend source only (no .venv, db, caches).
for item in main.py pyproject.toml uv.lock; do
    [[ -f "$BACKEND_DIR/$item" ]] && cp "$BACKEND_DIR/$item" "$STAGE/backend/"
done

# Built frontend (static files only).
cp -r "$FRONTEND_DIR/dist" "$STAGE/frontend/dist"

# Run scripts shipped inside the package.
for item in deploy.ps1 deploy.sh servers.ps1 servers.sh; do
    cp "$SCRIPT_DIR/$item" "$STAGE/scripts/"
done

echo "$VERSION" > "$STAGE/VERSION"

# --- Tar it -----------------------------------------------------------------
mkdir -p "$DIST_DIR"
TARBALL="$DIST_DIR/$NAME.tar.gz"
rm -f "$TARBALL"
tar -czf "$TARBALL" -C "$STAGE_ROOT" "$NAME"

echo "Package created: $TARBALL"
echo "Deploy it with: extract, then ./scripts/deploy.sh (inside the package)."
