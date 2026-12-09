import { Injectable } from '@nestjs/common';

/**
 * Canonical global lock acquisition rank order (TRANSACTION_DESIGN.md §20).
 */
export const LOCK_RANK = {
  IDEMPOTENCY: 1,
  ACCOUNT_IDENTITY: 2,
  ACCOUNT: 3,
  CREDENTIAL_AND_GOOGLE: 4,
  SESSION: 5,
  REGISTRATION_REQUEST: 6,
  EMAIL_CHANGE_REQUEST: 7,
  OTP_CHALLENGE: 8,
  TASK: 9,
  ASSIGNMENT_RELATIONSHIP: 10,
  TASK_REASSIGNMENT_HISTORY: 11,
  COMPLETION_SUBMISSION: 12,
  TASK_QUERY: 13,
  QUERY_REPLY: 14,
  NOTIFICATION_EVENT_RECEIPT: 15,
  NOTIFICATION: 16,
  NOTIFICATION_EFFECT_TASK: 17,
  EMAIL_OUTBOX: 18,
  EMAIL_DELIVERY_ATTEMPT: 19,
  SYNCHRONIZATION_REVISION: 20,
  EMPLOYEE_DELETION_RECORD: 21,
  TASK_DELETION_RECORD: 22,
  DELETION_RECONCILIATION_RECORD: 23,
} as const;

export type LockRankName = keyof typeof LOCK_RANK;

/**
 * Enforces deterministic ascending primary-key lock ordering for same-type records.
 */
@Injectable()
export class LockOrderService {
  sortIdsAscending(ids: readonly string[]): string[] {
    return Array.from(new Set(ids)).sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
  }

  sortCompositeKeysAscending<T extends { accountId: string; domain: string }>(
    keys: readonly T[],
  ): T[] {
    return [...keys].sort((left, right) => {
      if (left.accountId !== right.accountId) {
        return left.accountId < right.accountId ? -1 : 1;
      }
      if (left.domain !== right.domain) {
        return left.domain < right.domain ? -1 : 1;
      }
      return 0;
    });
  }
}
