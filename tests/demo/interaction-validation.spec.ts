import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const passwords = JSON.parse(readFileSync('.env.demo-accounts', 'utf8'));
for (const [user, role] of Object.entries({
  admin: 'ADMIN',
  head: 'HEAD',
  hod1: 'HOD',
  member1: 'MEMBER',
})) {
  test(role + ' profile controls and empty searches', async ({ page }) => {
    await page.goto('/login');
    await page
      .getByLabel('Email address')
      .fill(user + '@taskflow.demo.invalid');
    await page.locator('input[name=password]').fill(passwords[role]);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/dashboard$/);
    const navigate = async (route: string) => {
      await page.locator('nav a[href="/' + route + '"]').click();
      await expect(page).toHaveURL(new RegExp(route + '$'));
    };
    await navigate('profile');
    await page.getByRole('tab', { name: 'Account Security' }).click();
    const region = page.getByRole('region', { name: 'Change Password' });
    for (const label of [
      'current password',
      'new password',
      'confirm new password',
    ]) {
      await region
        .getByRole('button', { name: 'Show ' + label, exact: true })
        .click();
      await expect(region.locator('input[type=text]')).toHaveCount(1);
      await region
        .getByRole('button', { name: 'Hide ' + label, exact: true })
        .click();
      await expect(region.locator('input[type=text]')).toHaveCount(0);
    }
    const pass = randomUUID().slice(0, 8);
    await region.locator('input').nth(1).fill(pass);
    await region.locator('input').nth(2).fill(pass.slice(0, 7));
    await expect(
      region.getByText('Confirmation does not match new password'),
    ).toBeVisible();
    await region.locator('input').nth(2).fill(pass);
    await expect(
      region.getByText('New password and confirmation match'),
    ).toBeVisible();
    await page.getByRole('tab', { name: 'Email Management' }).click();
    await expect(
      page.getByRole('region', { name: 'Current Email Address' }),
    ).toContainText(user + '@taskflow.demo.invalid');
    await navigate('notifications');
    await page.getByLabel('Search notifications').fill(randomUUID());
    await expect(page.getByText('No matching notifications')).toBeVisible();
    if (role !== 'ADMIN') {
      await navigate('my-tasks');
      await page.getByLabel('Search tasks').fill(randomUUID());
      await expect(page.getByText('No matching active tasks')).toBeVisible();
    }
  });
}
