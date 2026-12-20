import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: /^http:\/\/localhost:\d+$/.test(process.env.APP_ORIGIN || "")
      ? process.env.APP_ORIGIN
      : "http://localhost:3003",
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  },
});
