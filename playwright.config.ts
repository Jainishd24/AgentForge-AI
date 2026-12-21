import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3351",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: "npm start -- --hostname 127.0.0.1 --port 3351",
    url: "http://127.0.0.1:3351",
    env: { OPENROUTER_API_KEY: "", OPENROUTER_MODEL: "" },
  },
});
