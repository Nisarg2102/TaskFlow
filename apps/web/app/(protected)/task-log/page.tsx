import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { TaskLogView } from '../../../src/features/tasks/task-log-view';

export default function TaskLogPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD', 'HOD', 'MEMBER']}>
      <TaskLogView />
    </ProtectedRouteShell>
  );
}
