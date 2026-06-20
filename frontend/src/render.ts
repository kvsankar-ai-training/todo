// Turns todo data into DOM elements. Kept free of network code so it can be
// unit tested with a fake DOM (jsdom).

import type { Todo } from "./api";

// Build a single <li> element for one todo. The caller passes the handlers to
// run when the title or delete button is clicked.
export function renderTodo(
  todo: Todo,
  onToggle: (id: number) => void,
  onDelete: (id: number) => void,
): HTMLLIElement {
  const li = document.createElement("li");

  const title = document.createElement("span");
  title.textContent = todo.title;
  if (todo.done) {
    title.className = "done";
  }
  // Clicking the title toggles done/not-done.
  title.addEventListener("click", () => onToggle(todo.id));

  const remove = document.createElement("button");
  remove.textContent = "Delete";
  remove.addEventListener("click", () => onDelete(todo.id));

  li.appendChild(title);
  li.appendChild(remove);
  return li;
}
