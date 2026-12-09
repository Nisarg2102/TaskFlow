-- Canonical worker claim and lease renewal SQL functions (TECH-REC-001 v1.1 §§21, 23)

CREATE OR REPLACE FUNCTION app.claim_email_outbox_events(
  p_batch_size INTEGER,
  p_worker_id TEXT
)
RETURNS TABLE (
  id UUID,
  lease_token UUID,
  lease_expires_at TIMESTAMPTZ(3),
  attempt_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF p_batch_size IS NULL OR p_batch_size < 1 OR p_batch_size > 20 THEN
    RAISE EXCEPTION 'Invalid claim batch size: %', p_batch_size
      USING ERRCODE = '22023';
  END IF;

  IF p_worker_id IS NULL OR char_length(btrim(p_worker_id)) = 0 THEN
    RAISE EXCEPTION 'Worker identity is required'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT eo.id
    FROM app.email_outbox AS eo
    WHERE eo.status IN ('PENDING', 'RETRY_SCHEDULED')
      AND eo.next_attempt_at <= clock_timestamp()
      AND eo.attempt_count < 5
    ORDER BY eo.next_attempt_at, eo.id
    LIMIT LEAST(p_batch_size, 20)
    FOR UPDATE SKIP LOCKED
  )
  UPDATE app.email_outbox AS e
  SET status = 'PROCESSING',
      lease_owner = p_worker_id,
      lease_token = uuidv7(),
      lease_expires_at = clock_timestamp() + INTERVAL '60 seconds',
      updated_at = clock_timestamp()
  FROM candidates AS c
  WHERE e.id = c.id
  RETURNING e.id, e.lease_token, e.lease_expires_at, e.attempt_count;
END;
$$;

CREATE OR REPLACE FUNCTION app.renew_email_outbox_lease(
  p_outbox_id UUID,
  p_worker_id TEXT,
  p_lease_token UUID
)
RETURNS TABLE (
  id UUID,
  lease_expires_at TIMESTAMPTZ(3)
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app
AS $$
BEGIN
  RETURN QUERY
  UPDATE app.email_outbox AS e
  SET lease_expires_at = clock_timestamp() + INTERVAL '60 seconds',
      updated_at = clock_timestamp()
  WHERE e.id = p_outbox_id
    AND e.status = 'PROCESSING'
    AND e.lease_owner = p_worker_id
    AND e.lease_token = p_lease_token
    AND e.lease_expires_at > clock_timestamp()
  RETURNING e.id, e.lease_expires_at;
END;
$$;

REVOKE ALL ON FUNCTION app.claim_email_outbox_events(INTEGER, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.renew_email_outbox_lease(UUID, TEXT, UUID) FROM PUBLIC;
