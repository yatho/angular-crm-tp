import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests drive a real browser against the real front-end AND the real back-end.
 * Both servers are started automatically (or reused when already running).
 *
 * First run: `npx playwright install chromium` (downloads the test browser).
 * To use the Google Chrome already installed on your machine instead: `PW_CHANNEL=chrome npm run e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  // The tests share one database: run them one after the other.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4200',
    locale: 'fr-FR',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env['PW_CHANNEL'] },
    },
  ],
  webServer: [
    {
      command: 'npm start',
      cwd: '../back',
      url: 'http://localhost:3000/health',
      reuseExistingServer: !process.env['CI'],
    },
    {
      command: 'npm start',
      url: 'http://localhost:4200',
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
