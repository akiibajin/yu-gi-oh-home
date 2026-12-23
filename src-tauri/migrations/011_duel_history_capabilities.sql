-- Scope duel history access to admitted lobby participants.
-- Apply after 010_lobby_capabilities.sql.

alter table public.duel_history enable row level security;

drop policy if exists duel_history_select_capability on public.duel_history;
drop policy if exists duel_history_insert_player_capability on public.duel_history;

create policy duel_history_select_capability
on public.duel_history for select to anon, authenticated
using (private.has_lobby_capability(lobby_id));

create policy duel_history_insert_player_capability
on public.duel_history for insert to anon, authenticated
with check (
  private.has_lobby_capability(lobby_id, 'player')
  and exists (
    select 1
    from public.lobby_players p
    where p.id = duel_history.winner_player_id
      and p.lobby_id = duel_history.lobby_id
  )
);

grant select, insert on public.duel_history to anon, authenticated;
