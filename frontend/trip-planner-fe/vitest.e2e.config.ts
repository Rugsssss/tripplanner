import { defineConfig } from "vitest/config";

// Selenium end-to-end tests. Kept separate from the unit tests so
// `npm test` stays fast and doesn't need the app running.
//
//   npm run test:e2e
export default defineConfig({
  test: {
    include: ["e2e/**/*.e2e.ts"],
    environment: "node",
    testTimeout: 60_000,
    hookTimeout: 60_000,
    // One browser at a time; the journeys share a backend.
    fileParallelism: false,
  },
});
