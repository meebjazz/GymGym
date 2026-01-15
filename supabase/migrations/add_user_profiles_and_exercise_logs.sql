-- =====================================================
-- Migration: User Profiles & Exercise Logs
-- Purpose: Store user goals, experience levels, and exercise history
-- =====================================================

-- User profiles table (goal + experience + last active tracking)
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal text not null check (goal in ('build_muscle', 'lose_fat', 'get_stronger', 'gain_weight', 'improve_fitness', 'athletic_performance', 'general_health')),
  experience_level text not null check (experience_level in ('new', 'beginner', 'intermediate', 'advanced', 'returning')),
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

-- Enable RLS
alter table public.user_profiles enable row level security;

-- Users can only read/write their own profile
create policy "user_profiles_select_own"
  on public.user_profiles
  for select
  using (auth.uid() = user_id);

create policy "user_profiles_insert_own"
  on public.user_profiles
  for insert
  with check (auth.uid() = user_id);

create policy "user_profiles_update_own"
  on public.user_profiles
  for update
  using (auth.uid() = user_id);

-- Exercise logs table (track individual exercise performance)
create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  equipment_id text,
  gym_id uuid references public.gym_locations(id) on delete set null,
  sets_completed integer not null default 0,
  reps_completed integer not null default 0,
  weight_used numeric(10,2),
  duration_seconds integer,
  completed_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

-- Enable RLS
alter table public.exercise_logs enable row level security;

-- Users can only read/write their own logs
create policy "exercise_logs_select_own"
  on public.exercise_logs
  for select
  using (auth.uid() = user_id);

create policy "exercise_logs_insert_own"
  on public.exercise_logs
  for insert
  with check (auth.uid() = user_id);

-- Index for fast lookups by user + exercise
create index if not exists idx_exercise_logs_user_exercise 
  on public.exercise_logs(user_id, exercise_id, completed_at desc);

-- Index for getting recent logs
create index if not exists idx_exercise_logs_user_recent 
  on public.exercise_logs(user_id, completed_at desc);

-- Function to get suggested weight for an exercise
create or replace function get_suggested_weight(p_user_id uuid, p_exercise_id text)
returns table(
  last_weight numeric,
  last_reps integer,
  last_sets integer,
  last_completed_at timestamptz
) as $$
begin
  return query
  select 
    el.weight_used,
    el.reps_completed,
    el.sets_completed,
    el.completed_at
  from public.exercise_logs el
  where el.user_id = p_user_id
    and el.exercise_id = p_exercise_id
  order by el.completed_at desc
  limit 1;
end;
$$ language plpgsql security definer;

-- Function to update last_active_at on user_profiles
create or replace function update_user_last_active()
returns trigger as $$
begin
  update public.user_profiles
  set last_active_at = now(), updated_at = now()
  where user_id = NEW.user_id;
  return NEW;
end;
$$ language plpgsql security definer;

-- Trigger to update last_active when user logs an exercise
create trigger on_exercise_log_insert
  after insert on public.exercise_logs
  for each row
  execute function update_user_last_active();
