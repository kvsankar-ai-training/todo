# AGENTS.md

Guidance for AI coding agents working in this repository.

## Tooling rules (required)

- **Python backend:** always use **`uv`** for package management and for
  running code.
  - Add/remove dependencies with `uv add` / `uv remove` (never edit
    `pyproject.toml` deps by hand, never use `pip`).
  - Install/sync the environment with `uv sync`.
  - Run any Python command through `uv run` (e.g.
    `uv run uvicorn main:app --reload`).
- **Frontend:** always use **Vite** for the dev server and builds.
  - Develop with `npm run dev` (Vite dev server with hot reload).
  - Build with `npm run build`; preview a build with `npm run preview`.
  - Do not introduce a frontend framework (React, Vue, etc.) — keep it plain TypeScript.

## Project shape

```text
todo/
├── backend/      FastAPI app, managed by uv (SQLite storage via sqlite3)
└── frontend/     Plain TypeScript + HTML, served/built by Vite
```

## Conventions

- Keep the code minimal and readable — this is a teaching example.
- Storage uses SQLite through Python's built-in `sqlite3` (no ORM, no extra
  dependency). The database file `backend/todos.db` is created at runtime and is
  git-ignored.
- Keep comments short and explanatory rather than exhaustive.
