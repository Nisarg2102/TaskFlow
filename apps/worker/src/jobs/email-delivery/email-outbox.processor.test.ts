import { describe, expect, it, vi } from 'vitest';
import type { EmailProvider } from '../../providers/email/email-provider.interface';
import { EmailOutboxProcessor } from './email-outbox.processor';
import { EmailRetryService } from './email-retry.service';

describe('EmailOutboxProcessor lifecycle & concurrency', () => {
  it('polls outbox periodically, recovers stale leases, respects concurrency cap, and drains cleanly on stopPolling', async () => {
    let releaseSend!: () => void;
    const sendGate = new Promise<void>((resolve) => {
      releaseSend = resolve;
    });

    const claimDueEvents = vi
      .fn()
      .mockResolvedValueOnce([
        {
          id: 'outbox-1',
          leaseToken: 'lease-1',
          leaseExpiresAt: new Date(),
          attemptCount: 0,
        },
        {
          id: 'outbox-2',
          leaseToken: 'lease-2',
          leaseExpiresAt: new Date(),
          attemptCount: 0,
        },
      ])
      .mockResolvedValue([]);

    const recoverExpiredLeases = vi.fn().mockResolvedValue(0);
    const reserveAttempt = vi.fn().mockResolvedValue({
      attemptId: 'att-1',
      outboxId: 'outbox-1',
      attemptNumber: 1,
    });
    const finalizeAccepted = vi.fn().mockResolvedValue(true);

    const repository = {
      eligible: vi.fn().mockResolvedValue(true),
      claimDueEvents,
      recoverExpiredLeases,
      reserveAttempt,
      finalizeAccepted,
      renewLease: vi.fn().mockResolvedValue(true),
      finalizeRetryOrFail: vi.fn().mockResolvedValue(true),
    };

    const database = {
      isConfigured: () => true,
      getClient: () => ({
        emailOutbox: {
          findUnique: vi.fn().mockResolvedValue({
            businessEventId: 'biz-1',
            destinationEmail: 'user@example.com',
            eventType: 'PASSWORD_RESET_OTP',
            payload: {},
            protectedPayload: null,
          }),
        },
      }),
    };

    const logger = {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };

    const emailProvider: EmailProvider = {
      isProductionProvider: false,
      send: vi.fn().mockImplementation(async () => {
        await sendGate;
        return {
          outcome: 'ACCEPTED',
          providerMessageId: 'msg-1',
          statusCode: 202,
        };
      }),
    };

    const processor = new EmailOutboxProcessor(
      repository as never,
      new EmailRetryService(),
      database as never,
      logger as never,
      emailProvider,
    );

    processor.startPolling({
      workerId: 'worker-test-1',
      pollIntervalMs: 15,
      batchSize: 5,
      concurrency: 2,
      recoverLeaseEveryTicks: 10,
    });

    await new Promise((resolve) => setTimeout(resolve, 45));
    // Both concurrency slots are occupied in-flight so no extra claim should ask for >0 slots
    expect(claimDueEvents).toHaveBeenCalledTimes(1);
    expect(claimDueEvents).toHaveBeenCalledWith(2, 'worker-test-1');
    expect(recoverExpiredLeases).toHaveBeenCalledTimes(1);

    let stopped = false;
    const stopPromise = processor.stopPolling().then(() => {
      stopped = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(stopped).toBe(false);

    releaseSend();
    await stopPromise;
    expect(stopped).toBe(true);
    expect(finalizeAccepted).toHaveBeenCalledTimes(2);
  });
});
