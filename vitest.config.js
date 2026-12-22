import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.js"],
    testTimeout: 60000,
    coverage: { include: ["src/**/*.js"] },
  },
});
