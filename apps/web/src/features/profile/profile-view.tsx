'use client';
import type { ChangePasswordRequest } from '@tasky/contracts';

import type {
  InitiateEmailChangeRequest,
  PendingEmailChange,
  ProfileResponse,
  UpdateProfileNameRequest,
} from '@tasky/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { Skeleton } from '../../components/ui/skeleton';
import { ApiClientError } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { ReauthenticationDialog } from '../auth/reauthentication-dialog';
import { AccountSecurityTab } from './account-security-tab';
import { EmailManagementTab } from './email-management-tab';
import { PersonalInformationTab } from './personal-information-tab';
import { ProfileHeader } from './profile-header';
import {
  PROFILE_TABS,
  type ProfileTabId,
  parseProfileApiError,
} from './profile-helpers';
import {
  changeMyPassword,
  fetchMyProfile,
  fetchPendingEmailChange,
  initiateMyEmailChange,
  resendMyEmailChangeOtp,
  updateMyProfileName,
  verifyMyEmailChange,
} from './profile.api';

function ProfileLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading My Profile"
      className="mx-auto flex w-full max-w-5xl flex-col gap-4"
    >
      <div className="rounded-[6px] border border-[#e2e2e2] bg-white p-5">
        <div className="flex items-center gap-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
      </div>
      <div className="flex gap-3 border-b border-[#e2e2e2] pb-2">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-7 w-36" />
      </div>
      <div className="rounded-[6px] border border-[#e2e2e2] bg-white p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { apiClient, session, epochVersion, setSession, clearSession } =
    useSession();

  const accountId = session?.accountId ?? 'anonymous';

  const profileQueryKey = useMemo(
    () => protectedQueryKey(accountId, epochVersion, 'profile', 'me'),
    [accountId, epochVersion],
  );
  const pendingEmailQueryKey = useMemo(
    () =>
      protectedQueryKey(
        accountId,
        epochVersion,
        'profile',
        'pending-email-change',
      ),
    [accountId, epochVersion],
  );

  const [activeTab, setActiveTab] = useState<ProfileTabId>('personal');
  const tabButtonRefs = useRef<Record<ProfileTabId, HTMLButtonElement | null>>({
    personal: null,
    security: null,
    email: null,
  });

  const [reauthOpen, setReauthOpen] = useState(false);
  const [reauthNotice, setReauthNotice] = useState<string | null>(null);
  const [reauthenticatedRecently, setReauthenticatedRecently] = useState(false);
  const pendingRetryRef = useRef<(() => Promise<void>) | null>(null);

  // Sync URL feedback on mount (after Google reauthentication return)
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const reauthenticated = params.get('reauthenticated');
    const reauthParam = params.get('reauth');

    if (params.has('googleLink')) {
      setActiveTab('security');
      return;
    }
    if (reauthenticated === 'true') {
      setReauthenticatedRecently(true);
      setActiveTab('email');
      setReauthNotice(
        'Identity verified. You can now initiate your email address change.',
      );
    } else if (reauthParam === 'google_not_linked') {
      setActiveTab('email');
      setReauthNotice(
        'Google reauthentication could not verify this profile because your Google account is not linked.',
      );
    } else if (reauthParam === 'failed') {
      setActiveTab('email');
      setReauthNotice(
        'Google reauthentication failed or was canceled. Please try again.',
      );
    }
  }, []);

  const previousAccountId = useRef(accountId);

  // Preserve callback feedback on mount and clear it when the identity changes.
  useEffect(() => {
    if (previousAccountId.current === accountId) return;
    previousAccountId.current = accountId;
    pendingRetryRef.current = null;
    setReauthOpen(false);
    setReauthenticatedRecently(false);
    setReauthNotice(null);
    setActiveTab('personal');
  }, [accountId]);

  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: () => fetchMyProfile(apiClient),
    enabled: Boolean(session),
  });

  const pendingEmailQuery = useQuery({
    queryKey: pendingEmailQueryKey,
    queryFn: () => fetchPendingEmailChange(apiClient),
    enabled: Boolean(session && profileQuery.data),
  });

  const profile = profileQuery.data ?? null;
  const pendingEmailChange: PendingEmailChange | null =
    pendingEmailQuery.data ?? null;

  const saveNameMutation = useMutation({
    mutationFn: async (input: UpdateProfileNameRequest) =>
      updateMyProfileName(apiClient, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData<ProfileResponse>(profileQueryKey, updated);
      if (session) {
        await setSession({ ...session, fullName: updated.fullName });
      }
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (input: ChangePasswordRequest) =>
      changeMyPassword(apiClient, input),
  });

  const initiateEmailMutation = useMutation({
    mutationFn: async (input: InitiateEmailChangeRequest) =>
      initiateMyEmailChange(apiClient, input),
    onSuccess: (created) => {
      queryClient.setQueryData<PendingEmailChange | null>(
        pendingEmailQueryKey,
        created,
      );
    },
  });

  const resendOtpMutation = useMutation({
    mutationFn: async (changeId: string) =>
      resendMyEmailChangeOtp(apiClient, changeId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: pendingEmailQueryKey });
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async (input: { changeId: string; otp: string }) =>
      verifyMyEmailChange(apiClient, input.changeId, { otp: input.otp }),
  });

  const switchTab = (nextTab: ProfileTabId) => {
    if (nextTab === activeTab) {
      return;
    }
    pendingRetryRef.current = null;
    setActiveTab(nextTab);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const order: readonly ProfileTabId[] = PROFILE_TABS.map((t) => t.id);
    const currentIndex = order.indexOf(activeTab);
    if (currentIndex < 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % order.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + order.length) % order.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = order.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = order[nextIndex];
      if (targetTab) {
        switchTab(targetTab);
        tabButtonRefs.current[targetTab]?.focus();
      }
    }
  };

  const handleSaveName = async (fullName: string): Promise<boolean> => {
    if (!profile) return false;
    try {
      await saveNameMutation.mutateAsync({
        fullName,
        expectedVersion: Number(profile.version),
      });
      return true;
    } catch (error) {
      if (error instanceof ApiClientError && error.isReauthenticationRequired) {
        pendingRetryRef.current = async () => {
          const fresh =
            queryClient.getQueryData<ProfileResponse>(profileQueryKey) ??
            profile;
          await saveNameMutation.mutateAsync({
            fullName,
            expectedVersion: Number(fresh.version),
          });
        };
        setReauthOpen(true);
        return false;
      }
      throw error;
    }
  };

  const handleChangePassword = async (
    input: ChangePasswordRequest,
  ): Promise<boolean> => {
    try {
      await changePasswordMutation.mutateAsync(input);
      pendingRetryRef.current = null;
      await clearSession();
      router.replace('/login');
      return true;
    } catch (error) {
      if (
        'currentPassword' in input &&
        error instanceof ApiClientError &&
        error.isReauthenticationRequired
      ) {
        pendingRetryRef.current = async () => {
          await changePasswordMutation.mutateAsync(input);
          pendingRetryRef.current = null;
          await clearSession();
          router.replace('/login');
        };
        setReauthOpen(true);
        return false;
      }
      throw error;
    }
  };

  const handleInitiateEmailChange = async (
    newEmail: string,
  ): Promise<boolean> => {
    if (!profile) return false;
    try {
      await initiateEmailMutation.mutateAsync({
        newEmail,
        expectedVersion: Number(profile.version),
      });
      setReauthNotice(null);
      return true;
    } catch (error) {
      if (error instanceof ApiClientError && error.isReauthenticationRequired) {
        setReauthNotice(
          'Identity verification is required before initiating an email change.',
        );
        pendingRetryRef.current = async () => {
          const fresh =
            queryClient.getQueryData<ProfileResponse>(profileQueryKey) ??
            profile;
          await initiateEmailMutation.mutateAsync({
            newEmail,
            expectedVersion: Number(fresh.version),
          });
          setReauthNotice(null);
        };
        setReauthOpen(true);
        return false;
      }
      throw error;
    }
  };

  const handleVerifyOtp = async (
    changeId: string,
    otp: string,
  ): Promise<boolean> => {
    await verifyOtpMutation.mutateAsync({ changeId, otp });
    await clearSession();
    router.replace('/login');
    return true;
  };

  const handleResendOtp = async (changeId: string): Promise<void> => {
    await resendOtpMutation.mutateAsync(changeId);
  };

  if (profileQuery.isLoading && !profile) {
    return <ProfileLoadingSkeleton />;
  }

  if (profileQuery.isError && !profile) {
    const parsed = parseProfileApiError(
      profileQuery.error,
      'Unable to load My Profile.',
    );
    return (
      <div className="mx-auto w-full max-w-5xl">
        <ErrorState
          title="Unable to load My Profile"
          message={parsed.message}
          requestId={parsed.requestId}
          onRetry={() => void profileQuery.refetch()}
        />
      </div>
    );
  }

  if (!profile) {
    return <ProfileLoadingSkeleton />;
  }

  const canUseGoogleReauth =
    profile.authenticationMethods.includes('GOOGLE') ||
    session?.authenticationMethod === 'GOOGLE';

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
      <ProfileHeader profile={profile} />

      {/* Horizontal Tab Bar */}
      <nav aria-label="Profile sections" className="border-b border-[#e2e2e2]">
        <div
          role="tablist"
          aria-label="Profile tabs"
          onKeyDown={handleTabKeyDown}
          className="flex flex-nowrap items-center gap-0.5 overflow-x-auto pb-px sm:gap-1"
        >
          {PROFILE_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                id={`profile-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`profile-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => switchTab(tab.id)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-t-[4px] px-2 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800020]/50 sm:px-4 sm:text-sm ${
                  selected
                    ? 'border-b-[3px] border-[#800020] text-[#800020]'
                    : 'border-b-[3px] border-transparent text-[#64748b] hover:bg-white/80 hover:text-[#1a1c1e]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Tab Panel (inactive panels unmount to clear any sensitive inputs) */}
      {activeTab === 'personal' ? (
        <div
          role="tabpanel"
          id="profile-panel-personal"
          aria-labelledby="profile-tab-personal"
          tabIndex={0}
        >
          <PersonalInformationTab
            profile={profile}
            isSavingName={saveNameMutation.isPending}
            onSaveName={handleSaveName}
          />
        </div>
      ) : null}

      {activeTab === 'security' ? (
        <div
          role="tabpanel"
          id="profile-panel-security"
          aria-labelledby="profile-tab-security"
          tabIndex={0}
        >
          <AccountSecurityTab
            profile={profile}
            isChangingPassword={changePasswordMutation.isPending}
            onChangePassword={handleChangePassword}
          />
        </div>
      ) : null}

      {activeTab === 'email' ? (
        <div
          role="tabpanel"
          id="profile-panel-email"
          aria-labelledby="profile-tab-email"
          tabIndex={0}
        >
          {pendingEmailQuery.isError ? (
            <div className="mb-3">
              <ErrorState
                title="Unable to check pending email requests"
                message={
                  parseProfileApiError(
                    pendingEmailQuery.error,
                    'Unable to fetch pending email change status.',
                  ).message
                }
                onRetry={() => void pendingEmailQuery.refetch()}
              />
            </div>
          ) : null}
          <EmailManagementTab
            profile={profile}
            pendingEmailChange={pendingEmailChange}
            reauthNotice={reauthNotice}
            reauthenticatedRecently={reauthenticatedRecently}
            isInitiating={initiateEmailMutation.isPending}
            isVerifying={verifyOtpMutation.isPending}
            isResending={resendOtpMutation.isPending}
            onInitiateEmailChange={handleInitiateEmailChange}
            onVerifyOtp={handleVerifyOtp}
            onResendOtp={handleResendOtp}
          />
        </div>
      ) : null}

      <ReauthenticationDialog
        open={reauthOpen}
        canUseGoogle={canUseGoogleReauth}
        onCancel={() => {
          pendingRetryRef.current = null;
          setReauthOpen(false);
        }}
        onSuccess={() => {
          setReauthOpen(false);
          setReauthenticatedRecently(true);
          const retry = pendingRetryRef.current;
          pendingRetryRef.current = null;
          if (retry) {
            void retry();
          }
        }}
      />
    </div>
  );
}
