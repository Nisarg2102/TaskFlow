import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { EmployeeManagementView } from '../../../src/features/employees/employee-management-view';

export default function EmployeeManagementPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD']}>
      <EmployeeManagementView />
    </ProtectedRouteShell>
  );
}
