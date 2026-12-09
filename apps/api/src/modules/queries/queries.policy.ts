import { Injectable } from '@nestjs/common';
import type { TaskStatus } from '@tasky/contracts';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';

const COMMUNICATION_ELIGIBLE_TASK_STATUSES = new Set<TaskStatus>([
  'IN_PROGRESS',
  'UNDER_REVIEW',
  'REOPENED',
]);

@Injectable()
export class QueriesPolicy {
  isRelationshipParticipant(
    actor: AuthenticatedActor,
    relationship: { readonly assignerId: string; readonly employeeId: string },
  ): boolean {
    // Admin has NO override on private queries (HISTORICAL_TASK_CONTRACTS.md).
    return (
      actor.accountId === relationship.assignerId ||
      actor.accountId === relationship.employeeId
    );
  }

  isWritable(
    taskStatus: TaskStatus,
    relationshipClosedAt: Date | null,
  ): boolean {
    return (
      relationshipClosedAt === null &&
      COMMUNICATION_ELIGIBLE_TASK_STATUSES.has(taskStatus)
    );
  }
}
