# Lobby Features Setup

## Database Migration Required

To enable the timer, best-of-3 matches, dice roller, duel history, and configurable starting life points, you need to apply the database migrations:

### Migration File

- `src-tauri/migrations/008_add_timer_and_match_tracking.sql`
- `src-tauri/migrations/009_add_lobby_max_life_points.sql`
- `src-tauri/migrations/010_lobby_capabilities.sql`
- `src-tauri/migrations/011_duel_history_capabilities.sql`

These migrations add the following fields and tables to your database:

**lobbies table:**

- `timer_seconds` - Tracks elapsed time
- `timer_running` - Whether timer is active
- `timer_last_update` - Last timer update timestamp
- `best_of` - Match format (1, 3, or 5)
- `current_game` - Current game number in the match
- `max_life_points` - Starting and maximum life points for the lobby (defaults to 8000)

**lobby_players table:**

- `games_won` - Number of games won in the match

**New tables:**

- `duel_history` - Records completed game results
- `dice_rolls` - Tracks coin flips and dice rolls

### How to Apply

If using Supabase, run the SQL in the Supabase SQL editor.

If using a local Postgres database:

```bash
psql -U your_user -d your_database -f src-tauri/migrations/008_add_timer_and_match_tracking.sql
psql -U your_user -d your_database -f src-tauri/migrations/009_add_lobby_max_life_points.sql
```

### Defensive Code

The components have been updated with defensive code to provide default values if the migration hasn't been run yet:

- Timer will default to 0 seconds, not running
- Match tracker will default to single game format
- Existing lobbies without `max_life_points` use 8000 LP
- Apply migration 009 before creating lobbies with configurable starting LP

Migration 010 must be applied last, after the base schema, timer/match and max-life-points migrations, and the presence-column change below. It enables RLS on `lobbies` and `lobby_players`, removes the old Auth-based lobby policies, and adds anonymous capability validation. The updated app requires these RPCs; applying the migration also blocks direct lobby writes from older app versions, so coordinate the database migration and app rollout.

The app stores each host/player capability in local storage and sends it in the `x-lobby-capability` request header. Capabilities are bearer secrets: do not copy them into URLs or logs. Reinstalling/clearing app data loses the saved host capability, so host re-entry from that device will no longer work.

The six-character lobby code remains the public admission code. Anyone who can join with that code can receive a player capability, including reclaiming an inactive guest slot; the code is not a secret for protecting an existing membership. Active lobbies and their player lists remain publicly readable to support lobby discovery and inactive-slot selection. These capabilities restrict direct table access to admitted lobby participants, but do not prevent public lobby admission or malicious changes by a participant.

Migration 010 only applies RLS to `lobbies` and `lobby_players`. Apply migration 011 after it to enable capability-scoped reads and guest inserts for `duel_history`. `dice_rolls` still needs a separate policy review if it is exposed through PostgREST.

After applying the migrations, restart the app to ensure all components load the new fields.

### Presence (required for inactive slot takeover)

To support guest presence tracking (active/inactive) and allow another device to take over an inactive guest slot, add an `active` column to `lobby_players`.

Run this in the Supabase SQL editor (or your Postgres database):

```sql
alter table public.lobby_players
	add column if not exists active boolean not null default true;

-- Optional but recommended for faster lookups.
create index if not exists lobby_players_lobby_id_active_idx
	 on public.lobby_players (lobby_id, active);
```

After adding the presence column, apply `src-tauri/migrations/010_lobby_capabilities.sql`, followed by `src-tauri/migrations/011_duel_history_capabilities.sql`. If migration 010 is already applied, apply only migration 011. For Supabase, run the needed migration file(s) in the SQL editor in this order. For local Postgres, apply them with:

```bash
psql -U your_user -d your_database -f src-tauri/migrations/010_lobby_capabilities.sql
psql -U your_user -d your_database -f src-tauri/migrations/011_duel_history_capabilities.sql
```

## New Features

### 🕐 Timer

- Start/pause/reset controls
- Syncs across all players in real-time
- Available on both host and guest views

### 🏆 Match Tracking

- Configure match format: Single Game, Best of 3, or Best of 5
- Visual win tracker for each player
- Guest can report game results
- Automatically advances to next game

### 🎲 Dice Roller & Coin Flip

- Coin flip (Heads/Tails)
- D6 dice roll (1-6)
- D20 dice roll (1-20)
- Shows recent roll history

### 📊 Duel History

- Records all completed games
- Shows winner, final life points, duration
- Visible to all players

### 🔑 Host Re-entry

- Hosts can now re-enter their lobby from the lobby list
- Click "Enter as Host" to return to your active lobby
