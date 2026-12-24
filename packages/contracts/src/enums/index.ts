import { z } from 'zod';

export const employeeRoleSchema = z.enum(['ADMIN', 'HEAD', 'HOD', 'MEMBER']);
export type EmployeeRole = z.infer<typeof employeeRoleSchema>;

export const requestedEmployeeRoleSchema = z.enum(['HOD', 'MEMBER']);
export type RequestedEmployeeRole = z.infer<typeof requestedEmployeeRoleSchema>;

export const accountStatusSchema = z.enum(['PENDING', 'REJECTED', 'ACTIVE']);
export type AccountStatus = z.infer<typeof accountStatusSchema>;

export const registrationStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
]);
export type RegistrationStatus = z.infer<typeof registrationStatusSchema>;

export const taskStatusSchema = z.enum([
  'ASSIGNED',
  'IN_PROGRESS',
  'UNDER_REVIEW',
  'REOPENED',
  'COMPLETED',
]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const taskPrioritySchema = z.enum(['NORMAL', 'URGENT']);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const completionStatusSchema = z.enum([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'SUPERSEDED',
]);
export type CompletionStatus = z.infer<typeof completionStatusSchema>;

export const privateQueryStatusSchema = z.enum(['OPEN', 'RESOLVED']);
export type PrivateQueryStatus = z.infer<typeof privateQueryStatusSchema>;

export const assignmentCreationSourceSchema = z.enum([
  'INITIAL_ASSIGNMENT',
  'ORDINARY_REASSIGNMENT',
  'EMPLOYEE_DELETION_TRANSFER',
  'UNASSIGNED_RECOVERY',
  'ASSIGNER_TRANSFER',
  'MEMBER_TRANSFER',
]);
export type AssignmentCreationSource = z.infer<
  typeof assignmentCreationSourceSchema
>;

export const assignmentClosureSourceSchema = z.enum([
  'ORDINARY_REASSIGNMENT',
  'EMPLOYEE_DELETION_TRANSFER',
  'EMPLOYEE_DELETION_UNASSIGNMENT',
  'ASSIGNER_TRANSFER',
  'COMPLETED_ASSIGNEE_DELETION',
  'MEMBER_TRANSFER',
]);
export type AssignmentClosureSource = z.infer<
  typeof assignmentClosureSourceSchema
>;

export const reassignmentSourceSchema = z.enum([
  'ORDINARY_REASSIGNMENT',
  'EMPLOYEE_DELETION_TRANSFER',
  'MEMBER_TRANSFER',
]);
export type ReassignmentSource = z.infer<typeof reassignmentSourceSchema>;

export const sessionScopeSchema = z.enum(['RESTRICTED_APPLICANT', 'EMPLOYEE']);
export type SessionScope = z.infer<typeof sessionScopeSchema>;

export const authenticationMethodSchema = z.enum(['LOCAL', 'GOOGLE']);
export type AuthenticationMethod = z.infer<typeof authenticationMethodSchema>;

export const otpPurposeSchema = z.enum([
  'REGISTRATION',
  'PASSWORD_RECOVERY',
  'EMAIL_CHANGE',
]);
export type OtpPurpose = z.infer<typeof otpPurposeSchema>;

export const otpStatusSchema = z.enum([
  'ACTIVE',
  'CONSUMED',
  'INVALIDATED',
  'SUPERSEDED',
  'ATTEMPTS_EXHAUSTED',
]);
export type OtpStatus = z.infer<typeof otpStatusSchema>;

export const emailChangeStatusSchema = z.enum([
  'PENDING',
  'COMPLETED',
  'SUPERSEDED',
  'INVALIDATED',
  'EXPIRED',
]);
export type EmailChangeStatus = z.infer<typeof emailChangeStatusSchema>;

export const notificationCategorySchema = z.enum([
  'TASK_MANAGEMENT',
  'COMPLETION_VERIFICATION',
  'PRIVATE_QUERIES',
  'REGISTRATION',
  'EMPLOYEE_MANAGEMENT',
  'ACCOUNT_SECURITY',
]);
export type NotificationCategory = z.infer<typeof notificationCategorySchema>;

export const notificationDestinationTypeSchema = z.enum([
  'NONE',
  'TASK',
  'COMPLETION',
  'QUERY',
  'REGISTRATION',
  'EMPLOYEE_PROFILE',
  'EMAIL_CHANGE',
  'ACCOUNT_SECURITY',
  'TASK_COLLECTION',
]);
export type NotificationDestinationType = z.infer<
  typeof notificationDestinationTypeSchema
>;

export const notificationEventTypeSchema = z.enum([
  'TASK_ASSIGNED',
  'TASK_MODIFIED',
  'TASK_REASSIGNED_FROM',
  'TASK_REASSIGNED_TO',
  'TASK_DELETED',
  'TASK_RECOVERED',
  'ASSIGNER_RESPONSIBILITIES_TRANSFERRED',
  'COMPLETION_SUBMITTED',
  'COMPLETION_ACCEPTED',
  'COMPLETION_REJECTED',
  'COMPLETION_RESUBMITTED',
  'PRIVATE_QUERY_CREATED',
  'PRIVATE_QUERY_ASSIGNER_REPLY',
  'PRIVATE_QUERY_EMPLOYEE_REPLY',
  'PRIVATE_QUERY_RESOLVED',
  'PRIVATE_QUERY_REOPENED',
  'REGISTRATION_SUBMITTED',
  'REGISTRATION_REAPPLIED',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'REGISTRATION_OTP',
  'EMPLOYEE_ROLE_MODIFIED',
  'EMPLOYEE_NAME_MODIFIED',
  'MANAGER_EMAIL_CHANGE_INITIATED',
  'EMAIL_CHANGE_COMMITTED',
  'EMPLOYEE_DELETION_TASK_TRANSFER',
  'EMPLOYEE_DELETION_TASK_UNASSIGNMENT',
  'PASSWORD_CHANGED',
  'PASSWORD_RECOVERED',
  'PASSWORD_RECOVERY_OTP',
  'SELF_EMAIL_CHANGE_OTP',
  'PREVIOUS_EMAIL_SECURITY_ALERT',
  'NEW_EMAIL_SECURITY_ALERT',
  'GOOGLE_ACCOUNT_LINKED',
  'DEADLINE_ADVANCE',
  'DEADLINE_TODAY',
  'DEADLINE_OVERDUE',
  'PERSONAL_TASK_REMINDER',
]);
export type NotificationEventType = z.infer<typeof notificationEventTypeSchema>;

export const emailOutboxStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'RETRY_SCHEDULED',
  'ACCEPTED',
  'FAILED',
  'CANCELLED',
]);
export type EmailOutboxStatus = z.infer<typeof emailOutboxStatusSchema>;

export const emailDeliveryAttemptStatusSchema = z.enum([
  'STARTED',
  'ACCEPTED',
  'FAILED',
  'CANCELLED',
  'OUTCOME_UNKNOWN',
]);
export type EmailDeliveryAttemptStatus = z.infer<
  typeof emailDeliveryAttemptStatusSchema
>;

export const synchronizationDomainSchema = z.enum([
  'TASKS',
  'WORKLOAD',
  'COMPLETIONS',
  'EMPLOYEES',
  'REGISTRATIONS',
  'PRIVATE_QUERIES',
  'AUTHORIZATION',
  'PROFILE',
  'NOTIFICATIONS',
]);
export type SynchronizationDomain = z.infer<typeof synchronizationDomainSchema>;

export const idempotencyScopeTypeSchema = z.enum([
  'ACCOUNT',
  'REGISTRATION',
  'RECOVERY',
]);
export type IdempotencyScopeType = z.infer<typeof idempotencyScopeTypeSchema>;

export const rateLimitScopeTypeSchema = z.enum([
  'IP',
  'ACCOUNT',
  'EMAIL',
  'SECURE_OPERATION',
  'GLOBAL',
]);
export type RateLimitScopeType = z.infer<typeof rateLimitScopeTypeSchema>;

export const deletionTypeSchema = z.enum(['EMPLOYEE', 'TASK']);
export type DeletionType = z.infer<typeof deletionTypeSchema>;

export const deletionReconciliationStatusSchema = z.enum([
  'PENDING',
  'PERSISTED',
  'FAILED',
]);
export type DeletionReconciliationStatus = z.infer<
  typeof deletionReconciliationStatusSchema
>;

export const recoveryOperationStateSchema = z.enum([
  'PREPARED',
  'COMMITTED',
  'ABORTED',
  'UNRESOLVED',
  'RECONCILED',
]);
export type RecoveryOperationState = z.infer<
  typeof recoveryOperationStateSchema
>;

export const employeeSnapshotSourceSchema = z.enum([
  'LIVE_AT_ACCEPTANCE',
  'DELETION_SNAPSHOT',
]);
export type EmployeeSnapshotSource = z.infer<
  typeof employeeSnapshotSourceSchema
>;
