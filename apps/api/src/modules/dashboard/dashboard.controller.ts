import { Controller, Get, Inject, Query } from '@nestjs/common';
import {
  dashboardFilterQuerySchema,
  dashboardMyWorkQuerySchema,
  dashboardRecentTasksQuerySchema,
  dashboardTrendsQuerySchema,
  type DashboardFilterQuery,
  type DashboardMyWorkQuery,
  type DashboardRecentTasksQuery,
  type DashboardTrendsQuery,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@RequiredSessionScope('EMPLOYEE')
export class DashboardController {
  constructor(
    @Inject(DashboardService)
    private readonly dashboardService: DashboardService,
  ) {}

  @Get('overview')
  getOverview(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardFilterQuerySchema))
    query: DashboardFilterQuery,
  ) {
    return this.dashboardService.getOverview(actor, query);
  }

  @Get('action-required')
  getActionRequired(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardFilterQuerySchema))
    query: DashboardFilterQuery,
  ) {
    return this.dashboardService.getActionRequired(actor, query);
  }

  @Get('distributions')
  getDistributions(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardFilterQuerySchema))
    query: DashboardFilterQuery,
  ) {
    return this.dashboardService.getDistributions(actor, query);
  }

  @Get('trends')
  getTrends(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardTrendsQuerySchema))
    query: DashboardTrendsQuery,
  ) {
    return this.dashboardService.getTrends(actor, query);
  }

  @Get('my-work')
  getMyWork(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardMyWorkQuerySchema))
    query: DashboardMyWorkQuery,
  ) {
    return this.dashboardService.getMyWork(actor, query);
  }

  @Get('task-age')
  getTaskAge(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardFilterQuerySchema))
    query: DashboardFilterQuery,
  ) {
    return this.dashboardService.getTaskAge(actor, query);
  }

  @Get('completions')
  getCompletions(@CurrentAccount() actor: AuthenticatedActor) {
    return this.dashboardService.getCompletionsDashboard(actor);
  }

  @Get('private-queries')
  getPrivateQueries(@CurrentAccount() actor: AuthenticatedActor) {
    return this.dashboardService.getPrivateQueriesDashboard(actor);
  }

  @Get('registrations')
  @RequiredRoles('ADMIN', 'HEAD')
  getRegistrations() {
    return this.dashboardService.getRegistrationsDashboard();
  }

  @Get('employees')
  @RequiredRoles('ADMIN', 'HEAD')
  getEmployees() {
    return this.dashboardService.getEmployeesDashboard();
  }

  @Get('recent-tasks')
  getRecentTasks(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardRecentTasksQuerySchema))
    query: DashboardRecentTasksQuery,
  ) {
    return this.dashboardService.getRecentTasks(actor, query);
  }

  @Get('recent-activities')
  getRecentActivities(@CurrentAccount() actor: AuthenticatedActor) {
    return this.dashboardService.getRecentActivities(actor);
  }

  @Get('entities')
  getEntities(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(dashboardFilterQuerySchema))
    query: DashboardFilterQuery,
  ) {
    return this.dashboardService.getEntitiesDistribution(actor, query);
  }
}
