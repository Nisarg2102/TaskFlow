import { RegistrationFlow } from '../../../src/features/registration/registration-flow';

export default async function RegisterPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ mode?: string }>;
}) {
  const params = await searchParams;
  return <RegistrationFlow googleMode={params.mode === 'google'} />;
}
