import { defineConfig } from "vitest/config";
import path from "path";

// Pact consumer contract tests. Kept separate from the unit tests because
// they start a Pact mock server and write the contract file to /pacts.
//
//   npm run test:pact
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    globals: true,
    include: ["src/**/*.pact.test.ts"],
    environment: "node",
    // Points the app's HTTP layer at the Pact mock server.
    env: {
      VITE_API_URL: "http://127.0.0.1:8992",
    },
  },
});
