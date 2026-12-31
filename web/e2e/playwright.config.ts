import { defineConfig } from "@playwright/test";
import path from "node:path";

const PORT = process.env.E2E_PORT ?? "3100";
const BASE_URL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  timeout: 60_000,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 900 },
    // a dark device, so the default theme pick (system) paints night, which is what these tests start from
    colorScheme: "dark",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium", launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : undefined } }],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npm run start -- -p ${PORT}`,
        cwd: path.resolve(__dirname, ".."),
        url: BASE_URL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
