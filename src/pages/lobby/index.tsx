import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { closeLobby, getActiveLobbies, getHostPlayer, type Lobby } from "@/lib/lobby";
import { RefreshCwIcon, ShieldIcon, UsersIcon, MonitorPlayIcon, UserIcon } from "lucide-react";
import { activateLobbyCapability, hasLobbyCapability } from "@/lib/lobby-capability";

export default function LobbyIndex() {
  const navigate = useNavigate();
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [closeTargetId, setCloseTargetId] = useState<string | null>(null);
  const [closingLobby, setClosingLobby] = useState(false);

  const loadLobbies = async () => {
    setLoading(true);
    setError("");
    const data = await getActiveLobbies();
    setLobbies(data);
    setLoading(false);
  };

  useEffect(() => {
    void loadLobbies();
  }, []);

  const handleCloseLobby = (lobbyId: string) => {
    setCloseTargetId(lobbyId);
    setCloseDialogOpen(true);
  };

  const confirmCloseLobby = async () => {
    if (!closeTargetId || closingLobby) return;
    setClosingLobby(true);
    try {
      const ok = await closeLobby(closeTargetId);
      if (!ok) {
        setError("No se pudo cerrar la sala. Inténtalo de nuevo.");
        return;
      }

      setLobbies((prev) => prev.filter((lobby) => lobby.id !== closeTargetId));
      setCloseDialogOpen(false);
      setCloseTargetId(null);
    } finally {
      setClosingLobby(false);
    }
  };
  const handleEnterAsGuest = async (lobbyCode: string) => {
    await navigate(`/lobby/join?code=${lobbyCode}`);
  };
  const handlePreviewHostDisplay = async (lobby: Lobby) => {
    const url = `/lobby/host/${lobby.id}?code=${encodeURIComponent(lobby.lobby_code)}&mockPlayers=8`;
    await navigate(url);
  };

  const handleEnterAsHost = async (lobby: Lobby) => {
    // Get the host player for this lobby
    const hostPlayer = await getHostPlayer(lobby.id);
    if (!hostPlayer) {
      setError("No se pudo encontrar al anfitrión de esta sala.");
      return;
    }

    if (!activateLobbyCapability(lobby.id, hostPlayer.id)) {
      setError("No se encontró la credencial de anfitrión guardada en este dispositivo.");
      return;
    }

    // Navigate to host display
    const url = `/lobby/host/${lobby.id}?code=${lobby.lobby_code}&playerId=${hostPlayer.id}`;
    await navigate(url);
  };

  return (
    <div className="flex size-full min-w-0 flex-1 items-center justify-center space-y-6">
      <Card className="w-full min-w-0 max-w-5xl">
        <CardHeader className="px-0 pt-0">
          <div className="items-start lg:items-center flex justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <ShieldIcon className="w-6 h-6 text-amber-400" />
              <CardTitle>Salas activas</CardTitle>
              {!loading && lobbies.length > 0 && <Badge>{lobbies.length}</Badge>}
            </div>
            <Button
              variant="primary"
              className="py-2 px-3"
              onClick={loadLobbies}
              disabled={loading}
            >
              <RefreshCwIcon className={`w-4 h-4 lg:mr-2 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden lg:block">Actualizar</span>
            </Button>
          </div>
        </CardHeader>
        <CardBody className="flex w-full min-w-0 flex-col gap-4 md:p-8 lg:gap-6">
          {error && (
            <div className="p-4 bg-red-950/30 border border-red-900/50 rounded-lg">
              <Badge variant="danger" className="mb-2">
                Error
              </Badge>
              <p className="text-sm text-red-200">{error}</p>
            </div>
          )}
          {loading && (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={i} className="w-full h-32" />
              ))}
            </div>
          )}
          {!loading && lobbies.length === 0 && (
            <div className="text-center py-12 px-1 lg:px-4 bg-black/20 rounded-lg border border-amber-900/20">
              <UsersIcon className="w-12 h-12 mx-auto mb-3 text-amber-700/50" />
              <p className="mx-auto max-w-36 text-sm md:max-w-none md:text-base text-muted-foreground">
                No se encontraron salas activas
              </p>
              <p className="mx-auto max-w-36 text-xs md:max-w-none md:text-sm text-muted-foreground/70 mt-1">
                Crea o únete a una sala para empezar
              </p>
            </div>
          )}
          {lobbies.map((lobby) => (
            <div
              key={lobby.id}
              className="flex flex-col gap-4 rounded-lg border border-amber-900/30 bg-black/20 p-4 md:flex-row md:items-center md:justify-between hover:border-amber-800/50 transition-colors"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant="default">Activa</Badge>
                  <span className="text-sm text-amber-200/70">Código de sala</span>
                </div>
                <div className="text-2xl md:text-3xl font-bold tracking-widest text-amber-100">
                  {lobby.lobby_code}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span>Creada {new Date(lobby.created_at).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2 w-full md:w-auto">
                {hasLobbyCapability(lobby.id, "host") && (
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => handleEnterAsHost(lobby)}
                  >
                    <MonitorPlayIcon className="w-4 h-4 mr-2" />
                    Entrar como Marcador
                  </Button>
                )}
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => handlePreviewHostDisplay(lobby)}
                >
                  <MonitorPlayIcon className="w-4 h-4 mr-2" />
                  Probar marcador (8 jugadores)
                </Button>
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => handleEnterAsGuest(lobby.lobby_code)}
                >
                  <UserIcon className="w-4 h-4 mr-2" />
                  Entrar como Jugador
                </Button>
                {hasLobbyCapability(lobby.id, "host") && (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => handleCloseLobby(lobby.id)}
                  >
                    Cerrar sala
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cerrar sala</DialogTitle>
            <DialogDescription>¿Seguro que quieres cerrar esta sala para todos?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setCloseDialogOpen(false)} disabled={closingLobby} type="button">
              Cancelar
            </Button>
            <Button
              variant="secondary"
              onClick={confirmCloseLobby}
              disabled={closingLobby}
              type="button"
            >
              {closingLobby ? "Cerrando..." : "Cerrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
