#!/usr/bin/env bash
# Applies the migration + seed to a throwaway database and runs the RPC/RLS and concurrency checks.
# Usage: PGURL=postgresql://postgres:postgres@localhost:55432 scripts/test-sql.sh
set -euo pipefail
cd "$(dirname "$0")/.."
PGURL="${PGURL:-postgresql://postgres:postgres@localhost:5432}"
DB="munison_test_$$"
PSQL=(docker exec -i "${PG_CONTAINER:-autowiki-test-pg}" psql -v ON_ERROR_STOP=1 -q -U postgres)
if [ -z "${PG_CONTAINER:-}" ] && command -v psql >/dev/null 2>&1; then PSQL=(psql "$PGURL" -v ON_ERROR_STOP=1 -q); fi

cleanup() { "${PSQL[@]}" -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT

"${PSQL[@]}" -d postgres -c "create database $DB"
"${PSQL[@]}" -d "$DB" < supabase/tests/auth_stub.sql
for m in supabase/migrations/*.sql; do "${PSQL[@]}" -d "$DB" < "$m"; done
"${PSQL[@]}" -d "$DB" < supabase/seed.sql
echo "migration + seed applied"
"${PSQL[@]}" -d "$DB" < supabase/tests/rpc_test.sql

# Concurrency: 4 sessions race to claim 40 queued gifts (each user may claim at most 10 a day);
# every gift must be handed out exactly once.
"${PSQL[@]}" -d "$DB" <<'SQL'
insert into auth.users select ('dddddddd-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid from generate_series(10, 14) i;
insert into public.sparks (id, author_id, kind, category, text, visibility, dna)
  select gen_random_uuid(), 'dddddddd-0000-4000-8000-000000000010', 'message', 'kindness', 'race ' || i, 'private', '{}' from generate_series(1, 40) i;
insert into public.gifts (spark_id, sender_id, channel) select id, author_id, 'random' from public.sparks where text like 'race %';
-- Take seeded demo gifts out so only the 40 race gifts are claimable.
update public.gifts set status = 'revoked' where is_demo;
update public.gifts set status = 'revoked' where status = 'queued' and sender_id <> 'dddddddd-0000-4000-8000-000000000010';
SQL
OUT=$(mktemp -d)
for u in 11 12 13 14; do
  (
    for _ in $(seq 1 15); do echo "select set_config('request.jwt.claim.sub','dddddddd-0000-4000-8000-0000000000$u',false); set role authenticated; select public.claim_random_gift()->>'giftId'; reset role;"; done \
      | "${PSQL[@]}" -d "$DB" -t -A | grep -E '^[0-9a-f-]{36}$' | grep -v '^dddddddd-' > "$OUT/$u.txt" || true
  ) &
done
wait
TOTAL=$(cat "$OUT"/*.txt | wc -l | tr -d ' ')
UNIQUE=$(cat "$OUT"/*.txt | sort -u | wc -l | tr -d ' ')
echo "concurrent claims returned: $TOTAL, unique gifts: $UNIQUE"
[ "$TOTAL" = "40" ] && [ "$UNIQUE" = "40" ] || { echo "FAIL: concurrency"; exit 1; }
SELF=$("${PSQL[@]}" -d "$DB" -t -A -c "select count(*) from public.gifts where recipient_id = sender_id")
[ "$SELF" = "0" ] || { echo "FAIL: self-claims"; exit 1; }
echo "CONCURRENCY CHECK PASSED"
