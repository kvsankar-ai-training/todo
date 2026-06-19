# AGENTS.md

Guidance for AI coding agents working in this repository.

## Tooling rules (required)

- **Python backend:** always use **`uv`** for package management and for running code.
  - Add/remove dependencies with `uv add` / `uv remove` (never edit `pyproject.toml` deps by hand, never use `pip`).
  - Install/sync the environment with `uv sync`.
  - Run any Python command through `uv run` (e.g. `uv run uvicorn main:app --reload`).
- **Frontend:** always use **Vite** for the dev server and builds.
  - Develop with `npm run dev` (Vite dev server with hot reload).
  - Build with `npm run build`; preview a build with `npm run preview`.
  - Do not introduce a frontend framework (React, Vue, etc.) — keep it plain TypeScript.

## Project shape

```
todo/
├── backend/      FastAPI app, managed by uv (in-memory storage)
└── frontend/     Plain TypeScript + HTML, served/built by Vite
```

## Conventions

- Keep the code minimal and readable — this is a teaching example.
- Storage is intentionally in-memory; do not add a database unless explicitly asked.
- Keep comments short and explanatory rather than exhaustive.
