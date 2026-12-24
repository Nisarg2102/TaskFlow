import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { GenericContainer, Wait } from 'testcontainers';
import { expect, it } from 'vitest';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from '../../packages/database/prisma/seed/system-accounts.seed';
import { createManagedDatabaseClient } from '../../packages/database/src';

it('rolls back collisions and bootstraps only two protected identities once', async () => {
  const password = randomBytes(24).toString('hex');
  const container = await new GenericContainer('postgres:18')
    .withEnvironment({
      POSTGRES_PASSWORD: password,
      POSTGRES_DB: 'isolated_review',
    })
    .withExposedPorts(5432)
    .withWaitStrategy(
      Wait.forLogMessage('database system is ready to accept connections', 2),
    )
    .start();
  try {
    const url =
      'postgresql://postgres:' +
      password +
      '@' +
      container.getHost() +
      ':' +
      container.getMappedPort(5432) +
      '/isolated_review';
    await promisify(execFile)('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      cwd: resolve(__dirname, '../../packages/database'),
      env: { ...process.env, DATABASE_URL: url },
    });
    const db = createManagedDatabaseClient({ connectionString: url });
    try {
      const p = db.prisma;
      const input = async (name: string) => ({
        fullName: 'Review ' + name,
        email: name + '@example.invalid',
        passwordHash: await hashPasswordArgon2id(
          randomBytes(18).toString('hex'),
        ),
      });
      const admin = await input('admin'),
        head = await input('head');
      await expect(
        seedSystemAccounts(p, { admin, head: { ...head, email: admin.email } }),
      ).rejects.toMatchObject({ code: 'P2002' });
      expect(await p.account.count()).toBe(0);
      expect(await p.accountIdentity.count()).toBe(0);
      expect(await p.synchronizationRevision.count()).toBe(0);
      expect((await seedSystemAccounts(p, { admin, head })).created).toBe(true);
      expect((await seedSystemAccounts(p, { admin, head })).created).toBe(
        false,
      );
      expect(await p.account.count()).toBe(2);
      for (const role of ['ADMIN', 'HEAD'] as const) {
        const a = await p.account.findFirstOrThrow({
          where: { role, isSystemAccount: true },
        });
        expect(
          await p.synchronizationRevision.count({ where: { accountId: a.id } }),
        ).toBe(9);
      }
      expect(await p.passwordCredential.count()).toBe(2);
      expect(await p.task.count()).toBe(0);
      expect(await p.registrationRequest.count()).toBe(0);
      expect(await p.emailOutbox.count()).toBe(0);
    } finally {
      await db.disconnect();
    }
  } finally {
    await container.stop();
  }
});
