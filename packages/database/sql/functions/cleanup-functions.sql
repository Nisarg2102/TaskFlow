-- Protected readable identifier allocator and restricted cleanup functions (CONTRACT_COMPLETION.md)

CREATE OR REPLACE FUNCTION app.allocate_readable_id(p_kind TEXT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF p_kind = 'TASK' THEN
    RETURN nextval('app.task_readable_id_seq');
  ELSIF p_kind = 'REQ' THEN
    RETURN nextval('app.registration_readable_id_seq');
  ELSE
    RAISE EXCEPTION 'Unsupported readable identifier kind: %', p_kind
      USING ERRCODE = '22023';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_sessions(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_sessions'));

  WITH doomed AS (
    SELECT s.id
    FROM app.sessions AS s
    WHERE (s.revoked_at IS NOT NULL AND s.revoked_at <= v_cutoff)
       OR (s.expires_at <= v_cutoff)
    ORDER BY s.created_at, s.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.sessions AS s
  USING doomed AS d
  WHERE s.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_terminal_email_events(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_terminal_email_events'));

  WITH eligible AS (
    SELECT eo.id
    FROM app.email_outbox AS eo
    WHERE eo.status IN ('ACCEPTED', 'FAILED', 'CANCELLED')
      AND eo.terminal_at <= v_cutoff
      AND eo.protected_payload IS NULL
      AND eo.lease_token IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_delivery_attempts AS a
        WHERE a.outbox_id = eo.id
          AND a.status IN ('STARTED', 'OUTCOME_UNKNOWN')
      )
    ORDER BY eo.terminal_at, eo.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.email_outbox AS eo
  USING eligible AS e
  WHERE eo.id = e.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_terminal_otp_challenges(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_cutoff TIMESTAMPTZ(3) := clock_timestamp() - INTERVAL '6 days';
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_terminal_otp_challenges'));

  -- Detach eligible terminal outbox rows first (SCHEMA_CONTRACT_AMENDMENTS.md)
  WITH candidate_challenges AS (
    SELECT oc.id
    FROM app.otp_challenges AS oc
    WHERE (oc.expires_at <= v_cutoff OR oc.status IN ('INVALIDATED', 'SUPERSEDED', 'ATTEMPTS_EXHAUSTED'))
      AND (oc.proof_expires_at IS NULL OR oc.proof_expires_at <= clock_timestamp() OR oc.proof_consumed_at IS NOT NULL OR oc.invalidated_at IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1
        FROM app.email_outbox AS eo
        LEFT JOIN app.email_delivery_attempts AS a
          ON a.outbox_id = eo.id AND a.status IN ('STARTED', 'OUTCOME_UNKNOWN')
        WHERE eo.otp_challenge_id = oc.id
          AND (eo.status NOT IN ('ACCEPTED', 'FAILED', 'CANCELLED') OR eo.protected_payload IS NOT NULL OR eo.lease_token IS NOT NULL OR a.id IS NOT NULL)
      )
    ORDER BY oc.created_at, oc.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  ),
  detached AS (
    UPDATE app.email_outbox AS eo
    SET otp_challenge_id = NULL,
        updated_at = clock_timestamp()
    FROM candidate_challenges AS cc
    WHERE eo.otp_challenge_id = cc.id
    RETURNING cc.id
  )
  DELETE FROM app.otp_challenges AS oc
  USING candidate_challenges AS cc
  WHERE oc.id = cc.id
    AND NOT EXISTS (
      SELECT 1 FROM app.email_outbox AS eo WHERE eo.otp_challenge_id = oc.id
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_idempotency(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_idempotency'));

  WITH doomed AS (
    SELECT ir.id
    FROM app.idempotency_records AS ir
    WHERE ir.expires_at <= clock_timestamp()
      AND NOT EXISTS (
        SELECT 1
        FROM app.deletion_reconciliation_records AS dr
        WHERE dr.business_event_id = ir.business_event_id
          AND dr.status <> 'PERSISTED'
      )
    ORDER BY ir.expires_at, ir.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.idempotency_records AS ir
  USING doomed AS d
  WHERE ir.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION app.cleanup_expired_rate_limits(p_batch_size INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted INTEGER := 0;
  v_now TIMESTAMPTZ(3) := clock_timestamp();
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 500 THEN
    RAISE EXCEPTION 'Invalid cleanup batch size' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('app.cleanup_expired_rate_limits'));

  WITH doomed AS (
    SELECT rlc.id
    FROM app.rate_limit_counters AS rlc
    WHERE rlc.window_expires_at <= v_now
      AND (rlc.blocked_until IS NULL OR rlc.blocked_until <= v_now)
    ORDER BY rlc.window_expires_at, rlc.id
    LIMIT p_batch_size
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM app.rate_limit_counters AS rlc
  USING doomed AS d
  WHERE rlc.id = d.id;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION app.allocate_readable_id(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_sessions(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_terminal_email_events(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_terminal_otp_challenges(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_idempotency(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.cleanup_expired_rate_limits(INTEGER) FROM PUBLIC;
