-- Apply once as chat owner after init.sql and restricted role setup.
-- FOR UPDATE SKIP LOCKED requires UPDATE on at least one column.
BEGIN;
CREATE FUNCTION public.tf_chat_lock_only() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF current_user='tf_chat_worker' OR session_user='tf_chat_worker' THEN RAISE EXCEPTION 'Worker cannot modify messages' USING ERRCODE='42501'; END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.tf_chat_lock_only() FROM PUBLIC;
CREATE TRIGGER tf_chat_lock_only BEFORE UPDATE OF id ON public.chat_message FOR EACH STATEMENT EXECUTE FUNCTION public.tf_chat_lock_only();
GRANT UPDATE(id) ON public.chat_message TO tf_chat_worker;
COMMIT;
