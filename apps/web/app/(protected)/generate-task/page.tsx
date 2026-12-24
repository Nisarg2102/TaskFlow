import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { GenerateTaskForm } from '../../../src/features/tasks/generate-task-form';

export default function GenerateTaskPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD', 'HOD', 'MEMBER']}>
      <GenerateTaskForm />
    </ProtectedRouteShell>
  );
}
