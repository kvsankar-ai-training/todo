# Developer Guide

## Prerequisites

- [`uv`](https://docs.astral.sh/uv/) for the Python backend.
- [Node.js](https://nodejs.org/) (includes `npm`) for the Vite frontend.

## 1. Run the backend

```powershell
cd backend
uv sync                          # create the venv and install dependencies
uv run uvicorn main:app --reload
```

The API runs at <http://localhost:8000>, with interactive docs at
<http://localhost:8000/docs>.

## 2. Run the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev      # Vite dev server with hot reload
```

Vite prints a local URL (default <http://localhost:5173>). For a production
build run `npm run build` (output in `dist/`), then `npm run preview` to
serve it.

## Running the tests

The repo has three test suites:

```powershell
# Backend unit + API tests (pytest via uv)
uv run --project backend pytest

# Frontend unit tests (Vitest + jsdom)
npm --prefix frontend test

# End-to-end tests (Playwright drives the real frontend + backend)
cd e2e
npm install
npx playwright install chromium   # first run only
npx playwright test
```

Playwright starts the backend and frontend for you (the backend uses a
throwaway SQLite database via the `TODO_DB_PATH` override), so you don't need
the servers running beforehand.

## Build, package, deploy

The scripts follow the [twelve-factor](https://12factor.net/build-release-run)
separation of **build**, **release**, and **run**, with a distinct script for
each stage. Each comes in PowerShell (`.ps1`, Windows) and bash (`.sh`,
Linux / WSL); the artifacts they produce are identical.

| Script | Stage | What it does |
| ------ | ----- | ------------ |
| `scripts/build.{ps1,sh}`   | **build**   | Builds the frontend and assembles a versioned, self-contained archive in `dist/`. Touches no servers. |
| `scripts/deploy.{ps1,sh}`  | **run**     | Shipped *inside* the package. On the target host it installs runtime deps and starts the app. |
| `scripts/servers.{ps1,sh}` | **run**     | Low-level process control: `start \| stop \| restart \| status`. |

### 1. Build a release package

```powershell
./scripts/build.ps1     # Windows  -> dist/todo-app-<version>.zip
```

```bash
./scripts/build.sh      # Linux/WSL -> dist/todo-app-<version>.tar.gz
```

The version comes from `backend/pyproject.toml`. The archive contains the
backend source, the built frontend (`frontend/dist`), the run scripts, and a
`VERSION` file. It is immutable — to change anything, build a new version.

### 2. Deploy on the target host

Copy the archive to the host (which needs [`uv`](https://docs.astral.sh/uv/)),
extract it, and run the in-package deploy script:

```bash
tar -xzf todo-app-1.0.0.tar.gz
cd todo-app-1.0.0
./scripts/deploy.sh                 # or scripts\deploy.ps1 on Windows
```

`deploy` runs `uv sync --no-dev` and starts both servers in **production**
mode. The frontend is served as static files by Python's stdlib server, so
**Node is not needed at runtime** — only `uv`.

### Controlling the servers directly

```powershell
./scripts/servers.ps1 start            # dev mode (hot reload) by default
./scripts/servers.ps1 status
./scripts/servers.ps1 restart
./scripts/servers.ps1 stop
./scripts/servers.ps1 start -Mode prod # serve the built static frontend
```

```bash
chmod +x scripts/*.sh                  # first time only
./scripts/servers.sh start
./scripts/servers.sh status
./scripts/servers.sh start --mode prod
```

Both controllers keep PIDs and logs under `scripts/.run/` (git-ignored) and stop
the whole process tree on `stop`/`restart`. Ports default to `8000` (backend)
and `5173` (frontend); override with `-BackendPort` / `-FrontendPort`
(PowerShell) or `--backend-port` / `--frontend-port` (bash).

> Need an installable Python artifact for the backend instead? Run `uv build`
> in `backend/` to get a wheel + sdist in `backend/dist/`.

## Code quality (pre-commit)

The linters run automatically before each commit. Activate the git hooks once
after cloning:

```powershell
cd backend
uv run pre-commit install
```

On every commit they run ruff, flake8, ty (type checks), and pymarkdown. To run
them against all files on demand:

```powershell
uv run --project backend pre-commit run --all-files
```

## How it works

- The backend stores todos in a SQLite database (`backend/todos.db`), created
  automatically on first run via the built-in `sqlite3` module — no ORM, no
  extra dependency.
- `uv` manages the virtual environment and dependencies from
  `pyproject.toml`; `uv run` executes commands inside that environment.
- The frontend uses `fetch` to call the API: list, add, toggle (click the
  text), and delete.
- Vite serves the TypeScript directly during development and bundles it for
  production.

## Project layout

| Path                     | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `backend/main.py`        | FastAPI app, SQLite setup, route handlers |
| `backend/pyproject.toml` | Python dependencies (managed by uv)       |
| `backend/todos.db`       | SQLite database (created at runtime)      |
| `backend/tests/`         | Backend unit + API tests (pytest)         |
| `frontend/index.html`    | Page markup and styles                    |
| `frontend/src/app.ts`    | Frontend wiring (DOM + event handlers)    |
| `frontend/src/api.ts`    | Backend fetch client                      |
| `frontend/src/render.ts` | Todo-to-DOM rendering                     |
| `e2e/`                   | Playwright end-to-end tests               |

## API endpoints

| Method | Path           | Purpose              |
| ------ | -------------- | -------------------- |
| GET    | `/todos`       | List all todos       |
| POST   | `/todos`       | Create a todo        |
| PUT    | `/todos/{id}`  | Toggle done/not-done |
| DELETE | `/todos/{id}`  | Delete a todo        |

---

Contributing with an AI agent? See [AGENTS.md](../AGENTS.md) for the required
tooling conventions (`uv` for Python, Vite for the frontend).
