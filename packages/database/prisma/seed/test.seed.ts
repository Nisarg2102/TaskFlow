import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '../../src';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from './system-accounts.seed';

/**
 * Seeds deterministic synthetic protected accounts for automated test suites.
 * Never used in production.
 */
export async function seedTestBaseline(prisma: PrismaClient): Promise<void> {
  const adminSecret = randomBytes(24).toString('base64url');
  const headSecret = randomBytes(24).toString('base64url');

  const [adminHash, headHash] = await Promise.all([
    hashPasswordArgon2id(adminSecret),
    hashPasswordArgon2id(headSecret),
  ]);

  await seedSystemAccounts(prisma, {
    admin: {
      fullName: 'Test System Admin',
      email: 'admin.test@tasky.local',
      passwordHash: adminHash,
    },
    head: {
      fullName: 'Test System Head',
      email: 'head.test@tasky.local',
      passwordHash: headHash,
    },
  });
}
