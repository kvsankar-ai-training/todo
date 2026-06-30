// Wires the Todo API client and renderer to the page. No frameworks involved.

import { createTodo, deleteTodo, listTodos, toggleTodo, updateTodo } from "./api";
import { renderTodo } from "./render";

// Grab the elements we need from the page.
const form = document.getElementById("todo-form") as HTMLFormElement;
const input = document.getElementById("todo-input") as HTMLInputElement;
const list = document.getElementById("todo-list") as HTMLUListElement;

// Load all todos from the backend and draw them on the page.
async function loadTodos(): Promise<void> {
  const todos = await listTodos();

  list.innerHTML = "";
  for (const todo of todos) {
    list.appendChild(renderTodo(todo, handleToggle, handleDelete, handleEdit));
  }
}

// Create a new todo when the form is submitted.
async function handleAdd(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    return;
  }

  await createTodo(title);
  input.value = "";
  await loadTodos();
}

// Toggle a todo, then redraw.
async function handleToggle(id: number): Promise<void> {
  await toggleTodo(id);
  await loadTodos();
}

// Delete a todo, then redraw.
async function handleDelete(id: number): Promise<void> {
  await deleteTodo(id);
  await loadTodos();
}

// Save an edited title, then redraw.
async function handleEdit(id: number, title: string): Promise<void> {
  await updateTodo(id, title);
  await loadTodos();
}

form.addEventListener("submit", handleAdd);

// Draw the initial list when the page loads.
loadTodos();
