import { defineConfig } from "@playwright/test"
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  timeout: 60000,
  reporter: "list",
  outputDir: `${process.env.AI_BROWSER_OUTPUT}/browser-artifacts`,
  use: {
    browserName: "chromium",
    launchOptions: { channel: "chrome" },
    viewport: { width: 1440, height: 1000 },
    trace: "off",
    screenshot: "off",
    video: "off",
  },
})
