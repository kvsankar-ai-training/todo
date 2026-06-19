# Todo App — Teaching Example

A deliberately small full-stack todo application used as a teaching example.

- **Backend:** [FastAPI](https://fastapi.tiangolo.com/) (Python), managed and run with [`uv`](https://docs.astral.sh/uv/). Todos are stored **in memory** — no database.
- **Frontend:** plain **TypeScript** (no framework), served and built with [Vite](https://vitejs.dev/).

```
todo/
├── backend/      FastAPI server (in-memory storage), managed by uv
└── frontend/     TypeScript + HTML, served/built by Vite
```

---

## For end users

This is a classic todo list you run on your own machine.

What you can do once both servers are running (see the developer setup below):

- **Add** a task — type it in the box and click **Add**.
- **Complete / reopen** a task — click the task text to toggle it (done tasks show a line through them).
- **Delete** a task — click its **Delete** button.

Open the app at the URL Vite prints (default http://localhost:5173) — or use VS Code's
**Simple Browser** (Command Palette → *Simple Browser: Show*) to preview it inside the editor.

> Note: tasks are kept in memory only, so restarting the backend clears the list. That is
> intentional for a teaching demo.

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

The API runs at http://localhost:8000, with interactive docs at http://localhost:8000/docs.

### 2. Run the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev      # Vite dev server with hot reload
```

Vite prints a local URL (default http://localhost:5173). For a production build run
`npm run build` (output in `dist/`), then `npm run preview` to serve it.

### How it works

- The backend keeps todos in a Python list in memory, so they reset on restart.
- `uv` manages the virtual environment and dependencies from `pyproject.toml`; `uv run`
  executes commands inside that environment.
- The frontend uses `fetch` to call the API: list, add, toggle (click the text), and delete.
- Vite serves the TypeScript directly during development and bundles it for production.

### Project layout

| Path                     | Purpose                                  |
| ------------------------ | ---------------------------------------- |
| `backend/main.py`        | FastAPI app and all route handlers       |
| `backend/pyproject.toml` | Python dependencies (managed by uv)      |
| `frontend/index.html`    | Page markup and styles                   |
| `frontend/src/app.ts`    | Frontend logic (fetch calls + rendering) |

### API endpoints

| Method | Path           | Purpose              |
| ------ | -------------- | -------------------- |
| GET    | `/todos`       | List all todos       |
| POST   | `/todos`       | Create a todo        |
| PUT    | `/todos/{id}`  | Toggle done/not-done |
| DELETE | `/todos/{id}`  | Delete a todo        |

---

Contributing with an AI agent? See [AGENTS.md](AGENTS.md) for the required tooling conventions
(`uv` for Python, Vite for the frontend).
