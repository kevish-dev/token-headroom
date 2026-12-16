import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3198";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL },
  webServer: {
    command: "npm start -- --hostname 127.0.0.1 --port 3198",
    url: baseURL,
    env: { INTAKE_ENABLED: "false", GROQ_API_KEY: "" },
  },
});
