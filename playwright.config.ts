import { defineConfig } from '@playwright/test';

const productionBuild = process.env.TASKFLOW_E2E_PRODUCTION === '1';
const port = productionBuild ? 3193 : 3100;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL },
  webServer: {
    command: `pnpm --filter @tasky/web exec next ${productionBuild ? 'start' : 'dev'} --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
