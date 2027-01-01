import { Inject, Injectable, OnModuleDestroy, Optional } from '@nestjs/common';
import { WORKER_DEFAULTS } from '@tasky/config';
import { DeliveryDatabase } from './ports';
import { DeliveryLogger } from './ports';
import { EMAIL_PROVIDER, type EmailProvider } from './email-provider.interface';
import {
  EmailOutboxWorkerRepository,
  type ClaimedOutboxEvent,
} from './email-outbox.repository';
import { EmailRetryService } from './email-retry.service';
import { EmailTemplateRenderer } from './email-template.renderer';

@Injectable()
export class EmailOutboxProcessor implements OnModuleDestroy {
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private pollingStopped = false;
  private readonly inFlightTasks = new Set<Promise<void>>();
  private activeTick: Promise<void> | null = null;
  private pollTickCount = 0;
  private lastPoll = 0;
  private saturatedSince: number | null = null;
  get underPressure() {
    return (
      this.saturatedSince !== null && Date.now() - this.saturatedSince >= 60_000
    );
  }
  private maxPollAge = 30000;
  get healthy() {
    return !this.pollingStopped && Date.now() - this.lastPoll < this.maxPollAge;
  }

  constructor(
    @Inject(EmailOutboxWorkerRepository)
    private readonly repository: EmailOutboxWorkerRepository,
    @Inject(EmailRetryService)
    private readonly retryService: EmailRetryService,
    @Inject(DeliveryDatabase)
    private readonly database: DeliveryDatabase,
    @Inject(DeliveryLogger)
    private readonly logger: DeliveryLogger,
    @Inject(EMAIL_PROVIDER)
    private readonly emailProvider: EmailProvider,
    @Optional()
    @Inject(EmailTemplateRenderer)
    private readonly renderer?: EmailTemplateRenderer,
  ) {}

  async runPollCycle(
    workerId: string,
    availableSlots = WORKER_DEFAULTS.concurrencyPerReplica,
  ): Promise<number> {
    if (!this.database.isConfigured()) {
      return 0;
    }
    const claimLimit = Math.min(
      WORKER_DEFAULTS.maxClaimBatch,
      Math.max(0, availableSlots),
    );
    if (claimLimit === 0) {
      return 0;
    }

    const claimed = await this.repository.claimDueEvents(claimLimit, workerId);
    if (claimed.length === 0) {
      return 0;
    }

    await Promise.all(
      claimed.map((event) => this.processClaimedEvent(workerId, event)),
    );
    return claimed.length;
  }

  startPolling(params: {
    readonly workerId: string;
    readonly pollIntervalMs?: number;
    readonly batchSize?: number;
    readonly concurrency?: number;
    readonly recoverLeaseEveryTicks?: number;
  }): void {
    if (this.pollTimer !== null) {
      return;
    }

    this.pollingStopped = false;
    const intervalMs = params.pollIntervalMs ?? WORKER_DEFAULTS.pollIntervalMs;
    this.maxPollAge = Math.max(30000, intervalMs * 3);
    const batchSize = params.batchSize ?? WORKER_DEFAULTS.maxClaimBatch;
    const concurrency =
      params.concurrency ?? WORKER_DEFAULTS.concurrencyPerReplica;
    const recoverEvery = Math.max(1, params.recoverLeaseEveryTicks ?? 15);

    const runTick = () => {
      if (this.pollingStopped || this.activeTick !== null) {
        return;
      }

      const tickPromise = (async () => {
        if (this.pollingStopped || !this.database.isConfigured()) {
          return;
        }
        try {
          this.pollTickCount += 1;
          if (this.pollTickCount % recoverEvery === 1) {
            await this.repository.recoverExpiredLeases();
          }

          const availableSlots = Math.max(
            0,
            concurrency - this.inFlightTasks.size,
          );
          const claimLimit = Math.min(batchSize, availableSlots);
          if (claimLimit <= 0) {
            return;
          }

          const claimed = await this.repository.claimDueEvents(
            claimLimit,
            params.workerId,
          );
          this.lastPoll = Date.now();
          this.saturatedSince =
            claimed.length === claimLimit
              ? (this.saturatedSince ?? this.lastPoll)
              : null;
          for (const event of claimed) {
            const task = this.processClaimedEvent(
              params.workerId,
              event,
            ).finally(() => {
              this.inFlightTasks.delete(task);
            });
            this.inFlightTasks.add(task);
          }
        } catch (error) {
          this.logger.error('worker.outbox.poll_cycle_error', {
            workerId: params.workerId,
            errorName: error instanceof Error ? error.name : 'UnknownError',
          });
        }
      })().finally(() => {
        this.activeTick = null;
      });

      this.activeTick = tickPromise;
    };

    runTick();
    this.pollTimer = setInterval(runTick, intervalMs);
  }

  async stopPolling(): Promise<void> {
    this.pollingStopped = true;
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.activeTick !== null) {
      await this.activeTick;
    }
    if (this.inFlightTasks.size > 0) {
      await Promise.allSettled(Array.from(this.inFlightTasks));
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.stopPolling();
  }

  async dispatchById(id: string, owner: string): Promise<void> {
    const event = await this.repository.claimById(id, owner);
    if (event) await this.processClaimedEvent(owner, event);
  }

  private async processClaimedEvent(
    workerId: string,
    event: ClaimedOutboxEvent,
  ): Promise<void> {
    const abortController = new AbortController();
    const renewalTimer = setInterval(() => {
      void this.repository
        .renewLease(event.id, workerId, event.leaseToken)
        .then((ok) => {
          if (!ok) abortController.abort();
        })
        .catch(() => abortController.abort());
    }, WORKER_DEFAULTS.leaseRenewalIntervalSeconds * 1000);

    try {
      if (!(await this.repository.eligible(event, workerId))) return;
      const reserved = await this.repository.reserveAttempt(
        event.id,
        workerId,
        event.leaseToken,
      );
      if (!reserved) {
        return;
      }

      const row = await this.database.getClient().emailOutbox.findUnique({
        where: { id: event.id },
        select: {
          businessEventId: true,
          destinationEmail: true,
          eventType: true,
          payload: true,
          protectedPayload: true,
        },
      });
      if (!row) {
        return;
      }

      const rendered = this.renderer
        ? this.renderer.render({
            eventType: row.eventType,
            payload: row.payload,
            protectedPayload: row.protectedPayload,
          })
        : {
            subject: `TaskFlow notification: ${row.eventType}`,
            html: '<p>Notification</p>',
            text: 'Notification',
          };

      if (
        !(await this.repository.eligible(event, workerId)) ||
        abortController.signal.aborted
      )
        return;
      const startedAt = Date.now();
      const timeoutHandle = setTimeout(
        () => abortController.abort(),
        WORKER_DEFAULTS.externalTimeoutMs,
      );

      try {
        const result = await this.emailProvider.send({
          idempotencyKey: `${row.businessEventId}:${row.eventType}`,
          to: row.destinationEmail,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          signal: abortController.signal,
        });
        const durationMs = Math.max(0, Date.now() - startedAt);

        if (result.outcome === 'ACCEPTED') {
          await this.repository.finalizeAccepted(
            event.id,
            workerId,
            event.leaseToken,
            result.providerMessageId,
            result.statusCode,
            durationMs,
          );
          return;
        }

        if (result.outcome === 'PERMANENT_FAILURE') {
          await this.repository.finalizeRetryOrFail({
            outboxId: event.id,
            workerId,
            leaseToken: event.leaseToken,
            attemptOutcome: 'FAILED',
            errorCode: result.errorCode,
            providerStatusCode: result.statusCode ?? null,
            durationMs,
            nextAttemptAt: null,
            terminalFailure: true,
          });
          return;
        }

        const nextAttemptAt = this.retryService.computeNextAttemptAt(
          reserved.attemptNumber,
        );
        await this.repository.finalizeRetryOrFail({
          outboxId: event.id,
          workerId,
          leaseToken: event.leaseToken,
          attemptOutcome:
            result.outcome === 'TIMEOUT_UNKNOWN' ? 'OUTCOME_UNKNOWN' : 'FAILED',
          errorCode: result.errorCode,
          providerStatusCode:
            result.outcome === 'RETRYABLE_FAILURE'
              ? (result.statusCode ?? null)
              : null,
          durationMs,
          nextAttemptAt,
          terminalFailure: nextAttemptAt === null,
        });
      } finally {
        clearTimeout(timeoutHandle);
      }
    } catch (error) {
      this.logger.error('worker.outbox.process_error', {
        outboxId: event.id,
        errorName: error instanceof Error ? error.name : 'UnknownError',
      });
    } finally {
      clearInterval(renewalTimer);
    }
  }
}
