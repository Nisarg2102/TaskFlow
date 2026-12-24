'use client';

import { POLLING_INTERVALS_MS } from '@tasky/config';
import { useQuery } from '@tanstack/react-query';
import { useChatCounts } from '../chat/chat-state';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { displayIdentifiersInSummary } from '../../lib/display-identifiers';
import { formatTaskTimestamp } from '../tasks/task-helpers';
import {
  fetchRecentNotifications,
  markNotificationAsRead,
  resolveNotificationDestination,
} from './notifications.api';
import { Bell, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useDocumentVisibility } from '../../hooks/use-document-visibility';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { fetchNotificationSummary } from './notifications.api';

export function NotificationBell() {
  const { apiClient, session, epochVersion } = useSession();
  const isVisible = useDocumentVisibility();
  const accountId = session?.accountId ?? 'anonymous';

  const summaryQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'notifications',
      'summary',
    ),
    queryFn: () => fetchNotificationSummary(apiClient),
    enabled: Boolean(session && session.sessionScope === 'EMPLOYEE'),
    refetchInterval: isVisible ? POLLING_INTERVALS_MS.notifications : false,
  });

  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const client = useQueryClient();
  const router = useRouter();
  const prefix = protectedQueryKey(accountId, epochVersion, 'notifications');
  const recent = useQuery({
    queryKey: [...prefix, 'recent'],
    enabled: open && !!session,
    queryFn: () => fetchRecentNotifications(apiClient),
  });
  async function view(id: string, read: boolean) {
    try {
      if (!read) {
        await markNotificationAsRead(apiClient, id);
        await client.invalidateQueries({ queryKey: prefix });
      }
      const dest = await resolveNotificationDestination(apiClient, id);
      if (dest.available && dest.type === 'TASK' && dest.taskId) {
        setOpen(false);
        router.push('/tasks/' + dest.taskId);
      } else setMessage('This task is no longer available.');
    } catch {
      setMessage('Unable to open this task. Try again.');
    }
  }
  const unreadCount =
    (summaryQuery.data?.unreadCount ?? 0) + useChatCounts().total;

  return (
    <div
      className="relative flex items-center"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Link
        href="/notifications"
        title="Notifications"
        className="relative inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[4px] border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
      >
        <Bell aria-hidden="true" className="h-4 w-4 text-[#64748b]" />
        <span className="visually-hidden">Notifications</span>{' '}
        {unreadCount > 0 ? (
          <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#760009] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white tabular-nums">
            {unreadCount} <span className="visually-hidden">unread</span>
          </span>
        ) : null}
      </Link>
      <button
        type="button"
        className="min-h-9 min-w-6"
        aria-expanded={open}
        aria-label="Latest notifications"
        onClick={() => {
          setOpen(!open);
          setMessage('');
        }}
      >
        <ChevronDown size={16} />
      </button>
      {open ? (
        <section
          aria-label="Latest notifications"
          className="absolute top-full right-0 z-50 mt-1 max-h-[70vh] w-[min(21rem,75vw)] overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-left text-sm text-slate-900 shadow-lg max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto"
        >
          {message ? <p role="alert">{message}</p> : null}
          {recent.isLoading
            ? 'Loading…'
            : recent.isError
              ? 'Notifications unavailable.'
              : !recent.data?.items.length
                ? 'No notifications.'
                : recent.data.items.map((n) => (
                    <article
                      key={n.id}
                      className="border-b border-slate-200 py-2 wrap-anywhere"
                    >
                      <strong>{n.title}</strong>
                      <p>{displayIdentifiersInSummary(n.summary)}</p>
                      <small>{formatTaskTimestamp(n.createdAt)}</small>
                      {n.eventType === 'PERSONAL_TASK_REMINDER' ||
                      n.eventType.startsWith('DEADLINE_') ? (
                        <button
                          type="button"
                          className="ml-3 min-h-8 font-semibold text-[#760009]"
                          onClick={() => void view(n.id, n.isRead)}
                        >
                          View Task
                        </button>
                      ) : null}
                    </article>
                  ))}
          <Link
            className="block py-2 font-semibold text-[#760009]"
            href="/notifications"
            onClick={() => setOpen(false)}
          >
            All notifications
          </Link>
        </section>
      ) : null}
    </div>
  );
}
