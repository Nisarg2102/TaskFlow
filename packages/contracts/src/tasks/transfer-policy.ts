import type { EmployeeRole } from '../enums';

// CR-003 is independent of creation and manager reassignment authority.
const destinations: Record<EmployeeRole, readonly EmployeeRole[]> = {
  ADMIN: [],
  HEAD: ['HOD', 'MEMBER'],
  HOD: ['HEAD', 'HOD', 'MEMBER'],
  MEMBER: ['MEMBER'],
};

export function transferRoles(role: EmployeeRole | null | undefined) {
  return role ? destinations[role] : [];
}

export function transferableStatus(status: string) {
  return ['ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(status);
}
