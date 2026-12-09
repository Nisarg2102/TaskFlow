import { LoginForm } from '../../../src/features/auth/login-form';

export default async function LoginPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialNotice =
    params.error === 'use_existing_login'
      ? 'Sign in using your existing account credentials to continue.'
      : params.error === 'oauth_cancelled'
        ? 'Google sign-in was cancelled. Sign in with your email and password, or try Google again.'
        : params.error === 'oauth_failed'
          ? 'Google sign-in could not be completed. Please try again.'
          : undefined;

  return <LoginForm initialNotice={initialNotice} />;
}
