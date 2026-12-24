import { Injectable } from '@nestjs/common';
import type { EmployeeRole, TaskStatus } from '@tasky/contracts';
import {
  AssigneeNotEligibleError,
  ForbiddenError,
  ResourceNotFoundError,
  SelfAssignmentNotAllowedError,
  TaskCompletedImmutableError,
  TaskRequiresCompletionReviewError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';

export interface ActiveTaskAccessTarget {
  readonly id: string;
  readonly status: TaskStatus;
  readonly currentAssignerId: string;
  readonly currentAssigneeId: string | null;
  readonly currentAssigneeRole: EmployeeRole | null;
  readonly version: number;
}

export interface CompletedTaskAccessTarget {
  readonly id: string;
  readonly submittedById: string;
  readonly reviewedById: string;
  readonly completedEmployeeRole: EmployeeRole;
}

export function assignmentRoles(role: EmployeeRole): EmployeeRole[] {
  return role === 'HEAD' ? ['HOD', 'MEMBER'] : ['HEAD', 'HOD', 'MEMBER'];
}

@Injectable()
export class TasksPolicy {
  getAllowedTargetRoles(assignerRole: EmployeeRole): readonly EmployeeRole[] {
    return assignmentRoles(assignerRole);
  }

  assertCanAssignTo(
    assigner: AuthenticatedActor,
    target: {
      readonly id: string;
      readonly role: EmployeeRole | null;
      readonly status: string;
    } | null,
  ): asserts target is { id: string; role: EmployeeRole; status: 'ACTIVE' } {
    if (!assigner.role || assigner.status !== 'ACTIVE') {
      throw new ForbiddenError('Your role does not permit assigning tasks.');
    }
    if (target && target.id === assigner.accountId) {
      throw new SelfAssignmentNotAllowedError();
    }
    if (!target || target.status !== 'ACTIVE' || !target.role) {
      throw new AssigneeNotEligibleError(
        'Selected employee account is not active.',
      );
    }
    const allowedRoles = this.getAllowedTargetRoles(assigner.role);
    if (!allowedRoles.includes(target.role)) {
      throw new AssigneeNotEligibleError();
    }
  }

  canViewActiveTask(
    actor: AuthenticatedActor,
    task: ActiveTaskAccessTarget,
  ): boolean {
    if (actor.status !== 'ACTIVE' || !actor.role) {
      return false;
    }
    if (task.status === 'COMPLETED') {
      return false;
    }
    if (actor.role === 'ADMIN') {
      return true;
    }
    if (task.currentAssigneeId === null) {
      // Unassigned active tasks visible only to Admin and current assigner (TECH-REC-001 §107).
      return task.currentAssignerId === actor.accountId;
    }
    if (actor.role === 'MEMBER') {
      return (
        task.currentAssigneeId === actor.accountId ||
        task.currentAssignerId === actor.accountId
      );
    }
    // HEAD or HOD
    return (
      task.currentAssigneeId === actor.accountId ||
      task.currentAssignerId === actor.accountId ||
      (task.currentAssigneeRole !== null &&
        assignmentRoles(actor.role).includes(task.currentAssigneeRole))
    );
  }

  canViewCompletedTask(
    actor: AuthenticatedActor,
    accepted: CompletedTaskAccessTarget,
  ): boolean {
    if (actor.status !== 'ACTIVE' || !actor.role) {
      return false;
    }
    if (actor.role === 'ADMIN') {
      return true;
    }
    if (
      accepted.submittedById === actor.accountId ||
      accepted.reviewedById === actor.accountId
    ) {
      return true;
    }
    if (actor.role === 'HEAD' || actor.role === 'HOD') {
      return (
        accepted.completedEmployeeRole === 'MEMBER' ||
        accepted.reviewedById === actor.accountId
      );
    }
    return false;
  }

  assertAssignerMutationAllowed(
    actor: AuthenticatedActor,
    task: ActiveTaskAccessTarget | null,
    expectedVersion: number,
  ): asserts task is ActiveTaskAccessTarget {
    if (!task) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    if (task.status === 'COMPLETED') {
      // Only visible actors should distinguish COMPLETED immutability; check assigner/completed visibility
      throw new TaskCompletedImmutableError();
    }
    if (!this.canViewActiveTask(actor, task)) {
      throw new ResourceNotFoundError('TASK_NOT_FOUND', 'Task not found.');
    }
    if (task.currentAssignerId !== actor.accountId) {
      throw new ForbiddenError(
        'Only the current assigner may perform this operation.',
      );
    }
    if (task.status === 'UNDER_REVIEW') {
      throw new TaskRequiresCompletionReviewError();
    }
    if (task.version !== expectedVersion) {
      throw new VersionConflictError();
    }
  }

  computeAvailableActions(
    actor: AuthenticatedActor,
    task: {
      readonly status: TaskStatus;
      readonly currentAssignerId: string;
      readonly currentAssigneeId: string | null;
    },
  ) {
    if (task.status === 'COMPLETED') {
      return {
        edit: false,
        reassign: false,
        delete: false,
        open: false,
        recover: false,
        submitCompletion: false,
        verifyCompletion: false,
        createQuery: false,
      };
    }

    const isAssigner = task.currentAssignerId === actor.accountId;
    const isAssignee = task.currentAssigneeId === actor.accountId;
    const isUnassigned = task.currentAssigneeId === null;
    const isEditableState =
      task.status === 'ASSIGNED' ||
      task.status === 'IN_PROGRESS' ||
      task.status === 'REOPENED';

    return {
      edit: isAssigner && isEditableState,
      reassign: isAssigner && !isUnassigned && isEditableState,
      delete: isAssigner && actor.role !== 'MEMBER' && isEditableState,
      open:
        isAssignee &&
        (task.status === 'ASSIGNED' || task.status === 'REOPENED'),
      recover: isAssigner && isUnassigned && isEditableState,
      submitCompletion: isAssignee && task.status === 'IN_PROGRESS',
      verifyCompletion: isAssigner && task.status === 'UNDER_REVIEW',
      createQuery:
        isAssignee &&
        (task.status === 'IN_PROGRESS' ||
          task.status === 'UNDER_REVIEW' ||
          task.status === 'REOPENED'),
    };
  }
}
