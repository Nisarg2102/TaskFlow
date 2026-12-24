import { Controller, Get, Inject } from '@nestjs/common';
import type {
  EmployeeRole,
  SynchronizationData,
  SynchronizationDomain,
  SynchronizationRevisionsMap,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';

const ALL_EMPLOYEE_DOMAINS: readonly SynchronizationDomain[] = [
  'TASKS',
  'WORKLOAD',
  'COMPLETIONS',
  'PRIVATE_QUERIES',
  'AUTHORIZATION',
  'PROFILE',
  'NOTIFICATIONS',
];

const MANAGER_DOMAINS: readonly SynchronizationDomain[] = [
  ...ALL_EMPLOYEE_DOMAINS,
  'EMPLOYEES',
  'REGISTRATIONS',
];

const APPLICANT_DOMAINS: readonly SynchronizationDomain[] = [
  'REGISTRATIONS',
  'AUTHORIZATION',
];

function applicableDomainsForActor(
  actor: AuthenticatedActor,
): readonly SynchronizationDomain[] {
  if (actor.sessionScope === 'RESTRICTED_APPLICANT') {
    return APPLICANT_DOMAINS;
  }
  const role: EmployeeRole | null = actor.role;
  if (role === 'ADMIN' || role === 'HEAD') {
    return MANAGER_DOMAINS;
  }
  return ALL_EMPLOYEE_DOMAINS;
}

@Controller('synchronization')
export class SynchronizationController {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  @Get()
  async getRevisions(
    @CurrentAccount() actor: AuthenticatedActor,
  ): Promise<SynchronizationData> {
    const allowedDomains = applicableDomainsForActor(actor);
    const rows = await this.database
      .getReadClient()
      .synchronizationRevision.findMany({
        where: {
          accountId: actor.accountId,
          domain: { in: [...allowedDomains] },
        },
        select: { domain: true, revision: true },
      });

    const revisions: SynchronizationRevisionsMap = {};
    for (const domain of allowedDomains) {
      revisions[domain] = '0';
    }
    for (const row of rows) {
      revisions[row.domain] = row.revision.toString();
    }

    return { revisions };
  }
}
