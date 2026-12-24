'use client';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { chatSummary, type ChatPerson } from '@tasky/contracts';
import { useSession } from '../../providers/session-provider';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useDocumentVisibility } from '../../hooks/use-document-visibility';

const Counts = createContext<{
  total: number;
  items: (ChatPerson & { unread: string[] })[];
}>({ total: 0, items: [] });
export const useChatCounts = () => useContext(Counts);
export function useChatScope() {
  const { apiClient, session, epochVersion } = useSession();
  const visible = useDocumentVisibility();
  const me = session?.accountId ?? '';
  const client = useQueryClient();
  const key = protectedQueryKey(me, epochVersion, 'chat');
  return {
    apiClient,
    me,
    key,
    client,
    visible,
    enabled: !!me && visible && session?.sessionScope === 'EMPLOYEE',
    refresh: () => client.invalidateQueries({ queryKey: key }),
  };
}
export function delay(until: string, now: string, start: number) {
  return Date.parse(until) - Date.parse(now) - (performance.now() - start);
}
// Schedule pruning against server time, conservatively including round-trip time.
export function useExpiry(ms: number, prune: () => void) {
  useEffect(() => {
    if (!Number.isFinite(ms)) return;
    const timer = setTimeout(prune, Math.max(0, Math.ceil(ms)));
    window.addEventListener('pageshow', prune);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pageshow', prune);
    };
  }, [ms, prune]);
}
export function ChatProvider({ children }: { children: ReactNode }) {
  const { apiClient, key, client, enabled, me } = useChatScope();
  const queryKey = [...key, 'unread'];
  const { data, isError } = useQuery({
    queryKey,
    enabled,
    gcTime: 0,
    retry: false,
    refetchInterval: 5000,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    queryFn: async ({ signal }) => {
      const start = performance.now();
      const { data } = await apiClient.get('/chat/unread', {
        headers: { 'X-Chat-Account': me },
        signal,
        responseSchema: chatSummary,
      });
      return { ...data, start };
    },
  });
  const current = () =>
    data && !isError
      ? data.items
          .map((x) => ({
            ...x,
            unread: x.unread.filter((t) => delay(t, data.now, data.start) > 0),
          }))
          .filter((x) => x.unread.length)
      : [];
  const items = current();
  const next = data
    ? data.items.reduce(
        (min, item) =>
          item.unread.reduce(
            (n, t) => Math.min(n, delay(t, data.now, data.start)),
            min,
          ),
        Infinity,
      )
    : Infinity;
  useExpiry(next, () => {
    if (data && client.getQueryData(queryKey) === data)
      client.setQueryData(queryKey, { ...data, items: current() });
  });
  return (
    <Counts.Provider
      value={{ total: items.reduce((n, x) => n + x.unread.length, 0), items }}
    >
      {children}
    </Counts.Provider>
  );
}
