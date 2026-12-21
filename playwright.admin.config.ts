import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4188';

export default defineConfig({
  testDir: './tests/admin',
  outputDir: './node_modules/.cache/admin-results',
  workers: 1,
  use: {
    baseURL,
    channel: process.env.PW_BROWSER_CHANNEL || undefined,
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4188 --strictPort',
    env: { VITE_API_BASE_URL: baseURL },
    url: baseURL,
    timeout: 90_000,
  },
});
