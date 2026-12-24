import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  deleteEmployeeRequestSchema,
  deletionCandidateQuerySchema,
  employeeListQuerySchema,
  executeRoleChangeRequestSchema,
  initiateEmployeeEmailChangeRequestSchema,
  resourceIdSchema,
  roleChangePreviewQuerySchema,
  updateEmployeeNameRequestSchema,
  type DeleteEmployeeRequest,
  type DeletionCandidateQuery,
  type EmployeeListQuery,
  type ExecuteRoleChangeRequest,
  type InitiateEmployeeEmailChangeRequest,
  type RoleChangePreviewQuery,
  type UpdateEmployeeNameRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequireReauthentication } from '../../common/decorators/require-reauth.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { EmployeeDeletionCoordinator } from '../../workflows/employee-deletion.coordinator';
import { RoleChangeCoordinator } from '../../workflows/role-change.coordinator';
import { EmployeesService } from './employees.service';

@Controller('employees')
@RequiredRoles('ADMIN', 'HEAD')
export class EmployeesController {
  constructor(
    @Inject(EmployeesService)
    private readonly employeesService: EmployeesService,
    @Inject(RoleChangeCoordinator)
    private readonly roleChangeCoordinator: RoleChangeCoordinator,
    @Inject(EmployeeDeletionCoordinator)
    private readonly employeeDeletionCoordinator: EmployeeDeletionCoordinator,
  ) {}

  @Get()
  listEmployees(
    @Query(new SchemaValidationPipe(employeeListQuerySchema))
    query: EmployeeListQuery,
  ) {
    return this.employeesService.listEmployees(query);
  }

  @Get(':employeeId')
  getEmployeeDetail(@Param('employeeId') employeeId: string) {
    return this.employeesService.getEmployeeDetail(this.parseUuid(employeeId));
  }

  @Patch(':employeeId/name')
  updateEmployeeName(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Body(new SchemaValidationPipe(updateEmployeeNameRequestSchema))
    body: UpdateEmployeeNameRequest,
  ) {
    return this.employeesService.updateEmployeeName({
      actor,
      employeeId: this.parseUuid(employeeId),
      fullName: body.fullName,
      expectedVersion: body.expectedVersion,
    });
  }

  @RequireReauthentication()
  @Post(':employeeId/email-change')
  @HttpCode(201)
  initiateEmployeeEmailChange(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Body(new SchemaValidationPipe(initiateEmployeeEmailChangeRequestSchema))
    body: InitiateEmployeeEmailChangeRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.employeesService.initiateEmployeeEmailChange({
      actor,
      employeeId: this.parseUuid(employeeId),
      newEmail: body.newEmail,
      expectedVersion: body.expectedVersion,
      idempotencyKey,
    });
  }

  @Get(':employeeId/role-change-preview')
  previewRoleChange(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Query(new SchemaValidationPipe(roleChangePreviewQuerySchema))
    query: RoleChangePreviewQuery,
  ) {
    return this.roleChangeCoordinator.previewRoleChange({
      actor,
      employeeId: this.parseUuid(employeeId),
      targetRole: query.targetRole,
    });
  }

  @Post(':employeeId/role-change')
  @HttpCode(200)
  executeRoleChange(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Body(new SchemaValidationPipe(executeRoleChangeRequestSchema))
    body: ExecuteRoleChangeRequest,
  ) {
    return this.roleChangeCoordinator.executeRoleChange({
      actor,
      employeeId: this.parseUuid(employeeId),
      input: body,
    });
  }

  @Get(':employeeId/deletion-preview')
  previewDeletion(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
  ) {
    return this.employeeDeletionCoordinator.previewDeletion({
      actor,
      employeeId: this.parseUuid(employeeId),
    });
  }

  @Get(':employeeId/deletion-candidates')
  listDeletionCandidates(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Query(new SchemaValidationPipe(deletionCandidateQuerySchema))
    query: DeletionCandidateQuery,
  ) {
    return this.employeeDeletionCoordinator.listDeletionCandidates({
      actor,
      employeeId: this.parseUuid(employeeId),
      query,
    });
  }

  @Post(':employeeId/delete')
  async executeDeletion(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('employeeId') employeeId: string,
    @Body(new SchemaValidationPipe(deleteEmployeeRequestSchema))
    body: DeleteEmployeeRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true })
    res: {
      status(code: number): unknown;
      setHeader(k: string, v: string): void;
    },
  ) {
    const outcome = await this.employeeDeletionCoordinator.executeDeletion({
      actor,
      employeeId: this.parseUuid(employeeId),
      input: body,
      idempotencyKey,
    });

    res.status(outcome.httpStatus);
    if (outcome.httpStatus === 202) {
      res.setHeader(
        'Location',
        `/api/v1/operations/${outcome.result.operationId}`,
      );
    }
    return outcome.result;
  }

  private parseUuid(raw: string): string {
    const parsed = resourceIdSchema.safeParse(raw);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return parsed.data;
  }
}
