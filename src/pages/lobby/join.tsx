import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardBody, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getLobbyByCode, getLobbyPlayers, joinLobby } from "@/lib/lobby";
import { AvatarSelector } from "@/components/avatar-selector";
import { QrCodeIcon, UsersIcon } from "lucide-react";
import { getSafeAvatarImages, PLAYERS_IMAGES } from "@/lib/avatars";
import type { LobbyPlayer } from "@/lib/lobby";
import { QRScanner } from "@/components/qr-scanner";
import { toast } from "sonner";
import { activateLobbyCapability } from "@/lib/lobby-capability";

export default function JoinLobby() {
  const isDev = import.meta.env.DEV;
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [lobbyCode, setLobbyCode] = useState(search.get("code") ?? "");
  const [selectedAvatar, setSelectedAvatar] = useState(Object.keys(PLAYERS_IMAGES)[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [inactiveSlots, setInactiveSlots] = useState<LobbyPlayer[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string>("");

  const handleJoinLobby = async () => {
    if (!selectedAvatar.trim()) {
      setError("Selecciona un avatar");
      return;
    }

    if (!lobbyCode.trim()) {
      setError("Ingresa un código de sala");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await joinLobby(lobbyCode.trim(), selectedAvatar);

      if (result) {
        activateLobbyCapability(result.lobby.id, result.player.id);
        const url = `/lobby/guest/${result.lobby.id}?playerId=${result.player.id}`;
        if (isDev) console.log("Navigating to:", url);
        await navigate(url);
      } else {
        setError("No se encontró la sala o ya no está activa. Verifica el código.");
      }
    } catch (err) {
      console.error("Error joining lobby:", err);
      setError("Ocurrió un error. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleReclaimSlot = async (slotPlayerId: string) => {
    if (!lobbyCode.trim()) {
      setError("Ingresa un código de sala");
      return;
    }
    setLoading(true);
    setError("");
    try {
      // Reclaim existing inactive slot; does not create a new lobby_players row.
      const result = await joinLobby(lobbyCode.trim(), selectedAvatar, undefined, slotPlayerId);
      if (!result) {
        setError("No se pudo reingresar. Puede que el jugador ya esté activo.");
        return;
      }
      activateLobbyCapability(result.lobby.id, result.player.id);
      const url = `/lobby/guest/${result.lobby.id}?playerId=${result.player.id}`;
      await navigate(url);
    } catch (err) {
      console.error("Error reclaiming slot:", err);
      setError("Ocurrió un error. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleQRScan = (scannedCode: string) => {
    setLobbyCode(scannedCode.toUpperCase());
    setShowScanner(false);
  };
  useEffect(() => {
    let cancelled = false;
    const code = lobbyCode.trim().toUpperCase();
    setSlotsError("");
    if (code.length !== 6) {
      setInactiveSlots([]);
      return;
    }

    const load = async () => {
      setLoadingSlots(true);
      try {
        const lobby = await getLobbyByCode(code);
        if (!lobby) {
          if (!cancelled) setInactiveSlots([]);
          return;
        }
        const players = await getLobbyPlayers(lobby.id);
        const inactive = players.filter((p) => !p.is_host && p.active === false);
        if (!cancelled) setInactiveSlots(inactive);
      } catch {
        if (!cancelled) setSlotsError("No se pudieron cargar los cupos.");
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };
    void load();

    return () => {
      cancelled = true;
    };
  }, [lobbyCode]);
  useEffect(() => {
    if (error) toast(error);
  }, [error]);
  return (
    <div className="flex flex-1 flex-col lg:flex-row size-full items-center gap-4 justify-center sm:p-4">
      <Card className="w-full max-h-[95%] lg:max-h-[98%] lg:gap-0 md:max-w-xl lg:max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <UsersIcon className="w-6 h-6 text-amber-400" />
            <CardTitle>Unirse a una sala</CardTitle>
            <Badge variant="purple">Invitado</Badge>
          </div>
        </CardHeader>
        <CardBody className="overflow-auto">
          <div className="space-y-5 flex flex-col">
            <p>
              Personaje seleccionado: <span className="text-amber-200">{selectedAvatar}</span>
            </p>

            <div className="space-y-2">
              <label className="text-sm font-medium text-amber-100" htmlFor="lobbyCode">
                Código de sala
              </label>
              <div className="flex gap-2">
                <Input
                  id="lobbyCode"
                  type="text"
                  placeholder="Ingresa el código de 6 caracteres"
                  value={lobbyCode}
                  onInput={(e) => {
                    const value = (e.target as HTMLInputElement).value;
                    setLobbyCode(value.toUpperCase());
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      void handleJoinLobby();
                    }
                  }}
                  maxLength={6}
                  disabled={loading}
                  className="uppercase flex-1"
                />
                <Button
                  variant="primary"
                  onClick={() => setShowScanner(true)}
                  disabled={loading}
                  type="button"
                >
                  <QrCodeIcon className="size-6" />
                </Button>
              </div>
            </div>

            <AvatarSelector selectedAvatar={selectedAvatar} onSelectAvatar={setSelectedAvatar} />
          </div>
        </CardBody>
        <CardFooter className="flex flex-col xl:flex-row pt-0 gap-2">
          <Button
            onClick={handleJoinLobby}
            disabled={loading || !selectedAvatar.trim() || !lobbyCode.trim()}
            className="w-full lg:w-auto"
          >
            {loading ? "Uniéndose..." : "Unirse a la sala"}
          </Button>
          <Link to={"/lobby/create"}>
            <Button variant="secondary" className="w-full lg:w-auto text-[10px]">
              Crear una sala nueva
            </Button>
          </Link>
        </CardFooter>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Lista de Usuarios inactivos</CardTitle>
        </CardHeader>
        <CardBody>
          {loadingSlots ? (
            <div className="text-sm text-amber-200/70">Buscando cupos inactivos...</div>
          ) : null}
          {slotsError ? <div className="text-sm text-red-200">{slotsError}</div> : null}
          {inactiveSlots.length > 0 ? (
            <div className="space-y-3 rounded-lg border border-amber-900/30 bg-black/20 p-3">
              <div className="text-sm text-amber-200/70">
                Cupos inactivos disponibles (reingresar):
              </div>
              <div className="grid grid-cols-1 gap-2">
                {inactiveSlots.map((p) => {
                  const avatar = getSafeAvatarImages(p.player_name || p.avatar_url);
                  return (
                    <Button
                      key={p.id}
                      variant="primary"
                      onClick={() => handleReclaimSlot(p.id)}
                      disabled={loading}
                      className="w-auto py-2 gap-3"
                    >
                      <img
                        src={avatar.standing}
                        alt={p.player_name}
                        className="h-10 w-10 object-contain"
                      />
                      <span className="truncate">{p.player_name}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>
      {showScanner && <QRScanner onScan={handleQRScan} onClose={() => setShowScanner(false)} />}
    </div>
  );
}
