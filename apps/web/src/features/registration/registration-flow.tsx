'use client';

import { GoogleLogo } from '../../components/ui/google-logo';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  googleRegistrationCompleteRequestSchema,
  localRegistrationRequestSchema,
  registrationOtpRequestSchema,
  registrationOtpVerifyRequestSchema,
  type GoogleRegistrationCompleteRequest,
  type LocalRegistrationRequest,
  type RegistrationOtpRequest,
  type RegistrationOtpVerifyRequest,
} from '@tasky/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { fetchCurrentSession } from '../auth/auth.api';
import {
  completeGoogleAccountRegistration,
  registerLocalAccount,
  requestRegistrationOtp,
  verifyRegistrationOtp,
} from './registration.api';

type RegStep = 'EMAIL' | 'OTP' | 'DETAILS' | 'GOOGLE_COMPLETE';

export function RegistrationFlow({
  googleMode = false,
}: {
  readonly googleMode?: boolean;
}) {
  const router = useRouter();
  const { apiClient, setSession } = useSession();
  const [step, setStep] = useState<RegStep>(
    googleMode ? 'GOOGLE_COMPLETE' : 'EMAIL',
  );
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const emailForm = useForm<RegistrationOtpRequest>({
    resolver: zodResolver(registrationOtpRequestSchema),
    defaultValues: { email: '' },
  });
  const otpForm = useForm<RegistrationOtpVerifyRequest>({
    resolver: zodResolver(registrationOtpVerifyRequestSchema),
    defaultValues: { otp: '' },
  });
  const detailsForm = useForm<LocalRegistrationRequest>({
    resolver: zodResolver(localRegistrationRequestSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      requestedRole: 'MEMBER',
    },
  });
  const googleForm = useForm<GoogleRegistrationCompleteRequest>({
    resolver: zodResolver(googleRegistrationCompleteRequestSchema),
    defaultValues: { fullName: '', requestedRole: 'MEMBER' },
  });

  const refreshApplicantSessionAndNavigate = async () => {
    const session = await fetchCurrentSession(apiClient);
    await setSession(
      {
        accountId: session.account.id,
        employeeId: session.account.id,
        role: session.account.role ?? undefined,
        sessionScope: session.sessionScope,
        fullName: session.account.fullName,
        email: session.account.email,
      },
      apiClient.csrfManager.getToken(),
    );
    router.push('/registration-status');
  };

  const handleSendOtp = async (values: RegistrationOtpRequest) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const result = await requestRegistrationOtp(apiClient, values);
      if (!result.accepted) {
        const messages = {
          ACTIVE: 'Your account already exists. Please sign in.',
          PENDING:
            'Your registration is awaiting approval from an Admin or Head.',
          REJECTED:
            'Your registration was rejected. Please sign in to reapply.',
        };
        otpForm.reset();
        setStep('EMAIL');
        setNoticeMsg(messages[result.status]);
        return;
      }
      setVerifiedEmail(values.email);
      detailsForm.setValue('email', values.email);
      setNoticeMsg(
        process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true'
          ? 'This demo does not send verification codes to real inboxes.'
          : 'Check your inbox and spam folder for a six-digit verification code.',
      );
      setStep('OTP');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to dispatch verification code.',
      );
    }
  };

  const handleVerifyOtp = async (values: RegistrationOtpVerifyRequest) => {
    setErrorMsg(null);
    try {
      await verifyRegistrationOtp(apiClient, values);
      setNoticeMsg(
        'Email verified. Complete your registration within 5 minutes.',
      );
      setStep('DETAILS');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Verification code is invalid.',
      );
    }
  };

  const handleRegisterLocal = async (values: LocalRegistrationRequest) => {
    setErrorMsg(null);
    try {
      await registerLocalAccount(apiClient, values);
      await refreshApplicantSessionAndNavigate();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Could not submit registration.',
      );
    }
  };

  const handleCompleteGoogle = async (
    values: GoogleRegistrationCompleteRequest,
  ) => {
    setErrorMsg(null);
    try {
      await completeGoogleAccountRegistration(apiClient, values);
      await refreshApplicantSessionAndNavigate();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Could not complete Google registration.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1c1e]">
          {step === 'GOOGLE_COMPLETE'
            ? 'Complete Google registration'
            : 'Request employee account'}
        </h1>
        <p className="mt-1 text-sm text-[#64748b]">
          New employee registrations (HOD or Member) require Admin or Head
          approval.
        </p>
      </div>

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      <SuccessFeedback message={noticeMsg} />

      {step === 'EMAIL' ? (
        <>
          <form
            onSubmit={emailForm.handleSubmit(handleSendOtp)}
            onChange={() => setNoticeMsg(null)}
            className="flex flex-col gap-4"
            noValidate
          >
            <Input
              label="Work email address"
              type="email"
              autoComplete="email"
              readOnly={emailForm.formState.isSubmitting}
              required
              error={emailForm.formState.errors.email?.message}
              {...emailForm.register('email')}
            />
            <Button type="submit" loading={emailForm.formState.isSubmitting}>
              Send verification code
            </Button>
          </form>

          {process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true' ? (
            <p className="text-sm text-slate-600">
              Google registration is unavailable in this demo.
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
                href="/api/v1/auth/google?intent=REGISTRATION"
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-[4px] border border-[#cbd5e1] bg-white px-4 py-2 text-sm font-medium text-[#1a1c1e] hover:bg-slate-50 gap-2"
              >
                <GoogleLogo />
                Register with Google
              </a>{' '}
            </>
          )}
        </>
      ) : null}

      {step === 'OTP' ? (
        <form
          onSubmit={otpForm.handleSubmit(handleVerifyOtp)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Six-digit verification code"
            inputMode="numeric"
            maxLength={6}
            required
            hint={`Registration email: ${verifiedEmail}`}
            error={otpForm.formState.errors.otp?.message}
            {...otpForm.register('otp')}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={otpForm.formState.isSubmitting}>
              Verify email
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleSendOtp({ email: verifiedEmail })}
            >
              Resend code
            </Button>
          </div>
        </form>
      ) : null}

      {step === 'DETAILS' ? (
        <form
          onSubmit={detailsForm.handleSubmit(handleRegisterLocal)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Verified email address"
            type="email"
            readOnly
            error={detailsForm.formState.errors.email?.message}
            {...detailsForm.register('email')}
          />
          <Input
            label="Full name"
            autoComplete="name"
            required
            error={detailsForm.formState.errors.fullName?.message}
            {...detailsForm.register('fullName')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="8 to 128 characters."
            error={detailsForm.formState.errors.password?.message}
            {...detailsForm.register('password')}
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="local-reg-role"
              className="text-sm font-medium text-[#1a1c1e]"
            >
              Requested role
            </label>
            <select
              id="local-reg-role"
              className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              {...detailsForm.register('requestedRole')}
            >
              <option value="MEMBER">Member</option>
              <option value="HOD">Head of Department (HOD)</option>
            </select>
          </div>
          <Button type="submit" loading={detailsForm.formState.isSubmitting}>
            Submit registration request
          </Button>
        </form>
      ) : null}

      {step === 'GOOGLE_COMPLETE' ? (
        <form
          onSubmit={googleForm.handleSubmit(handleCompleteGoogle)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Full name"
            autoComplete="name"
            required
            error={googleForm.formState.errors.fullName?.message}
            {...googleForm.register('fullName')}
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="google-reg-role"
              className="text-sm font-medium text-[#1a1c1e]"
            >
              Requested role
            </label>
            <select
              id="google-reg-role"
              className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              {...googleForm.register('requestedRole')}
            >
              <option value="MEMBER">Member</option>
              <option value="HOD">Head of Department (HOD)</option>
            </select>
          </div>
          <Button type="submit" loading={googleForm.formState.isSubmitting}>
            Submit Google registration
          </Button>
        </form>
      ) : null}

      <div className="border-t border-[#e2e2e2] pt-3 text-sm">
        <Link href="/login" className="text-[#1d4ed8] hover:underline">
          Already registered? Sign in
        </Link>
      </div>
    </div>
  );
}
