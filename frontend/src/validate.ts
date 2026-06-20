// Runtime validation of API responses against the OpenAPI contract.
//
// The validators are built from the committed spec (generated from the
// backend), so they always match the documented contract. If the server ever
// returns the wrong shape, these throw instead of letting bad data flow into
// the UI.

import Ajv2020 from "ajv/dist/2020";

import type { components } from "./generated/api-types";
import spec from "./generated/openapi.json";

// The Todo shape, derived from the contract rather than hand-written.
export type Todo = components["schemas"]["Todo"];

const ajv = new Ajv2020({ strict: false, allErrors: true });

// Register every component schema under its JSON-pointer id so `$ref`s between
// schemas resolve correctly.
for (const [name, schema] of Object.entries(spec.components.schemas)) {
  ajv.addSchema(schema as object, `#/components/schemas/${name}`);
}

const todoValidator = ajv.getSchema("#/components/schemas/Todo");
const todoListValidator = ajv.compile({
  type: "array",
  items: { $ref: "#/components/schemas/Todo" },
});

// Validate a single Todo, throwing on a contract violation.
export function validateTodo(data: unknown): Todo {
  if (!todoValidator) {
    throw new Error("Todo schema missing from the OpenAPI spec");
  }
  if (!todoValidator(data)) {
    throw new Error(`Response is not a valid Todo: ${ajv.errorsText(todoValidator.errors)}`);
  }
  return data as Todo;
}

// Validate a list of Todos, throwing on a contract violation.
export function validateTodoList(data: unknown): Todo[] {
  if (!todoListValidator(data)) {
    throw new Error(`Response is not a valid Todo list: ${ajv.errorsText(todoListValidator.errors)}`);
  }
  return data as Todo[];
}
