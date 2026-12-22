import { createClient } from "@supabase/supabase-js";
import { getLobbyCapability, type LobbyCapabilityRole } from "@/lib/lobby-capability";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublicKey = import.meta.env.VITE_SUPABASE_PUBLIC_KEY;

const createSupabaseClient = (capability?: string) => {
  if (!supabaseUrl || !supabasePublicKey) {
    throw new Error("Missing Supabase environment variables");
  }

  return createClient(supabaseUrl, supabasePublicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    ...(capability
      ? { global: { headers: { "x-lobby-capability": capability } } }
      : {}),
  });
};

const getSupabaseClient = async () => createSupabaseClient();

export async function getLobbyClient(
  lobbyId: string,
  playerId?: string,
  role?: LobbyCapabilityRole,
) {
  const capability = getLobbyCapability(lobbyId, playerId, role);
  return createSupabaseClient(capability?.token);
}

export default getSupabaseClient;
