import { tmpdir } from "node:os";
import { join } from "node:path";

// A throwaway SQLite file used only by the end-to-end runs, kept outside the
// repo so it never collides with the real backend/todos.db.
export const E2E_DB = join(tmpdir(), "todo-e2e.db");
