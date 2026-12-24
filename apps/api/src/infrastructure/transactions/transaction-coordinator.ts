import { ImmediateEmailDispatcher } from '../email-outbox/immediate-email-dispatcher';
import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  classifyDatabaseError,
  type TransactionContext,
} from '@tasky/database';
import { DomainError, TransactionTimeoutError } from '../../common/errors';
import { DatabaseService } from '../database/database.service';
import { currentRequestId } from '../http/request-context';
import {
  STANDARD_TRANSACTION_OPTIONS,
  type TransactionOptions,
} from './transaction-options';
import { TransactionRetryService } from './transaction-retry.service';

/**
 * Coordinates explicit transactional execution, timeouts, retries, and safe DB error classification.
 */
@Injectable()
export class TransactionCoordinator {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionRetryService)
    private readonly retryService: TransactionRetryService,
    @Optional()
    @Inject(ImmediateEmailDispatcher)
    private readonly dispatcher?: ImmediateEmailDispatcher,
  ) {}

  async run<T>(
    callback: (ctx: TransactionContext) => Promise<T>,
    options: TransactionOptions = {},
  ): Promise<T> {
    const isolationLevel =
      options.isolationLevel ?? STANDARD_TRANSACTION_OPTIONS.isolationLevel;
    const timeoutMs =
      options.timeoutMs ?? STANDARD_TRANSACTION_OPTIONS.timeoutMs;
    const lockTimeoutMs =
      options.lockTimeoutMs ?? STANDARD_TRANSACTION_OPTIONS.lockTimeoutMs;
    const maxAttempts =
      options.retryable === false
        ? 1
        : (options.maxAttempts ?? STANDARD_TRANSACTION_OPTIONS.maxAttempts);
    const correlationId =
      options.correlationId ?? currentRequestId() ?? randomUUID();

    const committed = await this.retryService.executeWithRetry(
      async () => {
        try {
          const pendingEmailIds = new Set<string>();
          const value = await this.database.getWriteClient().$transaction(
            async (tx) => {
              await tx.$executeRawUnsafe(
                `SET LOCAL lock_timeout = '${Math.trunc(lockTimeoutMs)}ms'`,
              );
              await tx.$executeRawUnsafe(
                `SET LOCAL statement_timeout = '${Math.trunc(timeoutMs)}ms'`,
              );
              return callback({
                tx,
                pendingEmailIds,
                correlationId,
                isolationLevel,
                startedAt: new Date(),
              });
            },
            {
              isolationLevel,
              maxWait: lockTimeoutMs + 1000,
              timeout: timeoutMs + 1000,
            },
          );
          return { value, pendingEmailIds };
        } catch (error) {
          if (error instanceof DomainError) {
            throw error;
          }
          const classified = classifyDatabaseError(error);
          if (classified.category === 'QUERY_TIMEOUT') {
            throw new TransactionTimeoutError();
          }
          throw error;
        }
      },
      { maxAttempts },
    );
    this.dispatcher?.submit(committed.pendingEmailIds);
    return committed.value;
  }
}
