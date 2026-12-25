import type { Prisma, SynchronizationDomain } from './generated/prisma/client';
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

export type SeedTransaction = {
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

export async function createProtectedIdentity(
  tx: SeedTransaction,
  role: 'ADMIN' | 'HEAD',
  input: SystemAccountInput,
  now: Date,
) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const identity = await tx.accountIdentity.create({
    data: { createdAt: now },
  });
  const accountId = identity.id;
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

  return accountId;
}
export async function initializeProtectedSync(
  tx: SeedTransaction,
  accountId: string,
  now: Date,
) {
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
