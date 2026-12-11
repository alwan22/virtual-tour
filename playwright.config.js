import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  // CI uses software WebGL; multi-stage recovery scenarios can exceed one minute.
  timeout: process.env.CI ? 120000 : 60000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  failOnFlakyTests: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }], ...(process.env.CI ? [['github']] : [])],
  use: {
    baseURL: 'http://127.0.0.1:4183/arcadia/',
    // Match Chrome's unified headless mode for the real WebGL panorama.
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-landscape', use: { ...devices['Pixel 7'], viewport: { width: 915, height: 412 } } },
  ],
  webServer: {
    command: 'npm run build -- --base=/arcadia/ && npm run verify:build && npm run preview -- --port 4183 --base=/arcadia/',
    url: 'http://127.0.0.1:4183/arcadia/',
    reuseExistingServer: false,
    timeout: 120000,
  },
});
