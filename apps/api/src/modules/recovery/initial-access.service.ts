import { timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { InitialAccess } from '@tasky/contracts';
import {
  createProtectedIdentity,
  initializeProtectedSync,
} from '@tasky/database';
import { InvalidVerificationProofError } from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { PasswordPolicyService } from '../auth/password-policy.service';

const recipient = z
  .object({
    fullName: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email(),
    digest: z.string().regex(/^[0-9a-f]{64}$/),
  })
  .strict();
const manifest = z
  .object({
    ADMIN: recipient,
    HEAD: recipient,
    expires: z.number().int().positive(),
  })
  .strict();

function resolveRecipient(digest: string) {
  const fail = () =>
    new InvalidVerificationProofError(
      'This invitation is invalid, expired or already used.',
    );
  if (process.env.TASKFLOW_LAUNCH_HOLD !== '1') throw fail();
  let config;
  try {
    config = manifest.parse(JSON.parse(process.env.TASKFLOW_INVITATIONS ?? ''));
  } catch {
    throw fail();
  }
  if (
    config.expires <= Date.now() ||
    config.ADMIN.email === config.HEAD.email ||
    config.ADMIN.digest === config.HEAD.digest
  )
    throw fail();
  for (const role of ['ADMIN', 'HEAD'] as const) {
    const entry = config[role];
    if (
      timingSafeEqual(
        Buffer.from(entry.digest, 'hex'),
        Buffer.from(digest, 'hex'),
      )
    )
      return { role, email: entry.email, fullName: entry.fullName };
  }
  throw fail();
}

@Injectable()
export class InitialAccessService {
  constructor(
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(PasswordPolicyService)
    private readonly passwords: PasswordPolicyService,
    @Inject(RateLimitService) private readonly rate: RateLimitService,
  ) {}
  async activate(input: InitialAccess, ip: string) {
    await this.rate.enforce(RATE_LIMIT_POLICIES.AUTH_LOGIN_IP, 'initial:' + ip);
    const digest = this.crypto.sha256Hex(input.invitation);
    const { role, email, fullName } = resolveRecipient(digest);
    const passwordHash = await this.crypto.hashPassword(
      await this.passwords.validateAndScreenNewPassword(input.newPassword),
    );
    return this.transactions.run(async ({ tx }) => {
      // Serialize redemption before checking either singleton. Never update a credential here.
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(160024, 1)`;
      resolveRecipient(digest);
      if (
        await tx.account.findFirst({
          where: { OR: [{ role }, { normalizedEmail: email }] },
          select: { id: true },
        })
      )
        throw new InvalidVerificationProofError(
          'This invitation has already been used.',
        );
      const now = new Date();
      const id = await createProtectedIdentity(
        tx,
        role,
        { email, fullName, passwordHash },
        now,
      );
      await initializeProtectedSync(tx, id, now);
      return { activated: true as const };
    });
  }
}
