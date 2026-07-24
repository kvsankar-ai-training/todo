import { describe, expect, it, vi } from "vitest";

import { renderTodo } from "./render";

describe("renderTodo", () => {
  it("renders the title and a delete button", () => {
    const li = renderTodo(
      { id: 1, title: "Write tests", done: false, created_at: "2024-01-15T10:30:00+00:00" },
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.textContent).toBe("Write tests");
    expect(li.querySelector("span")?.className).toBe("");
    expect(li.querySelector("button")?.textContent).toBe("Delete");
  });

  it("renders a formatted created-at timestamp", () => {
    const createdAt = "2024-01-15T10:30:00+00:00";
    const li = renderTodo({ id: 1, title: "x", done: false, created_at: createdAt }, vi.fn(), vi.fn());

    const created = li.querySelector("span.created-at");
    expect(created?.textContent).toBe(new Date(createdAt).toLocaleString());
  });

  it("marks done todos with the 'done' class", () => {
    const li = renderTodo(
      { id: 1, title: "Done item", done: true, created_at: "2024-01-15T10:30:00+00:00" },
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.className).toBe("done");
  });

  it("calls onToggle with the id when the title is clicked", () => {
    const onToggle = vi.fn();
    const li = renderTodo(
      { id: 3, title: "x", done: false, created_at: "2024-01-15T10:30:00+00:00" },
      onToggle,
      vi.fn(),
    );

    li.querySelector("span")!.dispatchEvent(new MouseEvent("click"));

    expect(onToggle).toHaveBeenCalledWith(3);
  });

  it("calls onDelete with the id when the delete button is clicked", () => {
    const onDelete = vi.fn();
    const li = renderTodo(
      { id: 4, title: "x", done: false, created_at: "2024-01-15T10:30:00+00:00" },
      vi.fn(),
      onDelete,
    );

    li.querySelector("button")!.dispatchEvent(new MouseEvent("click"));

    expect(onDelete).toHaveBeenCalledWith(4);
  });
});
