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
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator

# The database file lives next to this script. Tests can point at a throwaway
# file by setting the ``TODO_DB_PATH`` environment variable.
DEFAULT_DB_PATH = Path(__file__).parent / "todos.db"


def get_db_path() -> Path:
    """Return the SQLite path, honouring the ``TODO_DB_PATH`` override."""
    override = os.environ.get("TODO_DB_PATH")
    return Path(override) if override else DEFAULT_DB_PATH


app = FastAPI(title="Todo API")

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
    title: str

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
    id: int
    title: str
    done: bool = False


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
                id    INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT    NOT NULL,
                done  INTEGER NOT NULL DEFAULT 0
            )
            """
        )


# Make sure the table exists as soon as the app starts.
init_db()


# --- Routes ----------------------------------------------------------------

@app.get("/todos")
def list_todos() -> list[Todo]:
    """Return every todo."""
    with get_db() as db:
        rows = db.execute("SELECT id, title, done FROM todos ORDER BY id").fetchall()
    return [Todo(id=row["id"], title=row["title"], done=bool(row["done"])) for row in rows]


@app.post("/todos", status_code=201)
def create_todo(payload: TodoCreate) -> Todo:
    """Create a new todo and return it."""
    with get_db() as db:
        cursor = db.execute("INSERT INTO todos (title) VALUES (?)", (payload.title,))
        new_id = cursor.lastrowid
    # SQLite always sets lastrowid after an INSERT; assert to satisfy the type checker.
    assert new_id is not None
    return Todo(id=new_id, title=payload.title, done=False)


@app.put("/todos/{todo_id}")
def toggle_todo(todo_id: int) -> Todo:
    """Flip a todo's done status."""
    with get_db() as db:
        row = db.execute(
            "SELECT id, title, done FROM todos WHERE id = ?", (todo_id,)
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Todo not found")

        new_done = 0 if row["done"] else 1
        db.execute("UPDATE todos SET done = ? WHERE id = ?", (new_done, todo_id))
    return Todo(id=todo_id, title=row["title"], done=bool(new_done))


@app.delete("/todos/{todo_id}")
def delete_todo(todo_id: int) -> dict:
    """Delete a todo by id."""
    with get_db() as db:
        cursor = db.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Todo not found")
    return {"deleted": todo_id}
