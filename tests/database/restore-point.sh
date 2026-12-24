# Executed as postgres inside a disposable, migrated test container.
set -eu
export PGDATABASE=tasky_test
root=$(mktemp -d)
restored_port=55432
psql -Xv ON_ERROR_STOP=1 -c 'CREATE TEMP TABLE connection_check(id integer)'
pg_basebackup -D "$root/base" -X stream --checkpoint=fast
pg_verifybackup "$root/base"
psql -Xv ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE public.restore_probe (marker text PRIMARY KEY);
INSERT INTO public.restore_probe VALUES ('before');
SELECT pg_create_restore_point('tasky_acceptance');
INSERT INTO public.restore_probe VALUES ('after');
SQL
segment=$(psql -XAtc 'SELECT pg_walfile_name(pg_current_wal_insert_lsn())')
psql -Xv ON_ERROR_STOP=1 -c 'SELECT pg_switch_wal()'
for attempt in $(seq 1 60); do
  test ! -f "/tmp/tasky-test-wal/$segment" || break
  sleep 1
done
test -s "/tmp/tasky-test-wal/$segment"
cat >> "$root/base/postgresql.auto.conf" <<'CFG'
listen_addresses = ''
archive_mode = off
restore_command = 'cp /tmp/tasky-test-wal/%f %p'
recovery_target_name = 'tasky_acceptance'
recovery_target_action = 'promote'
CFG
touch "$root/base/recovery.signal"
pg_ctl -D "$root/base" -l "$root/recovery.log" -o "-p $restored_port -k $root" -w start || { tail -25 "$root/recovery.log"; exit 1; }
trap 'pg_ctl -D "$root/base" -m fast -w stop' EXIT
export PGHOST="$root" PGPORT="$restored_port"
for attempt in $(seq 1 30); do
  test "$(psql -XAtc 'SELECT pg_is_in_recovery()')" = f && break
  sleep 1
done
test "$(psql -XAtc 'SELECT pg_is_in_recovery()')" = f
test "$(psql -XAtc 'SELECT marker FROM public.restore_probe ORDER BY marker')" = before
test "$(psql -XAtc "SELECT count(*) FROM information_schema.tables WHERE table_schema='app' AND table_type='BASE TABLE'")" = 29
test "$(psql -XAtc "SELECT to_regclass('app.operation_receipts') IS NOT NULL")" = t
echo 'Named restore point verified'
