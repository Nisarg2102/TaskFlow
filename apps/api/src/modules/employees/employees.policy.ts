import { Injectable } from '@nestjs/common';
import type { EmployeeRole } from '@tasky/contracts';
import {
  ProtectedAccountError,
  ResourceNotFoundError,
  VersionConflictError,
} from '../../common/errors';

@Injectable()
export class EmployeesPolicy {
  assertActiveEmployeeExists<
    T extends { status: string; role: EmployeeRole | null },
  >(account: T | null): T & { role: EmployeeRole } {
    if (!account || account.status !== 'ACTIVE' || !account.role) {
      throw new ResourceNotFoundError(
        'EMPLOYEE_NOT_FOUND',
        'Employee not found.',
      );
    }
    return account as T & { role: EmployeeRole };
  }

  assertMutableManagedEmployee(isSystemAccount: boolean): void {
    if (isSystemAccount) {
      throw new ProtectedAccountError(
        'Protected Admin and Head accounts cannot be modified through employee management.',
      );
    }
  }

  assertVersionMatches(actual: number, expected: number): void {
    if (actual !== expected) {
      throw new VersionConflictError();
    }
  }
}
