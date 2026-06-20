import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // jsdom gives the unit tests a DOM to render into.
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
  },
});
