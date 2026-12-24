CREATE OR REPLACE FUNCTION app.claim_email_candidates(
  p_target UUID,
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
    WHERE (p_target IS NULL OR eo.id = p_target) AND eo.status IN ('PENDING', 'RETRY_SCHEDULED')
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
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, app
AS $$ SELECT * FROM app.claim_email_candidates(NULL, p_batch_size, p_worker_id) $$;

CREATE OR REPLACE FUNCTION app.claim_email_outbox_event_by_id(
  p_target UUID,
  p_worker_id TEXT
)
RETURNS TABLE (
  id UUID,
  lease_token UUID,
  lease_expires_at TIMESTAMPTZ(3),
  attempt_count INTEGER
)
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, app
AS $$ SELECT * FROM app.claim_email_candidates(p_target, 1, p_worker_id) WHERE p_target IS NOT NULL $$;

-- Validate against current database time, both before reservation and immediately before send.
CREATE FUNCTION app.email_send_eligible(p_id UUID, p_owner TEXT, p_token UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, app
AS $$
DECLARE
  job app.email_outbox%ROWTYPE;
BEGIN
  SELECT * INTO job FROM app.email_outbox e
    WHERE e.id = p_id AND e.status = 'PROCESSING' AND e.lease_owner = p_owner
      AND e.lease_token = p_token AND e.lease_expires_at > clock_timestamp()
    FOR UPDATE;
  IF NOT FOUND THEN RETURN FALSE; END IF;
  IF job.otp_challenge_id IS NOT NULL OR job.event_type IN
    ('REGISTRATION_OTP','PASSWORD_RECOVERY_OTP','SELF_EMAIL_CHANGE_OTP','MANAGER_EMAIL_CHANGE_INITIATED') THEN
    IF NOT EXISTS (
      SELECT 1 FROM app.otp_challenges c
      WHERE c.id = job.otp_challenge_id AND c.status = 'ACTIVE'
        AND c.consumed_at IS NULL AND c.invalidated_at IS NULL
        AND c.destination_email = job.destination_email AND c.expires_at > clock_timestamp()
    ) THEN
      PERFORM app.cancel_email_outbox_event(p_id,p_owner,p_token,'OTP_INACTIVE');
      RETURN FALSE;
    END IF;
  END IF;
  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION app.claim_email_candidates(UUID,INTEGER,TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.claim_email_outbox_event_by_id(UUID,TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.email_send_eligible(UUID,TEXT,UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.email_send_eligible(UUID,TEXT,UUID) TO app_api, app_worker;
GRANT EXECUTE ON FUNCTION app.claim_email_outbox_event_by_id(UUID,TEXT) TO app_api;
GRANT EXECUTE ON FUNCTION app.renew_email_outbox_lease(UUID, TEXT, UUID) TO app_api;
GRANT EXECUTE ON FUNCTION app.reserve_email_delivery_attempt(UUID, TEXT, UUID) TO app_api;
GRANT EXECUTE ON FUNCTION app.finalize_email_outbox_accepted(UUID, TEXT, UUID, TEXT, INTEGER, INTEGER) TO app_api;
GRANT EXECUTE ON FUNCTION app.finalize_email_outbox_retry_or_fail(UUID, TEXT, UUID, app.email_delivery_attempt_outcome, TEXT, INTEGER, INTEGER, TIMESTAMPTZ, BOOLEAN) TO app_api;
