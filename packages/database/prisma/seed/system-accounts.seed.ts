import { argon2, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import type { Prisma, SynchronizationDomain } from '../../src';

const argon2Async = promisify(argon2);

const ALL_SYNC_DOMAINS: readonly SynchronizationDomain[] = [
  'TASKS',
  'WORKLOAD',
  'COMPLETIONS',
  'EMPLOYEES',
  'REGISTRATIONS',
  'PRIVATE_QUERIES',
  'AUTHORIZATION',
  'PROFILE',
  'NOTIFICATIONS',
];

export interface SystemAccountInput {
  readonly fullName: string;
  readonly email: string;
  readonly passwordHash: string;
}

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

type SeedTransaction = {
  account: Pick<Prisma.TransactionClient['account'], 'findFirst' | 'create'>;
  accountIdentity: Pick<Prisma.TransactionClient['accountIdentity'], 'create'>;
  passwordCredential: Pick<
    Prisma.TransactionClient['passwordCredential'],
    'create'
  >;
  synchronizationRevision: Pick<
    Prisma.TransactionClient['synchronizationRevision'],
    'upsert'
  >;
};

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
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await tx.account.findFirst({
        where: { role, isSystemAccount: true },
      });

      let accountId: string;
      if (existing) {
        accountId = existing.id;
      } else {
        createdAny = true;
        const identity = await tx.accountIdentity.create({
          data: { createdAt: now },
        });
        accountId = identity.id;
        await tx.account.create({
          data: {
            id: accountId,
            fullName: input.fullName.trim(),
            email: input.email.trim(),
            normalizedEmail,
            role,
            status: 'ACTIVE',
            emailVerifiedAt: now,
            isSystemAccount: true,
            createdAt: now,
            updatedAt: now,
            activatedAt: now,
            version: 1,
          },
        });
        await tx.passwordCredential.create({
          data: {
            accountId,
            passwordHash: input.passwordHash,
            createdAt: now,
            passwordChangedAt: now,
          },
        });
      }

      for (const domain of ALL_SYNC_DOMAINS) {
        await tx.synchronizationRevision.upsert({
          where: { accountId_domain: { accountId, domain } },
          create: {
            accountId,
            domain,
            revision: 0n,
            updatedAt: now,
          },
          update: {},
        });
      }
    }

    return { created: createdAny, totalRecords: 24 };
  });
}
