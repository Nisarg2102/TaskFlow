'use client';
import type { ChangePasswordRequest } from '@tasky/contracts';

import { useSession } from '../../providers/session-provider';
import { sendPasswordOtp, verifyPasswordOtp } from './profile.api';
import { sanitizeOtpDigits } from './profile-helpers';
import { GoogleLink } from './google-link';
import type { ProfileResponse } from '@tasky/contracts';
import { newPasswordSchema } from '@tasky/contracts';
import { Check, Circle, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { evaluatePasswordDraft, parseProfileApiError } from './profile-helpers';

function GoogleGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.47H12v4.68h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.57.38-2.29V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11c.95-2.84 3.6-4.94 6.72-4.94Z"
      />
    </svg>
  );
}

interface PasswordVisibilityInputProps {
  readonly label: string;
  readonly value: string;
  readonly visible: boolean;
  readonly autoComplete: string;
  readonly error?: string;
  readonly onToggleVisibility: () => void;
  readonly onChange: (value: string) => void;
  readonly onBlur: () => void;
}

export function PasswordVisibilityInput({
  label,
  value,
  visible,
  autoComplete,
  error,
  onToggleVisibility,
  onChange,
  onBlur,
}: PasswordVisibilityInputProps) {
  const inputId = useId();
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[#1a1c1e]">
        {label}
        <span aria-hidden="true" className="ml-0.5 text-[#760009]">
          *
        </span>
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={`min-h-[40px] w-full min-w-0 rounded-[4px] border bg-white py-2 pl-3 pr-10 text-sm text-[#1a1c1e] placeholder:text-slate-400 focus:outline-none ${
            error
              ? 'border-red-700 focus-visible:outline-red-700'
              : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
          }`}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-pressed={visible}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          className="absolute right-1.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] text-[#64748b] transition-colors hover:bg-slate-100 hover:text-[#1a1c1e] focus-visible:outline-2 focus-visible:outline-[#1d4ed8]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-red-700"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface AccountSecurityTabProps {
  readonly profile: ProfileResponse;
  readonly isChangingPassword: boolean;
  readonly onChangePassword: (input: ChangePasswordRequest) => Promise<boolean>;
}

export function AccountSecurityTab({
  profile,
  isChangingPassword,
  onChangePassword,
}: AccountSecurityTabProps) {
  const hasLocal = profile.authenticationMethods.includes('LOCAL');
  const hasGoogle = profile.authenticationMethods.includes('GOOGLE');

  const demo = process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true';
  const { apiClient } = useSession();
  const [challengeId, setChallengeId] = useState('');
  const [verified, setVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [touched, setTouched] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const clearSensitiveFields = () => {
    setOtp('');
    setChallengeId('');
    setVerified(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setTouched({ current: false, next: false, confirm: false });
    setSubmitted(false);
  };

  useEffect(() => {
    clearSensitiveFields();
    setServerError(null);
    setFeedback(null);
    return () => {
      clearSensitiveFields();
    };
  }, [profile.id]);

  const draft = evaluatePasswordDraft(newPassword, confirmNewPassword);
  const parsedNew = newPasswordSchema.safeParse(newPassword);

  const currentError =
    (touched.current || submitted) && currentPassword.length === 0
      ? 'Enter your current password.'
      : undefined;

  const newError =
    (touched.next || submitted) && !parsedNew.success
      ? (parsedNew.error.issues[0]?.message ??
        'New password must be between 8 and 128 characters.')
      : undefined;

  const confirmError =
    (touched.confirm || submitted) && confirmNewPassword.length === 0
      ? 'Confirm your new password.'
      : (touched.confirm || submitted) && !draft.passwordsMatch
        ? 'Confirmation password must match your new password.'
        : undefined;

  async function runOtp(verify: boolean) {
    if (busy) return;
    setBusy(true);
    setServerError(null);
    try {
      if (verify) {
        await verifyPasswordOtp(apiClient, challengeId, otp);
        setVerified(true);
      } else {
        const issued = await sendPasswordOtp(apiClient);
        setChallengeId(issued.challengeId);
      }
      setOtp('');
    } catch (error) {
      setServerError(
        parseProfileApiError(error, 'Unable to process the verification code.')
          .message,
      );
    } finally {
      setBusy(false);
    }
  }
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);
    setFeedback(null);

    if (
      (demo ? currentPassword.length === 0 : !verified) ||
      !parsedNew.success ||
      !draft.passwordsMatch ||
      isChangingPassword
    ) {
      return;
    }

    try {
      const committed = await onChangePassword({
        ...(demo ? { currentPassword } : { challengeId, confirmNewPassword }),
        newPassword: parsedNew.data,
      });
      if (committed) {
        clearSensitiveFields();
        setFeedback(
          'Password updated. Active sessions have been revoked for your security.',
        );
      }
    } catch (error) {
      const info = parseProfileApiError(error, 'Unable to change password.');
      setServerError(info.message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
      {/* Left: Sign-in Methods */}
      <section
        aria-label="Sign-in Methods"
        className="rounded-[6px] border border-[#e2e2e2] bg-white p-3.5 shadow-xs sm:p-4 lg:col-span-5"
      >
        <div className="mb-2.5 border-b border-[#e2e2e2] pb-2.5">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Sign-in Methods
          </h2>
          <p className="text-xs text-[#64748b]">
            Authentication methods configured for your account.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {/* Email and Password card */}
          <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/70 p-3.5">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#e2e2e2] bg-white text-[#760009]">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#1a1c1e]">
                  Email and Password
                </h3>
                <p className="text-xs text-[#64748b]">
                  Sign in using your account credentials.
                </p>
              </div>
            </div>
            <Badge variant={hasLocal ? 'success' : 'neutral'}>
              {hasLocal ? 'Enabled' : 'Not available'}
            </Badge>
          </div>

          {/* Google Sign-in card */}
          <div className="flex items-start justify-between gap-3 rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/70 p-3.5">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#e2e2e2] bg-white">
                <GoogleGlyph />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#1a1c1e]">
                  Google Sign-in
                </h3>
                <p className="text-xs text-[#64748b]">
                  Sign in using your Google account.
                </p>
                {!hasGoogle ? (
                  <p className="mt-1 text-[11px] text-[#64748b]">
                    Google OAuth is not connected to this account.
                  </p>
                ) : null}
              </div>
            </div>
            <Badge variant={hasGoogle ? 'success' : 'neutral'}>
              {hasGoogle ? 'Connected' : 'Not connected'}
            </Badge>
          </div>
          {hasLocal &&
            (process.env.NEXT_PUBLIC_TASKFLOW_DEMO === 'true' ? (
              <p>Google linking is unavailable in this demo.</p>
            ) : (
              <GoogleLink connected={hasGoogle} />
            ))}
        </div>
      </section>

      {/* Right: Change Password */}
      <section
        aria-label="Change Password"
        className="rounded-[6px] border border-[#e2e2e2] bg-white p-3.5 shadow-xs sm:p-4 lg:col-span-7"
      >
        <div className="mb-2.5 border-b border-[#e2e2e2] pb-2.5">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#760009]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Change Password
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748b]">
            {demo
              ? 'Requires recent identity verification.'
              : 'Verify your email before choosing a new password.'}{' '}
            Changing your password signs out all active sessions.
          </p>
        </div>

        {profile.availableActions.changePassword ? (
          !demo && !verified ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void runOtp(Boolean(challengeId));
              }}
            >
              {challengeId ? (
                <>
                  <label className="text-sm font-medium">
                    Verification code
                    <input
                      className="mt-2 block w-full rounded border border-slate-300 p-2 tracking-widest"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      maxLength={6}
                      onChange={(e) =>
                        setOtp(sanitizeOtpDigits(e.target.value))
                      }
                    />
                  </label>
                  <p role="status" className="text-sm">
                    Enter the six-digit code sent to your account email.
                  </p>
                </>
              ) : null}
              {serverError && (
                <p role="alert" className="text-sm text-red-700">
                  {serverError}
                </p>
              )}
              <div className="flex gap-3">
                <Button
                  type="submit"
                  loading={busy}
                  disabled={busy || Boolean(challengeId && otp.length !== 6)}
                >
                  {challengeId ? 'Verify OTP' : 'Send OTP'}
                </Button>
                {challengeId && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void runOtp(false)}
                  >
                    Resend OTP
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-3.5"
            >
              <SuccessFeedback message={feedback} />

              {demo ? (
                <PasswordVisibilityInput
                  label="Current password"
                  value={currentPassword}
                  visible={showCurrent}
                  autoComplete="current-password"
                  error={currentError}
                  onToggleVisibility={() => setShowCurrent((prev) => !prev)}
                  onChange={(value) => {
                    setCurrentPassword(value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, current: true }))
                  }
                />
              ) : (
                <div className="flex items-center justify-between text-sm">
                  <span role="status">Email verified</span>
                  <button
                    type="button"
                    className="underline"
                    disabled={isChangingPassword}
                    onClick={() => {
                      clearSensitiveFields();
                      setServerError(null);
                    }}
                  >
                    Start over
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <PasswordVisibilityInput
                  label="New password"
                  value={newPassword}
                  visible={showNew}
                  autoComplete="new-password"
                  error={newError}
                  onToggleVisibility={() => setShowNew((prev) => !prev)}
                  onChange={(value) => {
                    setNewPassword(value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, next: true }))}
                />

                <PasswordVisibilityInput
                  label="Confirm new password"
                  value={confirmNewPassword}
                  visible={showConfirm}
                  autoComplete="new-password"
                  error={confirmError}
                  onToggleVisibility={() => setShowConfirm((prev) => !prev)}
                  onChange={(value) => {
                    setConfirmNewPassword(value);
                    if (serverError) setServerError(null);
                  }}
                  onBlur={() =>
                    setTouched((prev) => ({ ...prev, confirm: true }))
                  }
                />
              </div>

              {/* Live Policy Guidance (8-128 chars + match check) */}
              <div
                aria-live="polite"
                className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9] px-3.5 py-2.5 text-xs"
              >
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      draft.meetsMinLength ? 'text-[#15803d]' : 'text-[#64748b]'
                    }`}
                  >
                    {draft.meetsMinLength ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    Minimum 8 characters ({draft.codePointLength}/8)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      draft.withinMaxLength ? 'text-[#15803d]' : 'text-red-700'
                    }`}
                  >
                    {draft.withinMaxLength ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    Maximum 128 characters ({draft.codePointLength}/128)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium sm:col-span-2 ${
                      draft.passwordsMatch
                        ? 'text-[#15803d]'
                        : draft.hasConfirmation
                          ? 'text-red-700'
                          : 'text-[#64748b]'
                    }`}
                  >
                    {draft.passwordsMatch ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {draft.passwordsMatch
                      ? 'New password and confirmation match'
                      : draft.hasConfirmation
                        ? 'Confirmation does not match new password'
                        : 'Confirm new password matches'}
                  </span>
                </div>
                <p className="mt-1.5 border-t border-[#e2e2e2] pt-1.5 text-[11px] text-[#64748b]">
                  {draft.varietyHint} Compromised passwords are rejected by
                  server validation.
                </p>
              </div>

              {serverError ? (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {serverError}
                </p>
              ) : null}

              <div className="flex justify-start">
                <Button
                  type="submit"
                  variant="primary"
                  loading={isChangingPassword}
                  disabled={isChangingPassword}
                >
                  Update Password
                </Button>
              </div>
            </form>
          )
        ) : (
          <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9] p-4 text-sm text-[#64748b]">
            Password management is not available for Google-only accounts.
            Continue signing in with your linked Google account.
          </div>
        )}
      </section>
    </div>
  );
}
