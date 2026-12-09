import { expect, test } from '@playwright/test';

test('frontend responses carry strict Content-Security-Policy and anti-clickjacking headers', async ({
  page,
}) => {
  const response = await page.goto('/login');
  expect(response).not.toBeNull();
  const headers = response!.headers();

  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['content-security-policy']).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['permissions-policy']).toContain('camera=()');
});
