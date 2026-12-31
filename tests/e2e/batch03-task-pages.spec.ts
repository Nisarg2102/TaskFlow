import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './frontend-fixture';

for (const route of [
  '/generate-task',
  '/my-tasks',
  '/task-log',
  '/tasks/0195f000-0000-7000-8000-000000000101',
]) {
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
