import { defineConfig, devices } from '@playwright/test';
// Records a walkthrough video + screenshots against a running stack. Usage: DEMO_EMAIL=... DEMO_PASSWORD=... npx playwright test -c playwright.demo.config.ts
export default defineConfig({
  testDir: './e2e', testMatch: 'demo.spec.ts', timeout: 120_000, workers: 1, outputDir: '../docs/demo/video',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000', viewport: { width: 1280, height: 800 }, video: 'on', launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {} },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
});
