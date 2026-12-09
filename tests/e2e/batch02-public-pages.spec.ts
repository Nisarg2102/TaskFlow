import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const route of [
  { path: '/login', heading: 'Sign in to TaskFlow' },
  { path: '/register', heading: 'Request employee account' },
  { path: '/forgot-password', heading: 'Password recovery' },
]) {
  test(`${route.path} renders accessible public workflow without axe violations`, async ({
    page,
  }) => {
    await page.goto(route.path);
    await expect(
      page.getByRole('heading', { name: route.heading }),
    ).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
