import { SetMetadata } from '@nestjs/common';
import type { EmployeeRole } from '@tasky/contracts';

export const REQUIRED_ROLES_KEY = 'tasky:requiredRoles';
export const RequiredRoles = (...roles: EmployeeRole[]) =>
  SetMetadata(REQUIRED_ROLES_KEY, roles);
