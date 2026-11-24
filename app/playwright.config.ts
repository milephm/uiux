import { defineConfig, devices } from '@playwright/test';

// The tests run against the real local server (Pages Functions + a local D1, see `npm run e2e:serve`).
// They share its one database, so they run one at a time.
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  webServer: {
    command: 'npm run e2e:serve',
    url: 'http://localhost:4173/api/health',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'allow',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } }],
});
