import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import {
  AuthorizationEpoch,
  clearProtectedCache,
  protectedQueryKey,
  invalidateAuthorization,
} from './protected-cache';

it('removes protected data for every account while preserving public data', async () => {
  const client = new QueryClient();
  const first = protectedQueryKey('account-a', 1, 'tasks');
  const second = protectedQueryKey('account-b', 1, 'tasks');
  client.setQueryData(first, 'private-a');
  client.setQueryData(second, 'private-b');
  client.setQueryData(['public'], 'safe');
  await clearProtectedCache(client);
  expect(client.getQueryData(first)).toBeUndefined();
  expect(client.getQueryData(second)).toBeUndefined();
  expect(client.getQueryData(['public'])).toBe('safe');
});

it('does not repopulate removed cache after a pending request resolves', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const key = protectedQueryKey('account-a', 1, 'tasks');
  let resolve!: (value: string) => void;
  const pending = new Promise<string>((done) => {
    resolve = done;
  });
  const fetch = client
    .fetchQuery({ queryKey: key, queryFn: () => pending })
    .catch(() => undefined);
  await clearProtectedCache(client);
  resolve('obsolete private data');
  await fetch;
  expect(client.getQueryData(key)).toBeUndefined();
});

it('invalidates previously captured authorization epochs', () => {
  const epoch = new AuthorizationEpoch();
  const before = epoch.capture();
  expect(epoch.isCurrent(before)).toBe(true);
  epoch.invalidate();
  expect(epoch.isCurrent(before)).toBe(false);
  expect(epoch.isCurrent(epoch.capture())).toBe(true);
});

it('invalidates old responses before completing cache cleanup', async () => {
  const client = new QueryClient();
  const epoch = new AuthorizationEpoch();
  const captured = epoch.capture();
  const key = protectedQueryKey('account-a', captured, 'tasks');
  client.setQueryData(key, 'private');
  const transition = invalidateAuthorization(client, epoch);
  expect(epoch.isCurrent(captured)).toBe(false);
  await transition;
  expect(client.getQueryData(key)).toBeUndefined();
});
