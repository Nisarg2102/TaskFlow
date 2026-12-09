import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { RequestLogView } from '../../../src/features/registration/request-log-view';

export default function RequestLogPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD']}>
      <RequestLogView />
    </ProtectedRouteShell>
  );
}
