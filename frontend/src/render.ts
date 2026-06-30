// Turns todo data into DOM elements. Kept free of network code so it can be
// unit tested with a fake DOM (jsdom).

import type { Todo } from "./api";

// Build a single <li> element for one todo. The caller passes the handlers to
// run when the title is clicked (toggle), the todo is edited, or it is deleted.
export function renderTodo(
  todo: Todo,
  onToggle: (id: number) => void,
  onDelete: (id: number) => void,
  onEdit: (id: number, title: string) => void,
): HTMLLIElement {
  const li = document.createElement("li");

  // --- View mode: title + Edit + Delete -----------------------------------
  const title = document.createElement("span");
  title.textContent = todo.title;
  if (todo.done) {
    title.className = "done";
  }
  // Clicking the title toggles done/not-done.
  title.addEventListener("click", () => onToggle(todo.id));

  const edit = document.createElement("button");
  edit.textContent = "Edit";
  edit.addEventListener("click", () => showEdit());

  const remove = document.createElement("button");
  remove.textContent = "Delete";
  remove.addEventListener("click", () => onDelete(todo.id));

  function showView(): void {
    li.replaceChildren(title, edit, remove);
  }

  // --- Edit mode: text input + Save + Cancel -------------------------------
  function showEdit(): void {
    const field = document.createElement("input");
    field.className = "edit-input";
    field.value = todo.title;

    const save = document.createElement("button");
    save.textContent = "Save";
    const commit = (): void => {
      const next = field.value.trim();
      // Only call onEdit for a real change; otherwise just leave edit mode.
      if (next && next !== todo.title) {
        onEdit(todo.id, next);
      } else {
        showView();
      }
    };
    save.addEventListener("click", commit);

    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => showView());

    // Enter saves, Escape cancels for keyboard users.
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        commit();
      } else if (event.key === "Escape") {
        showView();
      }
    });

    li.replaceChildren(field, save, cancel);
    field.focus();
  }

  showView();
  return li;
}

