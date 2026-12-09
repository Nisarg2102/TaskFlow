import { createManagedDatabaseClient } from '../../src';
import {
  hashPasswordArgon2id,
  seedSystemAccounts,
} from './system-accounts.seed';

/**
 * Development-only system bootstrap reading non-hardcoded credentials from environment variables.
 */
export async function runDevelopmentSeed(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  const adminEmail = process.env.DEV_SEED_ADMIN_EMAIL;
  const adminPassword = process.env.DEV_SEED_ADMIN_PASSWORD;
  const headEmail = process.env.DEV_SEED_HEAD_EMAIL;
  const headPassword = process.env.DEV_SEED_HEAD_PASSWORD;

  if (
    !databaseUrl ||
    !adminEmail ||
    !adminPassword ||
    !headEmail ||
    !headPassword
  ) {
    throw new Error(
      'Missing required DATABASE_URL or DEV_SEED_* environment variables for development seed',
    );
  }

  const client = createManagedDatabaseClient({ connectionString: databaseUrl });
  try {
    const [adminHash, headHash] = await Promise.all([
      hashPasswordArgon2id(adminPassword),
      hashPasswordArgon2id(headPassword),
    ]);
    await seedSystemAccounts(client.prisma, {
      admin: {
        fullName: 'Development Admin',
        email: adminEmail,
        passwordHash: adminHash,
      },
      head: {
        fullName: 'Development Head',
        email: headEmail,
        passwordHash: headHash,
      },
    });
  } finally {
    await client.disconnect();
  }
}
