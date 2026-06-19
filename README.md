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
└── frontend/     TypeScript + HTML, served/built by Vite
```

---

## For end users

This is a classic todo list you run on your own machine.

What you can do once both servers are running (see the developer setup below):

- **Add** a task — type it in the box and click **Add**.
- **Complete / reopen** a task — click the task text to toggle it (done
  tasks show a line through them).
- **Delete** a task — click its **Delete** button.

Open the app at the URL Vite prints (default <http://localhost:5173>) — or use
VS Code's **Simple Browser** (Command Palette → *Simple Browser: Show*) to
preview it inside the editor.

> Note: tasks are saved in a SQLite database (`backend/todos.db`), so they
> persist across backend restarts. Delete that file to start from a clean slate.

---

## For developers

### Prerequisites

- [`uv`](https://docs.astral.sh/uv/) for the Python backend.
- [Node.js](https://nodejs.org/) (includes `npm`) for the Vite frontend.

### 1. Run the backend

```powershell
cd backend
uv sync                          # create the venv and install dependencies
uv run uvicorn main:app --reload
```

The API runs at <http://localhost:8000>, with interactive docs at
<http://localhost:8000/docs>.

### 2. Run the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev      # Vite dev server with hot reload
```

Vite prints a local URL (default <http://localhost:5173>). For a production
build run `npm run build` (output in `dist/`), then `npm run preview` to
serve it.

### Code quality (pre-commit)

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

### How it works

- The backend stores todos in a SQLite database (`backend/todos.db`), created
  automatically on first run via the built-in `sqlite3` module — no ORM, no
  extra dependency.
- `uv` manages the virtual environment and dependencies from
  `pyproject.toml`; `uv run` executes commands inside that environment.
- The frontend uses `fetch` to call the API: list, add, toggle (click the
  text), and delete.
- Vite serves the TypeScript directly during development and bundles it for
  production.

### Project layout

| Path                     | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `backend/main.py`        | FastAPI app, SQLite setup, route handlers |
| `backend/pyproject.toml` | Python dependencies (managed by uv)       |
| `backend/todos.db`       | SQLite database (created at runtime)      |
| `frontend/index.html`    | Page markup and styles                    |
| `frontend/src/app.ts`    | Frontend logic (fetch calls + rendering)  |

### API endpoints

| Method | Path           | Purpose              |
| ------ | -------------- | -------------------- |
| GET    | `/todos`       | List all todos       |
| POST   | `/todos`       | Create a todo        |
| PUT    | `/todos/{id}`  | Toggle done/not-done |
| DELETE | `/todos/{id}`  | Delete a todo        |

---

Contributing with an AI agent? See [AGENTS.md](AGENTS.md) for the required
tooling conventions (`uv` for Python, Vite for the frontend).
