-- LifeOS on Supabase. Paste all of this into the SQL Editor of a new project and press Run, once.
--
-- One table per kind of thing. lib/rows.ts turns the app's data into these rows and back, so column names match the
-- names in lib/types.ts. The limits here are never stricter than lib/validate.ts: a row the app accepts must save.
--
-- Every key and every link starts with user_id, so nobody can attach a row to someone else's task, habit or course,
-- and row-level security means a signed-in person can only ever see or change their own rows.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  revision bigint not null default 0,          -- goes up by one with every save; see save_changes
  settings jsonb not null default '{}',        -- name, time zone, theme, targets, default points
  gentle_day date,
  last_seen date
);

create table public.categories (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  name text not null,
  color bigint not null,
  area text,                                   -- one of the ten areas; empty for none
  seq bigint generated always as identity,     -- keeps lists in the order they were made
  primary key (user_id, id)
);

-- Courses, applications, goals and people. The app checks what `kind` can be, so a new kind needs no change here.
create table public.spaces (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  kind text not null,
  area text,                                   -- which area a goal belongs to
  name text not null,
  detail text not null,
  link text not null,
  color bigint not null,
  due date,
  classes jsonb not null,                      -- [{ day, start, end, place }]
  stage text not null check (stage in ('saved', 'applied', 'interview', 'offer', 'closed')),
  stage_since date not null,
  archived boolean not null,
  created_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id)
);

create table public.tasks (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  kind text not null check (kind in ('task', 'assignment', 'exam')),
  space_id text,
  title text not null,
  description text not null,
  category text,
  priority text not null check (priority in ('low', 'medium', 'high')),
  difficulty text not null check (difficulty in ('easy', 'moderate', 'difficult')),
  status text not null check (status in ('todo', 'doing', 'done')),
  due date,
  xp bigint not null check (xp >= 0),
  coins bigint not null check (coins >= 0),
  subtasks jsonb not null,
  plan jsonb not null,
  created_at timestamptz not null,
  completed_at timestamptz,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, space_id) references public.spaces on delete set null (space_id),
  foreign key (user_id, category) references public.categories on delete set null (category)
);
create index on public.tasks (user_id, space_id);
create index on public.tasks (user_id, category);

create table public.habits (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  name text not null,
  description text not null,
  category text,
  frequency text not null check (frequency in ('daily', 'weekdays', 'weekly')),
  days jsonb not null,                         -- 0 = Sunday … 6 = Saturday
  size text not null check (size in ('small', 'moderate')),
  xp bigint not null check (xp >= 0),
  coins bigint not null check (coins >= 0),
  plan jsonb not null,
  active boolean not null,
  created_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, category) references public.categories on delete set null (category)
);
create index on public.habits (user_id, category);

-- A row means "done". Undoing deletes the row.
create table public.habit_logs (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  habit_id text not null,
  date date not null,
  seq bigint generated always as identity,
  primary key (user_id, habit_id, date),
  foreign key (user_id, habit_id) references public.habits on delete cascade
);

-- One per day. `notes` is the journal page.
create table public.check_ins (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  date date not null,
  sleep text not null,
  wake text not null,
  energy smallint check (energy between 1 and 5),
  mood smallint check (mood between 1 and 5),
  meals jsonb not null,
  activity boolean,
  notes text not null,
  went_well text not null,
  went_badly text not null,
  improve text not null,
  seq bigint generated always as identity,
  primary key (user_id, date)
);

create table public.rewards (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  name text not null,
  description text not null,
  cost bigint not null check (cost >= 0),
  category text not null,
  active boolean not null,
  created_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id)
);

-- Every point earned or spent. Balances are the sum of this table, and the key makes sure nothing pays out twice.
create table public.ledger (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  key text not null,
  type text not null check (type in ('task', 'habit', 'milestone', 'redemption')),
  source_id text not null,                     -- no link: history outlives what it is about
  title text not null,
  xp bigint not null check (xp >= 0),
  coins bigint not null,
  at timestamptz not null,
  date date not null,
  seq bigint generated always as identity,
  primary key (user_id, key)
);

create table public.notes (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  text text not null,
  color bigint,
  pinned boolean not null,
  space_id text,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, space_id) references public.spaces on delete set null (space_id)
);
create index on public.notes (user_id, space_id);

create table public.reminders (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  title text not null,
  date date not null,
  time text not null,                          -- "HH:MM" in the time zone from settings
  repeat text not null check (repeat in ('none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly')),
  task_id text,
  last text not null,                          -- local "YYYY-MM-DDTHH:MM"
  waiting boolean not null,
  snoozed timestamptz,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, task_id) references public.tasks on delete cascade
);
create index on public.reminders (user_id, task_id);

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

create table public.focus_sessions (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,                            -- when it started, so two tabs record it once
  at timestamptz not null,
  date date not null,
  minutes bigint not null check (minutes >= 0),
  task_id text,
  space_id text,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, task_id) references public.tasks on delete set null (task_id),
  foreign key (user_id, space_id) references public.spaces on delete set null (space_id)
);
create index on public.focus_sessions (user_id, task_id);
create index on public.focus_sessions (user_id, space_id);

create table public.minimum_items (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  id text not null,
  label text not null,
  habit_id text,
  seq bigint generated always as identity,
  primary key (user_id, id),
  foreign key (user_id, habit_id) references public.habits on delete set null (habit_id)
);
create index on public.minimum_items (user_id, habit_id);

create table public.minimum_logs (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  item_id text not null,
  date date not null,
  seq bigint generated always as identity,
  primary key (user_id, item_id, date),
  foreign key (user_id, item_id) references public.minimum_items on delete cascade
);

-- ---------- Access ----------

do $$
declare t text;
begin
  foreach t in array array['profiles', 'categories', 'spaces', 'tasks', 'habits', 'habit_logs', 'check_ins', 'rewards', 'ledger',
    'notes', 'reminders', 'upkeep', 'records', 'focus_sessions', 'minimum_items', 'minimum_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ---------- Loading and saving ----------
-- Both run with the caller's own rights, so the policies above still apply inside them.

-- Everything one person has, read at one moment. Null for an account that has never saved.
create function public.load_state() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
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
create function public.save_changes(p_user uuid, p_revision bigint, p_upsert jsonb, p_delete jsonb) returns bigint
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

revoke execute on function public.load_state, public.save_changes from public, anon;
grant execute on function public.load_state, public.save_changes to authenticated;
