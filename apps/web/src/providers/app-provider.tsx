'use client';

import type { ReactNode } from 'react';
import { QueryProvider } from './query-provider';
import {
  SessionProvider,
  type SessionAccountSnapshot,
} from './session-provider';
import { SynchronizationProvider } from './synchronization-provider';

export function AppProvider({
  children,
  initialSession = null,
  syncEnabled = true,
  apiBaseUrl,
}: {
  readonly children: ReactNode;
  readonly initialSession?: SessionAccountSnapshot | null;
  readonly syncEnabled?: boolean;
  readonly apiBaseUrl?: string;
}) {
  return (
    <QueryProvider>
      <SessionProvider initialSession={initialSession} apiBaseUrl={apiBaseUrl}>
        <SynchronizationProvider enabled={syncEnabled}>
          {children}
        </SynchronizationProvider>
      </SessionProvider>
    </QueryProvider>
  );
}
