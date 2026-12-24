import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { ProfileView } from '../../../src/features/profile/profile-view';

export default function ProfilePage() {
  return (
    <ProtectedRouteShell containerClassName="py-4 sm:py-5">
      <ProfileView />
    </ProtectedRouteShell>
  );
}
