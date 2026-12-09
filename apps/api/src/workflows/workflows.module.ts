import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../modules/auth/auth.module';
import { OtpModule } from '../modules/otp/otp.module';
import { EmployeePreviewTokenService } from '../modules/employees/employee-preview-token.service';
import { TasksModule } from '../modules/tasks/tasks.module';
import { EmailChangeCoordinator } from './email-change.coordinator';
import { EmployeeDeletionCoordinator } from './employee-deletion.coordinator';
import { RoleChangeCoordinator } from './role-change.coordinator';
import { TaskDeletionCoordinator } from './task-deletion.coordinator';

@Global()
@Module({
  imports: [AuthModule, OtpModule, TasksModule],
  providers: [
    EmployeePreviewTokenService,
    EmailChangeCoordinator,
    RoleChangeCoordinator,
    EmployeeDeletionCoordinator,
    TaskDeletionCoordinator,
  ],
  exports: [
    EmployeePreviewTokenService,
    EmailChangeCoordinator,
    RoleChangeCoordinator,
    EmployeeDeletionCoordinator,
    TaskDeletionCoordinator,
  ],
})
export class WorkflowsModule {}
