'use client';

import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { RoleDashboardView } from '../../../src/features/dashboard/role-dashboard-view';

export default function DashboardPage() {
  return (
    <ProtectedRouteShell>
      <RoleDashboardView />
    </ProtectedRouteShell>
  );
}
