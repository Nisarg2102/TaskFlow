import { ProtectedRouteShell } from '../../../../src/components/layout/protected-route-shell';
import { TaskDetailView } from '../../../../src/features/tasks/task-detail-view';

export default async function TaskDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly taskId: string }>;
}) {
  const { taskId } = await params;

  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD', 'HOD', 'MEMBER']}>
      <TaskDetailView taskId={taskId} />
    </ProtectedRouteShell>
  );
}
