"""A minimal Todo API built with FastAPI.

Data is kept in memory (a simple list), so it resets every time the
server restarts. That keeps this example easy to follow for teaching.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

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


class Todo(BaseModel):
    """A todo item as stored and returned by the API."""
    id: int
    title: str
    done: bool = False


# --- In-memory "database" --------------------------------------------------

todos: list[Todo] = []
next_id = 1


# --- Routes ----------------------------------------------------------------

@app.get("/todos")
def list_todos() -> list[Todo]:
    """Return every todo."""
    return todos


@app.post("/todos")
def create_todo(payload: TodoCreate) -> Todo:
    """Create a new todo and return it."""
    global next_id
    todo = Todo(id=next_id, title=payload.title)
    todos.append(todo)
    next_id += 1
    return todo


@app.put("/todos/{todo_id}")
def toggle_todo(todo_id: int) -> Todo:
    """Flip a todo's done status."""
    for todo in todos:
        if todo.id == todo_id:
            todo.done = not todo.done
            return todo
    raise HTTPException(status_code=404, detail="Todo not found")


@app.delete("/todos/{todo_id}")
def delete_todo(todo_id: int) -> dict:
    """Delete a todo by id."""
    global todos
    for todo in todos:
        if todo.id == todo_id:
            todos = [t for t in todos if t.id != todo_id]
            return {"deleted": todo_id}
    raise HTTPException(status_code=404, detail="Todo not found")
