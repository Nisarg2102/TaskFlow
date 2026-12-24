'use client';

import { displayIdentifier } from '../../lib/display-identifiers';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  initiateEmployeeEmailChangeRequestSchema,
  updateEmployeeNameRequestSchema,
  type DeletionCandidateItem,
  type DeletionMode,
  type EmployeeDeletionPreview,
  type EmployeeDetail,
  type EmployeeDirectoryItem,
  type EmployeeRole,
  type InitiateEmployeeEmailChangeRequest,
  type RoleChangePreview,
  type UpdateEmployeeNameRequest,
} from '@tasky/contracts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ConfirmationDialog } from '../../components/dialogs/confirmation-dialog';
import { ErrorState } from '../../components/feedback/error-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import {
  DataTable,
  type AppColumnDef,
} from '../../components/tables/data-table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/use-debounce';
import { ApiClientError, createIdempotencyKey } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { ReauthenticationDialog } from '../auth/reauthentication-dialog';
import {
  executeEmployeeDeletion,
  executeRoleChange,
  fetchDeletionCandidates,
  fetchEmployeeDeletionPreview,
  fetchEmployeeDetail,
  fetchEmployees,
  fetchRoleChangePreview,
  initiateEmployeeEmailChange,
  updateEmployeeName,
} from './employees.api';

export function EmployeeManagementView() {
  const { apiClient } = useSession();
  const [roleFilter, setRoleFilter] = useState<EmployeeRole | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<EmployeeDirectoryItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<EmployeeDetail | null>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const showDetails = useRef(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [detailFailure, setDetailFailure] = useState<{
    id: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!showDetails.current || openingId || !detailsRef.current) return;
    showDetails.current = false;
    detailsRef.current.focus({ preventScroll: true });
    detailsRef.current.scrollIntoView({ block: 'start' });
  }, [selected, detailFailure, openingId]);

  const [reauthOpen, setReauthOpen] = useState(false);

  const [rolePreview, setRolePreview] = useState<RoleChangePreview | null>(
    null,
  );
  const [roleConfirmOpen, setRoleConfirmOpen] = useState(false);
  const [roleBusy, setRoleBusy] = useState(false);

  const [deletionPreview, setDeletionPreview] =
    useState<EmployeeDeletionPreview | null>(null);
  const [deletionMode, setDeletionMode] =
    useState<DeletionMode>('WITHOUT_TRANSFER');
  const [candidatesByTask, setCandidatesByTask] = useState<
    Record<string, DeletionCandidateItem[]>
  >({});
  const [selectedTransfers, setSelectedTransfers] = useState<
    Record<string, string>
  >({});
  const [managementSuccessorId, setManagementSuccessorId] = useState('');
  const [managementSuccessors, setManagementSuccessors] = useState<
    EmployeeDeletionPreview['eligibleManagementSuccessors']
  >([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteIdempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const nameForm = useForm({
    resolver: zodResolver(updateEmployeeNameRequestSchema),
    defaultValues: { fullName: '', expectedVersion: 1 },
  });
  const emailForm = useForm({
    resolver: zodResolver(initiateEmployeeEmailChangeRequestSchema),
    defaultValues: { newEmail: '', expectedVersion: 1 },
  });

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchEmployees(apiClient, {
        role: roleFilter || undefined,
        search: debouncedSearch || undefined,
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
          : 'Failed to load employee directory.',
      );
    } finally {
      setLoading(false);
    }
  }, [apiClient, debouncedSearch, page, roleFilter]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const inspectEmployee = useCallback(
    async (employeeId: string, reveal = false) => {
      setErrorMsg(null);
      setDetailFailure(null);
      setOpeningId(employeeId);
      showDetails.current = reveal;
      if (reveal) {
        setSuccessMsg(null);
        setSelected(null);
      }
      try {
        const detail = await fetchEmployeeDetail(apiClient, employeeId);
        setSelected(detail);
        setRolePreview(null);
        setDeletionPreview(null);
        setCandidatesByTask({});
        setSelectedTransfers({});
        deleteIdempotencyKeyRef.current = createIdempotencyKey();
        nameForm.reset({
          fullName: detail.fullName,
          expectedVersion: Number(detail.version),
        });
        emailForm.reset({
          newEmail: '',
          expectedVersion: Number(detail.version),
        });
      } catch (error) {
        setSelected(null);
        showDetails.current = true;
        setDetailFailure({
          id: employeeId,
          message:
            error instanceof ApiClientError
              ? error.message
              : 'Unable to load employee details.',
        });
      } finally {
        setOpeningId(null);
      }
    },
    [apiClient, emailForm, nameForm],
  );

  const handleSaveName = async (values: UpdateEmployeeNameRequest) => {
    if (!selected) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateEmployeeName(apiClient, selected.id, values);
      setSelected(updated);
      setSuccessMsg(`Updated name for ${updated.fullName}.`);
      nameForm.reset({
        fullName: updated.fullName,
        expectedVersion: Number(updated.version),
      });
      await loadDirectory();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Failed to update employee name.',
      );
    }
  };

  const handleInitiateEmailChange = async (
    values: InitiateEmployeeEmailChangeRequest,
  ) => {
    if (!selected) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const pending = await initiateEmployeeEmailChange(
        apiClient,
        selected.id,
        values,
      );
      setSuccessMsg(
        `Email change verification code sent to ${pending.proposedEmail}.`,
      );
      await inspectEmployee(selected.id);
    } catch (error) {
      if (error instanceof ApiClientError && error.isReauthenticationRequired) {
        setReauthOpen(true);
        return;
      }
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Failed to initiate email change.',
      );
    }
  };

  const busy =
    openingId !== null ||
    roleBusy ||
    deleteBusy ||
    nameForm.formState.isSubmitting ||
    emailForm.formState.isSubmitting;
  const columns = useMemo<AppColumnDef<EmployeeDirectoryItem>[]>(
    () => [
      { accessorKey: 'fullName', header: 'Employee Name' },
      { accessorKey: 'email', header: 'Email' },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: (info) => (
          <Badge variant="neutral">{info.getValue<string>()}</Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            loading={openingId === row.original.id}
            disabled={busy}
            onClick={() => void inspectEmployee(row.original.id, true)}
          >
            View
          </Button>
        ),
      },
    ],
    [inspectEmployee, busy, openingId],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Employee Management"
        description="Browse active employees, view active-only workload counts, and manage eligible employee profiles."
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={() => void loadDirectory()} />
      ) : null}
      <SuccessFeedback message={successMsg} />

      <div className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="emp-search"
            className="text-xs font-medium text-[#64748b]"
          >
            Search
          </label>
          <input
            id="emp-search"
            type="search"
            placeholder="Search by employee name or email"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] px-3 py-1.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="emp-role"
            className="text-xs font-medium text-[#64748b]"
          >
            Role
          </label>
          <select
            id="emp-role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as EmployeeRole | '');
              setPage(1);
            }}
            className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-1.5 text-sm"
          >
            <option value="">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="HEAD">Head</option>
            <option value="HOD">HOD</option>
            <option value="MEMBER">Member</option>
          </select>
        </div>
      </div>

      <DataTable
        caption="Active employees"
        data={items}
        columns={columns}
        loading={loading}
        emptyTitle="No employees found"
        emptyDescription="No active employees match your filters."
        pagination={{
          page,
          totalPages,
          totalCount: totalItems,
          onPageChange: setPage,
        }}
      />

      {detailFailure ? (
        <section
          ref={detailsRef}
          tabIndex={-1}
          className="scroll-mt-24"
          aria-label="Employee details error"
        >
          <ErrorState
            title="Unable to load employee details"
            message={detailFailure.message}
            onRetry={() => void inspectEmployee(detailFailure.id, true)}
          />
        </section>
      ) : null}

      {selected ? (
        <section
          ref={detailsRef}
          tabIndex={-1}
          aria-label="Employee details"
          className="flex scroll-mt-24 flex-col gap-5 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e2e2] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1a1c1e]">
                {selected.fullName}
              </h2>
              <p className="text-sm text-[#64748b]">{selected.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="neutral">{selected.role}</Badge>
              {selected.isSystemAccount ? (
                <Badge variant="primary">Protected Account</Badge>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm">
              <div className="text-xs text-[#64748b]">Active Total</div>
              <div className="mt-1 text-lg font-semibold">
                {selected.workload.activeTotal}
              </div>
            </div>
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm">
              <div className="text-xs text-[#64748b]">Assigned</div>
              <div className="mt-1 text-lg font-semibold">
                {selected.workload.assigned}
              </div>
            </div>
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm">
              <div className="text-xs text-[#64748b]">In Progress</div>
              <div className="mt-1 text-lg font-semibold">
                {selected.workload.inProgress}
              </div>
            </div>
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm">
              <div className="text-xs text-[#64748b]">Pending Review</div>
              <div className="mt-1 text-lg font-semibold">
                {selected.workload.underReview}
              </div>
            </div>
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm">
              <div className="text-xs text-[#64748b]">Reopened</div>
              <div className="mt-1 text-lg font-semibold">
                {selected.workload.reopened}
              </div>
            </div>
          </div>

          {selected.isSystemAccount ? (
            <p className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-sm text-[#64748b]">
              Protected Admin and Head system accounts cannot be edited or
              reassigned through Employee Management.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <form
                onSubmit={nameForm.handleSubmit(handleSaveName)}
                className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] p-4"
                noValidate
              >
                <h3 className="text-sm font-semibold">Edit display name</h3>
                <Input
                  label="Employee name"
                  required
                  error={nameForm.formState.errors.fullName?.message}
                  {...nameForm.register('fullName')}
                />
                <Button
                  type="submit"
                  size="sm"
                  loading={nameForm.formState.isSubmitting}
                  className="w-fit"
                >
                  Save name
                </Button>
              </form>

              <form
                onSubmit={emailForm.handleSubmit(handleInitiateEmailChange)}
                className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] p-4"
                noValidate
              >
                <h3 className="text-sm font-semibold">Initiate email change</h3>
                <Input
                  label="Proposed new email"
                  type="email"
                  required
                  error={emailForm.formState.errors.newEmail?.message}
                  {...emailForm.register('newEmail')}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  loading={emailForm.formState.isSubmitting}
                  className="w-fit"
                >
                  Send verification code
                </Button>
              </form>

              {selected.availableActions.changeRole ? (
                <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Role modification</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      loading={roleBusy}
                      onClick={() => {
                        void (async () => {
                          setErrorMsg(null);
                          setRoleBusy(true);
                          try {
                            const targetRole =
                              selected.role === 'HOD' ? 'MEMBER' : 'HOD';
                            const preview = await fetchRoleChangePreview(
                              apiClient,
                              selected.id,
                              targetRole,
                            );
                            setRolePreview(preview);
                            setDeletionPreview(null);
                          } catch (err) {
                            setErrorMsg(
                              err instanceof ApiClientError
                                ? err.message
                                : 'Unable to preview role change.',
                            );
                          } finally {
                            setRoleBusy(false);
                          }
                        })();
                      }}
                    >
                      Preview role change to{' '}
                      {selected.role === 'HOD' ? 'Member' : 'HOD'}
                    </Button>
                  </div>

                  {rolePreview ? (
                    <div className="flex flex-col gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3 text-xs">
                      <p>
                        Transition:{' '}
                        <strong>
                          {rolePreview.currentRole} → {rolePreview.targetRole}
                        </strong>
                      </p>
                      <p>
                        Unfinished personally assigned tasks:{' '}
                        <strong>
                          {rolePreview.unfinishedPersonallyAssignedCount}
                        </strong>
                      </p>
                      <p>Existing task management remains with the employee.</p>
                      {!rolePreview.canChange ? (
                        <p className="font-medium text-red-700">
                          Role change is blocked until unfinished personally
                          assigned tasks reach zero.
                        </p>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setRoleConfirmOpen(true)}
                          className="w-fit"
                        >
                          Modify Role to {rolePreview.targetRole}
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selected.availableActions.deleteEmployee ? (
                <div className="flex flex-col gap-3 rounded-[4px] border border-red-200 bg-red-50/20 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-red-900">
                      Permanent employee deletion
                    </h3>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={deleteBusy}
                      onClick={() => {
                        void (async () => {
                          setErrorMsg(null);
                          setDeleteBusy(true);
                          try {
                            const preview = await fetchEmployeeDeletionPreview(
                              apiClient,
                              selected.id,
                            );
                            setDeletionPreview(preview);
                            setManagementSuccessorId('');
                            setManagementSuccessors(
                              preview.eligibleManagementSuccessors,
                            );
                            setRolePreview(null);
                            const defaultMode =
                              preview.allowedDeletionModes.includes(
                                'WITH_TRANSFER',
                              ) && preview.transferTasks.length > 0
                                ? 'WITH_TRANSFER'
                                : 'WITHOUT_TRANSFER';
                            setDeletionMode(defaultMode);

                            const loaded: Record<
                              string,
                              DeletionCandidateItem[]
                            > = {};
                            for (const taskItem of preview.transferTasks) {
                              const candRes = await fetchDeletionCandidates(
                                apiClient,
                                selected.id,
                                { taskId: taskItem.id, pageSize: 50 },
                              );
                              loaded[taskItem.id] = candRes.items;
                            }
                            setCandidatesByTask(loaded);
                            setSelectedTransfers({});
                          } catch (err) {
                            setErrorMsg(
                              err instanceof ApiClientError
                                ? err.message
                                : 'Unable to preview employee deletion.',
                            );
                          } finally {
                            setDeleteBusy(false);
                          }
                        })();
                      }}
                    >
                      Preview deletion
                    </Button>
                  </div>

                  {deletionPreview ? (
                    <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-3 text-xs">
                      <p>
                        Unfinished personally assigned tasks:{' '}
                        <strong>
                          {deletionPreview.unfinishedPersonallyAssignedCount}
                        </strong>{' '}
                        · Unfinished managed tasks:{' '}
                        <strong>{deletionPreview.assignerTransferCount}</strong>
                      </p>

                      {deletionPreview.assignerTransferCount > 0 ? (
                        <label className="flex flex-col gap-1">
                          Management successor
                          <select
                            aria-label="Management successor"
                            value={managementSuccessorId}
                            onChange={(event) =>
                              setManagementSuccessorId(event.target.value)
                            }
                            className="min-h-[34px] rounded-[4px] border border-[#e2e2e2] bg-white px-2 py-1 text-xs"
                          >
                            <option value="">Select a successor</option>
                            {managementSuccessors.map((employee) => (
                              <option key={employee.id} value={employee.id}>
                                {employee.fullName} ({employee.role})
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : null}

                      <div className="flex flex-wrap gap-3">
                        {deletionPreview.allowedDeletionModes.map((mode) => (
                          <label
                            key={mode}
                            className="flex cursor-pointer items-center gap-1.5 font-medium"
                          >
                            <input
                              type="radio"
                              name="deletionMode"
                              value={mode}
                              checked={deletionMode === mode}
                              onChange={() => setDeletionMode(mode)}
                            />
                            {mode === 'WITH_TRANSFER'
                              ? 'Transfer eligible tasks then delete'
                              : 'Delete without transfer (leave unassigned)'}
                          </label>
                        ))}
                      </div>

                      {deletionMode === 'WITH_TRANSFER' &&
                      deletionPreview.transferTasks.length > 0 ? (
                        <div className="flex flex-col gap-2">
                          <p className="font-medium text-[#1a1c1e]">
                            Assign replacement employees for unfinished tasks:
                          </p>
                          {deletionPreview.transferTasks.map((taskItem) => (
                            <div
                              key={taskItem.id}
                              className="flex flex-col gap-1 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-2.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <div className="font-semibold text-[#1a1c1e]">
                                  {taskItem.entityName}
                                </div>
                                <div className="text-[#64748b]">
                                  {displayIdentifier(taskItem.taskId)} ·{' '}
                                  {taskItem.title}
                                </div>
                              </div>
                              <select
                                aria-label={`Replacement employee for ${displayIdentifier(taskItem.taskId)}`}
                                value={selectedTransfers[taskItem.id] ?? ''}
                                onChange={(e) =>
                                  setSelectedTransfers((prev) => ({
                                    ...prev,
                                    [taskItem.id]: e.target.value,
                                  }))
                                }
                                className="min-h-[34px] rounded-[4px] border border-[#e2e2e2] bg-white px-2 py-1 text-xs"
                              >
                                <option value="">
                                  Leave unassigned / select replacement
                                </option>
                                {(candidatesByTask[taskItem.id] ?? []).map(
                                  (cand) => (
                                    <option key={cand.id} value={cand.id}>
                                      {cand.fullName} ({cand.role})
                                    </option>
                                  ),
                                )}
                              </select>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <Button
                        variant="danger"
                        size="sm"
                        className="w-fit"
                        disabled={
                          (deletionPreview.assignerTransferCount > 0 &&
                            !managementSuccessorId) ||
                          (deletionMode === 'WITH_TRANSFER' &&
                            deletionPreview.unfinishedPersonallyAssignedCount >
                              0 &&
                            Object.values(selectedTransfers).filter(Boolean)
                              .length === 0)
                        }
                        onClick={() => setDeleteConfirmOpen(true)}
                      >
                        Delete Employee Permanently
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </section>
      ) : null}

      <ConfirmationDialog
        open={roleConfirmOpen}
        title="Confirm Employee Role Change"
        description={
          selected && rolePreview
            ? `Change ${selected.fullName} from ${rolePreview.currentRole} to ${rolePreview.targetRole}? ${'Existing task management remains with the employee.'}`
            : ''
        }
        confirmLabel="Confirm Role Change"
        loading={roleBusy}
        onConfirm={() => {
          if (!selected || !rolePreview) return;
          void (async () => {
            setRoleBusy(true);
            setErrorMsg(null);
            try {
              const res = await executeRoleChange(apiClient, selected.id, {
                targetRole: rolePreview.targetRole,
                expectedVersion: Number(rolePreview.employeeVersion),
                previewToken: rolePreview.previewToken,
              });
              setRoleConfirmOpen(false);
              setRolePreview(null);
              setSuccessMsg(
                `Updated role to ${res.currentRole} (${res.assignerTransferCount} assigner transfer(s)).`,
              );
              await inspectEmployee(selected.id);
              await loadDirectory();
            } catch (err) {
              setRoleConfirmOpen(false);
              if (
                err instanceof ApiClientError &&
                err.code === 'REAUTHENTICATION_REQUIRED'
              ) {
                setReauthOpen(true);
                return;
              }
              setErrorMsg(
                err instanceof ApiClientError
                  ? err.message
                  : 'Unable to execute role change.',
              );
            } finally {
              setRoleBusy(false);
            }
          })();
        }}
        onCancel={() => setRoleConfirmOpen(false)}
      />

      <ConfirmationDialog
        open={deleteConfirmOpen}
        title="Confirm Permanent Employee Deletion"
        description={
          selected && deletionPreview
            ? `Permanently delete ${selected.fullName} (${deletionPreview.employeeRole})? Completed tasks and historical identity records remain permanently preserved.`
            : ''
        }
        confirmLabel="Delete Employee"
        destructive
        loading={deleteBusy}
        onConfirm={() => {
          if (!selected || !deletionPreview) return;
          void (async () => {
            setDeleteBusy(true);
            setErrorMsg(null);
            try {
              const transfers =
                deletionMode === 'WITH_TRANSFER'
                  ? Object.entries(selectedTransfers)
                      .filter(([, replacementId]) => Boolean(replacementId))
                      .map(([taskId, replacementEmployeeId]) => ({
                        taskId,
                        replacementEmployeeId,
                      }))
                  : [];
              const res = await executeEmployeeDeletion(
                apiClient,
                selected.id,
                {
                  mode: deletionMode,
                  expectedVersion: Number(deletionPreview.employeeVersion),
                  previewToken: deletionPreview.previewToken,
                  transfers,
                  ...(managementSuccessorId ? { managementSuccessorId } : {}),
                },
                deleteIdempotencyKeyRef.current,
              );
              deleteIdempotencyKeyRef.current = createIdempotencyKey();
              setDeleteConfirmOpen(false);
              setDeletionPreview(null);
              setSelected(null);
              setSuccessMsg(
                `Employee deleted (${res.transferredTaskCount} transferred, ${res.unassignedTaskCount} unassigned, ${res.assignerTransferCount} assigner responsibility transfer(s)).`,
              );
              await loadDirectory();
            } catch (err) {
              setDeleteConfirmOpen(false);
              if (
                err instanceof ApiClientError &&
                err.code === 'REAUTHENTICATION_REQUIRED'
              ) {
                setReauthOpen(true);
                return;
              }
              setErrorMsg(
                err instanceof ApiClientError
                  ? err.message
                  : 'Unable to delete employee.',
              );
            } finally {
              setDeleteBusy(false);
            }
          })();
        }}
        onCancel={() => setDeleteConfirmOpen(false)}
      />

      <ReauthenticationDialog
        open={reauthOpen}
        onSuccess={() => {
          setReauthOpen(false);
          setSuccessMsg(
            'Identity verified. Retry your action now to complete.',
          );
        }}
        onCancel={() => setReauthOpen(false)}
      />
    </div>
  );
}
