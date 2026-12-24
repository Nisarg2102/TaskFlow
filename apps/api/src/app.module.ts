import { RemindersModule } from './modules/reminders/reminders.module';
import { ChatModule } from './modules/chat/chat.module';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationGuard } from './common/guards/authentication.guard';
import { CsrfGuard } from './common/guards/csrf.guard';
import { ReauthenticationGuard } from './common/guards/reauthentication.guard';
import { RoleGuard } from './common/guards/role.guard';
import { SessionScopeGuard } from './common/guards/session-scope.guard';
import { CryptographyModule } from './infrastructure/cryptography/cryptography.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { EmailOutboxModule } from './infrastructure/email-outbox/email-outbox.module';
import { IdempotencyModule } from './infrastructure/idempotency/idempotency.module';
import { LoggerModule } from './infrastructure/logging/logger.module';
import { NotificationsModule } from './infrastructure/notifications/notifications.module';
import { RateLimitingModule } from './infrastructure/rate-limiting/rate-limiting.module';
import { RecoveryJournalModule } from './infrastructure/recovery-journal/recovery-journal.module';
import { SecurityModule } from './infrastructure/security/security.module';
import { SynchronizationInfraModule } from './infrastructure/synchronization/synchronization.module';
import { TransactionModule } from './infrastructure/transactions/transaction.module';
import { AuthModule } from './modules/auth/auth.module';
import { SessionResolverMiddleware } from './modules/auth/session-resolver.middleware';
import { CompletionsModule } from './modules/completions/completions.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { HealthModule } from './modules/health/health.module';
import { NotificationCenterModule } from './modules/notifications/notifications.module';
import { OperationsModule } from './modules/operations/operations.module';
import { OtpModule } from './modules/otp/otp.module';
import { ProfileModule } from './modules/profile/profile.module';
import { QueriesModule } from './modules/queries/queries.module';
import { RecoveryModule } from './modules/recovery/recovery.module';
import { RegistrationModule } from './modules/registration/registration.module';
import { SynchronizationFeatureModule } from './modules/synchronization/synchronization.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { WorkloadModule } from './modules/workload/workload.module';
import { WorkflowsModule } from './workflows/workflows.module';

@Module({
  imports: [
    LoggerModule,
    SecurityModule,
    DatabaseModule,
    TransactionModule,
    CryptographyModule,
    IdempotencyModule,
    RateLimitingModule,
    NotificationsModule,
    EmailOutboxModule,
    SynchronizationInfraModule,
    RecoveryJournalModule,
    AuthModule,
    ChatModule,
    RemindersModule,
    OtpModule,
    WorkflowsModule,
    RegistrationModule,
    RecoveryModule,
    ProfileModule,
    EmployeesModule,
    TasksModule,
    CompletionsModule,
    QueriesModule,
    DashboardModule,
    WorkloadModule,
    NotificationCenterModule,
    SynchronizationFeatureModule,
    OperationsModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: SessionScopeGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
    { provide: APP_GUARD, useClass: ReauthenticationGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SessionResolverMiddleware).forRoutes('*');
  }
}
