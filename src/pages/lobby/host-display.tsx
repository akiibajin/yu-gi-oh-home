import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { SkeletonCard } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getLobbyPlayers,
  subscribeLobbyPlayers,
  subscribeLobby,
  closeLobby,
  getLobby,
  setPlayerActive,
  type LobbyPlayer,
  type Lobby,
} from "@/lib/lobby";
import { LobbyPlayerCard } from "@/components/lobby-player-card";
import { Timer } from "@/components/timer";
import { MatchTracker } from "@/components/match-tracker";
import { DuelHistoryViewer } from "@/components/duel-history-viewer";
import QRCodeReact from "react-qr-code";

import { CopyIcon, CrownIcon, UsersIcon, QrCodeIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const QRCode = QRCodeReact as any;

export default function HostDisplay() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const lobbyId = params["lobbyId"] ?? "";
  const navigate = useNavigate();
  const code = searchParams.get("code");
  const [players, setPlayers] = useState<LobbyPlayer[]>([]);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const requestedMockCount = Number(searchParams.get("mockPlayers"));
  const mockPlayerCount = Number.isFinite(requestedMockCount)
    ? Math.min(12, Math.max(0, Math.floor(requestedMockCount)))
    : 0;
  const [loading, setLoading] = useState(true);
  const [quitting, setQuitting] = useState<Record<string, boolean>>({});
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [closingLobby, setClosingLobby] = useState(false);
  const [kickDialogOpen, setKickDialogOpen] = useState(false);
  const [kickTarget, setKickTarget] = useState<LobbyPlayer | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === "undefined" ? 1366 : window.innerWidth,
    height: typeof window === "undefined" ? 768 : window.innerHeight,
  }));

  const playersWithoutHost = players.filter((player) => !player.is_host);
  const activeGuests = playersWithoutHost.filter((p) => p.active !== false);
  const inactiveGuests = playersWithoutHost.filter((p) => p.active === false);
  const activePlayers = players.filter((p) => p.active !== false);
  const mockAvatarKeys = [
    "Hector - Yusei",
    "Hector - Titan",
    "Wallys - Marik",
    "Hassan - Jaden",
    "Hassan - Joey",
    "Jess - Kaiba",
  ];
  const mockLifePoints = [8000, 6400, 4300, 2000, 200, 0];
  const mockGuests: LobbyPlayer[] = Array.from({ length: mockPlayerCount }, (_, index) => ({
    id: `mock-guest-${index + 1}`,
    lobby_id: lobbyId,
    player_name: mockAvatarKeys[index % mockAvatarKeys.length],
    life_points: mockLifePoints[index % mockLifePoints.length],
    is_host: false,
    avatar_url: mockAvatarKeys[index % mockAvatarKeys.length],
    active: true,
    created_at: "2025-01-01T00:00:00.000Z",
    updated_at: "2025-01-01T00:00:00.000Z",
    games_won: index % 3,
  }));
  const scoreboardPlayers = mockPlayerCount > 0 ? mockGuests : activeGuests;
  const scoreboardColumns =
    scoreboardPlayers.length <= 1 || viewport.width < 640
      ? 1
      : (scoreboardPlayers.length === 3 || scoreboardPlayers.length >= 5) &&
          viewport.width >= 1280
        ? 3
        : 2;
  const scoreboardRows = Math.max(1, Math.ceil(scoreboardPlayers.length / scoreboardColumns));
  const horizontalPadding = viewport.width >= 768 ? 64 : 24;
  const cellWidth =
    (viewport.width - horizontalPadding - (scoreboardColumns - 1) * 16) / scoreboardColumns;
  const cellHeight =
    (viewport.height - 48 - (scoreboardRows - 1) * 16) / scoreboardRows;
  const scoreboardCounterSize = Math.max(
    120,
    Math.min(360, Math.floor(Math.min(cellWidth - 24, cellHeight - 100))),
  );

  useEffect(() => {
    const updateViewport = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const handleCloseLobby = () => {
    setCloseDialogOpen(true);
  };

  const confirmCloseLobby = async () => {
    if (closingLobby) return;
    setClosingLobby(true);
    try {
      await closeLobby(lobbyId);
      setCloseDialogOpen(false);
      console.log("Closing lobby and navigating to home");
      await navigate("/");
    } finally {
      setClosingLobby(false);
    }
  };

  const copyLobbyCode = async () => {
    if (code) {
      await navigator.clipboard.writeText(code);
    }
  };

  const refreshLobby = async () => {
    const updated = await getLobby(lobbyId);
    if (updated) setLobby(updated);
  };

  const requestKickGuest = (player: LobbyPlayer) => {
    setKickTarget(player);
    setKickDialogOpen(true);
  };

  const confirmKickGuest = async () => {
    if (!kickTarget) return;
    if (kickTarget.active === false) return;
    if (quitting[kickTarget.id]) return;
    setQuitting((prev) => ({ ...prev, [kickTarget.id]: true }));
    try {
      await setPlayerActive(kickTarget.id, false);
      setKickDialogOpen(false);
      setKickTarget(null);
      // Subscription should update the list; this is just a quick fallback.
      const updatedPlayers = await getLobbyPlayers(lobbyId);
      setPlayers(updatedPlayers);
    } finally {
      setQuitting((prev) => ({ ...prev, [kickTarget.id]: false }));
    }
  };

  useEffect(() => {
    let channel: unknown = null;
    let lobbyChannel: unknown = null;
    let pollId: number | undefined;

    const refreshPlayers = async () => {
      const updatedPlayers = await getLobbyPlayers(lobbyId);
      setPlayers(updatedPlayers);
    };

    const initializeLobby = async () => {
      // Load initial lobby data
      const lobbyData = await getLobby(lobbyId);
      if (lobbyData) setLobby(lobbyData);

      await refreshPlayers();
      setLoading(false);

      // Subscribe to player changes
      channel = await subscribeLobbyPlayers(lobbyId, (updatedPlayers) => {
        setPlayers(updatedPlayers);
      });

      // Subscribe to lobby changes (for timer)
      lobbyChannel = await subscribeLobby(lobbyId, (updatedLobby) => {
        setLobby(updatedLobby);
      });

      if (typeof window !== "undefined") {
        pollId = window.setInterval(() => {
          void refreshPlayers();
          void refreshLobby();
        }, 3000);
      }
    };

    void initializeLobby();

    return () => {
      if (pollId && typeof window !== "undefined") {
        window.clearInterval(pollId);
      }
      if (channel && typeof channel === "object" && "unsubscribe" in channel) {
        (channel as { unsubscribe: () => void }).unsubscribe();
      }
      if (lobbyChannel && typeof lobbyChannel === "object" && "unsubscribe" in lobbyChannel) {
        (lobbyChannel as { unsubscribe: () => void }).unsubscribe();
      }
    };
  }, [lobbyId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center space-y-4">
          <SkeletonCard className="w-64 h-32 mx-auto" />
          <p className="text-lg text-amber-100">Cargando sala...</p>
        </div>
      </div>
    );
  }

  if (!lobby) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center space-y-4">
          <p className="text-lg text-red-400">Sala no encontrada</p>
          <Button onClick={() => navigate("/lobby")}>Volver a salas</Button>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full space-y-6 px-3 py-3 md:px-6 md:py-6">
      <section className="flex flex-col lg:h-[calc(100svh-3rem)] lg:min-h-140 lg:overflow-hidden">
        {scoreboardPlayers.length > 0 ? (
          <div
            className="grid min-h-0 flex-1 gap-3 sm:gap-4"
            style={{
              gridTemplateColumns: `repeat(${scoreboardColumns}, minmax(0, 1fr))`,
              ...(viewport.width >= 1024
                ? { gridTemplateRows: `repeat(${scoreboardRows}, minmax(0, 1fr))` }
                : {}),
            }}
          >
            {scoreboardPlayers.map((player) => (
              <LobbyPlayerCard
                key={player.id}
                player={player}
                maxLifePoints={8000}
                counterSize={scoreboardCounterSize}
                fillCard
                onQuit={mockPlayerCount > 0 ? undefined : () => requestKickGuest(player)}
                quitDisabled={quitting[player.id] || player.active === false}
              />
            ))}
          </div>
        ) : (
          <Card className="flex flex-1 items-center justify-center">
            <CardBody className="p-8 text-center">
              <UsersIcon className="mx-auto h-16 w-16 text-amber-700/50" />
              <p className="mt-3 text-muted-foreground">
                Esperando a que se unan los jugadores...
              </p>
              <p className="mt-1 text-sm text-muted-foreground/70">
                Comparte el código de la sala de abajo
              </p>
            </CardBody>
          </Card>
        )}
      </section>

      <Card>
        <CardHeader className="px-0 pt-0 pb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <CrownIcon className="w-6 h-6 text-amber-400" />
              <CardTitle>Anfitrión de la sala</CardTitle>
              <Badge variant="default">Activa</Badge>
            </div>
            <Button variant="primary" onClick={handleCloseLobby}>
              Cerrar sala
            </Button>
          </div>
        </CardHeader>
        <CardBody className="p-6 md:p-8">
          <div className="flex flex-col lg:flex-row gap-6 items-center">
            <div className="flex-1 space-y-4 w-full">
              <div className="flex items-center gap-2">
                <QrCodeIcon className="w-5 h-5 text-amber-400" />
                <span className="text-sm text-amber-200/70">
                  Comparte este código con los jugadores:
                </span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="text-4xl md:text-5xl font-bold tracking-widest text-amber-100">
                  {code}
                </div>
                <Button variant="secondary" onClick={copyLobbyCode}>
                  <CopyIcon className="w-4 h-4 mr-2" />
                  Copiar
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-amber-400" />
                <Badge variant="primary">
                  {activeGuests.length} {activeGuests.length !== 1 ? "Jugadores" : "Jugador"}
                </Badge>
              </div>
            </div>
            {code && (
              <div className="bg-white p-5 rounded-lg shadow-lg">
                <QRCode value={code} size={140} />
                <div className="text-xs text-center text-gray-700 font-medium mt-3">
                  Escanea para unirte
                </div>
              </div>
            )}
          </div>
        </CardBody>
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Timer lobbyId={lobbyId} lobby={lobby} onLobbyUpdate={setLobby} />
        <MatchTracker lobby={lobby} players={activePlayers} isHost={true} onUpdate={refreshLobby} />
      </div>

      <DuelHistoryViewer lobbyId={lobbyId} />

      {inactiveGuests.length > 0 && (
        <Card>
          <CardHeader className="px-0 pt-0 pb-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <CardTitle>Jugadores inactivos</CardTitle>
                <Badge variant="info">{inactiveGuests.length}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardBody className="p-6 md:p-8">
            <div className="flex size-full relative z-10 bg-transparent flex-1 flex-wrap justify-center gap-4 opacity-70">
              {inactiveGuests.map((player) => (
                <LobbyPlayerCard
                  key={player.id}
                  player={player}
                  maxLifePoints={8000}
                  onQuit={() => requestKickGuest(player)}
                  quitDisabled={true}
                />
              ))}
            </div>
          </CardBody>
        </Card>
      )}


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

      <Dialog open={kickDialogOpen} onOpenChange={setKickDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quitar jugador</DialogTitle>
            <DialogDescription>
              {kickTarget
                ? `¿Quitar a ${kickTarget.player_name} de la sala?`
                : "¿Quitar a este jugador de la sala?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="primary"
              onClick={() => {
                setKickDialogOpen(false);
                setKickTarget(null);
              }}
              disabled={kickTarget ? quitting[kickTarget.id] : false}
              type="button"
            >
              Cancelar
            </Button>
            <Button
              variant="secondary"
              onClick={confirmKickGuest}
              disabled={!kickTarget || quitting[kickTarget.id]}
              type="button"
            >
              {kickTarget && quitting[kickTarget.id] ? "Quitando..." : "Quitar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
