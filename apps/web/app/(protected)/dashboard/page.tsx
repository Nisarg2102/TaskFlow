'use client';

import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { RoleDashboardView } from '../../../src/features/dashboard/role-dashboard-view';

export default function DashboardPage() {
  return (
    <ProtectedRouteShell containerClassName="max-w-[1600px] py-3 sm:py-3.5">
      <RoleDashboardView />
    </ProtectedRouteShell>
  );
}
