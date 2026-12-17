-- 夜局 AI 司儀廳 (NightRoom AI) - Supabase Realtime Schema
-- Run this SQL inside your Supabase project's SQL Editor before deploying.

create table if not exists public.party_rooms (
  room_code text primary key,
  host_client_id text,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.party_actions (
  id bigserial primary key,
  room_code text not null,
  action_id text not null unique,
  player_id text not null,
  action_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_party_actions_room_created
  on public.party_actions (room_code, created_at desc);

create index if not exists idx_party_rooms_updated
  on public.party_rooms (updated_at desc);

-- Enable Row Level Security with open anonymous policies for frictionless QR party play
alter table public.party_rooms enable row level security;
alter table public.party_actions enable row level security;

drop policy if exists "Allow anonymous read party_rooms" on public.party_rooms;
create policy "Allow anonymous read party_rooms"
  on public.party_rooms for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow anonymous insert party_rooms" on public.party_rooms;
create policy "Allow anonymous insert party_rooms"
  on public.party_rooms for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow anonymous update party_rooms" on public.party_rooms;
create policy "Allow anonymous update party_rooms"
  on public.party_rooms for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow anonymous read party_actions" on public.party_actions;
create policy "Allow anonymous read party_actions"
  on public.party_actions for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow anonymous insert party_actions" on public.party_actions;
create policy "Allow anonymous insert party_actions"
  on public.party_actions for insert
  to anon, authenticated
  with check (true);

-- Enable Supabase Realtime Postgres Changes on both tables
alter publication supabase_realtime add table public.party_rooms;
alter publication supabase_realtime add table public.party_actions;
