'use client';

import type { EmployeeRole } from '@tasky/contracts';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ErrorState } from '../feedback/error-state';
import { LoadingState } from '../feedback/loading-state';
import { Button } from '../ui/button';
import { AppShell } from './app-shell';
import { ContentContainer } from './content-container';
import { useSession } from '../../providers/session-provider';
import { NotificationBell } from '../../features/notifications/notification-bell';
import {
  fetchCurrentSession,
  logoutSession,
} from '../../features/auth/auth.api';

export function ProtectedRouteShell({
  allowedRoles,
  children,
}: {
  readonly allowedRoles?: readonly EmployeeRole[];
  readonly children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { apiClient, session, setSession, clearSession } = useSession();
  const [checking, setChecking] = useState(session === null);

  useEffect(() => {
    if (session !== null) {
      setChecking(false);
      if (session.sessionScope !== 'EMPLOYEE') {
        router.replace('/registration-status');
      }
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const current = await fetchCurrentSession(apiClient);
        if (cancelled) return;
        await setSession(
          {
            accountId: current.account.id,
            employeeId: current.account.id,
            role: current.account.role ?? undefined,
            sessionScope: current.sessionScope,
            fullName: current.account.fullName,
            email: current.account.email,
          },
          apiClient.csrfManager.getToken(),
        );
        if (current.sessionScope !== 'EMPLOYEE') {
          router.replace('/registration-status');
        }
      } catch {
        if (!cancelled) {
          router.replace('/login');
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiClient, router, session, setSession]);

  if (checking || !session) {
    return (
      <ContentContainer>
        <LoadingState label="Verifying active session…" rows={3} />
      </ContentContainer>
    );
  }

  if (session.sessionScope !== 'EMPLOYEE' || !session.role) {
    return (
      <ContentContainer>
        <LoadingState label="Redirecting…" rows={2} />
      </ContentContainer>
    );
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return (
      <AppShell
        role={session.role}
        userName={session.fullName}
        currentPath={pathname}
      >
        <ContentContainer>
          <ErrorState
            title="Access restricted"
            message="Your current role does not have permission to open this workspace section."
          />
        </ContentContainer>
      </AppShell>
    );
  }

  const handleSignOut = async () => {
    await logoutSession(apiClient);
    await clearSession();
    router.push('/login');
  };

  return (
    <AppShell
      role={session.role}
      userName={session.fullName}
      currentPath={pathname}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <NotificationBell />
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleSignOut()}
          >
            Sign out
          </Button>
        </div>
      }
    >
      <ContentContainer>{children}</ContentContainer>
    </AppShell>
  );
}
