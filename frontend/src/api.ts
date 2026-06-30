// API client for the Todo backend. These functions only talk to the server
// via fetch, with no DOM access, so they are easy to unit test in isolation.
//
// The Todo type and response validation are derived from the backend's
// OpenAPI contract (see src/generated), so the client can never silently
// drift from the API.

import { validateTodo, validateTodoList, type Todo } from "./validate";

// Re-export the contract-derived Todo type for the rest of the app to use.
export type { Todo };

// Where the FastAPI backend is running.
export const API = "http://localhost:8000";

// Fetch every todo.
export async function listTodos(): Promise<Todo[]> {
  const response = await fetch(`${API}/todos`);
  return validateTodoList(await response.json());
}

// Create a new todo and return it.
export async function createTodo(title: string): Promise<Todo> {
  const response = await fetch(`${API}/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return validateTodo(await response.json());
}

// Flip a todo between done and not-done.
export async function toggleTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "PUT" });
}

// Change a todo's title and return the updated todo.
export async function updateTodo(id: number, title: string): Promise<Todo> {
  const response = await fetch(`${API}/todos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return validateTodo(await response.json());
}

// Remove a todo.
export async function deleteTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "DELETE" });
}
