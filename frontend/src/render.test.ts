import { describe, expect, it, vi } from "vitest";

import { renderTodo } from "./render";

describe("renderTodo", () => {
  it("renders the title and a delete button", () => {
    const li = renderTodo(
      { id: 1, title: "Write tests", done: false },
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.textContent).toBe("Write tests");
    expect(li.querySelector("span")?.className).toBe("");
    expect(li.querySelector("button")?.textContent).toBe("Delete");
  });

  it("marks done todos with the 'done' class", () => {
    const li = renderTodo(
      { id: 1, title: "Done item", done: true },
      vi.fn(),
      vi.fn(),
    );

    expect(li.querySelector("span")?.className).toBe("done");
  });

  it("calls onToggle with the id when the title is clicked", () => {
    const onToggle = vi.fn();
    const li = renderTodo({ id: 3, title: "x", done: false }, onToggle, vi.fn());

    li.querySelector("span")!.dispatchEvent(new MouseEvent("click"));

    expect(onToggle).toHaveBeenCalledWith(3);
  });

  it("calls onDelete with the id when the delete button is clicked", () => {
    const onDelete = vi.fn();
    const li = renderTodo({ id: 4, title: "x", done: false }, vi.fn(), onDelete);

    li.querySelector("button")!.dispatchEvent(new MouseEvent("click"));

    expect(onDelete).toHaveBeenCalledWith(4);
  });
});
