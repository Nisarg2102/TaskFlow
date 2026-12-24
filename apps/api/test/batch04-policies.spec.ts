import 'reflect-metadata';
import { EmployeePreviewStaleError } from '../src/common/errors';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';
import { CryptographyService } from '../src/infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../src/infrastructure/security/security-config.service';
import { EmployeePreviewTokenService } from '../src/modules/employees/employee-preview-token.service';
import { SynchronizationController } from '../src/modules/synchronization/synchronization.controller';

function makeActor(
  accountId: string,
  role: AuthenticatedActor['role'],
  sessionScope: AuthenticatedActor['sessionScope'] = 'EMPLOYEE',
): AuthenticatedActor {
  return {
    accountId,
    identityId: accountId,
    role,
    status: 'ACTIVE',
    sessionId: '0195f000-0000-7000-8000-000000000099',
    sessionScope,
    reauthenticatedAt: null,
  };
}

describe('BATCH-04 EmployeePreviewTokenService and SynchronizationController scoping', () => {
  const crypto = new CryptographyService();
  const security = new SecurityConfigService(crypto);
  const tokenService = new EmployeePreviewTokenService(crypto, security);

  it('signs and verifies ROLE_CHANGE and EMPLOYEE_DELETE preview tokens and rejects tampered or mismatched contexts', () => {
    const stateDigest = tokenService.computeStateDigest({
      unfinishedAssignedCount: 0,
      unfinishedAssignerCount: 2,
    });

    const roleToken = tokenService.signToken({
      op: 'ROLE_CHANGE',
      actorIdentityId: 'admin-1',
      employeeId: 'hod-1',
      employeeVersion: 3,
      targetRole: 'MEMBER',
      stateDigest,
    });

    expect(() =>
      tokenService.verifyToken({
        token: roleToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'admin-1',
        employeeId: 'hod-1',
        expectedVersion: 3,
        targetRole: 'MEMBER',
        expectedStateDigest: stateDigest,
      }),
    ).not.toThrow();

    // Wrong version
    expect(() =>
      tokenService.verifyToken({
        token: roleToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'admin-1',
        employeeId: 'hod-1',
        expectedVersion: 4,
        targetRole: 'MEMBER',
        expectedStateDigest: stateDigest,
      }),
    ).toThrow(EmployeePreviewStaleError);

    // Wrong actor
    expect(() =>
      tokenService.verifyToken({
        token: roleToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'head-1',
        employeeId: 'hod-1',
        expectedVersion: 3,
        targetRole: 'MEMBER',
        expectedStateDigest: stateDigest,
      }),
    ).toThrow(EmployeePreviewStaleError);

    // Wrong targetRole
    expect(() =>
      tokenService.verifyToken({
        token: roleToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'admin-1',
        employeeId: 'hod-1',
        expectedVersion: 3,
        targetRole: 'HOD',
        expectedStateDigest: stateDigest,
      }),
    ).toThrow(EmployeePreviewStaleError);

    // Wrong stateDigest
    expect(() =>
      tokenService.verifyToken({
        token: roleToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'admin-1',
        employeeId: 'hod-1',
        expectedVersion: 3,
        targetRole: 'MEMBER',
        expectedStateDigest: 'different-digest',
      }),
    ).toThrow(EmployeePreviewStaleError);

    // Tampered signature
    const tampered = `${roleToken.slice(0, -4)}ffff`;
    expect(() =>
      tokenService.verifyToken({
        token: tampered,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'admin-1',
        employeeId: 'hod-1',
        expectedVersion: 3,
        targetRole: 'MEMBER',
        expectedStateDigest: stateDigest,
      }),
    ).toThrow(EmployeePreviewStaleError);

    // Operation mismatch (EMPLOYEE_DELETE vs ROLE_CHANGE)
    const delDigest = tokenService.computeStateDigest({
      activeTaskIds: ['t-1'],
      completedCount: 1,
    });
    const delToken = tokenService.signToken({
      op: 'EMPLOYEE_DELETE',
      actorIdentityId: 'head-1',
      employeeId: 'member-1',
      employeeVersion: 2,
      stateDigest: delDigest,
    });

    expect(() =>
      tokenService.verifyToken({
        token: delToken,
        op: 'ROLE_CHANGE',
        actorIdentityId: 'head-1',
        employeeId: 'member-1',
        expectedVersion: 2,
        expectedStateDigest: delDigest,
      }),
    ).toThrow(EmployeePreviewStaleError);

    expect(() =>
      tokenService.verifyToken({
        token: delToken,
        op: 'EMPLOYEE_DELETE',
        actorIdentityId: 'head-1',
        employeeId: 'member-1',
        expectedVersion: 2,
        expectedStateDigest: delDigest,
      }),
    ).not.toThrow();
  });

  it('scopes SynchronizationController revision domains by actor role and session scope', async () => {
    const findManyCalls: Array<{ domains: string[] }> = [];
    const fakeDb = {
      getReadClient: () => ({
        synchronizationRevision: {
          findMany: async (args: { where: { domain: { in: string[] } } }) => {
            findManyCalls.push({ domains: args.where.domain.in });
            return args.where.domain.in.map((domain, idx) => ({
              domain,
              revision: BigInt(idx + 1),
            }));
          },
        },
      }),
    };

    const controller = new SynchronizationController(fakeDb as never);

    const adminResult = await controller.getRevisions(
      makeActor('admin-1', 'ADMIN'),
    );
    expect(Object.keys(adminResult.revisions).sort()).toEqual([
      'AUTHORIZATION',
      'COMPLETIONS',
      'EMPLOYEES',
      'NOTIFICATIONS',
      'PRIVATE_QUERIES',
      'PROFILE',
      'REGISTRATIONS',
      'TASKS',
      'WORKLOAD',
    ]);

    const headResult = await controller.getRevisions(
      makeActor('head-1', 'HEAD'),
    );
    expect(headResult.revisions.EMPLOYEES).toBeDefined();
    expect(headResult.revisions.REGISTRATIONS).toBeDefined();

    const hodResult = await controller.getRevisions(makeActor('hod-1', 'HOD'));
    expect(hodResult.revisions.EMPLOYEES).toBeUndefined();
    expect(hodResult.revisions.REGISTRATIONS).toBeUndefined();
    expect(hodResult.revisions.TASKS).toBeDefined();
    expect(hodResult.revisions.NOTIFICATIONS).toBeDefined();

    const memberResult = await controller.getRevisions(
      makeActor('member-1', 'MEMBER'),
    );
    expect(memberResult.revisions.EMPLOYEES).toBeUndefined();
    expect(memberResult.revisions.REGISTRATIONS).toBeUndefined();

    const applicantResult = await controller.getRevisions(
      makeActor('app-1', null, 'RESTRICTED_APPLICANT'),
    );
    expect(Object.keys(applicantResult.revisions).sort()).toEqual([
      'AUTHORIZATION',
      'REGISTRATIONS',
    ]);
    expect(findManyCalls).toHaveLength(5);
  });
});
