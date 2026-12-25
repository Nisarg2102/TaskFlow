import { createHash, randomBytes } from 'node:crypto';
import { expect, type Browser } from '@playwright/test';
import type { PrismaClient } from '../../packages/database/dist';

export function setupFixture() {
  const make = () => randomBytes(32).toString('base64url');
  const tokens = { ADMIN: make(), HEAD: make() };
  function entry(role: keyof typeof tokens) {
    return {
      fullName: 'Example ' + role,
      email: role.toLowerCase() + '@example.invalid',
      digest: createHash('sha256').update(tokens[role]).digest('hex'),
    };
  }
  const manifest = {
    ADMIN: entry('ADMIN'),
    HEAD: entry('HEAD'),
    expires: Date.now() + 600000,
  };
  process.env.TASKFLOW_LAUNCH_HOLD = '1';
  process.env.TASKFLOW_INVITATIONS = JSON.stringify(manifest);
  return async (browser: Browser, base: string, db: PrismaClient) => {
    for (const role of ['ADMIN', 'HEAD'] as const) {
      const ctx = await browser.newContext({ baseURL: base });
      const page = await ctx.newPage();
      const url = '/activate#' + tokens[role];
      await page.goto(url);
      const password = make();
      const submit = page.getByRole('button', {
        name: 'Verify email and set password',
      });
      await expect(submit).toBeVisible();
      await expect(page).toHaveURL(base + '/activate');
      const api = ctx.request;
      const path = '/api/v1/auth/initial-access';
      const data = {
        invitation: tokens[role],
        newPassword: password,
        confirmation: password,
      };
      expect((await api.post(path, { data })).status()).toBe(403);
      const csrf = await api.get('/api/v1/auth/csrf');
      const headers = { 'x-csrf-token': csrf.headers()['x-csrf-token'] };
      const request = (overrides: Record<string, string> = {}) =>
        api.post(path, { headers, data: { ...data, ...overrides } });
      expect((await request({ role: 'ADMIN' })).status()).toBe(422);
      expect((await request({ confirmation: make() })).status()).toBe(422);
      expect((await request({ invitation: make() })).ok()).toBe(false);
      process.env.TASKFLOW_INVITATIONS = JSON.stringify({
        ...manifest,
        expires: 1,
      });
      expect((await request()).ok()).toBe(false);
      process.env.TASKFLOW_INVITATIONS = JSON.stringify(manifest);
      expect(
        (
          await request({ newPassword: 'aaaaaaaa', confirmation: 'aaaaaaaa' })
        ).ok(),
      ).toBe(false);
      expect(await db.account.count({ where: { role } })).toBe(0);
      await page.locator('input[name=newPassword]').fill(password);
      await page.locator('input[name=confirmation]').fill(password);
      await submit.click();
      await expect(
        page.getByText('Account set up', { exact: true }),
      ).toBeVisible({ timeout: 12000 });
      const account = await db.account.findFirstOrThrow({
        where: { role },
        include: { passwordCredential: true },
      });
      expect(account.isSystemAccount).toBe(true);
      expect(account.emailVerifiedAt).toBeTruthy();
      expect(account.email).toBe(manifest[role].email);
      expect(
        account.passwordCredential?.passwordHash.startsWith('$argon2id$'),
      ).toBe(true);
      expect(
        await db.synchronizationRevision.count({
          where: { accountId: account.id },
        }),
      ).toBe(9);
      const different = make();
      expect(
        (
          await request({ newPassword: different, confirmation: different })
        ).ok(),
      ).toBe(false);
      expect(
        (
          await db.passwordCredential.findUniqueOrThrow({
            where: { accountId: account.id },
          })
        ).passwordHash === account.passwordCredential?.passwordHash,
      ).toBe(true);
      expect((await api.get('/api/v1/auth/session')).status()).toBe(503);
      await ctx.close();
    }
    expect(await db.account.count()).toBe(2);
  };
}
