import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { NotificationsView } from '../../../src/features/notifications/notifications-view';

export default function NotificationsPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD', 'HOD', 'MEMBER']}>
      <NotificationsView />
    </ProtectedRouteShell>
  );
}
