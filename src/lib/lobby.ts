import getSupabaseClient, { getLobbyClient } from "@/config/supabase";
import {
  forgetLobbyCapabilities,
  storeLobbyCapability,
  type LobbyCapabilityRole,
} from "@/lib/lobby-capability";
import type { SoundboardSound } from "@/lib/sfx";

export const DEFAULT_MAX_LIFE_POINTS = 8000;

export interface Lobby {
  id: string;
  host_user_id: string | null;
  lobby_code: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  timer_seconds: number;
  timer_running: boolean;
  timer_last_update: string;
  best_of: number;
  current_game: number;
  /** Maximum and starting LP; defaults for lobbies created before this field existed. */
  max_life_points?: number | null;
}

export interface LobbyPlayer {
  id: string;
  lobby_id: string;
  player_name: string;
  life_points: number;
  is_host: boolean;
  avatar_url: string | null;
  /** Presence flag; requires DB column `lobby_players.active` (boolean). */
  active?: boolean | null;
  created_at: string;
  updated_at: string;
  games_won: number;
}

export type LobbyMediaMessage = { action: "stop" } | { action: "play"; media: SoundboardSound };

export interface DuelHistory {
  id: string;
  lobby_id: string;
  game_number: number;
  winner_player_id: string | null;
  duration_seconds: number | null;
  host_final_lp: number | null;
  guest_final_lp: number | null;
  completed_at: string;
  notes: string | null;
}

export interface DiceRoll {
  id: string;
  lobby_id: string;
  player_id: string | null;
  player_name: string | null;
  roll_type: "coin" | "d6" | "d20";
  result: string;
  rolled_at: string;
}

export async function verifyLobbyCapability(
  lobbyId: string,
  playerId: string,
  role: LobbyCapabilityRole,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, playerId, role);
    const { data, error } = await client.rpc("verify_lobby_capability", {
      p_lobby_id: lobbyId,
      p_player_id: playerId,
      p_role: role,
    });
    return !error && data === true;
  } catch (error) {
    console.error("Error verifying lobby capability:", error);
    return false;
  }
}

// Get all active lobbies
export async function getActiveLobbies(): Promise<Lobby[]> {
  try {
    const client = await getSupabaseClient();
    const { data, error } = await client
      .from("lobbies")
      .select()
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching active lobbies:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getActiveLobbies:", error);
    return [];
  }
}

// Generate a random 6-character lobby code
function generateLobbyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Create a new lobby
export async function createLobby(
  hostName: string,
  avatarUrl?: string,
  maxLifePoints = DEFAULT_MAX_LIFE_POINTS,
): Promise<{ lobby: Lobby; player: LobbyPlayer } | null> {
  try {
    const client = await getSupabaseClient();
    const { data, error } = await client.rpc("create_lobby_with_capability", {
      p_host_name: hostName,
      p_avatar_url: avatarUrl ?? null,
      p_lobby_code: generateLobbyCode(),
      p_max_life_points: maxLifePoints,
    });

    if (error || !data) {
      console.error("Error creating lobby:", error);
      return null;
    }

    const result = data as unknown as {
      lobby: Lobby;
      player: LobbyPlayer;
      capability: string;
    };
    if (!result.lobby?.id || !result.player?.id || !result.capability) {
      console.error("Lobby creation returned an invalid capability response");
      return null;
    }

    storeLobbyCapability({
      lobbyId: result.lobby.id,
      playerId: result.player.id,
      role: "host",
      token: result.capability,
    });
    return { lobby: result.lobby, player: result.player };
  } catch (error) {
    console.error("Error in createLobby:", error);
    return null;
  }
}

// Get lobby by code
export async function getLobbyByCode(lobbyCode: string): Promise<Lobby | null> {
  try {
    const client = await getSupabaseClient();
    const { data, error } = await client
      .from("lobbies")
      .select()
      .eq("lobby_code", lobbyCode.toUpperCase())
      .eq("is_active", true)
      .single();

    if (error) {
      console.error("Error fetching lobby by code:", error);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Error in getLobbyByCode:", error);
    return null;
  }
}

// Join an existing lobby
export async function joinLobby(
  lobbyCode: string,
  playerName: string,
  avatarUrl?: string,
  takeOverPlayerId?: string,
): Promise<{ lobby: Lobby; player: LobbyPlayer } | null> {
  try {
    const client = await getSupabaseClient();
    const { data, error } = await client.rpc("join_lobby_with_capability", {
      p_lobby_code: lobbyCode.toUpperCase(),
      p_player_name: playerName,
      p_avatar_url: avatarUrl ?? null,
      p_take_over_player_id: takeOverPlayerId ?? null,
    });

    if (error || !data) {
      console.error("Error joining lobby:", error);
      return null;
    }

    const result = data as unknown as {
      lobby: Lobby;
      player: LobbyPlayer;
      capability: string;
    };
    if (!result.lobby?.id || !result.player?.id || !result.capability) {
      console.error("Lobby join returned an invalid capability response");
      return null;
    }

    storeLobbyCapability({
      lobbyId: result.lobby.id,
      playerId: result.player.id,
      role: "player",
      token: result.capability,
    });
    return { lobby: result.lobby, player: result.player };
  } catch (error) {
    console.error("Error in joinLobby:", error);
    return null;
  }
}

export async function setPlayerActive(
  lobbyId: string,
  playerId: string,
  active: boolean,
  actorPlayerId?: string,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, actorPlayerId);
    const { data, error } = await client
      .from("lobby_players")
      .update({ active })
      .eq("id", playerId)
      .eq("lobby_id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error updating player active:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in setPlayerActive:", error);
    return false;
  }
}

export async function updatePlayerAvatar(
  lobbyId: string,
  playerId: string,
  avatarKey: string,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    // Compatibility: the UI historically treats `player_name` as avatar key.
    const { data, error } = await client
      .from("lobby_players")
      .update({ player_name: avatarKey, avatar_url: avatarKey })
      .eq("id", playerId)
      .eq("lobby_id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error updating player avatar:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in updatePlayerAvatar:", error);
    return false;
  }
}

// Get all players in a lobby
export async function getLobbyPlayers(lobbyId: string): Promise<LobbyPlayer[]> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("lobby_players")
      .select()
      .eq("lobby_id", lobbyId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching lobby players:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getLobbyPlayers:", error);
    return [];
  }
}

// Update player life points
export async function updatePlayerLifePoints(
  lobbyId: string,
  playerId: string,
  lifePoints: number,
  actorPlayerId?: string,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, actorPlayerId);
    const { data, error } = await client
      .from("lobby_players")
      .update({ life_points: lifePoints })
      .eq("id", playerId)
      .eq("lobby_id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error updating life points:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in updatePlayerLifePoints:", error);
    return false;
  }
}

// Subscribe to lobby player changes
export async function subscribeLobbyPlayers(
  lobbyId: string,
  callback: (players: LobbyPlayer[]) => void,
) {
  try {
    const client = await getLobbyClient(lobbyId);

    const channel = client
      .channel(`lobby_${lobbyId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "lobby_players",
          filter: `lobby_id=eq.${lobbyId}`,
        },
        async () => {
          // Fetch updated players
          const players = await getLobbyPlayers(lobbyId);
          callback(players);
        },
      )
      .subscribe();

    return channel;
  } catch (error) {
    console.error("Error in subscribeLobbyPlayers:", error);
    return null;
  }
}

// Close a lobby
export async function closeLobby(lobbyId: string): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, undefined, "host");
    const { data, error } = await client
      .from("lobbies")
      .update({ is_active: false })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error closing lobby:", error);
      return false;
    }

    forgetLobbyCapabilities(lobbyId);
    return true;
  } catch (error) {
    console.error("Error in closeLobby:", error);
    return false;
  }
}

// Get lobby by id
export async function getLobby(lobbyId: string): Promise<Lobby | null> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client.from("lobbies").select().eq("id", lobbyId).single();

    if (error) {
      console.error("Error fetching lobby:", error);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Error in getLobby:", error);
    return null;
  }
}

// Timer controls
export async function startTimer(lobbyId: string): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("lobbies")
      .update({
        timer_running: true,
        timer_last_update: new Date().toISOString(),
      })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error starting timer:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in startTimer:", error);
    return false;
  }
}

export async function pauseTimer(lobbyId: string): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const lobby = await getLobby(lobbyId);
    if (!lobby) return false;

    // Calculate elapsed time since last update
    const now = new Date();
    const lastUpdate = new Date(lobby.timer_last_update);
    const elapsedSeconds = Math.floor((now.getTime() - lastUpdate.getTime()) / 1000);
    const newSeconds = lobby.timer_seconds + (lobby.timer_running ? elapsedSeconds : 0);

    const { data, error } = await client
      .from("lobbies")
      .update({
        timer_running: false,
        timer_seconds: newSeconds,
        timer_last_update: now.toISOString(),
      })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error pausing timer:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in pauseTimer:", error);
    return false;
  }
}

export async function resetTimer(lobbyId: string): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("lobbies")
      .update({
        timer_seconds: 0,
        timer_running: false,
        timer_last_update: new Date().toISOString(),
      })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error resetting timer:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in resetTimer:", error);
    return false;
  }
}

// Subscribe to lobby changes (for timer updates)
export async function subscribeLobby(lobbyId: string, callback: (lobby: Lobby) => void) {
  try {
    const client = await getLobbyClient(lobbyId);

    const channel = client
      .channel(`lobby_meta_${lobbyId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "lobbies",
          filter: `id=eq.${lobbyId}`,
        },
        async () => {
          const lobby = await getLobby(lobbyId);
          if (lobby) callback(lobby);
        },
      )
      .subscribe();

    return channel;
  } catch (error) {
    console.error("Error in subscribeLobby:", error);
    return null;
  }
}

const LOBBY_MEDIA_CHANNEL = (lobbyId: string) => `lobby_media_${lobbyId}`;

function isLobbyMediaMessage(value: unknown): value is LobbyMediaMessage {
  if (typeof value !== "object" || value === null || !("action" in value)) return false;
  if (value.action === "stop") return true;
  if (value.action !== "play" || !("media" in value)) return false;

  const media = value.media;
  if (
    typeof media !== "object" ||
    media === null ||
    !("url" in media) ||
    !("name" in media) ||
    !("category" in media) ||
    !("id" in media) ||
    !("kind" in media) ||
    typeof media.url !== "string" ||
    typeof media.name !== "string" ||
    typeof media.category !== "string" ||
    typeof media.id !== "string" ||
    (media.kind !== "audio" && media.kind !== "video")
  ) {
    return false;
  }

  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) return false;
    const mediaUrl = new URL(media.url);
    const expectedOrigin = new URL(supabaseUrl).origin;
    const allowedExtension =
      media.kind === "video"
        ? /\.(?:mp4|webm|ogv|mov|m4v)$/i
        : /\.(?:mpeg|mp3|wav|ogg|oga|m4a|aac)$/i;
    return (
      mediaUrl.origin === expectedOrigin &&
      mediaUrl.pathname.startsWith("/storage/v1/object/public/media/") &&
      allowedExtension.test(mediaUrl.pathname)
    );
  } catch {
    return false;
  }
}

export async function sendLobbyMedia(
  lobbyId: string,
  playerId: string,
  message: LobbyMediaMessage,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, playerId, "player");
    const channel = client.channel(LOBBY_MEDIA_CHANNEL(lobbyId));
    try {
      const subscribed = await new Promise<boolean>((resolve) => {
        channel.subscribe((status) => {
          if (status === "SUBSCRIBED") resolve(true);
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            resolve(false);
          }
        });
      });
      if (!subscribed) return false;

      const status = await channel.send({
        type: "broadcast",
        event: "media",
        payload: message,
      });
      if (status !== "ok") console.error("Error sending lobby media:", status);
      return status === "ok";
    } finally {
      await channel.unsubscribe();
    }
  } catch (error) {
    console.error("Error sending lobby media:", error);
    return false;
  }
}

export async function subscribeLobbyMedia(
  lobbyId: string,
  hostPlayerId: string | null,
  callback: (message: LobbyMediaMessage) => void,
) {
  try {
    const client = await getLobbyClient(lobbyId, hostPlayerId ?? undefined, "host");
    return client
      .channel(LOBBY_MEDIA_CHANNEL(lobbyId))
      .on("broadcast", { event: "media" }, ({ payload }) => {
        if (isLobbyMediaMessage(payload)) callback(payload);
      })
      .subscribe();
  } catch (error) {
    console.error("Error subscribing to lobby media:", error);
    return null;
  }
}

// Match tracking
export async function recordGameResult(
  lobbyId: string,
  winnerId: string,
  hostFinalLp: number,
  guestFinalLp: number,
  durationSeconds: number,
  actorPlayerId: string,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId, actorPlayerId, "player");
    const lobby = await getLobby(lobbyId);
    if (!lobby) return false;

    // Only allow a player from this lobby to be recorded as the winner.
    const winner = await client
      .from("lobby_players")
      .select("id, games_won")
      .eq("id", winnerId)
      .eq("lobby_id", lobbyId)
      .single();

    if (winner.error || !winner.data) {
      console.error("Error finding duel winner:", winner.error);
      return false;
    }

    // Record in duel history
    const { error: historyError } = await client.from("duel_history").insert({
      lobby_id: lobbyId,
      game_number: lobby.current_game,
      winner_player_id: winnerId,
      duration_seconds: durationSeconds,
      host_final_lp: hostFinalLp,
      guest_final_lp: guestFinalLp,
    });

    if (historyError) {
      console.error("Error recording duel history:", historyError);
      return false;
    }

    // Update winner's game count
    const { data: winnerUpdate, error: winnerUpdateError } = await client
      .from("lobby_players")
      .update({ games_won: (winner.data.games_won || 0) + 1 })
      .eq("id", winnerId)
      .eq("lobby_id", lobbyId)
      .select("id")
      .maybeSingle();

    if (winnerUpdateError || !winnerUpdate) {
      console.error("Error updating winner's game count:", winnerUpdateError);
      return false;
    }

    // Update current game number
    const newGameNumber = lobby.current_game + 1;
    if (newGameNumber <= lobby.best_of) {
      const { data: gameUpdate, error: gameUpdateError } = await client
        .from("lobbies")
        .update({ current_game: newGameNumber })
        .eq("id", lobbyId)
        .select("id")
        .maybeSingle();
      if (gameUpdateError || !gameUpdate) {
        console.error("Error updating current game:", gameUpdateError);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error("Error in recordGameResult:", error);
    return false;
  }
}

export async function updateMatchFormat(lobbyId: string, bestOf: number): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("lobbies")
      .update({ best_of: bestOf, current_game: 1 })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Error updating match format:", error);
      return false;
    }

    // Reset all player game counts
    const { data: resetPlayers, error: resetPlayersError } = await client
      .from("lobby_players")
      .update({ games_won: 0 })
      .eq("lobby_id", lobbyId)
      .select("id");
    if (resetPlayersError || !resetPlayers?.length) {
      console.error("Error resetting player game counts:", resetPlayersError);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in updateMatchFormat:", error);
    return false;
  }
}

export async function resetMatch(lobbyId: string): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data: lobby, error: fetchLobbyError } = await client
      .from("lobbies")
      .select("max_life_points")
      .eq("id", lobbyId)
      .single();

    if (fetchLobbyError || !lobby) {
      console.error("Error fetching lobby for match reset:", fetchLobbyError);
      return false;
    }

    const maxLifePoints = lobby.max_life_points ?? DEFAULT_MAX_LIFE_POINTS;
    const { data: lobbyUpdate, error: lobbyError } = await client
      .from("lobbies")
      .update({ current_game: 1 })
      .eq("id", lobbyId)
      .select("id")
      .maybeSingle();

    if (lobbyError || !lobbyUpdate) {
      console.error("Error resetting match (lobby):", lobbyError);
      return false;
    }

    const { data: playersUpdated, error: playersError } = await client
      .from("lobby_players")
      .update({ games_won: 0, life_points: maxLifePoints })
      .eq("lobby_id", lobbyId)
      .select("id");

    if (playersError || !playersUpdated?.length) {
      console.error("Error resetting match (players):", playersError);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in resetMatch:", error);
    return false;
  }
}

// Dice rolls and coin flips
export async function recordDiceRoll(
  lobbyId: string,
  playerId: string | null,
  playerName: string | null,
  rollType: "coin" | "d6" | "d20",
  result: string,
): Promise<boolean> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { error } = await client.from("dice_rolls").insert({
      lobby_id: lobbyId,
      player_id: playerId,
      player_name: playerName,
      roll_type: rollType,
      result,
    });

    if (error) {
      console.error("Error recording dice roll:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in recordDiceRoll:", error);
    return false;
  }
}

export async function getDiceRolls(lobbyId: string): Promise<DiceRoll[]> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("dice_rolls")
      .select()
      .eq("lobby_id", lobbyId)
      .order("rolled_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Error fetching dice rolls:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getDiceRolls:", error);
    return [];
  }
}

// Duel history
export async function getDuelHistory(lobbyId: string): Promise<DuelHistory[]> {
  try {
    const client = await getLobbyClient(lobbyId);
    const { data, error } = await client
      .from("duel_history")
      .select()
      .eq("lobby_id", lobbyId)
      .order("completed_at", { ascending: false });

    if (error) {
      console.error("Error fetching duel history:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in getDuelHistory:", error);
    return [];
  }
}

// Get host player for a lobby
export async function getHostPlayer(lobbyId: string): Promise<LobbyPlayer | null> {
  try {
    const client = await getLobbyClient(lobbyId, undefined, "host");
    const { data, error } = await client
      .from("lobby_players")
      .select()
      .eq("lobby_id", lobbyId)
      .eq("is_host", true)
      .single();

    if (error) {
      console.error("Error fetching host player:", error);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Error in getHostPlayer:", error);
    return null;
  }
}
