#!/usr/bin/env bash
# Replace a local account's deposits with one deposit in each state the subscription page shows
# The card deposits hold made-up Payrexx ids. Deleting one in the app still works, since we count an id Payrexx doesn't know as deleted
# Run the script again to reset the deposits
# usage: scripts/seed-deposits.sh <username>
set -euo pipefail

USERNAME="${1:?usage: scripts/seed-deposits.sh <username>}"
URI=$(cd "$(dirname "$0")/../backend" && encore db conn-uri one.naito.wallet)

psql "$URI" -v ON_ERROR_STOP=1 -v username="$USERNAME" <<'SQL'
\set QUIET on
begin;
-- an unknown username stops here with "no rows returned for \gset"
select id as user_id from users where username = :'username' \gset
delete from deposits where user_id = :'user_id';

with today as (select (now() at time zone 'utc')::date as d),
states as (
  select s.* from today t, lateral (values
    -- label, interval in months, updated_on, token_id, credited, next_charge_on, charge_transaction_id, gateway_id
    ('bank one-time, waiting',             null::int, t.d - 5,                                                null::bigint, false, null::date,                         null::bigint, null::bigint),
    ('bank recurring, waiting for first',  12,        t.d - 5,                                                null,         false, null,                               null,         null),
    ('card one-time, processing',          null,      t.d,                                                    null,         false, null,                               null,         700000000001),
    ('card one-time, not received',        null,      t.d - 1,                                                null,         false, null,                               null,         700000000002),
    ('card recurring, first processing',   6,         t.d,                                                    null,         false, null,                               null,         700000000003),
    ('card recurring, first not received', 6,         t.d - 1,                                                null,         false, null,                               null,         700000000004),
    ('bank recurring, due later',          3,         (t.d - interval '1 month')::date,                       null,         true,  null,                               null,         null),
    ('bank recurring, due today',          3,         (t.d - interval '3 months')::date,                      null,         true,  null,                               null,         null),
    ('bank recurring, missed',             3,         (t.d - interval '3 months' - interval '10 days')::date, null,         true,  null,                               null,         null),
    ('card recurring, charge later',       12,        (t.d - interval '2 months')::date,                      800000000001, true,  (t.d + interval '10 months')::date, null,         null),
    ('card recurring, charging today',     3,         (t.d - interval '3 months')::date,                      800000000002, true,  t.d + 1,                            900000000005, null),
    ('card recurring, charge failed',      3,         (t.d - interval '3 months' - interval '2 days')::date,  800000000003, true,  t.d + 1,                            900000000006, null)
  ) s(label, recurring_interval, updated_on, token_id, credited, next_charge_on, charge_transaction_id, gateway_id)
)
insert into deposits (user_id, transaction_id, recurring_interval, updated_on, token_id, credited, next_charge_on, charge_transaction_id, gateway_id)
select :'user_id', lpad(floor(random() * 1e15)::bigint::text, 15, '0'), recurring_interval, updated_on, token_id, credited, next_charge_on, charge_transaction_id, gateway_id
from states;
commit;
\echo 'Seeded 12 deposits'
SQL
