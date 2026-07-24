import { afterEach, describe, expect, it, vi } from "vitest";

import { API, createTodo, deleteTodo, listTodos, toggleTodo } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

// Replace the global fetch with a spy that resolves to the given JSON body.
function stubFetch(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({ json: async () => body });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("api client", () => {
  it("listTodos requests the todos and returns them", async () => {
    const todos = [{ id: 1, title: "a", done: false, created_at: "2024-01-15T10:30:00+00:00" }];
    const fetchMock = stubFetch(todos);

    const result = await listTodos();

    expect(fetchMock).toHaveBeenCalledWith(`${API}/todos`);
    expect(result).toEqual(todos);
  });

  it("createTodo posts the title as JSON", async () => {
    const created = { id: 2, title: "buy milk", done: false, created_at: "2024-01-15T10:30:00+00:00" };
    const fetchMock = stubFetch(created);

    const result = await createTodo("buy milk");

    expect(fetchMock).toHaveBeenCalledWith(`${API}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "buy milk" }),
    });
    expect(result).toEqual(created);
  });

  it("toggleTodo issues a PUT for the given id", async () => {
    const fetchMock = stubFetch({});

    await toggleTodo(5);

    expect(fetchMock).toHaveBeenCalledWith(`${API}/todos/5`, { method: "PUT" });
  });

  it("deleteTodo issues a DELETE for the given id", async () => {
    const fetchMock = stubFetch({});

    await deleteTodo(7);

    expect(fetchMock).toHaveBeenCalledWith(`${API}/todos/7`, { method: "DELETE" });
  });
});
