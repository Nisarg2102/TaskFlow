import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { ProfileView } from '../../../src/features/profile/profile-view';

export default function ProfilePage() {
  return (
    <ProtectedRouteShell>
      <ProfileView />
    </ProtectedRouteShell>
  );
}
