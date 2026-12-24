'use client';
import { useQuery } from '@tanstack/react-query';
import { chatRecent, chatDirectory, type ChatPerson } from '@tasky/contracts';
import { formatTimestampDateTimeKolkata as timestamp } from '@tasky/utils';
import { useEffect, useState } from 'react';
import { MessageCircle, PenSquare, Search } from 'lucide-react';
import { useDebounce } from '../../hooks/use-debounce';
import { delay, useChatCounts, useChatScope, useExpiry } from './chat-state';
import { Thread } from './thread';
import { Identity } from './identity';

export function ChatView() {
  const { apiClient, client, key, enabled, me } = useChatScope();
  const [peer, setPeer] = useState('');
  const [search, setSearch] = useState('');
  const [directory, setDirectory] = useState(false);
  const [offline, setOffline] = useState(false);
  const query = useDebounce(search);
  const browsing = directory || !!search;
  const { items } = useChatCounts();
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    const id = location.hash.slice(1);
    if (/^[a-f0-9-]{36}$/i.test(id)) {
      setPeer(id);
      history.replaceState(history.state, '', location.pathname);
    }
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const people = useQuery({
    queryKey: [...key, 'directory', query],
    enabled: enabled && !offline && browsing,
    gcTime: 0,
    retry: false,
    refetchInterval: 5000,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get('/chat/employees', {
          headers: { 'X-Chat-Account': me },
          query: { search: query },
          signal,
          responseSchema: chatDirectory,
        })
      ).data,
  });
  const queryKey = [...key, 'recent'];
  const recent = useQuery({
    queryKey,
    enabled: enabled && !offline,
    gcTime: 0,
    retry: false,
    refetchInterval: 5000,
    queryFn: async ({ signal }) => {
      const start = performance.now();
      const { data } = await apiClient.get('/chat/conversations', {
        headers: { 'X-Chat-Account': me },
        signal,
        responseSchema: chatRecent,
      });
      return { ...data, start };
    },
  });
  const data = recent.data;
  const active = () =>
    data?.items
      .filter((x) => delay(x.expires, data.now, data.start) > 0)
      .map((x) => ({
        ...x,
        unread: x.unread.filter((t) => delay(t, data.now, data.start) > 0),
      }))
      .sort((a, b) => b.sent.localeCompare(a.sent)) ?? [];
  useExpiry(
    data
      ? Math.min(
          ...data.items.map((x) =>
            x.unread.reduce(
              (n, t) => Math.min(n, delay(t, data.now, data.start)),
              delay(x.expires, data.now, data.start),
            ),
          ),
        )
      : Infinity,
    () => {
      if (data && client.getQueryData(queryKey) === data)
        client.setQueryData(queryKey, { ...data, items: active() });
    },
  );
  const selected = browsing ? people : recent;
  function row(person: ChatPerson, preview?: string, sent?: string) {
    const unread = items.find((x) => x.id === person.id)?.unread.length;
    return (
      <button
        key={person.id}
        aria-pressed={person.id === peer}
        className={`flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-[#760009] ${person.id === peer ? 'bg-[#fae9ed]' : ''}`}
        onClick={() => {
          setPeer(person.id);
          setSearch('');
          setDirectory(false);
        }}
      >
        <Identity person={person} preview={preview} />
        <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-slate-600">
          {sent && (
            <time dateTime={sent} title={timestamp(sent)}>
              {new Intl.DateTimeFormat('en-IN', {
                hour: 'numeric',
                minute: '2-digit',
                timeZone: 'Asia/Kolkata',
              }).format(new Date(sent))}
            </time>
          )}
          {!!unread && (
            <span className="rounded-full bg-[#760009] px-2 py-0.5 text-white">
              {unread}
            </span>
          )}
        </span>
      </button>
    );
  }
  const rows = browsing
    ? people.data?.map((p) => row(p))
    : active().map((p) => row(p, p.preview, p.sent));
  return (
    <section
      aria-label="Employee chat"
      className="flex h-[calc(100dvh-9rem)] min-h-[22rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm"
    >
      {offline && (
        <p role="alert" className="bg-amber-50 p-2 text-center text-sm">
          Network unavailable. Reconnecting…
        </p>
      )}
      <div className="flex min-h-0 flex-1">
        <aside
          className={`${peer ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-slate-200 md:w-[36%] md:max-w-[380px]`}
        >
          <div className="flex items-center justify-between p-4">
            <h1 className="text-2xl font-semibold">Messages</h1>
            <button
              aria-label={
                browsing ? 'Show recent conversations' : 'New conversation'
              }
              title={
                browsing ? 'Show recent conversations' : 'New conversation'
              }
              className="rounded-xl bg-[#760009] p-2 text-white"
              onClick={() => {
                setDirectory(!browsing);
                setSearch('');
              }}
            >
              {browsing ? <MessageCircle size={20} /> : <PenSquare size={20} />}
            </button>
          </div>
          <label className="mx-4 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:ring-2 focus-within:ring-[#760009]">
            <Search size={17} />
            <input
              type="search"
              maxLength={100}
              className="min-w-0 flex-1 py-3 text-sm outline-none"
              aria-label="Search employees"
              placeholder="Search by name or role"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <h2 className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-600">
            {browsing ? 'Employees' : 'Recent conversations'}
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto px-2">
            {selected.isError ? (
              <p role="alert">Unable to load conversations.</p>
            ) : selected.isPending ? (
              <p role="status">Loading…</p>
            ) : rows?.length ? (
              rows
            ) : (
              <p className="p-4 text-sm text-slate-600">
                {browsing
                  ? 'No matching employees.'
                  : 'No recent conversations. Search for an employee to begin.'}
              </p>
            )}
          </div>
        </aside>
        {peer ? (
          <Thread
            key={peer}
            peer={peer}
            offline={offline}
            back={() => setPeer('')}
          />
        ) : (
          <div className="hidden flex-1 flex-col items-center justify-center gap-3 bg-[#fcf9fa] text-center md:flex">
            <MessageCircle className="text-[#760009]" size={38} />
            <h2 className="text-xl font-semibold">Select a conversation</h2>
            <p className="text-sm text-slate-600">
              Messages automatically disappear after 24 hours.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
