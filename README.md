# Todo App — Teaching Example

A deliberately small full-stack todo application used as a teaching example.

- **Backend:** [FastAPI](https://fastapi.tiangolo.com/) (Python), managed and
  run with [`uv`](https://docs.astral.sh/uv/). Todos are stored in a **SQLite**
  database via Python's built-in `sqlite3`.
- **Frontend:** plain **TypeScript** (no framework), served and built with
  [Vite](https://vitejs.dev/).

```text
todo/
├── backend/      FastAPI server (SQLite storage), managed by uv
├── frontend/     TypeScript + HTML, served/built by Vite
└── e2e/          Playwright end-to-end tests
```

## Documentation

- **[User guide](docs/user.md)** — how to use the todo app.
- **[Developer guide](docs/developer.md)** — setup, running the servers,
  tests, project layout, and the API reference.

---

Contributing with an AI agent? See [AGENTS.md](AGENTS.md) for the required
tooling conventions (`uv` for Python, Vite for the frontend).
