import { describe, expect, it } from "vitest";

import { validateTodo, validateTodoList } from "./validate";

describe("response validation", () => {
  it("accepts a well-formed todo", () => {
    expect(
      validateTodo({ id: 1, title: "a", done: false, created_at: "2024-01-15T10:30:00+00:00" }),
    ).toEqual({
      id: 1,
      title: "a",
      done: false,
      created_at: "2024-01-15T10:30:00+00:00",
    });
  });

  it("rejects a todo with a missing field", () => {
    expect(() => validateTodo({ id: 1, title: "a" })).toThrow(/valid Todo/);
  });

  it("rejects a todo with a wrong type", () => {
    expect(() =>
      validateTodo({ id: "1", title: "a", done: false, created_at: "2024-01-15T10:30:00+00:00" }),
    ).toThrow(/valid Todo/);
  });

  it("accepts a list of todos", () => {
    const todos = [
      { id: 1, title: "a", done: false, created_at: "2024-01-15T10:30:00+00:00" },
      { id: 2, title: "b", done: true, created_at: "2024-01-15T10:31:00+00:00" },
    ];
    expect(validateTodoList(todos)).toEqual(todos);
  });

  it("rejects a list containing an invalid todo", () => {
    expect(() =>
      validateTodoList([
        { id: 1, title: "a", done: "nope", created_at: "2024-01-15T10:30:00+00:00" },
      ]),
    ).toThrow(/valid Todo list/);
  });
});
