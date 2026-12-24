'use client';

import { useQueryClient } from '@tanstack/react-query';
import { POLLING_INTERVALS_MS } from '@tasky/config';
import {
  synchronizationDataSchema,
  type SynchronizationDomain,
  type SynchronizationRevisionsMap,
} from '@tasky/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useDocumentVisibility } from '../hooks/use-document-visibility';
import {
  invalidateAuthorization,
  protectedQueryKey,
} from '../lib/protected-cache';
import { useSession } from './session-provider';

const DOMAIN_QUERY_SEGMENTS: Record<SynchronizationDomain, string> = {
  TASKS: 'tasks',
  WORKLOAD: 'workload',
  COMPLETIONS: 'completions',
  EMPLOYEES: 'employees',
  REGISTRATIONS: 'registrations',
  PRIVATE_QUERIES: 'private-queries',
  AUTHORIZATION: 'authorization',
  PROFILE: 'profile',
  NOTIFICATIONS: 'notifications',
};

export type SynchronizationStatus = 'idle' | 'syncing' | 'paused' | 'error';

export interface SynchronizationContextValue {
  readonly status: SynchronizationStatus;
  readonly revisions: SynchronizationRevisionsMap;
  readonly lastSyncedAt: number | null;
  readonly syncNow: () => Promise<void>;
}

const SynchronizationContext =
  createContext<SynchronizationContextValue | null>(null);

export function SynchronizationProvider({
  children,
  enabled = true,
  pollIntervalMs = POLLING_INTERVALS_MS.synchronization,
}: {
  readonly children: ReactNode;
  readonly enabled?: boolean;
  readonly pollIntervalMs?: number;
}) {
  const queryClient = useQueryClient();
  const { apiClient, session, authorizationEpoch, epochVersion } = useSession();
  const isVisible = useDocumentVisibility();

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [status, setStatus] = useState<SynchronizationStatus>('idle');
  const [revisions, setRevisions] = useState<SynchronizationRevisionsMap>({});
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const revisionsRef = useRef<SynchronizationRevisionsMap>({});
  const inFlightRef = useRef(false);

  useEffect(() => {
    revisionsRef.current = {};
    setRevisions({});
    setLastSyncedAt(null);
  }, [session?.accountId, epochVersion]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const canPoll =
    enabled &&
    session !== null &&
    session.sessionScope === 'EMPLOYEE' &&
    isVisible &&
    isOnline;

  const syncNow = useCallback(async () => {
    if (
      !session ||
      session.sessionScope !== 'EMPLOYEE' ||
      inFlightRef.current
    ) {
      return;
    }

    inFlightRef.current = true;
    setStatus('syncing');
    const capturedEpoch = authorizationEpoch.capture();

    try {
      const response = await apiClient.get('/synchronization', {
        responseSchema: synchronizationDataSchema,
      });

      if (!authorizationEpoch.isCurrent(capturedEpoch)) {
        return;
      }

      const incoming = response.data.revisions;
      const previous = revisionsRef.current;
      const changedDomains = (
        Object.keys(incoming) as SynchronizationDomain[]
      ).filter(
        (domain) =>
          previous[domain] !== undefined &&
          previous[domain] !== incoming[domain],
      );

      revisionsRef.current = incoming;
      setRevisions(incoming);
      setLastSyncedAt(Date.now());
      setStatus('idle');

      // A mutation can commit after the page loaded but before its first revision read.
      if (Object.keys(previous).length === 0) {
        await queryClient.invalidateQueries({
          queryKey: protectedQueryKey(session.accountId, capturedEpoch),
        });
        return;
      }

      if (changedDomains.includes('AUTHORIZATION')) {
        await invalidateAuthorization(queryClient, authorizationEpoch);
        return;
      }

      for (const domain of changedDomains) {
        const segment = DOMAIN_QUERY_SEGMENTS[domain];
        await queryClient.invalidateQueries({
          queryKey: protectedQueryKey(
            session.accountId,
            capturedEpoch,
            segment,
          ),
        });
        if (
          domain === 'TASKS' ||
          domain === 'COMPLETIONS' ||
          domain === 'PRIVATE_QUERIES'
        ) {
          await queryClient.invalidateQueries({
            queryKey: protectedQueryKey(
              session.accountId,
              capturedEpoch,
              'task',
            ),
          });
        }
        if (
          domain === 'TASKS' ||
          domain === 'WORKLOAD' ||
          domain === 'COMPLETIONS' ||
          domain === 'EMPLOYEES' ||
          domain === 'REGISTRATIONS' ||
          domain === 'PRIVATE_QUERIES'
        ) {
          await queryClient.invalidateQueries({
            queryKey: protectedQueryKey(
              session.accountId,
              capturedEpoch,
              'dashboard',
            ),
          });
        }
      }
    } catch {
      if (authorizationEpoch.isCurrent(capturedEpoch)) {
        setStatus('error');
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [apiClient, authorizationEpoch, queryClient, session]);

  useEffect(() => {
    if (!canPoll) {
      setStatus(session ? 'paused' : 'idle');
      return undefined;
    }

    const timer = setInterval(() => {
      void syncNow();
    }, pollIntervalMs);

    return () => {
      clearInterval(timer);
    };
  }, [canPoll, pollIntervalMs, session, syncNow]);

  const value = useMemo<SynchronizationContextValue>(
    () => ({
      status,
      revisions,
      lastSyncedAt,
      syncNow,
    }),
    [lastSyncedAt, revisions, status, syncNow],
  );

  return (
    <SynchronizationContext.Provider value={value}>
      {children}
    </SynchronizationContext.Provider>
  );
}

export function useSynchronization(): SynchronizationContextValue {
  const ctx = useContext(SynchronizationContext);
  if (!ctx) {
    throw new Error(
      'useSynchronization must be used inside a SynchronizationProvider.',
    );
  }
  return ctx;
}
