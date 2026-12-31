'use client';

import { Availability } from './availability';
import type { ReactNode } from 'react';
import { AppProvider } from '../src/providers/app-provider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppProvider>
      <Availability>{children}</Availability>
    </AppProvider>
  );
}
