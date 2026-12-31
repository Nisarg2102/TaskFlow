import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './frontend-fixture';

test('a signed-out visitor can enter from the application root', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole('heading', { name: 'Sign in to TaskFlow' }),
  ).toBeVisible();
});

test('the application entry page is accessible after navigation settles', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Sign in to TaskFlow' }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});
