import { defineConfig } from "@playwright/test";

/**
 * Browser tests. They use the installed Google Chrome and the Supabase project
 * in .env.local, where they create and then delete their own test account.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: { baseURL: "http://localhost:3000", channel: "chrome", screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
