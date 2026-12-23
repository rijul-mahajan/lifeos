-- LifeOS on Supabase. NOT connected yet: the app stores everything in the browser.
-- Run this in the Supabase SQL editor, then implement DataStore in lib/storage.ts.
--
-- Points can only change through the functions at the bottom. Signed-in users can read
-- their balances, ledger and redemptions but never write them directly.
--
-- Links between tables include user_id, so nobody can attach a row to someone else's habit, task or goal.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  time_zone text not null default 'UTC',
  settings jsonb not null default '{}',        -- theme, targets, default points
  coin_cap integer not null default 40 check (coin_cap >= 0),
  total_xp integer not null default 0 check (total_xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  gentle_day date,
  last_seen date,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null,
  color smallint not null default 0 check (color >= 0),
  unique (id, user_id)
);

-- Courses, applications and goals. Finishing one keeps it; deleting it sets its tasks and notes free.
create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('course', 'application', 'goal')),
  name text not null check (length(trim(name)) > 0),
  detail text not null default '',
  link text not null default '',
  color smallint not null default 0 check (color >= 0),
  due_date date,
  classes jsonb not null default '[]',         -- [{ day, start, end, place }]
  stage text not null default 'saved' check (stage in ('saved', 'applied', 'interview', 'offer', 'closed')),
  stage_since date not null default current_date,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index on public.spaces (user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  kind text not null default 'task' check (kind in ('task', 'assignment', 'exam')),
  space_id uuid,
  category_id uuid,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  difficulty text not null default 'moderate' check (difficulty in ('easy', 'moderate', 'difficult')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  due_date date,
  xp_reward integer not null default 10 check (xp_reward between 0 and 1000),
  coin_reward integer not null default 5 check (coin_reward between 0 and 1000),
  subtasks jsonb not null default '[]',
  plan jsonb not null default '{}',
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (id, user_id),
  foreign key (space_id, user_id) references public.spaces (id, user_id) on delete set null (space_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id)
);
create index on public.tasks (user_id, status, due_date);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  category_id uuid,
  frequency text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekly')),
  scheduled_days jsonb not null default '[]',  -- 0 = Sunday … 6 = Saturday
  size text not null default 'small' check (size in ('small', 'moderate')),
  xp_reward integer not null default 5 check (xp_reward between 0 and 1000),
  coin_reward integer not null default 2 check (coin_reward between 0 and 1000),
  plan jsonb not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id)
);
create index on public.habits (user_id);

-- A row means "done". Undoing deletes the row.
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  completion_date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, completion_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index on public.habit_logs (user_id, completion_date);

create table public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  date date not null,
  sleep_time time,
  wake_time time,
  energy smallint check (energy between 1 and 5),
  mood smallint check (mood between 1 and 5),
  meals jsonb not null default '[]',
  physical_activity boolean,
  notes text not null default '',
  went_well text not null default '',
  went_badly text not null default '',
  improve text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table public.minimum_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  label text not null,
  habit_id uuid,
  position smallint not null default 0,
  unique (id, user_id),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete set null (habit_id)
);

create table public.minimum_logs (
  item_id uuid not null,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  date date not null,
  primary key (item_id, date),
  foreign key (item_id, user_id) references public.minimum_items (id, user_id) on delete cascade
);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  cost integer not null check (cost between 1 and 100000),
  category text not null default 'Entertainment',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.reward_redemptions (
  id uuid primary key,                         -- chosen by the client, so a retry is harmless
  user_id uuid not null references public.profiles on delete cascade,
  reward_id uuid not null references public.rewards on delete restrict,
  coins_spent integer not null check (coins_spent > 0),
  redeemed_at timestamptz not null default now()
);
create index on public.reward_redemptions (user_id, redeemed_at);

create table public.reward_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  key text not null,                           -- same keys as `LedgerEntry.key` in lib/types.ts
  source_type text not null check (source_type in ('task', 'habit', 'milestone', 'redemption')),
  source_id text not null,
  description text not null,
  xp_delta integer not null check (xp_delta >= 0),
  coin_delta integer not null,
  date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, key)
);
create index on public.reward_transactions (user_id, date);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (length(trim(body)) > 0),
  color smallint check (color >= 0),
  is_pinned boolean not null default false,
  space_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (space_id, user_id) references public.spaces (id, user_id) on delete set null (space_id)
);
create index on public.notes (user_id, updated_at);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (length(trim(title)) > 0),
  date date not null,
  time time not null,                          -- in the profile's time zone
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly')),
  task_id uuid,
  last_rang timestamp not null,                -- local time, like date and time
  is_waiting boolean not null default false,
  snoozed_until timestamptz,
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);
create index on public.reminders (user_id);

create table public.focus_sessions (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  started_at timestamptz not null,             -- also the session's id, so a retry is harmless
  ended_at timestamptz not null,
  date date not null,
  minutes smallint not null check (minutes > 0),
  task_id uuid,
  space_id uuid,
  primary key (user_id, started_at),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete set null (task_id),
  foreign key (space_id, user_id) references public.spaces (id, user_id) on delete set null (space_id)
);

-- ---------- Access ----------

do $$
declare t text;
begin
  foreach t in array array['categories', 'spaces', 'notes', 'reminders', 'focus_sessions', 'tasks', 'habits', 'habit_logs', 'daily_checkins', 'minimum_items', 'minimum_logs', 'rewards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['reward_redemptions', 'reward_transactions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "read own rows" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, time_zone, settings, coin_cap, gentle_day, last_seen) on public.profiles to authenticated;

create function public.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile();

-- ---------- Points ----------

-- Internal. Pays out once per key. Locks the profile so parallel requests take turns.
create function public.award(p_key text, p_type text, p_source text, p_title text, p_xp integer, p_coins integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  today date;
  earned integer;
begin
  select * into strict me from public.profiles where id = auth.uid() for update;
  if exists (select 1 from public.reward_transactions where user_id = me.id and key = p_key) then return; end if;
  today := (now() at time zone me.time_zone)::date;
  if p_type in ('task', 'habit') then
    select coalesce(sum(coin_delta), 0) into earned from public.reward_transactions
      where user_id = me.id and date = today and source_type in ('task', 'habit');
    p_coins := least(p_coins, greatest(0, me.coin_cap - earned));
  end if;
  insert into public.reward_transactions (user_id, key, source_type, source_id, description, xp_delta, coin_delta, date)
    values (me.id, p_key, p_type, p_source, p_title, p_xp, p_coins, today);
  update public.profiles set total_xp = total_xp + p_xp, coins = coins + p_coins where id = me.id;
end $$;

create function public.complete_task(p_task uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_task and user_id = auth.uid() for update;
  if not found then raise exception 'Task not found'; end if;
  if t.status = 'done' then return; end if;
  update public.tasks set status = 'done', completed_at = now() where id = t.id;
  perform public.award('task:' || t.id, 'task', t.id::text, t.title, t.xp_reward, t.coin_reward);
end $$;

create function public.complete_habit(p_habit uuid, p_date date) returns void language plpgsql security definer set search_path = '' as $$
declare
  h public.habits;
  tz text;
  week date := date_trunc('week', p_date)::date;  -- Monday
begin
  select * into h from public.habits where id = p_habit and user_id = auth.uid() for update;
  if not found or not h.is_active then raise exception 'Habit not found'; end if;
  select time_zone into tz from public.profiles where id = auth.uid();
  if p_date > (now() at time zone tz)::date or p_date < (h.created_at at time zone tz)::date
    or (h.frequency = 'weekdays' and not h.scheduled_days @> to_jsonb(extract(dow from p_date)::int))
    or (h.frequency = 'weekly' and exists (
      select 1 from public.habit_logs where habit_id = h.id and completion_date between week and week + 6 and completion_date <> p_date))
  then raise exception 'Habit is not scheduled for that date'; end if;
  insert into public.habit_logs (habit_id, user_id, completion_date) values (h.id, h.user_id, p_date) on conflict do nothing;
  perform public.award('habit:' || h.id || ':' || case when h.frequency = 'weekly' then week else p_date end,
    'habit', h.id::text, h.name, h.xp_reward, h.coin_reward);
end $$;

create function public.redeem_reward(p_reward uuid, p_redemption uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rewards;
  balance integer;
begin
  select coins into strict balance from public.profiles where id = auth.uid() for update;
  if exists (select 1 from public.reward_redemptions where id = p_redemption and user_id = auth.uid()) then return; end if;
  select * into r from public.rewards where id = p_reward and user_id = auth.uid();
  if not found or not r.is_active then raise exception 'Reward is not available'; end if;
  if balance < r.cost then raise exception 'Not enough coins'; end if;
  insert into public.reward_redemptions (id, user_id, reward_id, coins_spent) values (p_redemption, r.user_id, r.id, r.cost);
  perform public.award('redemption:' || p_redemption, 'redemption', r.id::text, r.name, 0, -r.cost);
end $$;

revoke execute on function public.award, public.create_profile, public.complete_task, public.complete_habit, public.redeem_reward from public, anon, authenticated;
grant execute on function public.complete_task, public.complete_habit, public.redeem_reward to authenticated;

-- Still to do when connecting: milestone awards. The list lives in lib/engine.ts; add a
-- function that checks each condition here before calling award('milestone:' || id, …).
