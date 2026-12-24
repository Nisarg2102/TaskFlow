'use client';

import {
  displayIdentifier,
  identifierSearch,
} from '../../lib/display-identifiers';

import type {
  RegistrationDetail,
  RegistrationRequestItem,
  RegistrationStatus,
  RequestedEmployeeRole,
} from '@tasky/contracts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmationDialog } from '../../components/dialogs/confirmation-dialog';
import { ErrorState } from '../../components/feedback/error-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import {
  DataTable,
  type AppColumnDef,
} from '../../components/tables/data-table';
import { Badge } from '../../components/ui/badge';
import { LogSearch } from '../../components/ui/log-search';
import { Button } from '../../components/ui/button';
import { useDebounce } from '../../hooks/use-debounce';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import {
  approveRegistrationRequest,
  fetchRegistrationDetail,
  fetchRegistrationHistory,
  fetchRegistrationRequests,
  rejectRegistrationRequest,
} from './registration.api';

export function RequestLogView() {
  const { apiClient } = useSession();
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | ''>(
    'PENDING',
  );
  const [roleFilter, setRoleFilter] = useState<RequestedEmployeeRole | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<RegistrationRequestItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [selectedDetail, setSelectedDetail] =
    useState<RegistrationDetail | null>(null);
  const [historyItems, setHistoryItems] = useState<RegistrationRequestItem[]>(
    [],
  );
  const [approveTarget, setApproveTarget] = useState<RegistrationDetail | null>(
    null,
  );
  const [rejectTarget, setRejectTarget] = useState<RegistrationDetail | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState('');
  const [mutating, setMutating] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchRegistrationRequests(apiClient, {
        status: statusFilter || undefined,
        requestedRole: roleFilter || undefined,
        search: identifierSearch(debouncedSearch, 'REQ') || undefined,
        page,
        pageSize: 25,
      });
      setItems(res.items);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.totalItems);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Failed to load registration requests.',
      );
    } finally {
      setLoading(false);
    }
  }, [apiClient, debouncedSearch, page, roleFilter, statusFilter]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const inspectRequest = useCallback(
    async (requestId: string) => {
      try {
        const [detail, history] = await Promise.all([
          fetchRegistrationDetail(apiClient, requestId),
          fetchRegistrationHistory(apiClient, requestId),
        ]);
        setSelectedDetail(detail);
        setHistoryItems(history.items);
      } catch (error) {
        setErrorMsg(
          error instanceof ApiClientError
            ? error.message
            : 'Unable to load registration details.',
        );
      }
    },
    [apiClient],
  );

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    setMutating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await approveRegistrationRequest(
        apiClient,
        approveTarget.id,
        {
          expectedVersion: Number(approveTarget.version),
        },
      );
      setSuccessMsg(
        `Approved ${displayIdentifier(updated.requestId)} (${updated.fullName} as ${updated.requestedRole}).`,
      );
      setApproveTarget(null);
      setSelectedDetail(updated);
      await loadList();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to approve registration.',
      );
    } finally {
      setMutating(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setMutating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await rejectRegistrationRequest(
        apiClient,
        rejectTarget.id,
        {
          expectedVersion: Number(rejectTarget.version),
          reason: rejectionReason.trim() || undefined,
        },
      );
      setSuccessMsg(
        `Rejected ${displayIdentifier(updated.requestId)} (${updated.fullName}).`,
      );
      setRejectTarget(null);
      setRejectionReason('');
      setSelectedDetail(updated);
      await loadList();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to reject registration.',
      );
    } finally {
      setMutating(false);
    }
  };

  const columns = useMemo<AppColumnDef<RegistrationRequestItem>[]>(
    () => [
      {
        accessorKey: 'requestId',
        header: 'Request ID',
        cell: (info) => (
          <span className="whitespace-nowrap text-xs font-semibold">
            {displayIdentifier(info.getValue<string>())}
          </span>
        ),
      },
      { accessorKey: 'fullName', header: 'Applicant Name' },
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'requestedRole', header: 'Requested Role' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: (info) => {
          const val = info.getValue<RegistrationStatus>();
          return (
            <Badge
              variant={
                val === 'APPROVED'
                  ? 'success'
                  : val === 'REJECTED'
                    ? 'danger'
                    : 'warning'
              }
            >
              {val}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void inspectRequest(row.original.id)}
          >
            Inspect
          </Button>
        ),
      },
    ],
    [inspectRequest],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Request Log"
        description="Review incoming HOD and Member registration requests and applicant attempt history."
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={() => void loadList()} />
      ) : null}
      <SuccessFeedback message={successMsg} />

      <LogSearch
        label="Search"
        filterLabel="Request Log filters"
        placeholder="Request ID, name, or email"
        value={searchInput}
        onSearch={(value) => {
          setSearchInput(value);
          setPage(1);
        }}
        filtered={Boolean(statusFilter || roleFilter)}
        reset={() => {
          setStatusFilter('');
          setRoleFilter('');
          setPage(1);
        }}
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="req-status"
            className="text-xs font-medium text-[#64748b]"
          >
            Status
          </label>
          <select
            id="req-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as RegistrationStatus | '');
              setPage(1);
            }}
            className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-1.5 text-sm"
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="req-role"
            className="text-xs font-medium text-[#64748b]"
          >
            Requested Role
          </label>
          <select
            id="req-role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as RequestedEmployeeRole | '');
              setPage(1);
            }}
            className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-1.5 text-sm"
          >
            <option value="">All roles</option>
            <option value="HOD">HOD</option>
            <option value="MEMBER">Member</option>
          </select>
        </div>
      </LogSearch>

      <DataTable
        caption="Registration requests"
        data={items}
        columns={columns}
        loading={loading}
        emptyTitle="No matching registration requests"
        emptyDescription="Registration requests matching your current filters will appear here."
        pagination={{
          page,
          totalPages,
          totalCount: totalItems,
          onPageChange: setPage,
        }}
      />

      {selectedDetail ? (
        <section
          aria-label="Selected registration detail"
          className="rounded-[4px] border border-[#e2e2e2] bg-white p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e2e2] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1a1c1e]">
                {selectedDetail.fullName} —{' '}
                {displayIdentifier(selectedDetail.requestId)}
              </h2>
              <p className="text-sm text-[#64748b]">
                {selectedDetail.email} · Requested role (read-only):{' '}
                <strong>{selectedDetail.requestedRole}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedDetail.availableActions.approve ? (
                <Button onClick={() => setApproveTarget(selectedDetail)}>
                  Approve as {selectedDetail.requestedRole}
                </Button>
              ) : null}
              {selectedDetail.availableActions.reject ? (
                <Button
                  variant="danger"
                  onClick={() => setRejectTarget(selectedDetail)}
                >
                  Reject
                </Button>
              ) : null}
            </div>
          </div>

          {selectedDetail.rejectionReason ? (
            <p className="mt-3 text-sm text-[#1a1c1e]">
              <strong>Rejection reason:</strong>{' '}
              {selectedDetail.rejectionReason}
            </p>
          ) : null}

          <div className="mt-4">
            <h3 className="text-sm font-semibold text-[#1a1c1e]">
              Applicant submission history ({historyItems.length})
            </h3>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {historyItems.map((h) => (
                <li
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] px-3 py-2"
                >
                  <span>
                    <span className="whitespace-nowrap text-xs font-semibold">
                      {displayIdentifier(h.requestId)}
                    </span>{' '}
                    · {h.requestedRole} · {h.fullName}
                  </span>
                  <Badge
                    variant={
                      h.status === 'APPROVED'
                        ? 'success'
                        : h.status === 'REJECTED'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {h.status}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <ConfirmationDialog
        open={approveTarget !== null}
        title="Approve registration request"
        description={
          approveTarget
            ? `Activate ${approveTarget.fullName} (${approveTarget.email}) with requested role ${approveTarget.requestedRole}?`
            : ''
        }
        confirmLabel="Confirm Approval"
        loading={mutating}
        onConfirm={handleConfirmApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {rejectTarget ? (
        <dialog
          open
          aria-labelledby="reject-dialog-title"
          className="fixed inset-0 z-40 m-auto w-[min(92vw,460px)] rounded-[4px] border border-[#e2e2e2] bg-white p-6 text-[#1a1c1e]"
        >
          <h2 id="reject-dialog-title" className="text-lg font-semibold">
            Reject registration {displayIdentifier(rejectTarget.requestId)}
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Rejection emails notify the applicant without disclosing private
            internal remarks.
          </p>
          <div className="mt-4 flex flex-col gap-1.5">
            <label
              htmlFor="rejection-reason-input"
              className="text-sm font-medium text-[#1a1c1e]"
            >
              Optional rejection reason (up to 2,000 characters)
            </label>
            <textarea
              id="rejection-reason-input"
              rows={3}
              maxLength={2000}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full rounded-[4px] border border-[#e2e2e2] p-2.5 text-sm"
            />
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={mutating}
              onClick={() => {
                setRejectTarget(null);
                setRejectionReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={mutating}
              onClick={() => void handleConfirmReject()}
            >
              Confirm Rejection
            </Button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
