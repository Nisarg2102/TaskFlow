import { expect, test } from './frontend-fixture';

const tagline = 'Clarity in every task.';

test('shows the full-screen brand on open and refresh, once per document', async ({
  page,
}) => {
  await page.goto('/login', { waitUntil: 'commit' });
  const brand = page.getByText(tagline, { exact: true });
  await expect(brand).toBeAttached();
  const screen = brand.locator('../..');
  const box = await screen.boundingBox();
  expect(box).toMatchObject({ x: 0, y: 0, ...page.viewportSize() });
  const timeline = await screen.evaluate((el) => {
    const style = getComputedStyle(el);
    return [style.animationDelay, style.animationDuration];
  });
  expect(timeline).toEqual(['1.4s', '0.4s']);
  await expect(brand).toHaveCount(0);
  const continueGoogleLink = page.getByRole('link', {
    name: 'Continue with Google',
  });
  if (process.env.TASKFLOW_DEMO === '1') {
    await expect(
      page.getByText('Google sign-in is unavailable in this demo.'),
    ).toBeVisible();
    await expect(continueGoogleLink).toHaveCount(0);
  } else {
    await expect(continueGoogleLink.locator('svg')).toBeVisible();
  }
  await page.evaluate(() => {
    document.documentElement.dataset.startupCheck = 'same-document';
  });
  await page.getByRole('link', { name: 'Create account' }).click();
  const registerGoogleLink = page.getByRole('link', {
    name: 'Register with Google',
  });
  if (process.env.TASKFLOW_DEMO === '1') {
    await expect(
      page.getByText('Google registration is unavailable in this demo.'),
    ).toBeVisible();
    await expect(registerGoogleLink).toHaveCount(0);
  } else {
    await expect(registerGoogleLink.locator('svg')).toBeVisible();
  }
  await expect(brand).toHaveCount(0);
  await page.locator('a[href="/login"]').click();
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(
    page.getByRole('heading', { name: 'Password recovery' }),
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute(
    'data-startup-check',
    'same-document',
  );
  await expect(brand).toHaveCount(0);
  await page.reload({ waitUntil: 'commit' });
  await expect(brand).toBeAttached();
  await expect(brand).toHaveCount(0);
});

test('shortens startup on mobile with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/register');
  await expect(page.getByText(tagline)).toBeHidden({ timeout: 2000 });
  await expect(
    page.getByRole('heading', { name: 'Request employee account' }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

for (const scope of ['anonymous', 'EMPLOYEE', 'RESTRICTED_APPLICANT']) {
  test(
    'slow session check preserves profile access rules for ' + scope,
    async ({ page }) => {
      let release!: () => void;
      const waiting = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route('**/api/v1/auth/session', async (route) => {
        await waiting;
        if (scope === 'anonymous')
          return route.fulfill({ status: 401, json: {} });
        return route.fulfill({
          json: {
            success: true,
            meta: { requestId: 'startup-check' },
            data: {
              sessionScope: scope,
              authenticationMethod: 'LOCAL',
              expiresAt: '2030-01-01T00:00:00Z',
              reauthenticatedAt: null,
              account: {
                id: '0195f000-0000-7000-8000-000000000101',
                fullName: 'Test User',
                email: 'user@example.com',
                status: scope === 'EMPLOYEE' ? 'ACTIVE' : 'PENDING',
                role: scope === 'EMPLOYEE' ? 'MEMBER' : null,
              },
            },
          },
        });
      });
      await page.goto('/profile');
      await expect(page.getByText(tagline)).toHaveCount(0);
      await expect(page.getByText('Verifying active session…')).toBeVisible();
      await expect(
        page.getByRole('complementary', { name: 'Workspace sidebar' }),
      ).toHaveCount(0);
      release();
      if (scope === 'EMPLOYEE') {
        await expect(
          page.getByRole('complementary', { name: 'Workspace sidebar' }),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/profile$/);
      } else {
        await expect(page).toHaveURL(
          scope === 'anonymous' ? /\/login$/ : /\/registration-status$/,
        );
      }
      await expect(page.getByText(tagline)).toHaveCount(0);
    },
  );
}

for (const viewport of [
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]) {
  test('covers the viewport at width ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/login', { waitUntil: 'commit' });
    const overlay = page.getByText(tagline, { exact: true }).locator('../..');
    await expect(overlay).toBeAttached();
    expect(await overlay.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
    await expect(overlay).toHaveCount(0);
  });
}
