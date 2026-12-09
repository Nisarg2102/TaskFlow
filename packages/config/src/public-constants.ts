/**
 * Non-sensitive public and shared system constants derived from
 * API-DES-001 v1.1, SEC-DES-001, TECH-REC-001 v1.1, and PRJ-STR-001 v1.1.
 */
export const API_PREFIX = '/api/v1' as const;
export const APP_DISPLAY_TIMEZONE = 'Asia/Kolkata' as const;

export const FIELD_LIMITS = {
  fullNameMin: 1,
  fullNameMax: 100,
  emailMax: 254,
  passwordMin: 15,
  passwordMax: 128,
  otpLength: 6,
  taskTitleMin: 1,
  taskTitleMax: 200,
  entityNameMin: 1,
  entityNameMax: 150,
  taskDescriptionMin: 1,
  taskDescriptionMax: 5000,
  completionRemarksMin: 1,
  completionRemarksMax: 5000,
  rejectionInstructionsMin: 1,
  rejectionInstructionsMax: 5000,
  registrationRejectionReasonMax: 2000,
  queryMessageMin: 1,
  queryMessageMax: 5000,
  replyMessageMin: 1,
  replyMessageMax: 5000,
  searchMin: 1,
  searchMax: 200,
  notificationTitleMax: 200,
  notificationSummaryMax: 500,
} as const;

export const PAGINATION_LIMITS = {
  tasks: { default: 25, max: 100 },
  employees: { default: 25, max: 100 },
  registrations: { default: 25, max: 100 },
  notifications: { default: 25, max: 100 },
  privateQueries: { default: 20, max: 50 },
  completions: { default: 20, max: 50 },
  queryReplies: { default: 50, max: 100 },
  assignmentCandidates: { default: 25, max: 50 },
  recentTasks: { default: 5, max: 5 },
  recentNotifications: { default: 5, max: 5 },
} as const;

export const REQUEST_BODY_LIMITS = {
  standardJsonBytes: 64 * 1024,
  employeeDeletionJsonBytes: 2 * 1024 * 1024,
} as const;

export const SECURITY_LIFETIMES = {
  otpValiditySeconds: 5 * 60,
  otpResendCooldownSeconds: 60,
  otpMaxFailedAttempts: 5,
  verificationProofValiditySeconds: 5 * 60,
  emailChangeRequestValiditySeconds: 24 * 60 * 60,
  reauthenticationValiditySeconds: 5 * 60,
  employeeIdleTimeoutSeconds: 30 * 60,
  employeeAbsoluteTimeoutSeconds: 12 * 60 * 60,
  applicantIdleTimeoutSeconds: 15 * 60,
  applicantAbsoluteTimeoutSeconds: 2 * 60 * 60,
  idempotencyRetentionSeconds: 24 * 60 * 60,
  completedCursorValiditySeconds: 15 * 60,
} as const;

export const WORKER_DEFAULTS = {
  pollIntervalMs: 1000,
  maxClaimBatch: 20,
  concurrencyPerReplica: 5,
  leaseDurationSeconds: 60,
  leaseRenewalIntervalSeconds: 20,
  externalTimeoutMs: 10_000,
  maxDeliveryAttempts: 5,
  retryBaseDelaysSeconds: [5, 15, 45, 120] as const,
  retryMaxJitterRatio: 0.2,
  cleanupBatchSizeMin: 1,
  cleanupBatchSizeMax: 500,
} as const;

export const POLLING_INTERVALS_MS = {
  synchronization: 5000,
  notifications: 3000,
  searchDebounce: 300,
} as const;

export const TRANSACTION_TIMEOUTS_MS = {
  standard: 5000,
  complex: 30_000,
  lock: 2000,
  maxRetryAttempts: 3,
} as const;
