import { defineConfig } from "@playwright/test";

import { E2E_DB } from "./db";

// End-to-end tests drive the real frontend against the real backend. Playwright
// starts both servers for us; the backend is pointed at a throwaway database.
export default defineConfig({
  testDir: "./tests",
  // The tests share one backend, so run them serially for predictable state.
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://localhost:5280",
  },
  webServer: [
    {
      command: "uv run uvicorn main:app --port 8000",
      cwd: "../backend",
      url: "http://localhost:8000/todos",
      env: { TODO_DB_PATH: E2E_DB },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm run dev -- --port 5280 --strictPort",
      cwd: "../frontend",
      url: "http://localhost:5280",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
