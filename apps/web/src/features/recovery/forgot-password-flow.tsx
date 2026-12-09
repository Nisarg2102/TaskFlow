'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  passwordRecoveryOtpRequestSchema,
  passwordRecoveryResetRequestSchema,
  passwordRecoveryVerifyRequestSchema,
  type PasswordRecoveryOtpRequest,
  type PasswordRecoveryResetRequest,
  type PasswordRecoveryVerifyRequest,
} from '@tasky/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import {
  requestPasswordRecoveryOtp,
  resetRecoveredPassword,
  verifyPasswordRecoveryOtp,
} from './recovery.api';

type Step = 'EMAIL' | 'OTP' | 'RESET' | 'DONE';

export function ForgotPasswordFlow() {
  const { apiClient } = useSession();
  const [step, setStep] = useState<Step>('EMAIL');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const emailForm = useForm<PasswordRecoveryOtpRequest>({
    resolver: zodResolver(passwordRecoveryOtpRequestSchema),
    defaultValues: { email: '' },
  });
  const otpForm = useForm<PasswordRecoveryVerifyRequest>({
    resolver: zodResolver(passwordRecoveryVerifyRequestSchema),
    defaultValues: { otp: '' },
  });
  const resetForm = useForm<PasswordRecoveryResetRequest>({
    resolver: zodResolver(passwordRecoveryResetRequestSchema),
    defaultValues: { newPassword: '' },
  });

  const handleRequestOtp = async (values: PasswordRecoveryOtpRequest) => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await requestPasswordRecoveryOtp(apiClient, values);
      setEmail(values.email);
      setInfoMsg(
        'If an eligible account matches that email, a 6-digit verification code has been sent.',
      );
      setStep('OTP');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to send recovery code.',
      );
    }
  };

  const handleVerifyOtp = async (values: PasswordRecoveryVerifyRequest) => {
    setErrorMsg(null);
    try {
      await verifyPasswordRecoveryOtp(apiClient, values);
      setStep('RESET');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to verify recovery code.',
      );
    }
  };

  const handleReset = async (values: PasswordRecoveryResetRequest) => {
    setErrorMsg(null);
    try {
      await resetRecoveredPassword(apiClient, values);
      setStep('DONE');
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to reset password.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1a1c1e]">Password recovery</h1>
        <p className="mt-1 text-sm text-[#64748b]">
          Verify your email address to set a new 15–128 character password.
        </p>
      </div>

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      <SuccessFeedback message={infoMsg} />

      {step === 'EMAIL' ? (
        <form
          onSubmit={emailForm.handleSubmit(handleRequestOtp)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            required
            error={emailForm.formState.errors.email?.message}
            {...emailForm.register('email')}
          />
          <Button type="submit" loading={emailForm.formState.isSubmitting}>
            Send verification code
          </Button>
        </form>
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
            hint={`Code sent for ${email}`}
            error={otpForm.formState.errors.otp?.message}
            {...otpForm.register('otp')}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={otpForm.formState.isSubmitting}>
              Verify code
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleRequestOtp({ email })}
            >
              Resend code
            </Button>
          </div>
        </form>
      ) : null}

      {step === 'RESET' ? (
        <form
          onSubmit={resetForm.handleSubmit(handleReset)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            hint="Use 15 to 128 characters."
            error={resetForm.formState.errors.newPassword?.message}
            {...resetForm.register('newPassword')}
          />
          <Button type="submit" loading={resetForm.formState.isSubmitting}>
            Reset password
          </Button>
        </form>
      ) : null}

      {step === 'DONE' ? (
        <div className="flex flex-col gap-3 rounded-[4px] border border-green-200 bg-green-50 p-4 text-sm text-[#15803d]">
          <p className="font-medium">Your password has been reset.</p>
          <p>
            Previous sessions were signed out. Sign in with your new password.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-[40px] w-fit items-center rounded-[4px] bg-[#760009] px-4 py-2 font-medium text-white hover:bg-[#991b1b]"
          >
            Return to sign in
          </Link>
        </div>
      ) : null}

      <div className="border-t border-[#e2e2e2] pt-3 text-sm">
        <Link href="/login" className="text-[#1d4ed8] hover:underline">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
