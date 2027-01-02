-- customer_powers.sql: what can a signed-in customer, or a stranger, do in your database that you never meant?
--
-- For Supabase and other Postgres databases that the browser talks to (PostgREST) with row level security.
-- Paste all of it into the SQL editor and run it, or: psql "$DATABASE_URL" -f customer_powers.sql
-- It is one SELECT. It reads the rules of the database, never your rows, and changes nothing.
--
-- STOP   works today, repair it now      LOOK   may be meant so, read it      INFO   what was read
-- The column "repair" is a draft. Read it and try it on a copy first.
--
-- It does not see: what your server does with the service key, what a trigger or a function does inside, a rule that is wrong in its logic.
-- Other names for the two roles or another schema open to the browser: change the next lines.
with setup as (
  select array['anon', 'authenticated'] as roles, array['public'] as schemas,
         '(^|_)(role|roles|admin|is_admin|superuser|staff|plan|tier|credit|credits|balance|price|amount|paid|subscription|entitlement|quota|limit|verified|approved|banned|trial|stripe|paddle|discount)(_|$)' as money,
         '^(team|org|organi[sz]ation|workspace|company|tenant|project|group|account|clinic|school|store|shop)(_?id)?$' as home
),
who as (select r.oid, r.rolname::text as name from pg_roles r, setup s where r.rolname = any (s.roles)),
rel as (
  select c.oid, c.relkind, c.relrowsecurity as rls, format('%I.%I', n.nspname, c.relname) as name, c.reloptions, n.nspname
  from pg_class c join pg_namespace n on n.oid = c.relnamespace, setup s
  where (n.nspname = any (s.schemas) or (n.nspname = 'storage' and c.relname = 'objects')) and c.relkind in ('r', 'p', 'v', 'm', 'f')
),
pol as (
  select p.polrelid, p.polname::text as name, p.polcmd as cmd, p.polpermissive as permissive, w.name as who,
         coalesce(pg_get_expr(p.polqual, p.polrelid), '') as uses,
         coalesce(pg_get_expr(p.polwithcheck, p.polrelid), case when p.polcmd in ('w', '*') then pg_get_expr(p.polqual, p.polrelid) end, '') as checks
  from pg_policy p join who w on exists (select 1 from unnest(p.polroles) x where x = 0 or x = w.oid or (x <> 0 and pg_has_role(w.oid, x, 'MEMBER')))
),
-- Rules that let everybody through, and rules that close something again for the same command and role.
open_pol as (
  select q.*, regexp_replace(regexp_replace(lower(case when q.cmd = 'a' then q.checks else q.uses end), '[\s()]', '', 'g'), '::text|select|asuid|asrole', '', 'g') in ('true', 'auth.uidisnotnull', 'auth.role=''authenticated''') as reads_all, q.cmd in ('w', '*') and regexp_replace(regexp_replace(lower(q.checks), '[\s()]', '', 'g'), '::text|select|asuid|asrole', '', 'g') in ('true', 'auth.uidisnotnull', 'auth.role=''authenticated''') as writes_all from pol q where q.permissive
),
closing as (select * from pol q where not q.permissive and '(' || q.uses || q.checks || ')' !~* '^[()]*(true)*[()]*$'),
-- One line for each column a role can write, with the policy that lets the row through.
can as (
  select distinct r.oid, r.name as tab, a.attname::text as col, w.name as who, v.verb, case when r.rls then q.name end as policy, case when r.rls then q.checks end as checks, r.rls,
         exists (select 1 from pg_trigger t where t.tgrelid = r.oid and not t.tgisinternal and t.tgenabled <> 'D' and (t.tgtype & 2) = 2 and (t.tgtype & case v.verb when 'UPDATE' then 16 else 4 end) > 0) as guarded
  from rel r join pg_attribute a on a.attrelid = r.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
  cross join who w cross join (values ('UPDATE', 'w'), ('INSERT', 'a')) v(verb, cmd)
  left join pol q on q.polrelid = r.oid and q.who = w.name and q.permissive and q.cmd::text in (v.cmd, '*')
  where r.relkind in ('r', 'p') and r.nspname <> 'storage' and has_schema_privilege(w.oid, r.nspname, 'USAGE') and has_column_privilege(w.oid, r.oid, a.attnum, v.verb) and (not r.rls or q.name is not null)
),
finding as (
  -- 1. The table has no lock at all.
  select 'STOP' as level, 1 as rank, 'NO ROW SECURITY' as what, r.name as thing,
         string_agg(distinct w.name, ' and ') || ' can ' || (select string_agg(p || case when exists (select 1 from who x where has_table_privilege(x.oid, r.oid, p)) then '' else ' (some columns)' end, ', ') from unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) p
           where exists (select 1 from who x where has_table_privilege(x.oid, r.oid, p) or (p <> 'DELETE' and has_any_column_privilege(x.oid, r.oid, replace(p, 'DELETE', 'SELECT'))))) || ' every row of everybody' as detail,
         format('alter table %s enable row level security; -- then a policy for each thing a user may do', r.name) as repair
  from rel r join who w on has_schema_privilege(w.oid, r.nspname, 'USAGE') and (has_table_privilege(w.oid, r.oid, 'DELETE') or has_any_column_privilege(w.oid, r.oid, 'SELECT, INSERT, UPDATE'))
  where r.relkind in ('r', 'p') and not r.rls group by r.oid, r.name
  union all
  -- 2. The row is theirs, the column should not be. No row rule helps here.
  select case when c.guarded then 'LOOK' else 'STOP' end, 2, 'SETS OWN ' || case when c.verb = 'UPDATE' then 'VALUE' else 'VALUE AT SIGN-UP' end, c.tab || ' (' || string_agg(distinct c.col, ', ') || ')',
         string_agg(distinct c.who, ' and ') || ' can ' || c.verb || ' these columns in each row that policy "' || c.policy || '" lets through' || case when c.guarded then '. A trigger runs before it: does it stop this?' else '' end,
         format('revoke %s on %s from anon, authenticated; grant %s (%s) on %s to authenticated;', lower(c.verb), c.tab, lower(c.verb),
                coalesce((select string_agg(distinct quote_ident(d.col), ', ') from can d, setup s where d.oid = c.oid and d.verb = c.verb and d.col !~* s.money and d.col !~* '^(id|created_at|updated_at)$'), '/* no column */'), c.tab)
  from can c, setup s where c.rls and c.col ~* s.money group by c.oid, c.tab, c.verb, c.policy, c.guarded
  union all
  -- 3. The rule looks at who you are and not at which team you write into.
  select case when c.col ~* '^(team|org|workspace|company|tenant)' then 'STOP' else 'LOOK' end, 3, case c.verb when 'INSERT' then 'JOINS ANY TEAM' else 'MOVES TO ANY TEAM' end, c.tab || ' (' || c.col || ')',
         string_agg(distinct c.who, ' and ') || ' can write any ' || c.col || ': policy "' || c.policy || '" checks ' || left(c.checks, 120) || ' and never looks at ' || c.col,
         'Add to the check that the user belongs to that ' || c.col || ' already, or let only the server write this column'
  from can c, setup s where c.rls and c.col ~* s.home and c.checks <> '' and c.checks !~* ('(^|[^a-z_])' || c.col || '([^a-z_]|$)') and c.checks !~* '^\(?false\)?$'
    and not exists (select 1 from can d where d.oid = c.oid and d.verb = c.verb and d.col = c.col and d.checks ~* '^\(?true\)?$') group by c.tab, c.col, c.verb, c.policy, c.checks
  union all
  -- 4. A rule that lets everybody through. A second, restrictive rule may close it again.
  select case when q.cmd = 'r' or bool_and(z.names is not null) then 'LOOK' else 'STOP' end, 4, 'RULE FOR EVERYBODY', r.name || ', policy "' || q.name || '"',
         string_agg(distinct q.who, ' and ') || ' can ' || case when not q.reads_all then 'change a row so that it belongs to anybody' || case q.cmd when '*' then ' and add any row' else '' end || ': with check (true)'
           else case q.cmd when 'r' then 'read' when 'a' then 'add' when 'w' then 'change' when 'd' then 'delete' else 'read, change and delete' end || ' all rows: ' || left(case when q.cmd = 'a' then q.checks else q.uses end, 80) end
         || case when q.cmd = 'r' then '. Fine only for what everybody may read' else '' end || coalesce('. The restrictive policy ' || max(z.names) || ' applies too: does it close this?', ''),
         case when q.reads_all then 'using ((select auth.uid()) = user_id) or the test for the team' else 'with check: the same test as in using' end
  from open_pol q join rel r on r.oid = q.polrelid
  left join lateral (select string_agg(distinct '"' || x.name || '"', ', ') as names from closing x where x.polrelid = q.polrelid and x.who = q.who and x.cmd in (q.cmd, '*')) z on true
  where r.rls and (q.reads_all or q.writes_all)
  group by r.name, q.name, q.cmd, q.uses, q.checks, q.reads_all
  union all
  -- 5. The user writes the field that the rule believes.
  select 'STOP', 5, 'BELIEVES THE USER', r.name || ', policy "' || q.name || '"', 'It reads user_metadata (in the table auth.users: raw_user_meta_data). Every user can change that about himself', 'Keep roles in a table that only the server writes, or in app_metadata'
  from pol q join rel r on r.oid = q.polrelid where q.uses || q.checks ~* '(user_metadata|raw_user_meta_data)' group by r.name, q.name
  union all
  -- 6. A function that runs with the owner's rights.
  select case when p.prosrc ~* 'auth\.(uid|jwt|role)' then 'LOOK' else 'STOP' end, 6, 'FUNCTION PAST THE RULES', format('%I.%I(%s)', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)),
         string_agg(distinct w.name, ' and ') || ' can call it and it runs as ' || pg_get_userbyid(p.proowner) || case when p.prosrc ~* 'auth\.(uid|jwt|role)' then '. It asks who is calling: does it also ask whether they may?' else ', without asking who is calling' end
         || case when not exists (select 1 from unnest(p.proconfig) x where x like 'search_path=%') then '. Its search_path is open' else '' end,
         format('revoke execute on function %I.%I(%s) from public, anon, authenticated;', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid))
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace join who w on has_function_privilege(w.oid, p.oid, 'EXECUTE') and has_schema_privilege(w.oid, n.oid, 'USAGE'), setup s
  where p.prosecdef and n.nspname = any (s.schemas) and p.prorettype <> 'trigger'::regtype and p.prorettype <> 'event_trigger'::regtype group by p.oid, n.nspname
  union all
  -- 7. A view shows what its owner may see.
  select 'STOP', 7, 'VIEW PAST THE RULES', r.name, string_agg(distinct w.name, ' and ') || case r.relkind when 'v' then ' see all rows that its owner sees' when 'm' then ' see every row: this kind of view knows no row rules' else ' see every row of the foreign table' end,
         case r.relkind when 'v' then format('alter view %s set (security_invoker = true);', r.name) else format('revoke select on %s from anon, authenticated;', r.name) end
  from rel r join who w on has_schema_privilege(w.oid, r.nspname, 'USAGE') and has_any_column_privilege(w.oid, r.oid, 'SELECT')
  where r.relkind in ('v', 'm', 'f') and not (r.relkind = 'v' and coalesce(array_to_string(r.reloptions, ',') ~* 'security_invoker=(true|on|1)', false)) group by r.name, r.relkind
  union all
  -- 8. Files that anybody with the link can open.
  select 'LOOK', 8, 'OPEN FILE BUCKET', b.id, 'Everybody who has or guesses a link reads the file. Fine for logos, not for invoices', format('update storage.buckets set public = false where id = %L;', b.id)
  from (select unnest(xpath('//id/text()', case when to_regclass('storage.buckets') is not null then query_to_xml('select id from storage.buckets where public', true, false, '') end))::text as id) b
  union all
  -- 9. All other columns, because no list of words knows your names.
  select 'LOOK', 9, 'CAN ALSO CHANGE', c.tab, string_agg(distinct c.col, ', ') || '. Is one of these for you alone to decide?', 'the same as for SETS OWN VALUE'
  from can c, setup s where c.rls and c.verb = 'UPDATE' and c.col !~* s.money group by c.tab
  union all
  select case when (select count(*) from who) < array_length(s.roles, 1) or not exists (select 1 from rel where nspname <> 'storage') then 'STOP' else 'INFO' end, 99,
         case when (select count(*) from who) < array_length(s.roles, 1) or not exists (select 1 from rel where nspname <> 'storage') then 'NOT CHECKED' else 'READ' end, array_to_string(s.schemas, ', '),
         format('%s of %s roles found, %s tables and views, %s policies. No finding is not a proof', (select count(*) from who), array_length(s.roles, 1), (select count(*) from rel where nspname <> 'storage'), (select count(distinct (polrelid, name)) from pol)),
         case when (select count(*) from who) < array_length(s.roles, 1) then 'Put the names of your roles into the first lines' else '' end
  from setup s
)
select level, what, thing, detail, repair from finding order by case level when 'STOP' then 0 when 'LOOK' then 1 else 2 end, rank, thing;
