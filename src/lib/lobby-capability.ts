export type LobbyCapabilityRole = "host" | "player";

export interface LobbyCapability {
  lobbyId: string;
  playerId: string;
  role: LobbyCapabilityRole;
  token: string;
}

const STORAGE_KEY = "yu-gi-oh-home.lobby-capabilities.v1";
const ACTIVE_PLAYER_PREFIX = "yu-gi-oh-home.active-lobby-player.v1:";

function readCapabilities(): LobbyCapability[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const capabilities: unknown = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(capabilities)) return [];
    return capabilities.filter(
      (item): item is LobbyCapability =>
        typeof item === "object" &&
        item !== null &&
        typeof item.lobbyId === "string" &&
        typeof item.playerId === "string" &&
        (item.role === "host" || item.role === "player") &&
        typeof item.token === "string",
    );
  } catch {
    return [];
  }
}

export function storeLobbyCapability(capability: LobbyCapability): void {
  if (typeof window === "undefined") return;

  const capabilities = readCapabilities().filter(
    (item) => !(item.lobbyId === capability.lobbyId && item.playerId === capability.playerId),
  );
  capabilities.push(capability);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(capabilities));
  } catch (error) {
    console.error("Could not persist lobby access on this device:", error);
    throw new Error("Lobby access could not be saved on this device");
  }
}

export function activateLobbyCapability(lobbyId: string, playerId: string): boolean {
  if (typeof window === "undefined") return false;

  const exists = readCapabilities().some(
    (item) => item.lobbyId === lobbyId && item.playerId === playerId,
  );
  if (!exists) return false;

  try {
    window.localStorage.setItem(`${ACTIVE_PLAYER_PREFIX}${lobbyId}`, playerId);
    return true;
  } catch {
    return false;
  }
}

export function getLobbyCapability(
  lobbyId: string,
  preferredPlayerId?: string,
  role?: LobbyCapabilityRole,
): LobbyCapability | null {
  const capabilities = readCapabilities().filter(
    (item) => item.lobbyId === lobbyId && (!role || item.role === role),
  );
  if (preferredPlayerId) {
    return capabilities.find((item) => item.playerId === preferredPlayerId) ?? null;
  }

  if (typeof window !== "undefined") {
    try {
      const activePlayerId = window.localStorage.getItem(`${ACTIVE_PLAYER_PREFIX}${lobbyId}`);
      if (activePlayerId) {
        const active = capabilities.find((item) => item.playerId === activePlayerId);
        if (active) return active;
      }
    } catch {
      // Fall through to the host/default capability.
    }
  }

  return capabilities.find((item) => item.role === "host") ?? capabilities[0] ?? null;
}

export function hasLobbyCapability(lobbyId: string, role?: LobbyCapabilityRole): boolean {
  return readCapabilities().some(
    (item) => item.lobbyId === lobbyId && (!role || item.role === role),
  );
}

export function forgetLobbyCapabilities(lobbyId: string): void {
  if (typeof window === "undefined") return;

  const capabilities = readCapabilities().filter((item) => item.lobbyId !== lobbyId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(capabilities));
    window.localStorage.removeItem(`${ACTIVE_PLAYER_PREFIX}${lobbyId}`);
  } catch (error) {
    console.error("Could not remove saved lobby access:", error);
  }
}
