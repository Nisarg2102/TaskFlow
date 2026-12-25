import { argon2, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import {
  createProtectedIdentity,
  initializeProtectedSync,
  type SeedTransaction,
  type SystemAccountInput,
} from '../../src/protected-account';
export type { SystemAccountInput } from '../../src/protected-account';

const argon2Async = promisify(argon2);

export interface SystemSeedConfig {
  readonly admin: SystemAccountInput;
  readonly head: SystemAccountInput;
}

/**
 * Hashes a validated password using Argon2id in standard PHC string format (SEC-DES-001 §21).
 */
export async function hashPasswordArgon2id(password: string): Promise<string> {
  const memory = 65536;
  const passes = 3;
  const parallelism = 1;
  const nonce = randomBytes(16);
  const digest = await argon2Async('argon2id', {
    message: password,
    nonce,
    parallelism,
    tagLength: 32,
    memory,
    passes,
  });
  const saltB64 = nonce.toString('base64').replace(/=+$/u, '');
  const hashB64 = Buffer.from(digest).toString('base64').replace(/=+$/u, '');
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${saltB64}$${hashB64}`;
}

/**
 * Idempotently establishes the protected singleton Admin and Head accounts and 18 sync revisions
 * (24 total rows per PRISMA_SQL_SPECIFICATION §86). Preserves existing accounts/credentials on re-run.
 */
export async function seedSystemAccounts(
  prisma: {
    $transaction<T>(run: (tx: SeedTransaction) => Promise<T>): Promise<T>;
  },
  config: SystemSeedConfig,
): Promise<{ created: boolean; totalRecords: number }> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    let createdAny = false;

    const specs = [
      { role: 'ADMIN' as const, input: config.admin },
      { role: 'HEAD' as const, input: config.head },
    ];

    for (const { role, input } of specs) {
      const existing = await tx.account.findFirst({
        where: { role, isSystemAccount: true },
      });

      let accountId: string;
      if (existing) {
        accountId = existing.id;
      } else {
        createdAny = true;
        accountId = await createProtectedIdentity(tx, role, input, now);
      }

      await initializeProtectedSync(tx, accountId, now);
    }

    return { created: createdAny, totalRecords: 24 };
  });
}
