import { InitialAccess } from '../../../src/features/recovery/initial-access';

export const metadata = {
  title: 'Set up your TaskFlow account',
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
};

export default function ActivatePage() {
  return <InitialAccess />;
}
