"""A minimal Todo API built with FastAPI.

Data is stored in a local SQLite database (``todos.db``) using Python's
built-in ``sqlite3`` module, so todos persist across server restarts.
That keeps this example easy to follow for teaching while still showing a
real database.
"""

import contextlib
import os
import sqlite3
from collections.abc import Iterator
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# The database file lives next to this script. Tests can point at a throwaway
# file by setting the ``TODO_DB_PATH`` environment variable.
DEFAULT_DB_PATH = Path(__file__).parent / "todos.db"


def get_db_path() -> Path:
    """Return the SQLite path, honouring the ``TODO_DB_PATH`` override."""
    override = os.environ.get("TODO_DB_PATH")
    return Path(override) if override else DEFAULT_DB_PATH


# Interactive API docs (/docs, /redoc, /openapi.json) are on by default, but can
# be switched off in production by setting ``TODO_ENABLE_DOCS=0`` (the deploy
# scripts do this for prod mode). Generating the committed contract still works
# either way, since export_openapi.py calls app.openapi() directly.
_docs_enabled = os.environ.get("TODO_ENABLE_DOCS", "1") != "0"

app = FastAPI(
    title="Todo API",
    version="1.0.0",
    summary="A minimal Todo list REST API.",
    description=(
        "Create, list, toggle, and delete todo items.\n\n"
        "Todos are stored in a local SQLite database, so they persist across "
        "server restarts. Interactive docs are available at `/docs` (Swagger UI) "
        "and `/redoc`; the raw schema is served at `/openapi.json`."
    ),
    openapi_tags=[
        {"name": "todos", "description": "Operations on todo items."},
    ],
    docs_url="/docs" if _docs_enabled else None,
    redoc_url="/redoc" if _docs_enabled else None,
    openapi_url="/openapi.json" if _docs_enabled else None,
)

# Allow the frontend (served on a different port) to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Data models -----------------------------------------------------------

class TodoCreate(BaseModel):
    """The data a client sends to create a todo."""
    title: str = Field(
        description="What to do. Leading/trailing whitespace is trimmed.",
        examples=["Buy milk"],
    )

    @field_validator("title")
    @classmethod
    def _title_not_blank(cls, value: str) -> str:
        """Reject empty/whitespace titles and store the trimmed text."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("title must not be empty")
        return cleaned


class Todo(BaseModel):
    """A todo item as stored and returned by the API."""
    id: int = Field(description="Unique, auto-generated identifier.", examples=[1])
    title: str = Field(description="What to do.", examples=["Buy milk"])
    done: bool = Field(description="Whether the todo is complete.", examples=[False])
    created_at: str = Field(
        description="When the todo was created, as an ISO-8601 UTC timestamp.",
        examples=["2024-01-15T10:30:00+00:00"],
    )


class DeleteResult(BaseModel):
    """Confirmation returned after deleting a todo."""
    deleted: int = Field(description="The id of the todo that was deleted.", examples=[1])


# --- Database helpers ------------------------------------------------------

@contextlib.contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    """Open a connection (rows behave like dicts), then always close it.

    Commits on success, rolls back on error, and closes the connection in a
    ``finally`` so no open file handle is left to the garbage collector.
    """
    connection = sqlite3.connect(get_db_path())
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    """Create the todos table once, if it does not exist yet."""
    with get_db() as db:
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS todos (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                title      TEXT    NOT NULL,
                done       INTEGER NOT NULL DEFAULT 0,
                created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        # Databases created before this column existed won't have it yet;
        # add it so old todos.db files keep working without a manual reset.
        columns = {row["name"] for row in db.execute("PRAGMA table_info(todos)")}
        if "created_at" not in columns:
            db.execute(
                "ALTER TABLE todos ADD COLUMN created_at TEXT NOT NULL "
                "DEFAULT CURRENT_TIMESTAMP"
            )


# Make sure the table exists as soon as the app starts.
init_db()


# --- Routes ----------------------------------------------------------------

@app.get(
    "/todos",
    tags=["todos"],
    summary="List all todos",
    response_description="The list of todos, ordered by id.",
)
def list_todos() -> list[Todo]:
    """Return every todo."""
    with get_db() as db:
        rows = db.execute(
            "SELECT id, title, done, created_at FROM todos ORDER BY id"
        ).fetchall()
    return [
        Todo(id=row["id"], title=row["title"], done=bool(row["done"]), created_at=row["created_at"])
        for row in rows
    ]


@app.post(
    "/todos",
    status_code=201,
    tags=["todos"],
    summary="Create a todo",
    response_description="The newly created todo.",
)
def create_todo(payload: TodoCreate) -> Todo:
    """Create a new todo and return it."""
    created_at = datetime.now(timezone.utc).isoformat()
    with get_db() as db:
        cursor = db.execute(
            "INSERT INTO todos (title, created_at) VALUES (?, ?)",
            (payload.title, created_at),
        )
        new_id = cursor.lastrowid
    # SQLite always sets lastrowid after an INSERT; assert to satisfy the type checker.
    assert new_id is not None
    return Todo(id=new_id, title=payload.title, done=False, created_at=created_at)


@app.put(
    "/todos/{todo_id}",
    tags=["todos"],
    summary="Toggle a todo's done status",
    response_description="The updated todo.",
    responses={404: {"description": "Todo not found"}},
)
def toggle_todo(todo_id: int) -> Todo:
    """Flip a todo's done status."""
    with get_db() as db:
        row = db.execute(
            "SELECT id, title, done, created_at FROM todos WHERE id = ?", (todo_id,)
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Todo not found")

        new_done = 0 if row["done"] else 1
        db.execute("UPDATE todos SET done = ? WHERE id = ?", (new_done, todo_id))
    return Todo(id=todo_id, title=row["title"], done=bool(new_done), created_at=row["created_at"])


@app.delete(
    "/todos/{todo_id}",
    tags=["todos"],
    summary="Delete a todo",
    response_description="Confirmation of the deleted todo's id.",
    responses={404: {"description": "Todo not found"}},
)
def delete_todo(todo_id: int) -> DeleteResult:
    """Delete a todo by id."""
    with get_db() as db:
        cursor = db.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Todo not found")
    return DeleteResult(deleted=todo_id)
