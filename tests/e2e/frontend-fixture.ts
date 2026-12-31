import { test as base } from '@playwright/test';

// The page-only suite starts Next without Nest. Full-stack suites use their own API.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/api/v1/health/ready', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: { service: 'api', status: 'ok', checks: { database: 'up' } },
          meta: { requestId: 'frontend-ready' },
        },
      }),
    );
    // Individual startup tests can still supply a signed-in session.
    await page.route('**/api/v1/auth/session', (route) =>
      route.fulfill({
        status: 401,
        json: {
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Sign in required.' },
          meta: { requestId: 'frontend-session' },
        },
      }),
    );
    await use(page);
  },
});
export { expect } from '@playwright/test';
