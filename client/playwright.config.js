// Playwright configuration for AAROGYA DRISHTI E2E Test Suite
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { outputFolder: 'playwright-report' }], ['list']],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'te-IN',
    timezoneId: 'Asia/Kolkata',
  },
  projects: [
    {
      name: 'Mobile Android Tablet (Lenovo/Samsung)',
      use: {
        ...devices['Galaxy Tab S4'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'Desktop Chrome / Edge',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
