'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { EmployeeRole, SessionScope } from '@tasky/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ApiClient, type ApiClientError } from '../lib/api/api-client';
import {
  AuthorizationEpoch,
  invalidateAuthorization,
} from '../lib/protected-cache';

export interface SessionAccountSnapshot {
  readonly accountId: string;
  readonly employeeId?: string | null;
  readonly role?: EmployeeRole;
  readonly sessionScope: SessionScope;
  readonly authenticationMethod?: 'LOCAL' | 'GOOGLE';
  readonly fullName: string;
  readonly email: string;
  readonly mustChangePassword?: boolean;
}

export interface SessionContextValue {
  readonly apiClient: ApiClient;
  readonly session: SessionAccountSnapshot | null;
  readonly authorizationEpoch: AuthorizationEpoch;
  readonly epochVersion: number;
  readonly reauthenticationRequired: boolean;
  readonly setSession: (
    next: SessionAccountSnapshot | null,
    csrfToken?: string | null,
  ) => Promise<void>;
  readonly clearSession: () => Promise<void>;
  readonly acknowledgeReauthentication: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function hasAuthorizationBoundaryChanged(
  previous: SessionAccountSnapshot | null,
  next: SessionAccountSnapshot | null,
): boolean {
  if (previous === null && next === null) {
    return false;
  }
  if (previous === null || next === null) {
    return true;
  }
  return (
    previous.accountId !== next.accountId ||
    previous.role !== next.role ||
    previous.sessionScope !== next.sessionScope
  );
}

export function SessionProvider({
  children,
  initialSession = null,
  apiBaseUrl,
}: {
  readonly children: ReactNode;
  readonly initialSession?: SessionAccountSnapshot | null;
  readonly apiBaseUrl?: string;
}) {
  const queryClient = useQueryClient();
  const epochRef = useRef<AuthorizationEpoch | null>(null);
  if (epochRef.current === null) {
    epochRef.current = new AuthorizationEpoch();
  }
  const authorizationEpoch = epochRef.current;

  const [session, setSessionState] = useState<SessionAccountSnapshot | null>(
    initialSession,
  );
  const [epochVersion, setEpochVersion] = useState(() =>
    authorizationEpoch.capture(),
  );
  const [reauthenticationRequired, setReauthenticationRequired] =
    useState(false);

  const sessionRef = useRef<SessionAccountSnapshot | null>(initialSession);
  sessionRef.current = session;

  const transitionSession = useCallback(
    async (next: SessionAccountSnapshot | null, csrfToken?: string | null) => {
      const previous = sessionRef.current;
      const boundaryChanged = hasAuthorizationBoundaryChanged(previous, next);

      sessionRef.current = next;
      setSessionState(next);

      if (boundaryChanged) {
        await invalidateAuthorization(queryClient, authorizationEpoch);
        setEpochVersion(authorizationEpoch.capture());
      }

      if (next === null) {
        apiClientRef.current?.csrfManager.clear();
        setReauthenticationRequired(false);
      } else if (csrfToken !== undefined) {
        apiClientRef.current?.csrfManager.setToken(csrfToken);
      }
    },
    [authorizationEpoch, queryClient],
  );

  const clearSession = useCallback(async () => {
    await transitionSession(null, null);
  }, [transitionSession]);

  const handleUnauthorized = useCallback(
    (error: ApiClientError) => {
      // Wrong password on login, reauthentication, or password-change must not wipe an active session.
      if (error.code === 'INVALID_CREDENTIALS') {
        return;
      }
      void transitionSession(null, null);
    },
    [transitionSession],
  );

  const handleReauthRequired = useCallback(() => {
    setReauthenticationRequired(true);
  }, []);

  const apiClientRef = useRef<ApiClient | null>(null);
  if (apiClientRef.current === null) {
    apiClientRef.current = new ApiClient({
      baseUrl: apiBaseUrl,
      hooks: {
        onUnauthorized: handleUnauthorized,
        onReauthenticationRequired: handleReauthRequired,
      },
    });
  }

  const acknowledgeReauthentication = useCallback(() => {
    setReauthenticationRequired(false);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      apiClient: apiClientRef.current!,
      session,
      authorizationEpoch,
      epochVersion,
      reauthenticationRequired,
      setSession: transitionSession,
      clearSession,
      acknowledgeReauthentication,
    }),
    [
      acknowledgeReauthentication,
      authorizationEpoch,
      clearSession,
      epochVersion,
      reauthenticationRequired,
      session,
      transitionSession,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used inside a SessionProvider.');
  }
  return ctx;
}
