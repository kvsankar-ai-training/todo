import { describe, expect, it, vi } from "vitest";

import { renderTodo } from "./render";

// Find a button by its visible label.
function button(li: HTMLLIElement, label: string): HTMLButtonElement {
  const match = Array.from(li.querySelectorAll("button")).find(
    (b) => b.textContent === label,
  );
  if (!match) {
    throw new Error(`button "${label}" not found`);
  }
  return match;
}

describe("renderTodo", () => {
  it("renders the title with Edit and Delete buttons", () => {
    const li = renderTodo(
      { id: 1, title: "Write tests", done: false },
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.textContent).toBe("Write tests");
    expect(li.querySelector("span")?.className).toBe("");
    expect(button(li, "Edit")).toBeTruthy();
    expect(button(li, "Delete")).toBeTruthy();
  });

  it("marks done todos with the 'done' class", () => {
    const li = renderTodo(
      { id: 1, title: "Done item", done: true },
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.className).toBe("done");
  });

  it("calls onToggle with the id when the title is clicked", () => {
    const onToggle = vi.fn();
    const li = renderTodo(
      { id: 3, title: "x", done: false },
      onToggle,
      vi.fn(),
      vi.fn(),
    );

    li.querySelector("span")!.dispatchEvent(new MouseEvent("click"));

    expect(onToggle).toHaveBeenCalledWith(3);
  });

  it("calls onDelete with the id when the delete button is clicked", () => {
    const onDelete = vi.fn();
    const li = renderTodo(
      { id: 4, title: "x", done: false },
      vi.fn(),
      onDelete,
      vi.fn(),
    );

    button(li, "Delete").dispatchEvent(new MouseEvent("click"));

    expect(onDelete).toHaveBeenCalledWith(4);
  });

  it("shows an input pre-filled with the title when Edit is clicked", () => {
    const li = renderTodo(
      { id: 5, title: "Old title", done: false },
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );

    button(li, "Edit").dispatchEvent(new MouseEvent("click"));

    const field = li.querySelector("input") as HTMLInputElement;
    expect(field).toBeTruthy();
    expect(field.value).toBe("Old title");
  });

  it("calls onEdit with the id and new title when saved", () => {
    const onEdit = vi.fn();
    const li = renderTodo(
      { id: 6, title: "Old", done: false },
      vi.fn(),
      vi.fn(),
      onEdit,
    );

    button(li, "Edit").dispatchEvent(new MouseEvent("click"));
    const field = li.querySelector("input") as HTMLInputElement;
    field.value = "New title";
    button(li, "Save").dispatchEvent(new MouseEvent("click"));

    expect(onEdit).toHaveBeenCalledWith(6, "New title");
  });

  it("does not call onEdit when the title is unchanged", () => {
    const onEdit = vi.fn();
    const li = renderTodo(
      { id: 7, title: "Same", done: false },
      vi.fn(),
      vi.fn(),
      onEdit,
    );

    button(li, "Edit").dispatchEvent(new MouseEvent("click"));
    button(li, "Save").dispatchEvent(new MouseEvent("click"));

    expect(onEdit).not.toHaveBeenCalled();
    // Returns to view mode showing the title again.
    expect(li.querySelector("span")?.textContent).toBe("Same");
  });

  it("cancels editing without calling onEdit", () => {
    const onEdit = vi.fn();
    const li = renderTodo(
      { id: 8, title: "Keep", done: false },
      vi.fn(),
      vi.fn(),
      onEdit,
    );

    button(li, "Edit").dispatchEvent(new MouseEvent("click"));
    const field = li.querySelector("input") as HTMLInputElement;
    field.value = "Discarded";
    button(li, "Cancel").dispatchEvent(new MouseEvent("click"));

    expect(onEdit).not.toHaveBeenCalled();
    expect(li.querySelector("span")?.textContent).toBe("Keep");
  });
});
