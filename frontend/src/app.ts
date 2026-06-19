// A tiny TypeScript frontend for the Todo API. No frameworks involved.

// Where the FastAPI backend is running.
const API = "http://localhost:8000";

// The shape of a todo, matching what the backend returns.
interface Todo {
  id: number;
  title: string;
  done: boolean;
}

// Grab the elements we need from the page.
const form = document.getElementById("todo-form") as HTMLFormElement;
const input = document.getElementById("todo-input") as HTMLInputElement;
const list = document.getElementById("todo-list") as HTMLUListElement;

// Load all todos from the backend and draw them on the page.
async function loadTodos(): Promise<void> {
  const response = await fetch(`${API}/todos`);
  const todos: Todo[] = await response.json();

  list.innerHTML = "";
  for (const todo of todos) {
    list.appendChild(renderTodo(todo));
  }
}

// Build a single <li> element for one todo.
function renderTodo(todo: Todo): HTMLLIElement {
  const li = document.createElement("li");

  const title = document.createElement("span");
  title.textContent = todo.title;
  if (todo.done) {
    title.className = "done";
  }
  // Clicking the title toggles done/not-done.
  title.addEventListener("click", () => toggleTodo(todo.id));

  const remove = document.createElement("button");
  remove.textContent = "Delete";
  remove.addEventListener("click", () => deleteTodo(todo.id));

  li.appendChild(title);
  li.appendChild(remove);
  return li;
}

// Create a new todo when the form is submitted.
async function addTodo(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    return;
  }

  await fetch(`${API}/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });

  input.value = "";
  await loadTodos();
}

// Flip a todo between done and not-done.
async function toggleTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "PUT" });
  await loadTodos();
}

// Remove a todo.
async function deleteTodo(id: number): Promise<void> {
  await fetch(`${API}/todos/${id}`, { method: "DELETE" });
  await loadTodos();
}

form.addEventListener("submit", addTodo);

// Draw the initial list when the page loads.
loadTodos();
