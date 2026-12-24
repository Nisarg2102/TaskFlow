import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/demo',
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:3010',
    viewport: { width: 1440, height: 900 },
  },
  workers: 1,
});
