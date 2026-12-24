'use client';

import Link from 'next/link';
import { useChatCounts } from '../chat/chat-state';
import { displayIdentifiersInSummary } from '../../lib/display-identifiers';

import type {
  NotificationCategory,
  NotificationItem,
  NotificationReadStateFilter,
} from '@tasky/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ConfirmationDialog } from '../../components/dialogs/confirmation-dialog';
import { EmptyState } from '../../components/feedback/empty-state';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/use-debounce';
import { ApiClientError } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { formatTaskTimestamp } from '../tasks/task-helpers';
import {
  clearAllNotifications,
  deleteNotificationById,
  fetchNotifications,
  fetchNotificationSummary,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  resolveNotificationDestination,
} from './notifications.api';

const READ_STATE_OPTIONS: ReadonlyArray<{
  readonly value: NotificationReadStateFilter;
  readonly label: string;
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'UNREAD', label: 'Unread' },
  { value: 'READ', label: 'Read' },
];

export function NotificationsView() {
  const chat = useChatCounts();
  const { apiClient, session, epochVersion } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const accountId = session?.accountId ?? 'anonymous';

  const [readState, setReadState] =
    useState<NotificationReadStateFilter>('ALL');
  const [category, setCategory] = useState<NotificationCategory | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([
    undefined,
  ]);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const debouncedSearch = useDebounce(searchInput);
  const currentCursor = cursorStack[cursorStack.length - 1];

  const resetPagination = () => {
    setCursorStack([undefined]);
  };

  const summaryQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'notifications',
      'summary',
    ),
    queryFn: () => fetchNotificationSummary(apiClient),
    enabled: Boolean(session),
  });

  const listQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'notifications',
      'list',
      readState,
      category,
      debouncedSearch,
      currentCursor ?? 'PAGE_1',
    ),
    queryFn: () =>
      fetchNotifications(apiClient, {
        readState,
        category: category || undefined,
        search: debouncedSearch || undefined,
        cursor: currentCursor,
        limit: 20,
      }),
    enabled: Boolean(session),
  });

  const invalidateNotifications = async () => {
    await queryClient.invalidateQueries({
      queryKey: protectedQueryKey(accountId, epochVersion, 'notifications'),
    });
  };

  const handleError = (err: unknown, fallback: string) => {
    setFeedback(null);
    if (err instanceof ApiClientError) {
      setActionError({ message: err.message, requestId: err.requestId });
    } else {
      setActionError({ message: fallback });
    }
  };

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationAsRead(apiClient, id),
    onSuccess: async () => {
      setActionError(null);
      await invalidateNotifications();
    },
    onError: (err) => handleError(err, 'Unable to mark notification as read.'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsAsRead(apiClient),
    onSuccess: async (res) => {
      setActionError(null);
      setFeedback(`Marked ${res.updatedCount} notification(s) as read.`);
      await invalidateNotifications();
    },
    onError: (err) =>
      handleError(err, 'Unable to mark all notifications as read.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteNotificationById(apiClient, id),
    onSuccess: async () => {
      setActionError(null);
      setFeedback('Notification removed.');
      await invalidateNotifications();
    },
    onError: (err) => handleError(err, 'Unable to delete notification.'),
  });

  const clearMutation = useMutation({
    mutationFn: () => clearAllNotifications(apiClient),
    onSuccess: async (res) => {
      setClearConfirmOpen(false);
      setActionError(null);
      resetPagination();
      setFeedback(`Cleared ${res.deletedCount} notification(s).`);
      await invalidateNotifications();
    },
    onError: (err) => {
      setClearConfirmOpen(false);
      handleError(err, 'Unable to clear notifications.');
    },
  });

  const handleOpenDestination = async (item: NotificationItem) => {
    setActionError(null);
    setFeedback(null);
    try {
      if (!item.isRead) {
        await markNotificationAsRead(apiClient, item.id);
        await invalidateNotifications();
      }
      const dest = await resolveNotificationDestination(apiClient, item.id);
      if (!dest.available || dest.type === 'NONE') {
        setFeedback(
          'Notification destination is no longer available or accessible.',
        );
        return;
      }
      if (
        (dest.type === 'TASK' ||
          dest.type === 'COMPLETION' ||
          dest.type === 'QUERY') &&
        dest.taskId
      ) {
        router.push(`/tasks/${dest.taskId}`);
        return;
      }
      if (dest.type === 'TASK_COLLECTION') {
        router.push('/task-log');
        return;
      }
      if (dest.type === 'REGISTRATION') {
        router.push('/request-log');
        return;
      }
      if (dest.type === 'EMPLOYEE_PROFILE' || dest.type === 'EMAIL_CHANGE') {
        router.push('/profile');
        return;
      }
      setFeedback('Notification destination checked.');
    } catch (err) {
      handleError(err, 'Unable to resolve notification destination.');
    }
  };

  const totalCount = summaryQuery.data?.totalCount ?? 0;
  const unreadCount = summaryQuery.data?.unreadCount ?? 0;
  const items = listQuery.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      {chat.items.map((p) => (
        <Link
          key={p.id}
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-[#760009]"
          href={'/chat#' + p.id}
        >
          New message from {p.fullName} · {p.unread.length} unread
        </Link>
      ))}
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread · ${totalCount} total business notifications. Query previews never disclose confidential message content.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={markAllMutation.isPending}
              disabled={unreadCount === 0}
              onClick={() => markAllMutation.mutate()}
            >
              Mark all as read
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={clearMutation.isPending}
              disabled={totalCount === 0}
              onClick={() => setClearConfirmOpen(true)}
            >
              Clear all
            </Button>
          </div>
        }
      />

      <SuccessFeedback message={feedback} />

      {actionError ? (
        <ErrorState
          title="Notification action failed"
          message={actionError.message}
          requestId={actionError.requestId}
        />
      ) : null}

      <div
        role="tablist"
        aria-label="Filter notifications by read state"
        className="flex flex-wrap items-center gap-2 border-b border-[#e2e2e2] pb-3"
      >
        {READ_STATE_OPTIONS.map((opt) => {
          const active = readState === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setReadState(opt.value);
                resetPagination();
              }}
              className={`min-h-[36px] rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#760009] bg-[#760009] text-white'
                  : 'border-[#e2e2e2] bg-white text-[#1a1c1e] hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <section
        aria-label="Notification filters"
        className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <Input
            label="Search notifications"
            hideLabel
            type="search"
            placeholder="Search title or summary…"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              resetPagination();
            }}
          />
        </div>
        <div className="lg:col-span-5">
          <select
            aria-label="Filter notifications by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as NotificationCategory | '');
              resetPagination();
            }}
            className="min-h-[40px] w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            <option value="">All Categories</option>
            <option value="TASK_MANAGEMENT">Task Management</option>
            <option value="COMPLETION_VERIFICATION">
              Completion Verification
            </option>
            <option value="PRIVATE_QUERIES">Queries</option>
            <option value="REGISTRATION">Registration</option>
            <option value="EMPLOYEE_MANAGEMENT">Employee Management</option>
            <option value="ACCOUNT_SECURITY">Account Security</option>
          </select>
        </div>
      </section>

      {listQuery.isLoading ? (
        <LoadingState label="Loading notifications…" rows={4} />
      ) : listQuery.error ? (
        <ErrorState
          title="Could not load notifications"
          message={
            listQuery.error instanceof ApiClientError
              ? listQuery.error.message
              : 'Failed to retrieve notifications.'
          }
          requestId={
            listQuery.error instanceof ApiClientError
              ? listQuery.error.requestId
              : undefined
          }
          onRetry={() => {
            resetPagination();
            void listQuery.refetch();
          }}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching notifications"
          description="Your notification inbox has no entries matching the current filter."
        />
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="divide-y divide-[#e2e2e2] rounded-[4px] border border-[#e2e2e2] bg-white">
            {items.map((item) => (
              <li
                key={item.id}
                className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between ${
                  item.isRead ? 'bg-white' : 'bg-red-50/30'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isRead ? (
                      <Badge variant="primary">Unread</Badge>
                    ) : (
                      <Badge variant="neutral">Read</Badge>
                    )}
                    <Badge variant="secondary">{item.category}</Badge>
                    <span className="text-xs text-[#64748b] tabular-nums">
                      {formatTaskTimestamp(item.createdAt)}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-[#1a1c1e]">
                    {displayIdentifiersInSummary(item.title)}
                  </h2>
                  <p className="text-sm text-[#64748b]">
                    {displayIdentifiersInSummary(item.summary)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.hasAvailableDestination ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleOpenDestination(item)}
                    >
                      {item.eventType === 'PERSONAL_TASK_REMINDER' ||
                      item.eventType.startsWith('DEADLINE_')
                        ? 'View Task'
                        : 'Open'}
                    </Button>
                  ) : null}
                  {!item.isRead ? (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={markReadMutation.isPending}
                      onClick={() => markReadMutation.mutate(item.id)}
                    >
                      Mark read
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(item.id)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between text-xs text-[#64748b]">
            <span>Page {cursorStack.length}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={cursorStack.length <= 1 || listQuery.isFetching}
                onClick={() =>
                  setCursorStack((prev) =>
                    prev.length > 1 ? prev.slice(0, -1) : prev,
                  )
                }
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  !listQuery.data?.pagination.hasMore ||
                  !listQuery.data.pagination.nextCursor ||
                  listQuery.isFetching
                }
                onClick={() => {
                  const next = listQuery.data?.pagination.nextCursor;
                  if (next) {
                    setCursorStack((prev) => [...prev, next]);
                  }
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={clearConfirmOpen}
        title="Clear All Notifications"
        description="Permanently remove all notifications currently in your inbox? Deduplication receipts and unread safety boundaries remain preserved."
        confirmLabel="Clear all notifications"
        destructive
        loading={clearMutation.isPending}
        onConfirm={() => clearMutation.mutate()}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}
