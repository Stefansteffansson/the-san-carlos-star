-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Phones never talk to Supabase directly. Only the game server does, with the
-- secret key, so the tables are closed to everyone else.

create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_hash text not null,
  step integer not null default 0,
  hints integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  name text not null,
  name_key text not null,
  token_hash text not null,
  photo_url text,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (game_id, name_key)
);

create table if not exists found_clues (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  clue_id text not null,
  player_id uuid not null references players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (game_id, clue_id)
);

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  task_id text not null,
  url text not null,
  approved boolean not null,
  comment text not null,
  live boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  character_id text not null,
  question text not null,
  answer text not null,
  live boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists photos_game on photos (game_id, created_at);
create index if not exists messages_game on messages (game_id, created_at);

alter table games enable row level security;
alter table players enable row level security;
alter table found_clues enable row level security;
alter table photos enable row level security;
alter table messages enable row level security;

revoke all on games, players, found_clues, photos, messages from anon, authenticated;
grant all on games, players, found_clues, photos, messages to service_role;

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;
