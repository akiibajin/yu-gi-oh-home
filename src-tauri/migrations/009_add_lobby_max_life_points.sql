alter table public.lobbies
  add column if not exists max_life_points integer not null default 8000
  check (max_life_points > 0);
