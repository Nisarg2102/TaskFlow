-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "app";

-- CreateEnum
CREATE TYPE "app"."employee_role" AS ENUM ('ADMIN', 'HEAD', 'HOD', 'MEMBER');

-- CreateEnum
CREATE TYPE "app"."account_status" AS ENUM ('PENDING', 'REJECTED', 'ACTIVE');

-- CreateEnum
CREATE TYPE "app"."registration_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "app"."task_status" AS ENUM ('ASSIGNED', 'IN_PROGRESS', 'UNDER_REVIEW', 'REOPENED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "app"."task_priority" AS ENUM ('NORMAL', 'URGENT');

-- CreateEnum
CREATE TYPE "app"."completion_submission_status" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "app"."query_status" AS ENUM ('OPEN', 'RESOLVED');

-- CreateEnum
CREATE TYPE "app"."assignment_creation_source" AS ENUM ('INITIAL_ASSIGNMENT', 'ORDINARY_REASSIGNMENT', 'EMPLOYEE_DELETION_TRANSFER', 'UNASSIGNED_RECOVERY', 'ASSIGNER_TRANSFER');

-- CreateEnum
CREATE TYPE "app"."assignment_closure_source" AS ENUM ('ORDINARY_REASSIGNMENT', 'EMPLOYEE_DELETION_TRANSFER', 'EMPLOYEE_DELETION_UNASSIGNMENT', 'ASSIGNER_TRANSFER', 'COMPLETED_ASSIGNEE_DELETION');

-- CreateEnum
CREATE TYPE "app"."reassignment_source" AS ENUM ('ORDINARY_REASSIGNMENT', 'EMPLOYEE_DELETION_TRANSFER');

-- CreateEnum
CREATE TYPE "app"."session_scope" AS ENUM ('RESTRICTED_APPLICANT', 'EMPLOYEE');

-- CreateEnum
CREATE TYPE "app"."authentication_method" AS ENUM ('LOCAL', 'GOOGLE');

-- CreateEnum
CREATE TYPE "app"."otp_purpose" AS ENUM ('REGISTRATION', 'PASSWORD_RECOVERY', 'EMAIL_CHANGE');

-- CreateEnum
CREATE TYPE "app"."otp_status" AS ENUM ('ACTIVE', 'CONSUMED', 'INVALIDATED', 'SUPERSEDED', 'ATTEMPTS_EXHAUSTED');

-- CreateEnum
CREATE TYPE "app"."email_change_status" AS ENUM ('PENDING', 'COMPLETED', 'SUPERSEDED', 'INVALIDATED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "app"."notification_category" AS ENUM ('TASK_MANAGEMENT', 'COMPLETION_VERIFICATION', 'PRIVATE_QUERIES', 'REGISTRATION', 'EMPLOYEE_MANAGEMENT', 'ACCOUNT_SECURITY');

-- CreateEnum
CREATE TYPE "app"."notification_destination_type" AS ENUM ('NONE', 'TASK', 'COMPLETION', 'QUERY', 'REGISTRATION', 'EMPLOYEE_PROFILE', 'EMAIL_CHANGE', 'ACCOUNT_SECURITY', 'TASK_COLLECTION');

-- CreateEnum
CREATE TYPE "app"."notification_event_type" AS ENUM ('TASK_ASSIGNED', 'TASK_MODIFIED', 'TASK_REASSIGNED_FROM', 'TASK_REASSIGNED_TO', 'TASK_DELETED', 'TASK_RECOVERED', 'ASSIGNER_RESPONSIBILITIES_TRANSFERRED', 'COMPLETION_SUBMITTED', 'COMPLETION_ACCEPTED', 'COMPLETION_REJECTED', 'COMPLETION_RESUBMITTED', 'PRIVATE_QUERY_CREATED', 'PRIVATE_QUERY_ASSIGNER_REPLY', 'PRIVATE_QUERY_EMPLOYEE_REPLY', 'PRIVATE_QUERY_RESOLVED', 'PRIVATE_QUERY_REOPENED', 'REGISTRATION_SUBMITTED', 'REGISTRATION_REAPPLIED', 'REGISTRATION_APPROVED', 'REGISTRATION_REJECTED', 'REGISTRATION_OTP', 'EMPLOYEE_ROLE_MODIFIED', 'EMPLOYEE_NAME_MODIFIED', 'MANAGER_EMAIL_CHANGE_INITIATED', 'EMAIL_CHANGE_COMMITTED', 'EMPLOYEE_DELETION_TASK_TRANSFER', 'EMPLOYEE_DELETION_TASK_UNASSIGNMENT', 'PASSWORD_CHANGED', 'PASSWORD_RECOVERED', 'PASSWORD_RECOVERY_OTP', 'SELF_EMAIL_CHANGE_OTP', 'PREVIOUS_EMAIL_SECURITY_ALERT', 'NEW_EMAIL_SECURITY_ALERT');

-- CreateEnum
CREATE TYPE "app"."email_outbox_status" AS ENUM ('PENDING', 'PROCESSING', 'RETRY_SCHEDULED', 'ACCEPTED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "app"."email_delivery_attempt_outcome" AS ENUM ('STARTED', 'ACCEPTED', 'FAILED', 'CANCELLED', 'OUTCOME_UNKNOWN');

-- CreateEnum
CREATE TYPE "app"."synchronization_domain" AS ENUM ('TASKS', 'WORKLOAD', 'COMPLETIONS', 'EMPLOYEES', 'REGISTRATIONS', 'PRIVATE_QUERIES', 'AUTHORIZATION', 'PROFILE', 'NOTIFICATIONS');

-- CreateEnum
CREATE TYPE "app"."idempotency_scope_type" AS ENUM ('ACCOUNT', 'REGISTRATION', 'RECOVERY');

-- CreateEnum
CREATE TYPE "app"."rate_limit_scope_type" AS ENUM ('IP', 'ACCOUNT', 'EMAIL', 'SECURE_OPERATION', 'GLOBAL');

-- CreateEnum
CREATE TYPE "app"."deletion_type" AS ENUM ('EMPLOYEE', 'TASK');

-- CreateEnum
CREATE TYPE "app"."deletion_reconciliation_status" AS ENUM ('PENDING', 'PERSISTED', 'FAILED');

-- CreateTable
CREATE TABLE "app"."account_identities" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),
    "historical_name" VARCHAR(100),
    "historical_role" "app"."employee_role",
    "historical_captured_at" TIMESTAMPTZ(3),

    CONSTRAINT "account_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."accounts" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "email" TEXT NOT NULL,
    "normalized_email" TEXT NOT NULL,
    "role" "app"."employee_role",
    "status" "app"."account_status" NOT NULL DEFAULT 'PENDING',
    "email_verified_at" TIMESTAMPTZ(3),
    "is_system_account" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activated_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."password_credentials" (
    "account_id" UUID NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "password_changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_credentials_pkey" PRIMARY KEY ("account_id")
);

-- CreateTable
CREATE TABLE "app"."google_identities" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "account_id" UUID NOT NULL,
    "provider_issuer" TEXT NOT NULL,
    "provider_subject" TEXT NOT NULL,
    "linked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "google_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."sessions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "token_hash" TEXT NOT NULL,
    "account_id" UUID NOT NULL,
    "scope" "app"."session_scope" NOT NULL,
    "authentication_method" "app"."authentication_method" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "reauthenticated_at" TIMESTAMPTZ(3),

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."otp_challenges" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "account_identity_id" UUID,
    "email_change_request_id" UUID,
    "operation_scope_hash" TEXT NOT NULL,
    "purpose" "app"."otp_purpose" NOT NULL,
    "destination_email" TEXT NOT NULL,
    "otp_digest" TEXT NOT NULL,
    "status" "app"."otp_status" NOT NULL DEFAULT 'ACTIVE',
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "invalidated_at" TIMESTAMPTZ(3),
    "proof_expires_at" TIMESTAMPTZ(3),
    "proof_consumed_at" TIMESTAMPTZ(3),

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."email_change_requests" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "initiated_by_id" UUID NOT NULL,
    "target_identity_id" UUID NOT NULL,
    "previous_email" TEXT NOT NULL,
    "proposed_email" TEXT NOT NULL,
    "normalized_proposed_email" TEXT NOT NULL,
    "status" "app"."email_change_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "reauthenticated_at" TIMESTAMPTZ(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(3),
    "invalidated_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "email_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."registration_requests" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "request_id" TEXT NOT NULL,
    "applicant_identity_id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "email" TEXT NOT NULL,
    "requested_role" "app"."employee_role" NOT NULL,
    "status" "app"."registration_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" UUID,
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "registration_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."tasks" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "task_id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "entity_name" VARCHAR(150) NOT NULL,
    "task_date" DATE NOT NULL,
    "description" TEXT NOT NULL,
    "original_creator_id" UUID NOT NULL,
    "current_assigner_id" UUID NOT NULL,
    "current_assignee_id" UUID,
    "priority" "app"."task_priority" NOT NULL DEFAULT 'NORMAL',
    "status" "app"."task_status" NOT NULL DEFAULT 'ASSIGNED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assigner_responsibility_since" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_modified_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "query_counter" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "creator_name_snapshot" VARCHAR(100) NOT NULL,
    "creator_role_snapshot" "app"."employee_role" NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."assignment_relationships" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "task_id" UUID NOT NULL,
    "assigner_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),
    "creation_source" "app"."assignment_creation_source" NOT NULL,
    "closure_source" "app"."assignment_closure_source",
    "assigner_name_snapshot" VARCHAR(100) NOT NULL,
    "assigner_role_snapshot" "app"."employee_role" NOT NULL,
    "employee_name_snapshot" VARCHAR(100) NOT NULL,
    "employee_role_snapshot" "app"."employee_role" NOT NULL,

    CONSTRAINT "assignment_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."task_reassignment_history" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "task_id" UUID NOT NULL,
    "previous_employee_id" UUID NOT NULL,
    "replacement_employee_id" UUID NOT NULL,
    "performed_by_id" UUID NOT NULL,
    "previous_status" "app"."task_status" NOT NULL,
    "source" "app"."reassignment_source" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_reassignment_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."completion_submissions" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "task_id" UUID NOT NULL,
    "assignment_relationship_id" UUID NOT NULL,
    "submitted_by_id" UUID NOT NULL,
    "remarks" TEXT NOT NULL,
    "status" "app"."completion_submission_status" NOT NULL DEFAULT 'PENDING',
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "rejection_instructions" TEXT,
    "superseded_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "completed_employee_name" VARCHAR(100),
    "completed_employee_role" "app"."employee_role",
    "employee_snapshot_at" TIMESTAMPTZ(3),
    "employee_snapshot_source" TEXT,
    "assigner_name_snapshot" VARCHAR(100),
    "assigner_role_snapshot" "app"."employee_role",
    "reviewer_name_snapshot" VARCHAR(100),
    "reviewer_role_snapshot" "app"."employee_role",

    CONSTRAINT "completion_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."task_queries" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "task_id" UUID NOT NULL,
    "assignment_relationship_id" UUID NOT NULL,
    "query_number" INTEGER NOT NULL,
    "created_by_id" UUID NOT NULL,
    "message" TEXT NOT NULL,
    "status" "app"."query_status" NOT NULL DEFAULT 'OPEN',
    "last_message_author_id" UUID NOT NULL,
    "last_message_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_resolved_by_id" UUID,
    "last_resolved_at" TIMESTAMPTZ(3),
    "last_reopened_by_id" UUID,
    "last_reopened_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 1,
    "author_name_snapshot" VARCHAR(100) NOT NULL,
    "author_role_snapshot" "app"."employee_role" NOT NULL,

    CONSTRAINT "task_queries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."query_replies" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "query_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "reply_number" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "author_name_snapshot" VARCHAR(100) NOT NULL,
    "author_role_snapshot" "app"."employee_role" NOT NULL,

    CONSTRAINT "query_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."notifications" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "recipient_account_id" UUID NOT NULL,
    "business_event_id" UUID NOT NULL,
    "event_type" "app"."notification_event_type" NOT NULL,
    "category" "app"."notification_category" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "destination_type" "app"."notification_destination_type" NOT NULL,
    "destination_task_id" UUID,
    "destination_submission_id" UUID,
    "destination_query_id" UUID,
    "destination_registration_id" UUID,
    "destination_identity_id" UUID,
    "destination_email_change_id" UUID,
    "affected_count" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMPTZ(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."notification_effect_tasks" (
    "notification_id" UUID NOT NULL,
    "task_id" UUID NOT NULL,

    CONSTRAINT "notification_effect_tasks_pkey" PRIMARY KEY ("notification_id","task_id")
);

-- CreateTable
CREATE TABLE "app"."notification_event_receipts" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "business_event_id" UUID NOT NULL,
    "recipient_identity_id" UUID NOT NULL,
    "event_type" "app"."notification_event_type" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_event_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."email_outbox" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "business_event_id" UUID NOT NULL,
    "recipient_identity_id" UUID,
    "otp_challenge_id" UUID,
    "event_type" "app"."notification_event_type" NOT NULL,
    "destination_email" TEXT NOT NULL,
    "destination_fingerprint" TEXT NOT NULL,
    "payload" JSONB,
    "protected_payload" BYTEA,
    "status" "app"."email_outbox_status" NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP,
    "lease_owner" TEXT,
    "lease_expires_at" TIMESTAMPTZ(3),
    "lease_token" UUID,
    "provider_message_id" TEXT,
    "last_error_code" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMPTZ(3),
    "terminal_at" TIMESTAMPTZ(3),

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."email_delivery_attempts" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "outbox_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "worker_id" TEXT NOT NULL,
    "lease_token" UUID NOT NULL,
    "status" "app"."email_delivery_attempt_outcome" NOT NULL DEFAULT 'STARTED',
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),
    "provider_message_id" TEXT,
    "provider_status_code" INTEGER,
    "error_code" TEXT,
    "duration_ms" INTEGER,

    CONSTRAINT "email_delivery_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."synchronization_revisions" (
    "account_id" UUID NOT NULL,
    "domain" "app"."synchronization_domain" NOT NULL,
    "revision" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "synchronization_revisions_pkey" PRIMARY KEY ("account_id","domain")
);

-- CreateTable
CREATE TABLE "app"."idempotency_records" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "actor_identity_id" UUID,
    "scope_type" "app"."idempotency_scope_type" NOT NULL,
    "scope_fingerprint" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "idempotency_key" UUID NOT NULL,
    "request_fingerprint" TEXT NOT NULL,
    "business_event_id" UUID,
    "result_reference" UUID,
    "result_type" TEXT,
    "response_status" INTEGER NOT NULL,
    "safe_result" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."rate_limit_counters" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "scope_type" "app"."rate_limit_scope_type" NOT NULL,
    "scope_fingerprint" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "window_started_at" TIMESTAMPTZ(3) NOT NULL,
    "window_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "request_count" INTEGER NOT NULL DEFAULT 0,
    "blocked_until" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rate_limit_counters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."employee_deletion_records" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "deleted_identity_id" UUID NOT NULL,
    "employee_name" VARCHAR(100) NOT NULL,
    "employee_role" "app"."employee_role" NOT NULL,
    "deleted_by_id" UUID NOT NULL,
    "transferred_task_count" INTEGER NOT NULL DEFAULT 0,
    "unassigned_task_count" INTEGER NOT NULL DEFAULT 0,
    "assigner_transfer_count" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employee_deletion_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."task_deletion_records" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "deleted_task_uuid" UUID NOT NULL,
    "deleted_task_id" TEXT NOT NULL,
    "task_title" VARCHAR(200) NOT NULL,
    "current_assigner_id" UUID NOT NULL,
    "current_assignee_id" UUID,
    "task_status" "app"."task_status" NOT NULL,
    "deleted_by_id" UUID NOT NULL,
    "deleted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_deletion_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app"."deletion_reconciliation_records" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "business_event_id" UUID NOT NULL,
    "deletion_type" "app"."deletion_type" NOT NULL,
    "employee_deletion_id" UUID,
    "task_deletion_id" UUID,
    "status" "app"."deletion_reconciliation_status" NOT NULL DEFAULT 'PENDING',
    "external_reference" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "externally_persisted_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error_code" TEXT,

    CONSTRAINT "deletion_reconciliation_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_accounts_normalized_email" ON "app"."accounts"("normalized_email");

-- CreateIndex
CREATE UNIQUE INDEX "uq_google_identities_account_id" ON "app"."google_identities"("account_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_google_identities_issuer_subject" ON "app"."google_identities"("provider_issuer", "provider_subject");

-- CreateIndex
CREATE UNIQUE INDEX "uq_sessions_token_hash" ON "app"."sessions"("token_hash");

-- CreateIndex
CREATE INDEX "idx_sessions_account_active" ON "app"."sessions"("account_id", "revoked_at", "expires_at");

-- CreateIndex
CREATE INDEX "idx_otp_challenges_identity_purpose" ON "app"."otp_challenges"("account_identity_id", "purpose", "created_at");

-- CreateIndex
CREATE INDEX "idx_email_change_requests_target_status" ON "app"."email_change_requests"("target_identity_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_registration_requests_request_id" ON "app"."registration_requests"("request_id");

-- CreateIndex
CREATE INDEX "idx_registration_requests_status_created" ON "app"."registration_requests"("status", "created_at", "id");

-- CreateIndex
CREATE INDEX "idx_registration_requests_applicant_created" ON "app"."registration_requests"("applicant_identity_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tasks_task_id" ON "app"."tasks"("task_id");

-- CreateIndex
CREATE INDEX "idx_tasks_assignee_status_created" ON "app"."tasks"("current_assignee_id", "status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "idx_tasks_assigner_status_created" ON "app"."tasks"("current_assigner_id", "status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "idx_assignment_relationships_assigner_id" ON "app"."assignment_relationships"("assigner_id", "id");

-- CreateIndex
CREATE INDEX "idx_assignment_relationships_task_closed" ON "app"."assignment_relationships"("task_id", "closed_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_assignment_relationships_composite" ON "app"."assignment_relationships"("id", "task_id", "employee_id");

-- CreateIndex
CREATE INDEX "idx_task_reassignment_history_task_created" ON "app"."task_reassignment_history"("task_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_completion_submissions_task_submitted" ON "app"."completion_submissions"("task_id", "submitted_at" DESC);

-- CreateIndex
CREATE INDEX "idx_task_queries_relationship_created" ON "app"."task_queries"("assignment_relationship_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_task_queries_task_number" ON "app"."task_queries"("task_id", "query_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_query_replies_query_number" ON "app"."query_replies"("query_id", "reply_number");

-- CreateIndex
CREATE INDEX "idx_notifications_recipient_created" ON "app"."notifications"("recipient_account_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_notification_receipts_event_recipient_type" ON "app"."notification_event_receipts"("business_event_id", "recipient_identity_id", "event_type");

-- CreateIndex
CREATE UNIQUE INDEX "uq_email_outbox_event_type_dest" ON "app"."email_outbox"("business_event_id", "event_type", "destination_fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "uq_email_delivery_attempts_outbox_attempt" ON "app"."email_delivery_attempts"("outbox_id", "attempt_number");

-- CreateIndex
CREATE INDEX "idx_idempotency_records_expires_at" ON "app"."idempotency_records"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_idempotency_scope_op_key" ON "app"."idempotency_records"("scope_type", "scope_fingerprint", "operation", "idempotency_key");

-- CreateIndex
CREATE INDEX "idx_rate_limit_counters_expiry" ON "app"."rate_limit_counters"("window_expires_at", "blocked_until");

-- CreateIndex
CREATE UNIQUE INDEX "uq_rate_limit_scope_op_window" ON "app"."rate_limit_counters"("scope_type", "scope_fingerprint", "operation", "window_started_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_employee_deletion_records_identity" ON "app"."employee_deletion_records"("deleted_identity_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_task_deletion_records_task_uuid" ON "app"."task_deletion_records"("deleted_task_uuid");

-- CreateIndex
CREATE UNIQUE INDEX "uq_task_deletion_records_task_id" ON "app"."task_deletion_records"("deleted_task_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_deletion_reconciliation_event" ON "app"."deletion_reconciliation_records"("business_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_deletion_reconciliation_employee" ON "app"."deletion_reconciliation_records"("employee_deletion_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_deletion_reconciliation_task" ON "app"."deletion_reconciliation_records"("task_deletion_id");

-- AddForeignKey
ALTER TABLE "app"."accounts" ADD CONSTRAINT "accounts_id_fkey" FOREIGN KEY ("id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."password_credentials" ADD CONSTRAINT "password_credentials_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "app"."accounts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."google_identities" ADD CONSTRAINT "google_identities_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "app"."accounts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."sessions" ADD CONSTRAINT "sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "app"."accounts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."otp_challenges" ADD CONSTRAINT "otp_challenges_account_identity_id_fkey" FOREIGN KEY ("account_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."otp_challenges" ADD CONSTRAINT "otp_challenges_email_change_request_id_fkey" FOREIGN KEY ("email_change_request_id") REFERENCES "app"."email_change_requests"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."email_change_requests" ADD CONSTRAINT "email_change_requests_initiated_by_id_fkey" FOREIGN KEY ("initiated_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."email_change_requests" ADD CONSTRAINT "email_change_requests_target_identity_id_fkey" FOREIGN KEY ("target_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."registration_requests" ADD CONSTRAINT "registration_requests_applicant_identity_id_fkey" FOREIGN KEY ("applicant_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."registration_requests" ADD CONSTRAINT "registration_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."tasks" ADD CONSTRAINT "tasks_original_creator_id_fkey" FOREIGN KEY ("original_creator_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."tasks" ADD CONSTRAINT "tasks_current_assigner_id_fkey" FOREIGN KEY ("current_assigner_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."tasks" ADD CONSTRAINT "tasks_current_assignee_id_fkey" FOREIGN KEY ("current_assignee_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."assignment_relationships" ADD CONSTRAINT "assignment_relationships_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "app"."tasks"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."assignment_relationships" ADD CONSTRAINT "assignment_relationships_assigner_id_fkey" FOREIGN KEY ("assigner_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."assignment_relationships" ADD CONSTRAINT "assignment_relationships_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_reassignment_history" ADD CONSTRAINT "task_reassignment_history_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "app"."tasks"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_reassignment_history" ADD CONSTRAINT "task_reassignment_history_previous_employee_id_fkey" FOREIGN KEY ("previous_employee_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_reassignment_history" ADD CONSTRAINT "task_reassignment_history_replacement_employee_id_fkey" FOREIGN KEY ("replacement_employee_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_reassignment_history" ADD CONSTRAINT "task_reassignment_history_performed_by_id_fkey" FOREIGN KEY ("performed_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."completion_submissions" ADD CONSTRAINT "completion_submissions_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "app"."tasks"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."completion_submissions" ADD CONSTRAINT "fk_completion_submissions_relationship_composite" FOREIGN KEY ("assignment_relationship_id", "task_id", "submitted_by_id") REFERENCES "app"."assignment_relationships"("id", "task_id", "employee_id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."completion_submissions" ADD CONSTRAINT "completion_submissions_submitted_by_id_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."completion_submissions" ADD CONSTRAINT "completion_submissions_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "task_queries_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "app"."tasks"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "fk_task_queries_relationship_composite" FOREIGN KEY ("assignment_relationship_id", "task_id", "created_by_id") REFERENCES "app"."assignment_relationships"("id", "task_id", "employee_id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "task_queries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "task_queries_last_message_author_id_fkey" FOREIGN KEY ("last_message_author_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "task_queries_last_resolved_by_id_fkey" FOREIGN KEY ("last_resolved_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_queries" ADD CONSTRAINT "task_queries_last_reopened_by_id_fkey" FOREIGN KEY ("last_reopened_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."query_replies" ADD CONSTRAINT "query_replies_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "app"."task_queries"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."query_replies" ADD CONSTRAINT "query_replies_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_recipient_account_id_fkey" FOREIGN KEY ("recipient_account_id") REFERENCES "app"."accounts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_task_id_fkey" FOREIGN KEY ("destination_task_id") REFERENCES "app"."tasks"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_submission_id_fkey" FOREIGN KEY ("destination_submission_id") REFERENCES "app"."completion_submissions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_query_id_fkey" FOREIGN KEY ("destination_query_id") REFERENCES "app"."task_queries"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_registration_id_fkey" FOREIGN KEY ("destination_registration_id") REFERENCES "app"."registration_requests"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_identity_id_fkey" FOREIGN KEY ("destination_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notifications" ADD CONSTRAINT "notifications_destination_email_change_id_fkey" FOREIGN KEY ("destination_email_change_id") REFERENCES "app"."email_change_requests"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notification_effect_tasks" ADD CONSTRAINT "notification_effect_tasks_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "app"."notifications"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notification_effect_tasks" ADD CONSTRAINT "notification_effect_tasks_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "app"."tasks"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."notification_event_receipts" ADD CONSTRAINT "notification_event_receipts_recipient_identity_id_fkey" FOREIGN KEY ("recipient_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."email_outbox" ADD CONSTRAINT "email_outbox_recipient_identity_id_fkey" FOREIGN KEY ("recipient_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."email_outbox" ADD CONSTRAINT "email_outbox_otp_challenge_id_fkey" FOREIGN KEY ("otp_challenge_id") REFERENCES "app"."otp_challenges"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."email_delivery_attempts" ADD CONSTRAINT "email_delivery_attempts_outbox_id_fkey" FOREIGN KEY ("outbox_id") REFERENCES "app"."email_outbox"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."synchronization_revisions" ADD CONSTRAINT "synchronization_revisions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "app"."accounts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."idempotency_records" ADD CONSTRAINT "idempotency_records_actor_identity_id_fkey" FOREIGN KEY ("actor_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."employee_deletion_records" ADD CONSTRAINT "employee_deletion_records_deleted_identity_id_fkey" FOREIGN KEY ("deleted_identity_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."employee_deletion_records" ADD CONSTRAINT "employee_deletion_records_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_deletion_records" ADD CONSTRAINT "task_deletion_records_current_assigner_id_fkey" FOREIGN KEY ("current_assigner_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_deletion_records" ADD CONSTRAINT "task_deletion_records_current_assignee_id_fkey" FOREIGN KEY ("current_assignee_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."task_deletion_records" ADD CONSTRAINT "task_deletion_records_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "app"."account_identities"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."deletion_reconciliation_records" ADD CONSTRAINT "deletion_reconciliation_records_employee_deletion_id_fkey" FOREIGN KEY ("employee_deletion_id") REFERENCES "app"."employee_deletion_records"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "app"."deletion_reconciliation_records" ADD CONSTRAINT "deletion_reconciliation_records_task_deletion_id_fkey" FOREIGN KEY ("task_deletion_id") REFERENCES "app"."task_deletion_records"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

