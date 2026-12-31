'use client';

import type { EmployeeRole } from '@tasky/contracts';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ConfirmationDialog } from '../dialogs/confirmation-dialog';
import { ErrorState } from '../feedback/error-state';
import { LoadingState } from '../feedback/loading-state';
import { ChatProvider } from '../../features/chat/chat-state';
import { AppShell } from './app-shell';
import { ContentContainer } from './content-container';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { NotificationBell } from '../../features/notifications/notification-bell';
import {
  fetchCurrentSession,
  logoutSession,
} from '../../features/auth/auth.api';

export function ProtectedRouteShell({
  allowedRoles,
  containerClassName = '',
  children,
}: {
  readonly allowedRoles?: readonly EmployeeRole[];
  readonly containerClassName?: string;
  readonly children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? undefined;
  const { apiClient, session, setSession, clearSession } = useSession();
  const [checking, setChecking] = useState(session === null);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    if (session !== null) {
      setChecking(false);
      if (session.sessionScope !== 'EMPLOYEE') {
        router.replace('/registration-status');
      }
      return;
    }

    let cancelled = false;
    let retried = false;
    async function verify() {
      try {
        const current = await fetchCurrentSession(apiClient);
        if (cancelled) return;
        await setSession(
          {
            accountId: current.account.id,
            employeeId: current.account.id,
            role: current.account.role ?? undefined,
            sessionScope: current.sessionScope,
            authenticationMethod: current.authenticationMethod,
            fullName: current.account.fullName,
            email: current.account.email,
          },
          apiClient.csrfManager.getToken(),
        );
        if (current.sessionScope !== 'EMPLOYEE') {
          router.replace('/registration-status');
        }
      } catch (error) {
        if (
          !cancelled &&
          !retried &&
          error instanceof ApiClientError &&
          [0, 502, 503, 504].includes(error.httpStatus)
        ) {
          retried = true;
          window.addEventListener('taskflow:recovered', verify, { once: true });
          window.dispatchEvent(new Event('taskflow:unavailable'));
          return;
        }
        if (!cancelled) {
          router.replace('/login');
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    }
    void verify();

    return () => {
      window.removeEventListener('taskflow:recovered', verify);
      cancelled = true;
    };
  }, [apiClient, router, session, setSession]);

  if (checking || !session) {
    return (
      <ContentContainer className={containerClassName}>
        <LoadingState label="Verifying active session…" rows={3} />
      </ContentContainer>
    );
  }

  if (session.sessionScope !== 'EMPLOYEE' || !session.role) {
    return (
      <ContentContainer className={containerClassName}>
        <LoadingState label="Redirecting…" rows={2} />
      </ContentContainer>
    );
  }

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await logoutSession(apiClient);
      setSignOutConfirmOpen(false);
      await clearSession();
      router.push('/login');
    } catch (error) {
      setSignOutConfirmOpen(false);
      if (error instanceof ApiClientError && error.isUnauthorized) {
        await clearSession();
        router.push('/login');
        return;
      }
      setSignOutError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to sign out right now. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  };

  const signOutDialog = (
    <ConfirmationDialog
      open={signOutConfirmOpen}
      title="Sign out"
      description="Are you sure you want to sign out of your current TaskFlow session?"
      confirmLabel="Sign out"
      cancelLabel="Cancel"
      loading={signingOut}
      onConfirm={() => void handleSignOut()}
      onCancel={() => setSignOutConfirmOpen(false)}
    />
  );

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return (
      <AppShell
        role={session.role}
        userName={session.fullName}
        currentPath={pathname}
        onSignOut={() => setSignOutConfirmOpen(true)}
        signingOut={signingOut}
        headerActions={<NotificationBell />}
      >
        <ContentContainer className={containerClassName}>
          {signOutError ? (
            <div className="mb-4">
              <ErrorState title="Sign out failed" message={signOutError} />
            </div>
          ) : null}
          <ErrorState
            title="Access restricted"
            message="Your current role does not have permission to open this workspace section."
          />
        </ContentContainer>
        {signOutDialog}
      </AppShell>
    );
  }

  return (
    <ChatProvider key={session.accountId}>
      <AppShell
        role={session.role}
        userName={session.fullName}
        currentPath={pathname}
        onSignOut={() => setSignOutConfirmOpen(true)}
        signingOut={signingOut}
        headerActions={<NotificationBell />}
      >
        <ContentContainer className={containerClassName}>
          {signOutError ? (
            <div className="mb-4">
              <ErrorState title="Sign out failed" message={signOutError} />
            </div>
          ) : null}
          {children}
        </ContentContainer>
        {signOutDialog}
      </AppShell>
    </ChatProvider>
  );
}
