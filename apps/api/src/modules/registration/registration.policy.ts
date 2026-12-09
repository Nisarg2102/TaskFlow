import { Injectable } from '@nestjs/common';
import type { RegistrationStatus } from '@tasky/contracts';
import {
  ResourceNotFoundError,
  StateConflictError,
  VersionConflictError,
} from '../../common/errors';

@Injectable()
export class RegistrationPolicy {
  assertReviewable(
    currentStatus: RegistrationStatus,
    currentVersion: number,
    expectedVersion: number,
  ): void {
    if (currentStatus !== 'PENDING') {
      throw new StateConflictError(
        'REGISTRATION_ALREADY_REVIEWED',
        'This registration request has already been reviewed.',
      );
    }
    if (currentVersion !== expectedVersion) {
      throw new VersionConflictError();
    }
  }

  assertCanReapply(
    accountStatus: string,
    latestStatus: RegistrationStatus | null,
  ): void {
    if (accountStatus !== 'REJECTED' || latestStatus !== 'REJECTED') {
      throw new StateConflictError(
        'REAPPLICATION_NOT_ALLOWED',
        'Only rejected applicants can submit a registration reapplication.',
      );
    }
  }

  assertExists<T>(value: T | null): T {
    if (!value) {
      throw new ResourceNotFoundError(
        'REGISTRATION_NOT_FOUND',
        'Registration request not found.',
      );
    }
    return value;
  }
}
