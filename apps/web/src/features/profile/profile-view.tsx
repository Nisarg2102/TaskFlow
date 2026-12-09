'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  changePasswordRequestSchema,
  emailChangeVerifyRequestSchema,
  initiateEmailChangeRequestSchema,
  updateProfileNameRequestSchema,
  type ChangePasswordRequest,
  type EmailChangeVerifyRequest,
  type InitiateEmailChangeRequest,
  type PendingEmailChange,
  type ProfileResponse,
  type UpdateProfileNameRequest,
} from '@tasky/contracts';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { ReauthenticationDialog } from '../auth/reauthentication-dialog';
import {
  changeMyPassword,
  fetchMyProfile,
  fetchPendingEmailChange,
  initiateMyEmailChange,
  resendMyEmailChangeOtp,
  updateMyProfileName,
  verifyMyEmailChange,
} from './profile.api';

export function ProfileView() {
  const router = useRouter();
  const { apiClient, clearSession } = useSession();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [pendingEmailChange, setPendingEmailChange] =
    useState<PendingEmailChange | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [reauthOpen, setReauthOpen] = useState(false);

  const nameForm = useForm({
    resolver: zodResolver(updateProfileNameRequestSchema),
    defaultValues: { fullName: '', expectedVersion: 1 },
  });
  const passwordForm = useForm<ChangePasswordRequest>({
    resolver: zodResolver(changePasswordRequestSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const emailInitForm = useForm({
    resolver: zodResolver(initiateEmailChangeRequestSchema),
    defaultValues: { newEmail: '', expectedVersion: 1 },
  });
  const otpVerifyForm = useForm<EmailChangeVerifyRequest>({
    resolver: zodResolver(emailChangeVerifyRequestSchema),
    defaultValues: { otp: '' },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [profileData, pendingData] = await Promise.all([
        fetchMyProfile(apiClient),
        fetchPendingEmailChange(apiClient),
      ]);
      setProfile(profileData);
      setPendingEmailChange(pendingData);
      nameForm.reset({
        fullName: profileData.fullName,
        expectedVersion: Number(profileData.version),
      });
      emailInitForm.reset({
        newEmail: '',
        expectedVersion: Number(profileData.version),
      });
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to load your profile.',
      );
    } finally {
      setLoading(false);
    }
  }, [apiClient, emailInitForm, nameForm]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleError = (error: unknown, fallback: string) => {
    if (error instanceof ApiClientError && error.isReauthenticationRequired) {
      setReauthOpen(true);
      return;
    }
    setErrorMsg(error instanceof ApiClientError ? error.message : fallback);
  };

  const handleSaveName = async (values: UpdateProfileNameRequest) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateMyProfileName(apiClient, values);
      setProfile(updated);
      setSuccessMsg('Display name saved.');
      nameForm.reset({
        fullName: updated.fullName,
        expectedVersion: Number(updated.version),
      });
    } catch (error) {
      handleError(error, 'Failed to update display name.');
    }
  };

  const handleChangePassword = async (values: ChangePasswordRequest) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await changeMyPassword(apiClient, values);
      passwordForm.reset();
      await clearSession();
      router.push('/login');
    } catch (error) {
      handleError(error, 'Failed to change password.');
    }
  };

  const handleInitiateEmailChange = async (
    values: InitiateEmailChangeRequest,
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const pending = await initiateMyEmailChange(apiClient, values);
      setPendingEmailChange(pending);
      setSuccessMsg(`Verification code sent to ${pending.proposedEmail}.`);
    } catch (error) {
      handleError(error, 'Failed to initiate email change.');
    }
  };

  const handleResendOtp = async () => {
    if (!pendingEmailChange) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await resendMyEmailChangeOtp(apiClient, pendingEmailChange.id);
      setSuccessMsg('A new verification code was sent to your proposed email.');
      await loadData();
    } catch (error) {
      handleError(error, 'Unable to resend verification code.');
    }
  };

  const handleVerifyEmailChange = async (values: EmailChangeVerifyRequest) => {
    if (!pendingEmailChange) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await verifyMyEmailChange(apiClient, pendingEmailChange.id, values);
      await clearSession();
      router.push('/login');
    } catch (error) {
      handleError(error, 'Email verification failed.');
    }
  };

  if (loading) {
    return <LoadingState label="Loading profile settings…" rows={5} />;
  }

  if (!profile) {
    return (
      <ErrorState
        message={errorMsg ?? 'Profile unavailable.'}
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Profile"
        description="Manage your account details, authentication credentials, and pending email changes."
      />

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      <SuccessFeedback message={successMsg} />

      <section className="rounded-[4px] border border-[#e2e2e2] bg-white p-5">
        <h2 className="text-base font-semibold text-[#1a1c1e]">
          Account summary
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#64748b]">Full Name</dt>
            <dd className="mt-0.5 font-medium text-[#1a1c1e]">
              {profile.fullName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748b]">Email</dt>
            <dd className="mt-0.5 text-[#1a1c1e]">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748b]">Role</dt>
            <dd className="mt-0.5">
              <Badge variant="neutral">{profile.role ?? 'APPLICANT'}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748b]">
              Sign-in methods
            </dt>
            <dd className="mt-0.5 flex gap-2">
              {profile.authenticationMethods.map((method) => (
                <Badge key={method} variant="secondary">
                  {method}
                </Badge>
              ))}
            </dd>
          </div>
        </dl>
      </section>

      {pendingEmailChange ? (
        <section className="rounded-[4px] border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Pending email change verification
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Enter the 6-digit verification code sent to{' '}
            <strong className="text-[#1a1c1e]">
              {pendingEmailChange.proposedEmail}
            </strong>
            . Completing verification signs out active sessions so you can sign
            in with your new email.
          </p>
          <form
            onSubmit={otpVerifyForm.handleSubmit(handleVerifyEmailChange)}
            className="mt-4 flex flex-col gap-3 sm:max-w-sm"
            noValidate
          >
            <Input
              label="Verification code"
              inputMode="numeric"
              maxLength={6}
              required
              error={otpVerifyForm.formState.errors.otp?.message}
              {...otpVerifyForm.register('otp')}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                loading={otpVerifyForm.formState.isSubmitting}
              >
                Confirm new email
              </Button>
              <Button
                variant="outline"
                disabled={!pendingEmailChange.canRequestOtp}
                onClick={() => void handleResendOtp()}
              >
                Resend code
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {profile.availableActions.editName ? (
        <section className="rounded-[4px] border border-[#e2e2e2] bg-white p-5">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Update display name
          </h2>
          <form
            onSubmit={nameForm.handleSubmit(handleSaveName)}
            className="mt-4 flex flex-col gap-4 sm:max-w-md"
            noValidate
          >
            <Input
              label="Full name"
              required
              error={nameForm.formState.errors.fullName?.message}
              {...nameForm.register('fullName')}
            />
            <Button
              type="submit"
              loading={nameForm.formState.isSubmitting}
              className="w-fit"
            >
              Save display name
            </Button>
          </form>
        </section>
      ) : null}

      {profile.availableActions.changeEmail ? (
        <section className="rounded-[4px] border border-[#e2e2e2] bg-white p-5">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Change email address
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Recent identity verification is required. Your current email stays
            active until the verification code is confirmed.
          </p>
          <form
            onSubmit={emailInitForm.handleSubmit(handleInitiateEmailChange)}
            className="mt-4 flex flex-col gap-4 sm:max-w-md"
            noValidate
          >
            <Input
              label="New email address"
              type="email"
              required
              error={emailInitForm.formState.errors.newEmail?.message}
              {...emailInitForm.register('newEmail')}
            />
            <Button
              type="submit"
              variant="secondary"
              loading={emailInitForm.formState.isSubmitting}
              className="w-fit"
            >
              Initiate email change
            </Button>
          </form>
        </section>
      ) : null}

      {profile.availableActions.changePassword ? (
        <section className="rounded-[4px] border border-[#e2e2e2] bg-white p-5">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Change password
          </h2>
          <form
            onSubmit={passwordForm.handleSubmit(handleChangePassword)}
            className="mt-4 flex flex-col gap-4 sm:max-w-md"
            noValidate
          >
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register('currentPassword')}
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              hint="Use 15 to 128 characters."
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword')}
            />
            <Button
              type="submit"
              loading={passwordForm.formState.isSubmitting}
              className="w-fit"
            >
              Update password
            </Button>
          </form>
        </section>
      ) : null}

      <ReauthenticationDialog
        open={reauthOpen}
        onSuccess={() => {
          setReauthOpen(false);
          setSuccessMsg(
            'Identity verified. Submit your pending security change again to apply.',
          );
        }}
        onCancel={() => setReauthOpen(false)}
      />
    </div>
  );
}
