'use client';

import type {
  PrivateQueryItem,
  PrivateQueryStatus,
  TaskDetail,
} from '@tasky/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { ApiClientError, createIdempotencyKey } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import {
  createPrivateQuery,
  createQueryReply,
  fetchPrivateQueries,
  fetchQueryReplies,
  reopenPrivateQuery,
  resolvePrivateQuery,
} from './queries.api';
import {
  formatParticipantLabel,
  formatTaskTimestamp,
  invalidateTaskCaches,
} from '../tasks/task-helpers';

export function PrivateQueriesPanel({ task }: { readonly task: TaskDetail }) {
  const { apiClient, session, epochVersion } = useSession();
  const queryClient = useQueryClient();
  const accountId = session?.accountId ?? 'anonymous';

  const newQueryInputId = useId();
  const replyInputId = useId();

  const [statusFilter, setStatusFilter] = useState<PrivateQueryStatus | ''>('');
  const [awaitingOnly, setAwaitingOnly] = useState(false);
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(null);
  const [newQueryText, setNewQueryText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [panelError, setPanelError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const createQueryKeyRef = useRef<string>(createIdempotencyKey());
  const replyKeyRef = useRef<string>(createIdempotencyKey());

  const queriesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      task.id,
      'queries',
      statusFilter,
      awaitingOnly,
    ),
    queryFn: async () => {
      try {
        return await fetchPrivateQueries(apiClient, task.id, {
          status: statusFilter || undefined,
          awaitingMyReply: awaitingOnly ? true : undefined,
          limit: 30,
        });
      } catch (error) {
        if (error instanceof ApiClientError && error.httpStatus === 404) {
          return null;
        }
        throw error;
      }
    },
    enabled: Boolean(session),
  });

  const queryItems = queriesQuery.data?.items ?? [];

  useEffect(() => {
    if (!queryItems.length) {
      setSelectedQueryId(null);
      return;
    }
    if (!selectedQueryId || !queryItems.some((q) => q.id === selectedQueryId)) {
      setSelectedQueryId(queryItems[0]?.id ?? null);
    }
  }, [queryItems, selectedQueryId]);

  const selectedQuery: PrivateQueryItem | null =
    queryItems.find((item) => item.id === selectedQueryId) ?? null;

  const repliesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      task.id,
      'query',
      selectedQueryId ?? 'none',
      'replies',
    ),
    queryFn: () =>
      fetchQueryReplies(apiClient, task.id, selectedQueryId as string, {
        limit: 100,
      }),
    enabled: Boolean(session && selectedQueryId && queriesQuery.data !== null),
  });

  const invalidateQueryPanel = async () => {
    await queryClient.invalidateQueries({
      queryKey: protectedQueryKey(
        accountId,
        epochVersion,
        'task',
        task.id,
        'queries',
      ),
    });
    if (selectedQueryId) {
      await queryClient.invalidateQueries({
        queryKey: protectedQueryKey(
          accountId,
          epochVersion,
          'task',
          task.id,
          'query',
          selectedQueryId,
          'replies',
        ),
      });
    }
    await invalidateTaskCaches(queryClient, accountId, epochVersion, task.id);
  };

  const createQueryMutation = useMutation({
    mutationFn: async () => {
      setPanelError(null);
      return createPrivateQuery(
        apiClient,
        task.id,
        {
          message: newQueryText,
          expectedTaskVersion: Number(task.version),
        },
        createQueryKeyRef.current,
      );
    },
    onSuccess: async (created) => {
      createQueryKeyRef.current = createIdempotencyKey();
      setNewQueryText('');
      setSelectedQueryId(created.id);
      await invalidateQueryPanel();
    },
    onError: (error) => {
      setPanelError(
        error instanceof ApiClientError
          ? { message: error.message, requestId: error.requestId }
          : { message: 'Unable to post private query.' },
      );
    },
  });

  const createReplyMutation = useMutation({
    mutationFn: async (target: PrivateQueryItem) => {
      setPanelError(null);
      return createQueryReply(
        apiClient,
        task.id,
        target.id,
        {
          message: replyText,
          expectedQueryVersion: Number(target.version),
        },
        replyKeyRef.current,
      );
    },
    onSuccess: async () => {
      replyKeyRef.current = createIdempotencyKey();
      setReplyText('');
      await invalidateQueryPanel();
    },
    onError: (error) => {
      setPanelError(
        error instanceof ApiClientError
          ? { message: error.message, requestId: error.requestId }
          : { message: 'Unable to send reply.' },
      );
    },
  });

  const transitionMutation = useMutation({
    mutationFn: async (params: {
      readonly action: 'resolve' | 'reopen';
      readonly query: PrivateQueryItem;
    }) => {
      setPanelError(null);
      if (params.action === 'resolve') {
        return resolvePrivateQuery(apiClient, task.id, params.query.id, {
          expectedQueryVersion: Number(params.query.version),
        });
      }
      return reopenPrivateQuery(apiClient, task.id, params.query.id, {
        expectedQueryVersion: Number(params.query.version),
      });
    },
    onSuccess: async () => {
      await invalidateQueryPanel();
    },
    onError: (error) => {
      setPanelError(
        error instanceof ApiClientError
          ? { message: error.message, requestId: error.requestId }
          : { message: 'Unable to update query state.' },
      );
    },
  });

  // Participants without query access (such as non-participating Admin or current assignee on prior assignment relationships with no own queries)
  if (queriesQuery.data === null && !task.availableActions.createQuery) {
    return (
      <section
        aria-label="Private Queries"
        className="rounded-[4px] border border-[#e2e2e2] bg-white p-5"
      >
        <h2 className="text-base font-semibold text-[#1a1c1e]">
          Private Queries
        </h2>
        <p className="mt-2 text-sm text-[#64748b]">
          Private queries are strictly confidential to the two original
          assignment participants (the relationship&apos;s Assigner and
          Assignee). Your account has no accessible query threads for this task.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Private Queries"
      className="flex flex-col gap-4 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e2e2] pb-3">
        <div>
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Private Queries
          </h2>
          <p className="text-xs text-[#64748b]">
            Strictly private to each assignment relationship&apos;s assigner and
            assignee. Notifications omit query text.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter private queries by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as PrivateQueryStatus | '')
            }
            className="min-h-[34px] rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-1 text-xs text-[#1a1c1e]"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1a1c1e]">
            <input
              type="checkbox"
              checked={awaitingOnly}
              onChange={(event) => setAwaitingOnly(event.target.checked)}
            />
            Awaiting My Reply
          </label>
        </div>
      </div>

      {panelError ? (
        <ErrorState
          title="Query operation failed"
          message={panelError.message}
          requestId={panelError.requestId}
        />
      ) : null}

      {task.availableActions.createQuery ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (newQueryText.trim()) {
              createQueryMutation.mutate();
            }
          }}
          className="flex flex-col gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-4"
        >
          <label
            htmlFor={newQueryInputId}
            className="text-sm font-medium text-[#1a1c1e]"
          >
            Ask a Private Query
          </label>
          <textarea
            id={newQueryInputId}
            rows={2}
            value={newQueryText}
            onChange={(event) => setNewQueryText(event.target.value)}
            placeholder="Write a private question for your active assignment counterpart…"
            className="w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={createQueryMutation.isPending}
              disabled={!newQueryText.trim()}
            >
              Send Private Query
            </Button>
          </div>
        </form>
      ) : null}

      {queriesQuery.isLoading ? (
        <LoadingState label="Loading private queries…" />
      ) : queriesQuery.error ? (
        <ErrorState
          title="Could not load private queries"
          message={
            queriesQuery.error instanceof ApiClientError
              ? queriesQuery.error.message
              : 'Failed to retrieve private queries.'
          }
          onRetry={() => void queriesQuery.refetch()}
        />
      ) : queryItems.length === 0 ? (
        <p className="text-sm text-[#64748b]">
          No private queries recorded for your accessible assignment
          relationships.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-5">
            {queryItems.map((queryItem) => {
              const selected = queryItem.id === selectedQuery?.id;
              return (
                <button
                  key={queryItem.id}
                  type="button"
                  onClick={() => {
                    setSelectedQueryId(queryItem.id);
                    replyKeyRef.current = createIdempotencyKey();
                  }}
                  className={`flex flex-col gap-1.5 rounded-[4px] border p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#1d4ed8] bg-blue-50/40'
                      : 'border-[#e2e2e2] bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1a1c1e]">
                      Query #{queryItem.queryNumber}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          queryItem.status === 'OPEN' ? 'warning' : 'success'
                        }
                      >
                        {queryItem.status === 'OPEN' ? 'Open' : 'Resolved'}
                      </Badge>
                      {queryItem.awaitingMyReply ? (
                        <Badge variant="primary">Awaiting My Reply</Badge>
                      ) : null}
                      {queryItem.isReadOnly ? (
                        <Badge variant="neutral">Read-Only</Badge>
                      ) : null}
                    </div>
                  </div>
                  <p className="line-clamp-2 text-sm text-[#1a1c1e]">
                    {queryItem.message}
                  </p>
                  <span className="text-xs text-[#64748b]">
                    Started by {formatParticipantLabel(queryItem.createdBy)} ·{' '}
                    {formatTaskTimestamp(queryItem.lastMessageAt)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-4 lg:col-span-7">
            {selectedQuery ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e2e2] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#1a1c1e]">
                        Query #{selectedQuery.queryNumber}
                      </h3>
                      <Badge
                        variant={
                          selectedQuery.status === 'OPEN'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {selectedQuery.status === 'OPEN' ? 'Open' : 'Resolved'}
                      </Badge>
                      {selectedQuery.isHistorical ? (
                        <Badge variant="neutral">Historical Relationship</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[#64748b]">
                      {formatParticipantLabel(selectedQuery.createdBy)} ·{' '}
                      {formatTaskTimestamp(selectedQuery.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {selectedQuery.availableActions.resolve ? (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={transitionMutation.isPending}
                        onClick={() =>
                          transitionMutation.mutate({
                            action: 'resolve',
                            query: selectedQuery,
                          })
                        }
                      >
                        Resolve Query
                      </Button>
                    ) : null}
                    {selectedQuery.availableActions.reopen ? (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={transitionMutation.isPending}
                        onClick={() =>
                          transitionMutation.mutate({
                            action: 'reopen',
                            query: selectedQuery,
                          })
                        }
                      >
                        Reopen Query
                      </Button>
                    ) : null}
                  </div>
                </div>

                {selectedQuery.isReadOnly ? (
                  <p className="rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-xs text-[#64748b]">
                    This thread is read-only because the assignment relationship
                    has closed or the task is completed.
                  </p>
                ) : null}

                <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-3">
                  <p className="whitespace-pre-wrap text-sm text-[#1a1c1e]">
                    {selectedQuery.message}
                  </p>
                </div>

                {repliesQuery.isLoading ? (
                  <LoadingState label="Loading replies…" />
                ) : (
                  <div className="flex flex-col gap-2">
                    {(repliesQuery.data?.items ?? []).map((reply) => (
                      <div
                        key={reply.id}
                        className="ml-4 rounded-[4px] border border-[#e2e2e2] bg-white p-3"
                      >
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#1a1c1e]">
                            Reply #{reply.replyNumber} ·{' '}
                            {formatParticipantLabel(reply.author)}
                          </span>
                          <span className="text-[#64748b]">
                            {formatTaskTimestamp(reply.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm text-[#1a1c1e]">
                          {reply.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {selectedQuery.availableActions.reply ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (replyText.trim()) {
                        createReplyMutation.mutate(selectedQuery);
                      }
                    }}
                    className="flex flex-col gap-2 border-t border-[#e2e2e2] pt-3"
                  >
                    <label
                      htmlFor={replyInputId}
                      className="text-xs font-medium text-[#1a1c1e]"
                    >
                      Write a Reply
                    </label>
                    <textarea
                      id={replyInputId}
                      rows={2}
                      value={replyText}
                      onChange={(event) => setReplyText(event.target.value)}
                      placeholder="Write a confidential reply…"
                      className="w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                    />
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={createReplyMutation.isPending}
                        disabled={!replyText.trim()}
                      >
                        Send Reply
                      </Button>
                    </div>
                  </form>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
