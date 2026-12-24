'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiClientError } from '../lib/api/api-client';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiClientError) {
            if (error.httpStatus >= 400 && error.httpStatus < 500) {
              return false;
            }
          }
          return failureCount < 2;
        },
      },
      mutations: {
        // Never blindly retry state-changing requests.
        retry: false,
      },
    },
  });
}

export function QueryProvider({
  children,
  client,
}: {
  readonly children: ReactNode;
  readonly client?: QueryClient;
}) {
  const [queryClient] = useState(() => client ?? createAppQueryClient());
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
