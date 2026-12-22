-- Anonymous lobby access based on a per-device bearer capability.
-- Apply after the lobby tables and their feature columns have been created.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table if not exists private.lobby_capabilities (
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  player_id uuid not null references public.lobby_players(id) on delete cascade,
  role text not null check (role in ('host', 'player')),
  token_hash bytea primary key,
  created_at timestamptz not null default now(),
  unique (player_id)
);

revoke all on private.lobby_capabilities from public, anon, authenticated;

create or replace function private.capability_hash_from_request()
returns bytea
language plpgsql
stable
security definer
set search_path = pg_catalog, extensions, private
as $$
declare
  v_token text;
begin
  v_token := nullif(current_setting('request.headers', true)::jsonb ->> 'x-lobby-capability', '');
  if v_token is null or length(v_token) <> 64 then
    return null;
  end if;
  return extensions.digest(convert_to(v_token, 'UTF8'), 'sha256');
exception
  when invalid_text_representation then
    return null;
end;
$$;

create or replace function private.has_lobby_capability(p_lobby_id uuid, p_role text default null)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, private
as $$
  select exists (
    select 1
    from private.lobby_capabilities c
    where c.lobby_id = p_lobby_id
      and c.token_hash = private.capability_hash_from_request()
      and (p_role is null or c.role = p_role)
  );
$$;

create or replace function private.current_lobby_player_id(p_lobby_id uuid)
returns uuid
language sql
stable
security definer
set search_path = pg_catalog, private
as $$
  select c.player_id
  from private.lobby_capabilities c
  where c.lobby_id = p_lobby_id
    and c.token_hash = private.capability_hash_from_request()
  limit 1;
$$;

revoke all on function private.capability_hash_from_request() from public, anon, authenticated;
revoke all on function private.has_lobby_capability(uuid, text) from public, anon, authenticated;
revoke all on function private.current_lobby_player_id(uuid) from public, anon, authenticated;
grant execute on function private.has_lobby_capability(uuid, text) to anon, authenticated;

create or replace function public.verify_lobby_capability(
  p_lobby_id uuid,
  p_player_id uuid,
  p_role text
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, private
set row_security = off
as $$
  select p_role in ('host', 'player')
    and private.has_lobby_capability(p_lobby_id, p_role)
    and private.current_lobby_player_id(p_lobby_id) = p_player_id;
$$;

create or replace function public.create_lobby_with_capability(
  p_host_name text,
  p_avatar_url text,
  p_lobby_code text,
  p_max_life_points integer
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private, extensions
set row_security = off
as $$
declare
  v_lobby public.lobbies%rowtype;
  v_player public.lobby_players%rowtype;
  v_capability text;
begin
  if nullif(btrim(p_host_name), '') is null then
    raise exception 'Host name is required';
  end if;
  if p_max_life_points is null or p_max_life_points <= 0 then
    raise exception 'Max life points must be positive';
  end if;
  if p_lobby_code !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception 'Lobby code must be six valid characters';
  end if;

  insert into public.lobbies (host_user_id, lobby_code, max_life_points)
  values (null, upper(p_lobby_code), p_max_life_points)
  returning * into v_lobby;

  insert into public.lobby_players (
    lobby_id, player_name, is_host, life_points, avatar_url, active
  ) values (
    v_lobby.id, btrim(p_host_name), true, p_max_life_points, p_avatar_url, true
  )
  returning * into v_player;

  v_capability := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.lobby_capabilities (lobby_id, player_id, role, token_hash)
  values (
    v_lobby.id,
    v_player.id,
    'host',
    extensions.digest(convert_to(v_capability, 'UTF8'), 'sha256')
  );

  return jsonb_build_object(
    'lobby', to_jsonb(v_lobby),
    'player', to_jsonb(v_player),
    'capability', v_capability
  );
end;
$$;

create or replace function public.join_lobby_with_capability(
  p_lobby_code text,
  p_player_name text,
  p_avatar_url text,
  p_take_over_player_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private, extensions
set row_security = off
as $$
declare
  v_lobby public.lobbies%rowtype;
  v_player public.lobby_players%rowtype;
  v_capability text;
begin
  if nullif(btrim(p_player_name), '') is null then
    raise exception 'Player name is required';
  end if;
  if p_lobby_code !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception 'Lobby code must be six valid characters';
  end if;

  select * into v_lobby
  from public.lobbies
  where lobby_code = upper(p_lobby_code)
    and is_active is true
  for update;

  if not found then
    raise exception 'Active lobby not found';
  end if;

  if p_take_over_player_id is not null then
    perform set_config('app.lobby_capability_join', 'on', true);
    update public.lobby_players
    set active = true
    where id = p_take_over_player_id
      and lobby_id = v_lobby.id
      and is_host is false
      and active is false
    returning * into v_player;

    if not found then
      raise exception 'Inactive guest slot not found';
    end if;
    perform set_config('app.lobby_capability_join', 'off', true);

    delete from private.lobby_capabilities where player_id = v_player.id;
  else
    insert into public.lobby_players (
      lobby_id, player_name, is_host, life_points, avatar_url, active
    ) values (
      v_lobby.id,
      btrim(p_player_name),
      false,
      coalesce(v_lobby.max_life_points, 8000),
      p_avatar_url,
      true
    )
    returning * into v_player;
  end if;

  v_capability := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.lobby_capabilities (lobby_id, player_id, role, token_hash)
  values (
    v_lobby.id,
    v_player.id,
    'player',
    extensions.digest(convert_to(v_capability, 'UTF8'), 'sha256')
  );

  return jsonb_build_object(
    'lobby', to_jsonb(v_lobby),
    'player', to_jsonb(v_player),
    'capability', v_capability
  );
end;
$$;

revoke all on function public.verify_lobby_capability(uuid, uuid, text) from public;
revoke all on function public.create_lobby_with_capability(text, text, text, integer) from public;
revoke all on function public.join_lobby_with_capability(text, text, text, uuid) from public;
grant execute on function public.verify_lobby_capability(uuid, uuid, text) to anon, authenticated;
grant execute on function public.create_lobby_with_capability(text, text, text, integer) to anon, authenticated;
grant execute on function public.join_lobby_with_capability(text, text, text, uuid) to anon, authenticated;

create or replace function private.guard_lobby_capability_update()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, private
as $$
begin
  if private.has_lobby_capability(old.id, 'host') then
    return new;
  end if;

  if not private.has_lobby_capability(old.id, 'player') then
    raise exception 'A valid lobby capability is required';
  end if;

  if new.id is distinct from old.id
    or new.host_user_id is distinct from old.host_user_id
    or new.lobby_code is distinct from old.lobby_code
    or new.is_active is distinct from old.is_active
    or new.max_life_points is distinct from old.max_life_points then
    raise exception 'Player capabilities cannot change lobby ownership or settings';
  end if;

  return new;
end;
$$;

create or replace function private.guard_lobby_player_capability_update()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, private
as $$
declare
  v_actor_player_id uuid;
begin
  if current_setting('app.lobby_capability_join', true) = 'on' then
    return new;
  end if;

  if private.has_lobby_capability(old.lobby_id, 'host') then
    return new;
  end if;

  if not private.has_lobby_capability(old.lobby_id, 'player') then
    raise exception 'A valid lobby capability is required';
  end if;

  if new.id is distinct from old.id
    or new.lobby_id is distinct from old.lobby_id
    or new.is_host is distinct from old.is_host then
    raise exception 'Player capabilities cannot change player identity or host status';
  end if;

  if old.is_host is true and (
    new.player_name is distinct from old.player_name
    or new.avatar_url is distinct from old.avatar_url
    or new.life_points is distinct from old.life_points
    or new.active is distinct from old.active
  ) then
    raise exception 'Player capabilities cannot change host details';
  end if;

  v_actor_player_id := private.current_lobby_player_id(old.lobby_id);
  if new.active is distinct from old.active and v_actor_player_id is distinct from old.id then
    raise exception 'Player capabilities can only change their own presence';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_lobby_capability_update() from public;
revoke all on function private.guard_lobby_player_capability_update() from public;

drop trigger if exists guard_lobby_capability_update on public.lobbies;
create trigger guard_lobby_capability_update
before update on public.lobbies
for each row execute function private.guard_lobby_capability_update();

drop trigger if exists guard_lobby_player_capability_update on public.lobby_players;
create trigger guard_lobby_player_capability_update
before update on public.lobby_players
for each row execute function private.guard_lobby_player_capability_update();

alter table public.lobbies enable row level security;
alter table public.lobby_players enable row level security;

drop policy if exists lobbies_insert_anon on public.lobbies;
drop policy if exists lobbies_insert_authenticated on public.lobbies;
drop policy if exists lobbies_select_authenticated on public.lobbies;
drop policy if exists lobbies_update_host_only on public.lobbies;
drop policy if exists lobbies_select_active_or_capability on public.lobbies;
drop policy if exists lobbies_update_capability on public.lobbies;
drop policy if exists lobby_players_select_active_or_capability on public.lobby_players;
drop policy if exists lobby_players_update_capability on public.lobby_players;

create policy lobbies_select_active_or_capability
on public.lobbies for select to anon, authenticated
using (is_active is true or private.has_lobby_capability(id));

create policy lobbies_update_capability
on public.lobbies for update to anon, authenticated
using (private.has_lobby_capability(id))
with check (private.has_lobby_capability(id));

create policy lobby_players_select_active_or_capability
on public.lobby_players for select to anon, authenticated
using (
  exists (
    select 1 from public.lobbies l
    where l.id = lobby_players.lobby_id and l.is_active is true
  )
  or private.has_lobby_capability(lobby_id)
);

create policy lobby_players_update_capability
on public.lobby_players for update to anon, authenticated
using (private.has_lobby_capability(lobby_id))
with check (private.has_lobby_capability(lobby_id));

revoke all on public.lobbies, public.lobby_players from anon, authenticated;
grant select, update on public.lobbies, public.lobby_players to anon, authenticated;
