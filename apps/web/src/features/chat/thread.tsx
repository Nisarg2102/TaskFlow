'use client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { chatAck, chatPage, chatText } from '@tasky/contracts';
import { formatTimestampDateTimeKolkata as timestamp } from '@tasky/utils';
import { ApiClientError } from '../../lib/api/api-error';
import { ArrowLeft, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ensureCsrfToken } from '../auth/auth.api';
import { delay, useChatScope, useExpiry } from './chat-state';
import { Identity } from './identity';

export function Thread({
  peer,
  offline,
  back,
}: {
  peer: string;
  offline: boolean;
  back: () => void;
}) {
  const { apiClient, client, key, me, enabled, refresh } = useChatScope();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const retry = useRef('');
  const busy = useRef(false);
  const history = useRef<HTMLDivElement>(null);
  const queryKey = [...key, 'messages', peer];
  const q = useInfiniteQuery({
    queryKey,
    enabled: enabled && !offline,
    gcTime: 0,
    retry: false,
    refetchInterval: 2000,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const start = performance.now();
      const { data } = await apiClient.get('/chat/messages', {
        headers: { 'X-Chat-Account': me },
        signal,
        query: { peer, before: pageParam },
        responseSchema: chatPage,
      });
      return { ...data, start };
    },
    getNextPageParam: (last) =>
      last.messages.length === 50 ? last.messages.at(-1)?.id : undefined,
  });
  const data = q.data;
  const pages = data?.pages ?? [];
  const live = () =>
    pages.map((p) => ({
      ...p,
      messages: p.messages.filter((m) => delay(m.expires, p.now, p.start) > 0),
    }));
  const messages = live()
    .flatMap((p) => p.messages)
    .reverse();
  const latest = messages.at(-1)?.id;
  useExpiry(
    pages.reduce(
      (min, p) =>
        p.messages.reduce(
          (n, m) => Math.min(n, delay(m.expires, p.now, p.start)),
          min,
        ),
      Infinity,
    ),
    () => {
      if (data && client.getQueryData(queryKey) === data)
        client.setQueryData(queryKey, { ...data, pages: live() });
    },
  );
  useEffect(() => {
    const el = history.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [latest]);
  useEffect(() => {
    const el = history.current;
    if (!enabled || !el || offline || q.isError) return;
    let closed = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const ids = entries
          .filter((x) => x.isIntersecting && x.intersectionRatio > 0)
          .map((x) => x.target.getAttribute('data-incoming'))
          .filter((x): x is string => !!x);
        if (!ids.length || document.hidden) return;
        void ensureCsrfToken(apiClient)
          .then(async () => {
            if (closed || document.hidden) return;
            await apiClient.post(
              '/chat/read',
              { peer, ids: ids.slice(0, 100) },
              { responseSchema: chatAck, headers: { 'X-Chat-Account': me } },
            );
            if (!closed) await refresh();
          })
          .catch(() => {
            /* next successful poll retries visible unread messages */
          });
      },
      { root: null },
    );
    el.querySelectorAll('[data-incoming]').forEach((e) => observer.observe(e));
    return () => {
      closed = true;
      observer.disconnect();
    };
  }, [enabled, offline, peer, q.dataUpdatedAt, q.isError, apiClient]);
  const valid = chatText.safeParse(text).success;
  async function send() {
    if (!valid || busy.current || offline || q.isError) return;
    busy.current = true;
    setSending(true);
    setError('');
    try {
      retry.current ||= crypto.randomUUID();
      await ensureCsrfToken(apiClient);
      await apiClient.post(
        '/chat/messages',
        { peer, text, retry: retry.current },
        { responseSchema: chatAck, headers: { 'X-Chat-Account': me } },
      );
      retry.current = '';
      setText('');
      await refresh();
    } catch {
      setError('Message could not be confirmed. Try sending again.');
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  // Only a transport failure may keep an already displayed page visible.
  // Never reuse a previous response after a server authorization failure.
  const unavailable =
    q.isError &&
    !(
      offline &&
      data &&
      q.error instanceof ApiClientError &&
      q.error.code === 'NETWORK_ERROR'
    );
  const person = pages[0]?.employee;
  return (
    <section
      aria-label="Conversation"
      className="flex min-w-0 flex-1 flex-col bg-[#fcf9fa]"
    >
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white p-4">
        <button
          aria-label="Back to conversations"
          className="rounded p-1 md:hidden"
          onClick={back}
        >
          <ArrowLeft />
        </button>
        {person && !unavailable && <Identity person={person} />}
      </header>
      <p className="px-2 py-2 text-center text-xs text-slate-600">
        Messages automatically disappear after 24 hours.
      </p>
      <div
        ref={history}
        tabIndex={0}
        aria-label="Message history"
        role="region"
        className="min-h-0 flex-1 overflow-y-auto px-4 pb-3"
      >
        {unavailable ? (
          <p role="alert">
            Conversation unavailable. Check your connection or select another
            employee.
          </p>
        ) : q.isPending ? (
          <p role="status">Loading messages…</p>
        ) : (
          <>
            {q.hasNextPage && (
              <button
                disabled={q.isFetching}
                onClick={() => void q.fetchNextPage()}
                className="p-2 text-sm text-[#760009]"
              >
                Earlier messages
              </button>
            )}
            {!messages.length && (
              <p className="mt-10 text-center text-sm text-slate-600">
                No unexpired messages.
              </p>
            )}
            {messages.map((m) => {
              const mine = m.sender === me;
              return (
                <div
                  key={m.id}
                  data-incoming={!mine && !m.seen ? m.id : undefined}
                  className={`my-2 w-fit max-w-[85%] rounded-2xl px-4 py-2 shadow-sm ${mine ? 'ml-auto rounded-br-sm bg-[#760009] text-white' : 'rounded-bl-sm border border-slate-200 bg-white'}`}
                >
                  <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                    {m.text}
                  </p>
                  <div
                    className={`mt-1 text-right text-xs ${mine ? 'text-rose-100' : 'text-slate-600'}`}
                  >
                    <time dateTime={m.sent}>{timestamp(m.sent)}</time>
                    {mine && (m.seen ? ' · Read' : ' · Sent')}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
      <form
        className="border-t border-slate-200 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {error && (
          <p role="alert" className="text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <textarea
            rows={2}
            aria-label="Message"
            aria-describedby="chat-help"
            placeholder="Write a message…"
            value={text}
            disabled={sending || !person || q.isError}
            onChange={(e) => {
              retry.current = '';
              setError('');
              setText(e.target.value);
            }}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send();
              }
            }}
            className="min-w-0 flex-1 resize-none rounded-xl border border-slate-300 p-2 text-sm focus:outline-[#760009]"
          />
          <button
            disabled={!valid || offline || sending || !person || q.isError}
            className="flex items-center gap-2 rounded-xl bg-[#760009] p-3 text-sm text-white disabled:opacity-60"
          >
            <Send size={17} />
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
        <p id="chat-help" className="mt-1 text-xs text-slate-600">
          Shift + Enter for a new line · {Array.from(text).length} / 2,000
        </p>
      </form>
    </section>
  );
}
