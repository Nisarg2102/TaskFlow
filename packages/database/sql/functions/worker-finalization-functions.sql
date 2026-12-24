-- Canonical worker attempt reservation, fenced finalization, and expired lease recovery (TECH-REC-001 v1.1 §§22, 25-29)

CREATE OR REPLACE FUNCTION app.reserve_email_delivery_attempt(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID
)
RETURNS TABLE (
  attempt_id UUID,
  outbox_id UUID,
  attempt_number INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  RETURN QUERY
  WITH reserved AS (
    UPDATE app.email_outbox AS e
    SET attempt_count = e.attempt_count + 1,
        updated_at = clock_timestamp()
    WHERE e.id = p_outbox_id
      AND e.status = 'PROCESSING'
      AND e.lease_owner = p_worker_id
      AND e.lease_token = p_lease_token
      AND e.lease_expires_at > clock_timestamp()
      AND e.attempt_count < 5
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_delivery_attempts AS a
        WHERE a.outbox_id = p_outbox_id
          AND a.lease_token = p_lease_token
          AND a.status = 'STARTED'
      )
    RETURNING e.id, e.attempt_count, e.lease_token
  )
  INSERT INTO app.email_delivery_attempts (
    id,
    outbox_id,
    attempt_number,
    worker_id,
    lease_token,
    status,
    started_at
  )
  SELECT
    uuidv7(),
    r.id,
    r.attempt_count,
    p_worker_id,
    r.lease_token,
    'STARTED',
    clock_timestamp()
  FROM reserved AS r
  RETURNING id AS attempt_id, email_delivery_attempts.outbox_id, email_delivery_attempts.attempt_number;
END;
$$;

CREATE OR REPLACE FUNCTION app.finalize_email_outbox_accepted(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_provider_message_id TEXT,
  p_provider_status_code INTEGER,
  p_duration_ms INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_outbox_updated INTEGER := 0;
  v_attempt_updated INTEGER := 0;
BEGIN
  UPDATE app.email_outbox
  SET status = 'ACCEPTED',
      provider_message_id = p_provider_message_id,
      accepted_at = v_now,
      terminal_at = v_now,
      next_attempt_at = NULL,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = NULL,
      updated_at = v_now
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now;

  GET DIAGNOSTICS v_outbox_updated = ROW_COUNT;
  IF v_outbox_updated <> 1 THEN
    RETURN FALSE;
  END IF;

  UPDATE app.email_delivery_attempts
  SET status = 'ACCEPTED',
      finished_at = v_now,
      provider_message_id = p_provider_message_id,
      provider_status_code = p_provider_status_code,
      duration_ms = p_duration_ms
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  GET DIAGNOSTICS v_attempt_updated = ROW_COUNT;
  IF v_attempt_updated <> 1 THEN
    RAISE EXCEPTION 'Missing matching STARTED attempt for outbox %', p_outbox_id
      USING ERRCODE = '23514';
  END IF;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.finalize_email_outbox_retry_or_fail(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_attempt_outcome app.email_delivery_attempt_outcome,
  p_error_code TEXT,
  p_provider_status_code INTEGER,
  p_duration_ms INTEGER,
  p_next_attempt_at TIMESTAMPTZ(3),
  p_terminal_failure BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_attempt_count INTEGER;
  v_is_terminal BOOLEAN;
  v_attempt_updated INTEGER := 0;
BEGIN
  IF p_attempt_outcome NOT IN ('FAILED', 'OUTCOME_UNKNOWN', 'CANCELLED') THEN
    RAISE EXCEPTION 'Invalid final attempt outcome: %', p_attempt_outcome
      USING ERRCODE = '22023';
  END IF;

  SELECT attempt_count INTO v_attempt_count
  FROM app.email_outbox
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_is_terminal := p_terminal_failure OR v_attempt_count >= 5;

  IF NOT v_is_terminal AND (p_next_attempt_at IS NULL OR p_next_attempt_at <= v_now) THEN
    RAISE EXCEPTION 'Retry requires future next_attempt_at'
      USING ERRCODE = '22023';
  END IF;

  UPDATE app.email_outbox
  SET status = CASE WHEN v_is_terminal THEN 'FAILED'::app.email_outbox_status ELSE 'RETRY_SCHEDULED'::app.email_outbox_status END,
      next_attempt_at = CASE WHEN v_is_terminal THEN NULL ELSE p_next_attempt_at END,
      terminal_at = CASE WHEN v_is_terminal THEN v_now ELSE NULL END,
      last_error_code = p_error_code,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = CASE WHEN v_is_terminal THEN NULL ELSE protected_payload END,
      updated_at = v_now
  WHERE id = p_outbox_id;

  UPDATE app.email_delivery_attempts
  SET status = p_attempt_outcome,
      finished_at = v_now,
      provider_status_code = p_provider_status_code,
      error_code = p_error_code,
      duration_ms = p_duration_ms
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  GET DIAGNOSTICS v_attempt_updated = ROW_COUNT;
  IF v_attempt_updated <> 1 THEN
    RAISE EXCEPTION 'Missing matching STARTED attempt for outbox %', p_outbox_id
      USING ERRCODE = '23514';
  END IF;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.cancel_email_outbox_event(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID,
  p_reason_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_updated INTEGER := 0;
BEGIN
  UPDATE app.email_outbox
  SET status = 'CANCELLED',
      terminal_at = v_now,
      next_attempt_at = NULL,
      last_error_code = p_reason_code,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      protected_payload = NULL,
      updated_at = v_now
  WHERE id = p_outbox_id
    AND status = 'PROCESSING'
    AND lease_owner = p_worker_id
    AND lease_token = p_lease_token
    AND lease_expires_at > v_now;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 1 THEN
    RETURN FALSE;
  END IF;

  UPDATE app.email_delivery_attempts
  SET status = 'CANCELLED',
      finished_at = v_now,
      error_code = p_reason_code
  WHERE outbox_id = p_outbox_id
    AND lease_token = p_lease_token
    AND worker_id = p_worker_id
    AND status = 'STARTED';

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION app.recover_expired_email_leases(
  p_batch_size INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := clock_timestamp();
  v_recovered INTEGER := 0;
  v_row RECORD;
  v_has_started BOOLEAN;
  v_delay INTERVAL;
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid recovery batch size: %', p_batch_size
      USING ERRCODE = '22023';
  END IF;

  FOR v_row IN
    SELECT eo.id, eo.attempt_count, eo.lease_token
    FROM app.email_outbox AS eo
    WHERE eo.status = 'PROCESSING'
      AND eo.lease_expires_at <= v_now
    ORDER BY eo.lease_expires_at, eo.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE app.email_delivery_attempts
    SET status = 'OUTCOME_UNKNOWN',
        finished_at = v_now,
        error_code = 'LEASE_EXPIRED'
    WHERE outbox_id = v_row.id
      AND lease_token = v_row.lease_token
      AND status = 'STARTED';

    v_has_started := FOUND;

    IF v_row.attempt_count >= 5 THEN
      UPDATE app.email_outbox
      SET status = 'FAILED',
          terminal_at = v_now,
          next_attempt_at = NULL,
          last_error_code = 'LEASE_EXPIRED_EXHAUSTED',
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          protected_payload = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    ELSIF NOT v_has_started AND v_row.attempt_count = 0 THEN
      -- Crashed before reserving an attempt: return to PENDING without consuming attempt.
      UPDATE app.email_outbox
      SET status = 'PENDING',
          next_attempt_at = v_now,
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    ELSE
      v_delay := CASE v_row.attempt_count
        WHEN 1 THEN INTERVAL '5 seconds'
        WHEN 2 THEN INTERVAL '15 seconds'
        WHEN 3 THEN INTERVAL '45 seconds'
        ELSE INTERVAL '120 seconds'
      END;

      UPDATE app.email_outbox
      SET status = 'RETRY_SCHEDULED',
          next_attempt_at = v_now + v_delay,
          last_error_code = 'LEASE_EXPIRED',
          lease_owner = NULL,
          lease_token = NULL,
          lease_expires_at = NULL,
          updated_at = v_now
      WHERE id = v_row.id;
    END IF;

    v_recovered := v_recovered + 1;
  END LOOP;

  RETURN v_recovered;
END;
$$;

REVOKE ALL ON FUNCTION app.reserve_email_delivery_attempt(UUID, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.finalize_email_outbox_accepted(UUID, TEXT, UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.finalize_email_outbox_retry_or_fail(UUID, TEXT, UUID, app.email_delivery_attempt_outcome, TEXT, INTEGER, INTEGER, TIMESTAMPTZ, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cancel_email_outbox_event(UUID, TEXT, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.recover_expired_email_leases(INTEGER) FROM PUBLIC;
