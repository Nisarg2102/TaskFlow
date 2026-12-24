'use client';

import type { PendingEmailChange, ProfileResponse } from '@tasky/contracts';
import { emailAddressSchema, otpValueSchema } from '@tasky/contracts';
import { formatTimestampDateTimeKolkata } from '@tasky/utils';
import { Check, Clock, Mail, RefreshCw, ShieldAlert } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  EMAIL_CHANGE_STATUS_LABELS,
  formatRequestCountdown,
  parseProfileApiError,
  sanitizeOtpDigits,
} from './profile-helpers';

const EMAIL_WORKFLOW_STEPS = [
  { id: 1, label: 'Identity Verification' },
  { id: 2, label: 'New Email Address' },
  { id: 3, label: 'Verify Email Code' },
  { id: 4, label: 'Completion' },
] as const;

export function EmailVerificationStepper({
  activeStep,
  completedSteps,
}: {
  readonly activeStep: 1 | 2 | 3 | 4;
  readonly completedSteps: readonly number[];
}) {
  return (
    <nav aria-label="Email verification progress" className="mb-3">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {EMAIL_WORKFLOW_STEPS.map((step, index) => {
          const isCompleted = completedSteps.includes(step.id);
          const isCurrent = !isCompleted && activeStep === step.id;
          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative flex flex-col items-start gap-1 rounded-[6px] border px-2.5 py-2 text-xs ${
                isCompleted
                  ? 'border-green-200 bg-green-50/70 text-[#15803d]'
                  : isCurrent
                    ? 'border-[#800020]/30 bg-[#F1DCE2]/40 font-semibold text-[#600019]'
                    : 'border-[#e2e2e2] bg-[#f9f9f9] text-[#64748b]'
              }`}
            >
              <div className="flex w-full items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isCompleted
                      ? 'bg-[#15803d] text-white'
                      : isCurrent
                        ? 'bg-[#800020] text-white'
                        : 'bg-slate-200 text-[#64748b]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </span>
                {index < EMAIL_WORKFLOW_STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={`h-0.5 flex-1 rounded-full ${
                      isCompleted ? 'bg-green-300' : 'bg-[#e2e2e2]'
                    }`}
                  />
                ) : null}
              </div>
              <span className="text-[11px] leading-tight">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function RequestExpirationCountdown({
  expiresAt,
  isStatusExpired,
}: {
  readonly expiresAt: string;
  readonly isStatusExpired: boolean;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [expiresAt]);

  const countdown = isStatusExpired
    ? { expired: true, label: 'Request expired', remainingMs: 0 }
    : formatRequestCountdown(expiresAt, nowMs);

  return (
    <span
      data-testid="pending-email-countdown"
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
        countdown.expired ? 'text-red-700' : 'text-[#a16207]'
      }`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {countdown.label}
    </span>
  );
}

export interface EmailManagementTabProps {
  readonly profile: ProfileResponse;
  readonly pendingEmailChange: PendingEmailChange | null;
  readonly reauthNotice: string | null;
  readonly reauthenticatedRecently: boolean;
  readonly isInitiating: boolean;
  readonly isVerifying: boolean;
  readonly isResending: boolean;
  readonly onInitiateEmailChange: (newEmail: string) => Promise<boolean>;
  readonly onVerifyOtp: (changeId: string, otp: string) => Promise<boolean>;
  readonly onResendOtp: (changeId: string) => Promise<void>;
}

export function EmailManagementTab({
  profile,
  pendingEmailChange,
  reauthNotice,
  reauthenticatedRecently,
  isInitiating,
  isVerifying,
  isResending,
  onInitiateEmailChange,
  onVerifyOtp,
  onResendOtp,
}: EmailManagementTabProps) {
  const otpInputId = useId();
  const otpInputRef = useRef<HTMLInputElement>(null);

  const [newEmail, setNewEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailSubmitted, setEmailSubmitted] = useState(false);

  const [otp, setOtp] = useState('');
  const [otpTouched, setOtpTouched] = useState(false);
  const [otpSubmitted, setOtpSubmitted] = useState(false);

  const [completedEmail, setCompletedEmail] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    setOtp('');
    setOtpTouched(false);
    setOtpSubmitted(false);
    setServerError(null);
    return () => {
      setOtp('');
    };
  }, [profile.id, pendingEmailChange?.id]);

  const parsedEmail = emailAddressSchema.safeParse(newEmail);
  const sameAsCurrentEmail =
    parsedEmail.success &&
    parsedEmail.data === profile.email.trim().toLowerCase();

  const emailError =
    (emailTouched || emailSubmitted) && !parsedEmail.success
      ? (parsedEmail.error.issues[0]?.message ?? 'Enter a valid email address.')
      : (emailTouched || emailSubmitted) && sameAsCurrentEmail
        ? 'New email must differ from your current email address.'
        : undefined;

  const parsedOtp = otpValueSchema.safeParse(otp);
  const otpError =
    (otpTouched || otpSubmitted) && !parsedOtp.success
      ? 'Enter the 6-digit verification code.'
      : undefined;

  const hasPending = pendingEmailChange !== null;
  const isExpiredRequest =
    pendingEmailChange !== null &&
    (pendingEmailChange.status === 'EXPIRED' ||
      formatRequestCountdown(pendingEmailChange.expiresAt).expired);

  const showPendingVerificationForm =
    pendingEmailChange !== null && pendingEmailChange.status === 'PENDING';
  const showInitiateForm =
    profile.availableActions.changeEmail &&
    (!hasPending || pendingEmailChange?.status === 'EXPIRED');

  // Compute stepper stage strictly from committed state
  const completedSteps: number[] = [];
  let activeStep: 1 | 2 | 3 | 4 = 1;
  if (completedEmail) {
    completedSteps.push(1, 2, 3, 4);
    activeStep = 4;
  } else if (showPendingVerificationForm) {
    completedSteps.push(1, 2);
    activeStep = 3;
  } else if (reauthenticatedRecently) {
    completedSteps.push(1);
    activeStep = 2;
  } else {
    activeStep = 1;
  }

  const handleInitiateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setEmailSubmitted(true);
    setServerError(null);
    setFeedback(null);

    if (!parsedEmail.success || sameAsCurrentEmail || isInitiating) {
      return;
    }

    try {
      const initiated = await onInitiateEmailChange(parsedEmail.data);
      if (initiated) {
        setNewEmail('');
        setEmailTouched(false);
        setEmailSubmitted(false);
        setFeedback(
          `Verification code sent to ${parsedEmail.data}. Enter the 6-digit code below to complete your email update.`,
        );
      }
    } catch (error) {
      const info = parseProfileApiError(
        error,
        'Unable to initiate email change.',
      );
      setServerError(info.message);
    }
  };

  const handleVerifySubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!pendingEmailChange) return;

    setOtpSubmitted(true);
    setServerError(null);
    setFeedback(null);

    if (!parsedOtp.success || isVerifying) {
      return;
    }

    try {
      const ok = await onVerifyOtp(pendingEmailChange.id, parsedOtp.data);
      if (ok) {
        setCompletedEmail(pendingEmailChange.proposedEmail);
        setOtp('');
        setOtpTouched(false);
        setOtpSubmitted(false);
        setFeedback(
          'Email updated and sessions revoked. Redirecting to sign in…',
        );
      }
    } catch (error) {
      const info = parseProfileApiError(
        error,
        'Unable to verify email change code.',
      );
      setServerError(info.message);
    }
  };

  const handleResend = async () => {
    if (
      !pendingEmailChange ||
      !pendingEmailChange.canRequestOtp ||
      isResending
    ) {
      return;
    }
    setServerError(null);
    setFeedback(null);
    try {
      await onResendOtp(pendingEmailChange.id);
      setFeedback(
        `A fresh verification code has been requested for ${pendingEmailChange.proposedEmail}.`,
      );
    } catch (error) {
      const info = parseProfileApiError(
        error,
        'Unable to resend verification code.',
      );
      setServerError(info.message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
      {/* Left Column: Current Email + Change Email / Verification Stepper */}
      <div className="flex flex-col gap-3.5 lg:col-span-7">
        <section
          aria-label="Current Email Address"
          className="rounded-[6px] border border-[#e2e2e2] bg-white p-3.5 shadow-xs sm:p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Current Email Address
              </h2>
              <p
                data-testid="email-tab-current-address"
                className="mt-1 break-all text-sm font-semibold text-[#600019]"
              >
                {profile.email}
              </p>
              <p className="mt-1 text-xs text-[#64748b]">
                Your current email stays active for login and notifications
                until any new email verification is fully committed.
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#e2e2e2] bg-[#F1DCE2]/50 text-[#760009]">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
        </section>

        <section
          aria-label="Change Email Address"
          className="rounded-[6px] border border-[#e2e2e2] bg-white p-3.5 shadow-xs sm:p-4"
        >
          <div className="mb-2.5 border-b border-[#e2e2e2] pb-2.5">
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Change Email Address
            </h2>
            <p className="text-xs text-[#64748b]">
              Follow the verified steps below to update your sign-in email.
            </p>
          </div>

          {reauthNotice ? (
            <div
              role="status"
              className="mb-3 rounded-[6px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-[#a16207]"
            >
              {reauthNotice}
            </div>
          ) : null}

          <SuccessFeedback message={feedback} />

          {profile.availableActions.changeEmail || hasPending ? (
            <div className="mt-3">
              <EmailVerificationStepper
                activeStep={activeStep}
                completedSteps={completedSteps}
              />

              {showPendingVerificationForm && pendingEmailChange ? (
                <form
                  onSubmit={handleVerifySubmit}
                  noValidate
                  className="flex flex-col gap-2.5 rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/60 p-3.5"
                >
                  {!profile.availableActions.changeEmail ? (
                    <div className="flex items-start gap-2 rounded-[4px] border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-[#a16207]">
                      <ShieldAlert
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        An Admin or Head initiated this email change request.
                        Enter the verification code sent to{' '}
                        <strong>{pendingEmailChange.proposedEmail}</strong>.
                      </span>
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor={otpInputId}
                      className="text-sm font-medium text-[#1a1c1e]"
                    >
                      Verify Email Code
                      <span
                        aria-hidden="true"
                        className="ml-0.5 text-[#760009]"
                      >
                        *
                      </span>
                    </label>
                    <p
                      id={`${otpInputId}-hint`}
                      className="text-xs text-[#64748b]"
                    >
                      Enter the 6-digit verification code sent to{' '}
                      <strong>{pendingEmailChange.proposedEmail}</strong>.
                      Leading zeros are preserved.
                    </p>
                    <input
                      ref={otpInputRef}
                      id={otpInputId}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => {
                        setOtp(sanitizeOtpDigits(e.target.value));
                        if (serverError) setServerError(null);
                      }}
                      onBlur={() => setOtpTouched(true)}
                      aria-invalid={otpError ? true : undefined}
                      aria-describedby={`${otpInputId}-hint${otpError ? ` ${otpInputId}-error` : ''}`}
                      placeholder="000000"
                      className={`min-h-[42px] w-full max-w-[220px] rounded-[4px] border bg-white px-3 py-2 font-mono text-base font-semibold tracking-[0.25em] text-[#1a1c1e] placeholder:tracking-[0.25em] placeholder:text-slate-300 focus:outline-none ${
                        otpError
                          ? 'border-red-700 focus-visible:outline-red-700'
                          : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
                      }`}
                    />
                    {otpError ? (
                      <p
                        id={`${otpInputId}-error`}
                        role="alert"
                        className="text-xs font-medium text-red-700"
                      >
                        {otpError}
                      </p>
                    ) : null}
                  </div>

                  {serverError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {serverError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      loading={isVerifying}
                      disabled={isVerifying || otp.length !== 6}
                    >
                      Verify Email
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleResend()}
                      disabled={
                        !pendingEmailChange.canRequestOtp || isResending
                      }
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {isResending
                        ? 'Sending…'
                        : pendingEmailChange.canRequestOtp
                          ? 'Resend code'
                          : 'Resend cooldown active'}
                    </Button>
                  </div>
                </form>
              ) : null}

              {showInitiateForm ? (
                <form
                  onSubmit={handleInitiateSubmit}
                  noValidate
                  className="mt-3 flex flex-col gap-3"
                >
                  <Input
                    label="New email address"
                    type="email"
                    autoComplete="email"
                    required
                    value={newEmail}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      if (serverError) setServerError(null);
                    }}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="name@organization.com"
                    error={emailError}
                    hint="Requires recent identity verification. A 6-digit OTP is sent immediately upon initiation."
                  />

                  {serverError ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-700"
                    >
                      {serverError}
                    </p>
                  ) : null}

                  <div>
                    <Button
                      type="submit"
                      variant="primary"
                      loading={isInitiating}
                      disabled={isInitiating}
                    >
                      Initiate Email Change
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9] p-4 text-sm text-[#64748b]">
              Email change requests for your role are initiated by an Admin or
              Head. If a request is opened for your account, verification steps
              will appear here.
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Pending Email Change Status Card */}
      <section aria-label="Pending Email Change" className="lg:col-span-5">
        {pendingEmailChange ? (
          <div
            className={`rounded-[6px] border p-3.5 shadow-xs sm:p-4 ${
              isExpiredRequest
                ? 'border-red-200 bg-red-50/40'
                : 'border-amber-200 bg-amber-50/40'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-amber-200/70 pb-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] ${
                    isExpiredRequest
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-[#a16207]'
                  }`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#1a1c1e]">
                    Pending Email Change
                  </h2>
                  <RequestExpirationCountdown
                    expiresAt={pendingEmailChange.expiresAt}
                    isStatusExpired={pendingEmailChange.status === 'EXPIRED'}
                  />
                </div>
              </div>
              <Badge
                variant={isExpiredRequest ? 'danger' : 'warning'}
                className="shrink-0 whitespace-nowrap"
              >
                {isExpiredRequest
                  ? 'Expired'
                  : EMAIL_CHANGE_STATUS_LABELS[pendingEmailChange.status]}
              </Badge>
            </div>

            <dl className="flex flex-col gap-2.5 text-xs sm:text-sm">
              <div className="flex flex-col gap-0.5 rounded-[4px] border border-[#e2e2e2]/80 bg-white px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  Current Email
                </dt>
                <dd className="break-all font-medium text-[#1a1c1e]">
                  {profile.email}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 rounded-[4px] border border-[#e2e2e2]/80 bg-white px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  Requested New Email
                </dt>
                <dd
                  data-testid="pending-proposed-email"
                  className="break-all font-semibold text-[#600019]"
                >
                  {pendingEmailChange.proposedEmail}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 rounded-[4px] border border-[#e2e2e2]/80 bg-white px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                  Request Expires At (IST)
                </dt>
                <dd className="font-medium text-[#1a1c1e]">
                  {formatTimestampDateTimeKolkata(pendingEmailChange.expiresAt)}
                </dd>
              </div>
            </dl>

            {pendingEmailChange.status === 'PENDING' ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => otpInputRef.current?.focus()}
                >
                  Verify Email
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleResend()}
                  disabled={!pendingEmailChange.canRequestOtp || isResending}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {pendingEmailChange.canRequestOtp
                    ? 'Resend Verification Code'
                    : 'Resend Cooldown Active'}
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-[6px] border border-[#e2e2e2] bg-white p-4 shadow-xs sm:p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9] text-[#64748b]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#1a1c1e]">
                  Pending Email Change
                </h2>
                <p
                  data-testid="pending-email-empty"
                  className="text-xs text-[#64748b]"
                >
                  No pending email changes.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
