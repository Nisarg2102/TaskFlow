import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './frontend-fixture';

for (const route of ['/notifications']) {
  test(`unauthenticated visit to ${route} redirects cleanly to /login without runtime or axe errors`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { name: 'Sign in to TaskFlow' }),
    ).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
