-- Permanent identity and protected system account triggers

CREATE OR REPLACE FUNCTION app.protect_account_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Permanent account identities cannot be deleted'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Immutable account identity field modification'
      USING ERRCODE = '23514';
  END IF;

  IF OLD.deleted_at IS NOT NULL THEN
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
       OR NEW.historical_name IS DISTINCT FROM OLD.historical_name
       OR NEW.historical_role IS DISTINCT FROM OLD.historical_role
       OR NEW.historical_captured_at IS DISTINCT FROM OLD.historical_captured_at
    THEN
      RAISE EXCEPTION 'Deleted permanent identity cannot be reactivated or altered'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    IF EXISTS (SELECT 1 FROM app.accounts WHERE id = NEW.id) THEN
      RAISE EXCEPTION 'Live account must be removed before marking permanent identity deleted'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_account_identity
  BEFORE UPDATE OR DELETE ON app.account_identities
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_account_identity();

CREATE OR REPLACE FUNCTION app.protect_live_account()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, app
AS $$
DECLARE
  v_deleted_at TIMESTAMPTZ(3);
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.is_system_account THEN
      RAISE EXCEPTION 'Protected system account cannot be deleted'
        USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  SELECT deleted_at INTO v_deleted_at
  FROM app.account_identities
  WHERE id = NEW.id;

  IF v_deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Deleted permanent identity cannot hold a live account'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.is_system_account IS DISTINCT FROM OLD.is_system_account
    THEN
      RAISE EXCEPTION 'Immutable live account field modification'
        USING ERRCODE = '23514';
    END IF;

    IF OLD.is_system_account AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Protected system account role cannot be modified'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_live_account
  BEFORE INSERT OR UPDATE OR DELETE ON app.accounts
  FOR EACH ROW
  EXECUTE FUNCTION app.protect_live_account();
