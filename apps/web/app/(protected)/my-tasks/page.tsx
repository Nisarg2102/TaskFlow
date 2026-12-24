import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { MyTasksView } from '../../../src/features/tasks/my-tasks-view';

export default function MyTasksPage() {
  return (
    <ProtectedRouteShell allowedRoles={['HEAD', 'HOD', 'MEMBER']}>
      <MyTasksView />
    </ProtectedRouteShell>
  );
}
