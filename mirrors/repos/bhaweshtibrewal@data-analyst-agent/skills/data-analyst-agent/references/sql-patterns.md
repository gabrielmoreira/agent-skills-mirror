# Read-only SQL patterns

Check the schema first. Confirm table names, column names, types and which time zone timestamps use.

```sql
-- list columns of a table (PostgreSQL)
select column_name, data_type, is_nullable
from information_schema.columns
where table_name = 'tasks'
order by ordinal_position;
```

## Apply exclusions everywhere

```sql
-- :excluded is the list of test and internal account ids from the exclusions file
where t.account_id <> all(:excluded)
```

If a row has two accounts (sender and receiver), exclude on both sides.

## Counts per period

```sql
select date_trunc('week', created_at at time zone 'UTC') as week, count(*) as signups
from accounts
where id <> all(:excluded)
group by 1
order by 1;
```

## Funnel by step

```sql
select m.step_key, count(distinct m.account_id) as accounts
from milestones m
where m.account_id <> all(:excluded)
  and m.reached_at >= :start and m.reached_at < :end
group by 1
order by min(m.step_order);
```

## Cohort table

Retention percent needs the cohort size, so carry it. Postgres returns an interval when you subtract two timestamps,
so take the days from it before dividing.

```sql
with cohort as (
  select id as account_id, date_trunc('week', created_at) as cohort_week
  from accounts where id <> all(:excluded)),
sizes as (
  select cohort_week, count(*) as cohort_size from cohort group by 1),
activity as (
  select account_id, date_trunc('week', occurred_at) as active_week
  from events where name = 'core_action')
select c.cohort_week,
       s.cohort_size,
       extract(day from a.active_week - c.cohort_week)::int / 7 as week_number,
       count(distinct a.account_id) as active_accounts,
       round(100.0 * count(distinct a.account_id) / s.cohort_size, 1) as retention_pct
from cohort c
join sizes s using (cohort_week)
join activity a using (account_id)
where a.active_week >= c.cohort_week
group by 1, 2, 3
order by 1, 3;
```

Other databases: use `date_diff('week', c.cohort_week, a.active_week)` (BigQuery, DuckDB) or `datediff(week, ...)`
(Snowflake, SQL Server).

## Ordered conversion (B after A)

Take the first B after the first A. The first B ever can come before A and inflate the count.

```sql
with a as (
  select account_id, min(occurred_at) as a_at
  from events
  where name = 'invite_sent' and account_id <> all(:excluded)
  group by 1),
first_b as (
  select a.account_id, min(e.occurred_at) filter (where e.occurred_at > a.a_at) as b_at
  from a
  left join events e on e.account_id = a.account_id and e.name = 'invite_accepted'
  group by 1)
select count(b_at) as converted, count(*) as started
from first_b;
```

## Query safety on a live database

```sql
begin;
set transaction read only;
set local statement_timeout = '30s';
select ...
where occurred_at >= now() - interval '30 days'   -- always a time window
limit 1000;                                        -- on exploratory queries
commit;
```

- Run on a read replica when one exists.
- Run `python3 scripts/sql_guard.py sql/*.sql` before any query reaches a live database. It refuses writes and schema
  changes outside comments.

## Safety rules

- `select` only. No `update`, `delete`, `insert`, `create` or `drop`.
- Select ids and counts. Never names, emails or free text.
- Put a time window on large tables.
- Save each query as `sql/<name>.sql` and its output as `sql/<name>.out.txt` with the run time.
