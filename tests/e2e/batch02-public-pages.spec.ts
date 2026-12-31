import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './frontend-fixture';

for (const route of [
  { path: '/about', heading: 'About TaskFlow' },
  { path: '/privacy-policy', heading: 'Privacy Policy' },
  { path: '/terms-of-service', heading: 'Terms of Service' },
  { path: '/login', heading: 'Sign in to TaskFlow' },
  { path: '/register', heading: 'Request employee account' },
  { path: '/forgot-password', heading: 'Password recovery' },
]) {
  test(`${route.path} renders accessible public workflow without axe violations`, async ({
    page,
  }) => {
    await page.goto(route.path);
    await expect(page).toHaveTitle(/\bTaskFlow\b/);
    await expect(
      page.getByRole('heading', { name: route.heading }),
    ).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test('public policies are linked on mobile and accessible without a session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [start, title, path] of [
    ['/about', 'Privacy Policy', '/privacy-policy'],
    ['/about', 'Terms of Service', '/terms-of-service'],
    ['/login', 'Privacy Policy', '/privacy-policy'],
    ['/register', 'Terms of Service', '/terms-of-service'],
  ] as const) {
    await page.goto(start);
    await page
      .getByRole('navigation', { name: 'Policies' })
      .getByRole('link', { name: title })
      .click();
    await expect(page).toHaveURL(new RegExp(path + '$'));
    await page.reload();
    const main = page.getByRole('main');
    await expect(main.getByText('H S Mehta & Associates')).toBeVisible();
    await expect(main).toContainText(
      'Effective upon official production launch.',
    );
    await expect(
      main.getByRole('link', { name: 'nisarg21022006@gmail.com' }),
    ).toHaveAttribute('href', 'mailto:nisarg21022006@gmail.com');
    await expect(
      page.getByRole('heading', { level: 1, name: title }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.getByRole('link', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  }
});
