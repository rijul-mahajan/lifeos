-- LifeOS: the ten areas. For a project that already runs LifeOS. A new project only needs schema.sql.
-- Paste all of this into the SQL Editor and press Run, once, BEFORE deploying the version that needs it.
-- It only adds things. If any part fails, nothing is changed, and the version already online keeps working either way.

begin;

alter table public.categories add column area text;
alter table public.spaces add column area text;
alter table public.spaces drop constraint spaces_kind_check;  -- the app checks this, so a new kind needs no update here

-- Things that come round again: chores, bills, check-ups, birthdays, catching up with someone.
create table public.upkeep (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  area text not null,
  title text not null,
  every bigint not null check (every > 0),
  unit text not null check (unit in ('day', 'week', 'month', 'year', 'once')),
  fixed boolean not null,                      -- keeps its own dates instead of counting from when it was last done
  start date not null,
  due date not null,
  last date,
  lead bigint not null check (lead >= 0),      -- days of warning
  amount numeric not null check (amount >= 0),
  space_id text,
  created_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, space_id) references public.spaces on delete cascade
);
create index on public.upkeep (user_id, space_id);

-- Things that happened on a day, usually with a number: spending, exercise, weight, learning.
create table public.records (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  area text not null,
  kind text not null,                          -- checked by the app
  date date not null,
  amount numeric not null check (amount >= 0),
  label text not null,
  "group" text not null,
  space_id text,
  created_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, space_id) references public.spaces on delete set null (space_id)
);
create index on public.records (user_id, space_id);

do $$
declare t text;
begin
  foreach t in array array['upkeep', 'records'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Everything one person has, read at one moment. Null for an account that has never saved.
create or replace function public.load_state() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  result jsonb;
  t text;
  found_rows jsonb;
begin
  select jsonb_build_object('revision', p.revision, 'profiles', jsonb_build_array(to_jsonb(p))) into result
    from public.profiles p where user_id = me;
  if result is null then return null; end if;
  foreach t in array array['categories', 'spaces', 'tasks', 'habits', 'habit_logs', 'check_ins', 'rewards', 'ledger',
    'notes', 'reminders', 'upkeep', 'records', 'focus_sessions', 'minimum_items', 'minimum_logs'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) order by x.seq), ''[]'') from public.%I x where x.user_id = $1', t) into found_rows using me;
    result := result || jsonb_build_object(t, found_rows);
  end loop;
  return result;
end $$;

-- Saves a set of changes completely or not at all, and returns the new revision. `p_revision` is the one the changes
-- were based on. If another device has saved since, this refuses with status 409; the app then loads, merges and retries.
-- `p_user` is whose changes they are, so a tab left open from another account can never save into this one.
create or replace function public.save_changes(p_user uuid, p_revision bigint, p_upsert jsonb, p_delete jsonb) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  current_revision bigint;
  -- Parents before children, so links always have something to point at.
  names text[] := array['profiles', 'categories', 'spaces', 'tasks', 'habits', 'habit_logs', 'check_ins', 'rewards', 'ledger',
    'notes', 'reminders', 'upkeep', 'records', 'focus_sessions', 'minimum_items', 'minimum_logs'];
  t text;
  cols text;
  sets text;
  keys text;
begin
  if me is null or me <> p_user then raise exception 'Signed in as someone else' using errcode = 'PT401'; end if;
  insert into public.profiles (user_id) values (me) on conflict do nothing;
  select revision into current_revision from public.profiles where user_id = me for update;  -- saves take turns
  if current_revision <> p_revision then raise exception 'Changed on another device' using errcode = 'PT409'; end if;

  foreach t in array names loop
    select string_agg(format('%I', a.attname), ', '), string_agg(format('%1$I = excluded.%1$I', a.attname), ', ') into cols, sets
      from pg_catalog.pg_attribute a
      where a.attrelid = format('public.%I', t)::regclass and a.attnum > 0 and not a.attisdropped and a.attname not in ('user_id', 'seq', 'revision');
    select string_agg(format('%I', a.attname), ', ') into keys
      from pg_catalog.pg_index i join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
      where i.indrelid = format('public.%I', t)::regclass and i.indisprimary;
    if jsonb_array_length(p_upsert -> t) > 0 then
      execute format('insert into public.%1$I (user_id, %2$s) select $2, %2$s from jsonb_populate_recordset(null::public.%1$I, $1) on conflict (%3$s) do update set %4$s', t, cols, keys, sets)
        using p_upsert -> t, me;
    end if;
    if t <> 'profiles' and jsonb_array_length(p_delete -> t) > 0 then
      execute format('delete from public.%1$I where (%2$s) in (select %2$s from jsonb_populate_recordset(null::public.%1$I, $1 ))', t, keys)
        using (select jsonb_agg(d || jsonb_build_object('user_id', me)) from jsonb_array_elements(p_delete -> t) d);
    end if;
  end loop;

  if (select coalesce(sum(coins), 0) from public.ledger where user_id = me) < 0 then
    raise exception 'Not enough coins' using errcode = 'PT422';
  end if;
  update public.profiles set revision = revision + 1 where user_id = me;
  return current_revision + 1;
end $$;

commit;
