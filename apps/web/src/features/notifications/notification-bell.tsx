'use client';

import { POLLING_INTERVALS_MS } from '@tasky/config';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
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

  const unreadCount = summaryQuery.data?.unreadCount ?? 0;

  return (
    <Link
      href="/notifications"
      className="relative inline-flex min-h-[36px] items-center gap-1.5 rounded-[4px] border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
    >
      <Bell aria-hidden="true" className="h-4 w-4 text-[#64748b]" />
      <span>Notifications</span>{' '}
      {unreadCount > 0 ? (
        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#760009] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white tabular-nums">
          {unreadCount} <span className="visually-hidden">unread</span>
        </span>
      ) : null}
    </Link>
  );
}
