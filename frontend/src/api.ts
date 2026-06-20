// API client for the Todo backend. These functions only talk to the server
// via fetch, with no DOM access, so they are easy to unit test in isolation.

// The shape of a todo, matching what the backend returns.
export interface Todo {
  id: number;
  title: string;
  done: boolean;
}

// Where the FastAPI backend is running.
export const API = "http://localhost:8000";

// Fetch every todo.
export async function listTodos(): Promise<Todo[]> {
  const response = await fetch(`${API}/todos`);
  return response.json();
}

// Create a new todo and return it.
export async function createTodo(title: string): Promise<Todo> {
  const response = await fetch(`${API}/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return response.json();
}

// Flip a todo between done and not-done.
export async function toggleTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "PUT" });
}

// Remove a todo.
export async function deleteTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "DELETE" });
}
