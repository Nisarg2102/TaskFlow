import type {
  OperationResultCode,
  RecoveryOperationState,
} from '@tasky/contracts';

export type RecoveryJournalRecordType =
  | 'EMPLOYEE_DELETION'
  | 'TASK_DELETION'
  | 'TASK_ID_RANGE_RESERVATION'
  | 'REQUEST_ID_RANGE_RESERVATION'
  | 'SECURITY_STATE_CHANGE';

export interface RecoveryJournalPrepareInput {
  readonly operationId: string;
  readonly recordType: RecoveryJournalRecordType;
  readonly actorIdentityId: string;
  readonly requestDigest: string;
  readonly planRevision: number;
  readonly planDigest: string;
  readonly targetIds: readonly string[];
  readonly expectedVersions: Record<string, number>;
}

export interface RecoveryJournalEntry {
  readonly operationId: string;
  readonly recordType: RecoveryJournalRecordType;
  readonly actorIdentityId: string;
  readonly requestDigest: string;
  readonly planRevision: number;
  readonly planDigest: string;
  readonly state: RecoveryOperationState;
  readonly journalVersion: number;
  readonly externalReference: string;
  readonly resultCode: OperationResultCode;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
