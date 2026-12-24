import 'reflect-metadata';
import { EmployeeDeletionCoordinator } from '../src/workflows/employee-deletion.coordinator';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';

const actor: AuthenticatedActor = {
  accountId: 'admin',
  identityId: 'admin',
  role: 'ADMIN',
  status: 'ACTIVE',
  sessionId: 'session',
  sessionScope: 'EMPLOYEE',
  reauthenticatedAt: null,
};

function setup(pendingSelfReview = false) {
  const accounts: Record<string, object> = {
    admin: {
      id: 'admin',
      fullName: 'Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      isSystemAccount: true,
      version: 1,
    },
    head: {
      id: 'head',
      fullName: 'Head',
      role: 'HEAD',
      status: 'ACTIVE',
      isSystemAccount: true,
      version: 1,
    },
    employee: {
      id: 'employee',
      fullName: 'Former manager',
      role: 'HOD',
      status: 'ACTIVE',
      isSystemAccount: false,
      version: 1,
    },
    worker: {
      id: 'worker',
      fullName: 'Worker',
      role: 'MEMBER',
      status: 'ACTIVE',
      isSystemAccount: false,
      version: 1,
    },
    replacement: {
      id: 'replacement',
      fullName: 'Replacement',
      role: 'MEMBER',
      status: 'ACTIVE',
      isSystemAccount: false,
      version: 1,
    },
    inactive: {
      id: 'inactive',
      fullName: 'Inactive',
      role: 'MEMBER',
      status: 'PENDING',
      isSystemAccount: false,
      version: 1,
    },
  };
  const task = {
    id: 'task',
    readableTaskId: 'TASK-000001',
    title: 'Task',
    entityName: 'Entity',
    currentAssignerId: 'employee',
    currentAssigneeId: 'worker',
    status: 'UNDER_REVIEW',
    version: 1,
  };
  const updateTask = jest
    .fn<Promise<object>, [{ data: Record<string, unknown> }]>()
    .mockResolvedValue({});
  const deleteAccount = jest.fn(async () => ({}));
  const notify = jest.fn(async () => undefined);
  const closeRelationship = jest.fn(async () => ({}));
  const createRelationship = jest.fn(async () => ({}));
  const makeModel = () => ({
    updateMany: jest.fn(async () => ({})),
    deleteMany: jest.fn(async () => ({})),
  });
  const tx = {
    account: {
      findFirst: jest.fn(async () => ({ id: 'head' })),
      findMany: jest.fn(async (args: { where: { id?: unknown } }) =>
        args.where.id ? [accounts.worker] : [accounts.admin, accounts.head],
      ),
      delete: deleteAccount,
    },
    task: { update: updateTask },
    completionSubmission: {
      findFirst: jest.fn(async () =>
        pendingSelfReview ? { id: 'pending' } : null,
      ),
    },
    assignmentRelationship: {
      updateMany: closeRelationship,
      create: createRelationship,
    },
    emailChangeRequest: makeModel(),
    otpChallenge: makeModel(),
    emailOutbox: makeModel(),
    session: makeModel(),
    passwordCredential: makeModel(),
    googleIdentity: makeModel(),
    synchronizationRevision: makeModel(),
    notification: makeModel(),
    accountIdentity: { update: jest.fn(async () => ({})) },
    employeeDeletionRecord: {
      create: jest.fn(async () => ({ id: 'deletion' })),
    },
    $queryRaw: jest.fn(
      async (strings: TemplateStringsArray, value?: string) => {
        const sql = strings.join('?');
        if (sql.includes('FROM app.accounts'))
          return accounts[value ?? ''] ? [accounts[value ?? '']] : [];
        if (sql.includes('SELECT id') && sql.includes('FROM app.tasks'))
          return [{ id: 'task' }];
        if (sql.includes('FROM app.tasks')) return [task];
        throw new Error('Unexpected SQL: ' + sql);
      },
    ),
  };
  const sync = jest.fn(async () => undefined);
  const purge = jest.fn(async () => undefined);
  const args = [
    {
      getReadClient: () => ({
        idempotencyRecord: { findUnique: async () => null },
      }),
    },
    {
      run: async (fn: (ctx: unknown) => unknown) =>
        fn({ tx, startedAt: new Date('2026-01-01T00:00:00Z') }),
    },
    { sortIdsAscending: (values: string[]) => values.sort() },
    {
      execute: async (params: {
        execute: () => Promise<{ safeResult: unknown }>;
      }) => ({ data: (await params.execute()).safeResult }),
    },
    { computeFingerprint: () => 'fingerprint' },
    { emitInTransaction: notify },
    { incrementInTransaction: sync },
    { createPendingInTransaction: async () => undefined },
    {
      executeProtectedOperation: async (params: {
        executeLocal: () => unknown;
      }) => ({
        localResult: await params.executeLocal(),
        durableConfirmed: false,
        httpStatus: 200,
        operationStatus: { state: 'COMMITTED', resultCode: 'COMPLETED' },
      }),
    },
    { computeStateDigest: () => 'digest', verifyToken: () => undefined },
    { enabled: true, purge },
  ] as unknown as ConstructorParameters<typeof EmployeeDeletionCoordinator>;
  return {
    purge,
    service: new EmployeeDeletionCoordinator(...args),
    updateTask,
    deleteAccount,
    notify,
    sync,
    closeRelationship,
    createRelationship,
  };
}
const input = (successor?: string) => ({
  actor,
  employeeId: 'employee',
  idempotencyKey: 'key',
  input: {
    mode: 'WITHOUT_TRANSFER' as const,
    expectedVersion: 1,
    previewToken: 'preview',
    transfers: [],
    ...(successor ? { managementSuccessorId: successor } : {}),
  },
});

describe('CR-002 deletion management successor', () => {
  it.each([
    [undefined, 'Select an active management successor'],
    ['employee', 'Select an active management successor'],
    ['inactive', 'Select an active management successor'],
    ['missing', 'Select an active management successor'],
    ['worker', 'cannot be an assignee'],
  ])(
    'rejects ineligible successor %s without changing records',
    async (successor, message) => {
      const fixture = setup();
      await expect(
        fixture.service.executeDeletion(input(successor)),
      ).rejects.toThrow(message);
      expect(fixture.updateTask).not.toHaveBeenCalled();
      expect(fixture.deleteAccount).not.toHaveBeenCalled();
      expect(fixture.notify).not.toHaveBeenCalled();
    },
  );

  it('rejects a successor who submitted a pending completion', async () => {
    const fixture = setup(true);
    await expect(
      fixture.service.executeDeletion(input('replacement')),
    ).rejects.toThrow('cannot review their own pending completion');
    expect(fixture.updateTask).not.toHaveBeenCalled();
  });

  it('transfers ownership to the selected Member and preserves task status', async () => {
    const fixture = setup();
    const result = await fixture.service.executeDeletion(input('replacement'));
    expect(fixture.purge).toHaveBeenCalledWith('employee');
    expect(result.result.assignerTransferCount).toBe(1);
    expect(fixture.updateTask).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'task' },
        data: expect.objectContaining({ currentAssignerId: 'replacement' }),
      }),
    );
    expect(fixture.updateTask.mock.calls[0]?.[0].data).not.toHaveProperty(
      'status',
    );
    expect(fixture.createRelationship).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          assignerId: 'replacement',
          employeeId: 'worker',
        }),
      }),
    );
    expect(fixture.notify).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        recipientAccountId: 'replacement',
        eventType: 'ASSIGNER_RESPONSIBILITIES_TRANSFERRED',
      }),
    );
  });
});
