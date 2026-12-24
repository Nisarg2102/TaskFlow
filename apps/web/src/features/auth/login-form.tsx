'use client';

import { GoogleLogo } from '../../components/ui/google-logo';

import { zodResolver } from '@hookform/resolvers/zod';
import { loginRequestSchema, type LoginRequest } from '@tasky/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { fetchCurrentSession, loginWithPassword } from './auth.api';

export function LoginForm({
  initialNotice,
}: {
  readonly initialNotice?: string;
}) {
  const router = useRouter();
  const { apiClient, setSession } = useSession();
  const [submitError, setSubmitError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginRequest) => {
    setSubmitError(null);
    try {
      const loginData = await loginWithPassword(apiClient, values);
      const sessionData = await fetchCurrentSession(apiClient);
      await setSession(
        {
          accountId: sessionData.account.id,
          employeeId: sessionData.account.id,
          role: sessionData.account.role ?? undefined,
          sessionScope: sessionData.sessionScope,
          authenticationMethod: sessionData.authenticationMethod,
          fullName: sessionData.account.fullName,
          email: sessionData.account.email,
        },
        loginData.csrfToken ?? apiClient.csrfManager.getToken(),
      );

      router.push(
        sessionData.sessionScope === 'EMPLOYEE'
          ? '/dashboard'
          : '/registration-status',
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSubmitError({ message: error.message, requestId: error.requestId });
      } else {
        setSubmitError({
          message: 'Unable to sign in right now. Please try again.',
        });
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-[#1a1c1e]">
          Sign in to TaskFlow
        </h1>
        <p className="text-sm text-[#64748b]">
          {process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true'
            ? 'Enter your demo email and password.'
            : 'Enter your organization email and password, or continue with Google.'}
        </p>
      </div>

      {initialNotice ? (
        <div
          role="status"
          className="rounded-[4px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
        >
          {initialNotice}
        </div>
      ) : null}

      {submitError ? (
        <ErrorState
          title="Sign in failed"
          message={submitError.message}
          requestId={submitError.requestId}
        />
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
        noValidate
      >
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          required
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign in
        </Button>
      </form>

      {process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true' ? (
        <p className="text-sm text-slate-600">
          Use your demo email and password. Google sign-in is unavailable in
          this demo.
        </p>
      ) : (
        <>
          {' '}
          <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-[#64748b]">
            <span className="h-px flex-1 bg-[#e2e2e2]" aria-hidden="true" />
            <span>Or</span>
            <span className="h-px flex-1 bg-[#e2e2e2]" aria-hidden="true" />
          </div>
          <a
            href="/api/v1/auth/google?intent=LOGIN"
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-[4px] border border-[#cbd5e1] bg-white px-4 py-2 text-sm font-medium text-[#1a1c1e] hover:bg-slate-50 gap-2"
          >
            <GoogleLogo />
            Continue with Google
          </a>{' '}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e2e2] pt-4 text-sm">
        <Link
          href="/forgot-password"
          className="text-[#1d4ed8] hover:underline"
        >
          Forgot password?
        </Link>
        <Link
          href="/register"
          className="font-medium text-[#760009] hover:underline"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}
