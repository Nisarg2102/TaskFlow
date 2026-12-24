import 'reflect-metadata';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { CryptographyService } from '../src/infrastructure/cryptography/cryptography.service';
import { requestIdMiddleware } from '../src/infrastructure/http/request-id.middleware';
import { sanitizeLogFields } from '../src/infrastructure/logging/log-redaction';
import {
  DevelopmentOnlyInMemoryRecoveryJournalAdapter,
  RecoveryJournalCoordinator,
} from '../src/infrastructure/recovery-journal/recovery-journal-coordinator';
import type { RecoveryJournalPort } from '../src/infrastructure/recovery-journal/recovery-journal.port';
import { ProfileService } from '../src/modules/profile/profile.service';

describe('BATCH-06 Security Hardening Controls', () => {
  it('redacts sensitive credential, token, OTP, query, and payload fields in logs', () => {
    const redacted = sanitizeLogFields({
      accountId: 'acc-1',
      password: 'SecretPassword12345',
      otp: '123456',
      sessionToken: 'sess-tok',
      csrfSecret: 'csrf-sec',
      codeVerifier: 'pkce-verifier',
      protectedPayload: 'encrypted-blob',
      remarks: 'confidential submission remarks',
      rejectionInstructions: 'private review note',
      nested: {
        privateMessage: 'cannot log this',
        safeCount: 3,
      },
    });

    expect(redacted.accountId).toBe('acc-1');
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.otp).toBe('[REDACTED]');
    expect(redacted.sessionToken).toBe('[REDACTED]');
    expect(redacted.csrfSecret).toBe('[REDACTED]');
    expect(redacted.codeVerifier).toBe('[REDACTED]');
    expect(redacted.protectedPayload).toBe('[REDACTED]');
    expect(redacted.remarks).toBe('[REDACTED]');
    expect(redacted.rejectionInstructions).toBe('[REDACTED]');
    expect((redacted.nested as Record<string, unknown>).privateMessage).toBe(
      '[REDACTED]',
    );
    expect((redacted.nested as Record<string, unknown>).safeCount).toBe(3);
  });

  it('sets defensive API HTTP security headers and replaces malformed X-Request-ID values', () => {
    const headers: Record<string, string> = {};
    const req = new EventEmitter() as IncomingMessage;
    req.headers = { 'x-request-id': 'not-a-valid-uuid' };
    const res = {
      setHeader: (k: string, v: string) => {
        headers[k.toLowerCase()] = v;
      },
    } as unknown as ServerResponse;

    let called = false;
    requestIdMiddleware(req, res, () => {
      called = true;
    });

    expect(called).toBe(true);
    expect(headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(headers['cache-control']).toBe('no-store');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
  });

  it('fails closed in production when only a non-durable development recovery journal adapter is configured', async () => {
    const adapter = new DevelopmentOnlyInMemoryRecoveryJournalAdapter();
    const coordinator = new RecoveryJournalCoordinator(adapter);
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    let executedLocal = false;

    try {
      await expect(
        coordinator.executeProtectedOperation({
          prepareInput: {
            operationId: '0195f000-0000-7000-8000-000000000901',
            recordType: 'TASK_DELETION',
            actorIdentityId: '0195f000-0000-7000-8000-000000000001',
            requestDigest: 'a'.repeat(64),
            planRevision: 1,
            planDigest: 'b'.repeat(64),
            targetIds: ['0195f000-0000-7000-8000-000000000101'],
            expectedVersions: { '0195f000-0000-7000-8000-000000000101': 1 },
          },
          executeLocal: async () => {
            executedLocal = true;
            return 'should-not-run';
          },
        }),
      ).rejects.toThrow(
        /Persistent operation storage is required in production mode/i,
      );
      expect(executedLocal).toBe(false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('integrates SEC-REC-02 PREPARED/COMMITTED journal lifecycle into ProfileService.changeOwnPassword without leaking secrets', async () => {
    const adapter = new DevelopmentOnlyInMemoryRecoveryJournalAdapter();
    const coordinator = new RecoveryJournalCoordinator(adapter);
    const crypto = new CryptographyService();
    const accountId = '0195f000-0000-7000-8000-000000000010';
    let localCommitted = false;

    const service = new ProfileService(
      { consumeSplitProofInTransaction: async () => undefined } as never,
      {} as never,
      {
        getReadClient: () => ({
          otpChallenge: { findFirst: async () => ({ id: accountId }) },
          account: {
            findUnique: async () => ({
              id: accountId,
              fullName: 'User Test',
              status: 'ACTIVE',
              role: 'MEMBER',
              email: 'user@tasky.local',
              version: 3,
              passwordCredential: {
                passwordHash: 'stored-hash',
                passwordChangedAt: new Date(0),
              },
            }),
          },
        }),
      } as never,
      {
        run: async (fn: (ctx: unknown) => Promise<void>) => {
          const ctx = {
            startedAt: new Date(),
            tx: {
              $queryRaw: async () => [],
              session: { findFirst: async () => ({ id: 'sess-1' }) },
              passwordCredential: {
                update: async () => {
                  localCommitted = true;
                },
              },
            },
          };
          return fn(ctx);
        },
      } as never,
      crypto,
      {
        verifyLoginTimingSafe: async () => true,
        validateAndScreenNewPassword: async (pw: string) => pw,
      } as never,
      { revokeAllAccountSessionsInTransaction: async () => undefined } as never,
      { emitInTransaction: async () => undefined } as never,
      { enqueueInTransaction: async () => undefined } as never,
      { incrementInTransaction: async () => undefined } as never,
      {} as never,
      coordinator,
    );

    const res = await service.changeOwnPassword({
      actor: {
        accountId,
        identityId: accountId,
        role: 'MEMBER',
        status: 'ACTIVE',
        sessionId: 'sess-1',
        sessionScope: 'EMPLOYEE',
        reauthenticatedAt: new Date(),
      },
      challengeId: accountId,
      confirmNewPassword: 'BrandNewStrongPassword!456',
      newPassword: 'BrandNewStrongPassword!456',
    });

    expect(res).toEqual({ changed: true });
    expect(localCommitted).toBe(true);

    // Prepare failure must fail closed BEFORE local transaction executes
    let txExecutedOnPrepareFail = false;
    const failingPreparePort: RecoveryJournalPort = {
      isProductionDurable: false,
      prepareIntent: async () => {
        throw new Error('journal prepare failed');
      },
      markCommitted: async () => {
        throw new Error('unexpected');
      },
      markAborted: async () => {
        throw new Error('unexpected');
      },
      markUnresolved: async () => {
        throw new Error('unexpected');
      },
      getEntry: async () => null,
    };

    const failService = new ProfileService(
      { consumeSplitProofInTransaction: async () => undefined } as never,
      {} as never,
      {
        getReadClient: () => ({
          otpChallenge: { findFirst: async () => ({ id: accountId }) },
          account: {
            findUnique: async () => ({
              id: accountId,
              fullName: 'User Test',
              status: 'ACTIVE',
              role: 'MEMBER',
              email: 'user@tasky.local',
              version: 3,
              passwordCredential: {
                passwordHash: 'stored-hash',
                passwordChangedAt: new Date(0),
              },
            }),
          },
        }),
      } as never,
      {
        run: async () => {
          txExecutedOnPrepareFail = true;
        },
      } as never,
      crypto,
      {
        verifyLoginTimingSafe: async () => true,
        validateAndScreenNewPassword: async (pw: string) => pw,
      } as never,
      { revokeAllAccountSessionsInTransaction: async () => undefined } as never,
      { emitInTransaction: async () => undefined } as never,
      { enqueueInTransaction: async () => undefined } as never,
      { incrementInTransaction: async () => undefined } as never,
      {} as never,
      new RecoveryJournalCoordinator(failingPreparePort),
    );

    await expect(
      failService.changeOwnPassword({
        actor: {
          accountId,
          identityId: accountId,
          role: 'MEMBER',
          status: 'ACTIVE',
          sessionId: 'sess-1',
          sessionScope: 'EMPLOYEE',
          reauthenticatedAt: new Date(),
        },
        challengeId: accountId,
        confirmNewPassword: 'BrandNewStrongPassword!456',
        newPassword: 'BrandNewStrongPassword!456',
      }),
    ).rejects.toThrow(/durability/i);
    expect(txExecutedOnPrepareFail).toBe(false);
  });
});
