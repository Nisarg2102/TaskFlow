import { RegistrationFlow } from '../../../src/features/registration/registration-flow';

export default async function RegisterPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ mode?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <>
      {params.error === 'oauth_failed' && (
        <p role="alert">
          Google registration could not be started. Please try again.
        </p>
      )}
      <RegistrationFlow googleMode={params.mode === 'google'} />
    </>
  );
}
