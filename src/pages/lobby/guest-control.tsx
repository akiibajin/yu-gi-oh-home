import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getLobbyPlayers,
  updatePlayerLifePoints,
  subscribeLobbyPlayers,
  subscribeLobby,
  getLobby,
  recordGameResult,
  setPlayerActive,
  updatePlayerAvatar,
  joinLobby,
  verifyLobbyCapability,
  DEFAULT_MAX_LIFE_POINTS,
  type LobbyPlayer,
  type Lobby,
} from "@/lib/lobby";

import { GuestSoundboard } from "@/components/guest-soundboard";
import { Timer } from "@/components/timer";
import { MatchTracker } from "@/components/match-tracker";
import {
  CheckIcon,
  MinusIcon,
  PlusIcon,
  TrophyIcon,
  UserPlusIcon,
  XCircleIcon,
} from "lucide-react";
import { AvatarSelector } from "@/components/avatar-selector";
import { Input } from "@/components/ui/input";
import { LIFE_POINTS_KEYS, LIFE_POINTS_MODIFERS } from "./utils/constants";

import { SkeletonCard } from "@/components/ui/skeleton";
import { getSafeAvatarImages, PLAYERS_IMAGES } from "@/lib/avatars";
import { activateLobbyCapability } from "@/lib/lobby-capability";

export default function GuestControl() {
  const params = useParams();
  const lobbyId = params["lobbyId"] ?? "";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const playerId = searchParams.get("playerId");
  const [allPlayers, setAllPlayers] = useState<LobbyPlayer[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState(playerId ?? "");
  const [avatarDialogPlayerId, setAvatarDialogPlayerId] = useState<string | null>(null);
  const [addPlayerOpen, setAddPlayerOpen] = useState(false);
  const [newPlayerAvatar, setNewPlayerAvatar] = useState(Object.keys(PLAYERS_IMAGES)[0] ?? "");
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [addPlayerError, setAddPlayerError] = useState("");
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [loading, setLoading] = useState(true);
  const [quitting, setQuitting] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [quitError, setQuitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [calcValue, setCalcValue] = useState("0");
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [winnerDialogPlayerId, setWinnerDialogPlayerId] = useState<string | null>(null);
  const [recordingResult, setRecordingResult] = useState(false);
  const [resultError, setResultError] = useState("");
  const activePlayers = allPlayers.filter((p) => p.active !== false);
  const activeGuestPlayers = activePlayers.filter((p) => !p.is_host);
  const joiningPlayer = allPlayers.find((p) => p.id === playerId) ?? null;
  const selectedPlayer = activeGuestPlayers.find((p) => p.id === selectedPlayerId) ?? null;
  const avatarDialogPlayer = activeGuestPlayers.find((p) => p.id === avatarDialogPlayerId) ?? null;
  const canReportResult = activePlayers.length > 1;
  const winnerDialogPlayer = activePlayers.find((p) => p.id === winnerDialogPlayerId) ?? null;
  const presenceQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const recordingResultRef = useRef(false);
  const queuedActiveRef = useRef<boolean | null>(null);
  const quittingRef = useRef(false);
  const queuePresence = (nextActive: boolean, force = false): Promise<boolean> => {
    if (!playerId) return Promise.resolve(false);
    if (!force && quittingRef.current) return presenceQueueRef.current;
    if (!force && queuedActiveRef.current === nextActive) {
      return presenceQueueRef.current;
    }
    queuedActiveRef.current = nextActive;
    presenceQueueRef.current = presenceQueueRef.current
      .then(() => setPlayerActive(lobbyId, playerId, nextActive, playerId))
      .catch((e) => {
        console.error("Error updating player presence:", e);
        return false;
      });
    return presenceQueueRef.current;
  };
  const setPresence = (nextActive: boolean) => {
    void queuePresence(nextActive);
  };
  type TCase = "half" | "otk" | "x2" | "reset";
  const saveLifePoints = async (target: LobbyPlayer, lifePoints: number) => {
    if (saving) return;
    const previousLifePoints = target.life_points;
    setSaving(true);
    setSaveMessage("");
    setAllPlayers((prev) =>
      prev.map((p) => (p.id === target.id ? { ...p, life_points: lifePoints } : p)),
    );
    const ok = await updatePlayerLifePoints(lobbyId, target.id, lifePoints, playerId ?? undefined);
    if (!ok) {
      const latestPlayers = await getLobbyPlayers(lobbyId);
      const latest = latestPlayers.find((p) => p.id === target.id);
      setAllPlayers((prev) =>
        prev.map((p) =>
          p.id === target.id ? { ...p, life_points: latest?.life_points ?? previousLifePoints } : p,
        ),
      );
      setSaveMessage("No se pudieron guardar los puntos de vida. Inténtalo de nuevo.");
    }
    setSaving(false);
    return ok;
  };

  const updateLifePoints = async (currentCase: TCase) => {
    if (!selectedPlayer) return;
    const cases: Record<TCase, (lp?: number) => number> = {
      half: (lp?: number) => Math.round((lp ?? DEFAULT_MAX_LIFE_POINTS) / 2),
      otk: () => 0,
      x2: (lp?: number) => (lp ?? DEFAULT_MAX_LIFE_POINTS) * 2,
      reset: () => lobby?.max_life_points ?? DEFAULT_MAX_LIFE_POINTS,
    };
    await saveLifePoints(selectedPlayer, cases[currentCase](selectedPlayer.life_points));
  };

  const setLifePoints = async (setCase: "sum" | "rest") => {
    if (!selectedPlayer) return;
    const cases = {
      sum: (lp: number) => lp + Number(calcValue),
      rest: (lp: number) => lp - Number(calcValue),
    };
    const newLifePoints = Math.max(
      0,
      cases[setCase](selectedPlayer.life_points ?? DEFAULT_MAX_LIFE_POINTS),
    );
    const ok = await saveLifePoints(selectedPlayer, newLifePoints);
    if (ok) setCalcValue("0");
  };
  const recordWin = async () => {
    if (!winnerDialogPlayer || !joiningPlayer || !lobby || !canReportResult) return;
    if (recordingResultRef.current) return;

    const hostPlayer = activePlayers.find((p) => p.is_host);
    if (!hostPlayer) {
      setResultError("No se encontró al anfitrión de esta sala.");
      return;
    }

    recordingResultRef.current = true;
    setRecordingResult(true);
    setResultError("");

    try {
      const saved = await recordGameResult(
        lobbyId,
        winnerDialogPlayer.id,
        hostPlayer.life_points,
        joiningPlayer.life_points,
        lobby.timer_seconds ?? 0,
        joiningPlayer.id,
      );

      if (!saved) {
        setResultError("No se pudo guardar el resultado. Inténtalo de nuevo.");
        return;
      }

      const [updatedLobby, updatedPlayers] = await Promise.all([
        getLobby(lobbyId),
        getLobbyPlayers(lobbyId),
      ]);
      if (updatedLobby) setLobby(updatedLobby);
      setAllPlayers(updatedPlayers);
      setWinnerDialogPlayerId(null);
    } catch (error) {
      console.error("Error reporting duel result:", error);
      setResultError("Ocurrió un error al guardar el resultado. Inténtalo de nuevo.");
    } finally {
      recordingResultRef.current = false;
      setRecordingResult(false);
    }
  };

  const refreshLobby = async () => {
    const updated = await getLobby(lobbyId);
    if (updated) setLobby(updated);
  };

  const confirmLeaveLobby = async () => {
    if (quittingRef.current || !playerId) return;

    setQuitting(true);
    quittingRef.current = true;
    setQuitError("");
    // Ensure we end in `active=false`, even if another presence update was in-flight.
    const deactivated = await queuePresence(false, true);
    if (!deactivated) {
      quittingRef.current = false;
      queuedActiveRef.current = null;
      setQuitting(false);
      setQuitError("No se pudo quitarte de los jugadores activos. Inténtalo de nuevo.");
      return;
    }

    setLeaveDialogOpen(false);
    await navigate("/lobby/join");
  };
  const handleModifyCalcValue = (value: string) => {
    setCalcValue((prev) => {
      if (prev === "0") return value;
      return prev.concat(value);
    });
  };

  const handleAddPlayer = async () => {
    if (addingPlayer || !lobby) return;
    if (!newPlayerAvatar.trim()) {
      setAddPlayerError("Selecciona un avatar para el nuevo jugador.");
      return;
    }

    setAddingPlayer(true);
    setAddPlayerError("");
    try {
      const result = await joinLobby(lobby.lobby_code, newPlayerAvatar, newPlayerAvatar);
      if (!result) {
        setAddPlayerError("No se pudo agregar el jugador. Inténtalo de nuevo.");
        return;
      }

      setAllPlayers((previousPlayers) =>
        previousPlayers.some((candidate) => candidate.id === result.player.id)
          ? previousPlayers
          : [...previousPlayers, result.player],
      );
      setSelectedPlayerId(result.player.id);
      setAddPlayerOpen(false);
    } catch (error) {
      console.error("Error adding lobby player:", error);
      setAddPlayerError("Ocurrió un error al agregar el jugador. Inténtalo de nuevo.");
    } finally {
      setAddingPlayer(false);
    }
  };

  const onChangeAvatar = async (target: LobbyPlayer, nextAvatarKey: string) => {
    if (saving) return;
    const previous = target;
    setSaving(true);
    setSaveMessage("");
    setAllPlayers((prev) =>
      prev.map((p) =>
        p.id === target.id ? { ...p, player_name: nextAvatarKey, avatar_url: nextAvatarKey } : p,
      ),
    );

    const ok = await updatePlayerAvatar(lobbyId, target.id, nextAvatarKey);
    if (!ok) {
      const latestPlayers = await getLobbyPlayers(lobbyId);
      const latest = latestPlayers.find((p) => p.id === target.id);
      setAllPlayers((prev) =>
        prev.map((p) =>
          p.id === target.id
            ? {
                ...p,
                player_name: latest?.player_name ?? previous.player_name,
                avatar_url: latest?.avatar_url ?? previous.avatar_url,
              }
            : p,
        ),
      );
      setSaveMessage("No se pudo guardar el avatar. Inténtalo de nuevo.");
    } else {
      setAvatarDialogPlayerId(null);
    }
    setSaving(false);
  };

  useEffect(() => {
    let channel: unknown = null;
    let lobbyChannel: unknown = null;
    let pollId: number | undefined;

    const refreshPlayers = async () => {
      const players = await getLobbyPlayers(lobbyId);
      setAllPlayers(players);
    };

    const initializePlayer = async () => {
      console.log({ lobbyId, playerId });
      if (!playerId) {
        await navigate("/lobby/join");
        return;
      }

      if (
        !activateLobbyCapability(lobbyId, playerId) ||
        !(await verifyLobbyCapability(lobbyId, playerId, "player"))
      ) {
        await navigate("/lobby/join");
        return;
      }

      // Mark this guest as active as soon as possible.
      setPresence(true);

      // Load lobby data
      const lobbyData = await getLobby(lobbyId);
      if (lobbyData) setLobby(lobbyData);

      const players = await getLobbyPlayers(lobbyId);
      const currentPlayer = players.find((p) => p.id === playerId);
      if (!currentPlayer) {
        console.log("Player not found, redirecting to join");
        await navigate("/lobby/join");
        return;
      }

      setAllPlayers(players);
      setLoading(false);

      // Subscribe to player changes
      channel = await subscribeLobbyPlayers(lobbyId, (updatedPlayers) => {
        setAllPlayers(updatedPlayers);
      });

      // Subscribe to lobby changes (for timer and match tracking)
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

    void initializePlayer();

    // Presence handlers: important for Android where tabs/apps background frequently.
    const onVisibilityChange = () => {
      setPresence(!document.hidden);
    };
    const onPageHide = () => {
      setPresence(false);
    };
    const onBeforeUnload = () => {
      setPresence(false);
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", onPageHide);
      window.addEventListener("beforeunload", onBeforeUnload);
    }

    return () => {
      // Mark inactive when navigating away from this page.
      void queuePresence(false, true);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("pagehide", onPageHide);
        window.removeEventListener("beforeunload", onBeforeUnload);
      }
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
  }, [lobbyId, playerId]);

  useEffect(() => {
    if (selectedPlayer && selectedPlayer.id === selectedPlayerId) return;
    const routePlayer = activeGuestPlayers.find((p) => p.id === playerId);
    const fallback = routePlayer ?? activeGuestPlayers[0];
    setSelectedPlayerId(fallback?.id ?? "");
  }, [activeGuestPlayers, playerId, selectedPlayer, selectedPlayerId]);

  useEffect(() => {
    if (avatarDialogPlayerId && !avatarDialogPlayer) {
      setAvatarDialogPlayerId(null);
    }
    if (calculatorOpen && !selectedPlayer) {
      setCalculatorOpen(false);
    }
  }, [avatarDialogPlayer, avatarDialogPlayerId, calculatorOpen, selectedPlayer]);

  if (loading || !joiningPlayer || !lobby) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="text-center space-y-4">
          <SkeletonCard className="w-64 h-64 mx-auto" />
          <p className="text-lg text-amber-100">Cargando datos del jugador...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 sm:px-5 md:py-6">
      <GuestSoundboard lobbyId={lobbyId} playerId={playerId} />
      <Card className="panel-glass-dark">
        <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 pb-3 pt-4">
          <CardTitle className="text-lg">Jugadores activos</CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setAddPlayerError("");
              setAddPlayerOpen(true);
            }}
          >
            <UserPlusIcon className="mr-2 h-4 w-4" />
            Agregar jugador
          </Button>
        </CardHeader>
        <CardBody className="space-y-3 p-3 sm:p-4">
          {activeGuestPlayers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No hay jugadores activos disponibles para editar.
            </p>
          ) : (
            activeGuestPlayers.map((candidate) => {
              const avatar = getSafeAvatarImages(candidate.player_name || candidate.avatar_url);
              const isSelected = candidate.id === selectedPlayerId;
              return (
                <div
                  key={candidate.id}
                  className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 sm:gap-3 ${
                    isSelected ? "border-primary bg-primary/10" : "border-border bg-background/30"
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`Editar puntos de vida de ${candidate.player_name}`}
                    onClick={() => {
                      setSelectedPlayerId(candidate.id);
                      setCalcValue("0");
                      setCalculatorOpen(true);
                    }}
                    className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <img
                      src={avatar.standing}
                      alt=""
                      className="h-14 w-14 object-contain sm:h-16 sm:w-16"
                    />
                  </button>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPlayerId(candidate.id)}
                    className="flex min-w-0 items-center gap-2 rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{candidate.player_name}</span>
                      <span className="block text-xl font-bold tabular-nums">
                        {candidate.life_points.toLocaleString()} LP
                      </span>
                    </span>
                    {isSelected && <CheckIcon className="ml-auto h-5 w-5 shrink-0 text-primary" />}
                  </button>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setSelectedPlayerId(candidate.id);
                        setCalcValue("0");
                        setCalculatorOpen(true);
                      }}
                      aria-label={`Editar puntos de vida de ${candidate.player_name}`}
                    >
                      Editar LP
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setAvatarDialogPlayerId(candidate.id)}
                      aria-label={`Cambiar avatar de ${candidate.player_name}`}
                    >
                      Avatar
                    </Button>
                  </div>
                </div>
              );
            })
          )}
          {saveMessage && (
            <p role="alert" className="text-sm text-red-400">
              {saveMessage}
            </p>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={addPlayerOpen}
        onOpenChange={(open) => {
          if (!addingPlayer) setAddPlayerOpen(open);
        }}
      >
        <DialogContent
          size="lg"
          className="w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl p-3 sm:p-5"
        >
          <DialogHeader className="px-1 py-2 pr-9">
            <div>
              <DialogTitle>Agregar jugador</DialogTitle>
              <DialogDescription className="px-0 py-1">
                El nuevo jugador se agregará a esta sala con{" "}
                {lobby?.max_life_points ?? DEFAULT_MAX_LIFE_POINTS} puntos de vida.
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className="space-y-3 px-1">
            <AvatarSelector selectedAvatar={newPlayerAvatar} onSelectAvatar={setNewPlayerAvatar} />
            {addPlayerError && (
              <p role="alert" className="text-sm text-red-400">
                {addPlayerError}
              </p>
            )}
          </div>
          <DialogFooter className="px-1 pb-1 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={addingPlayer}
              onClick={() => setAddPlayerOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="button" disabled={addingPlayer} onClick={() => void handleAddPlayer()}>
              {addingPlayer ? "Agregando…" : "Agregar jugador"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={calculatorOpen} onOpenChange={setCalculatorOpen}>
        <DialogContent
          size="lg"
          className="w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl p-3 sm:p-5"
        >
          <DialogHeader className="px-1 py-2 pr-9">
            <div>
              <DialogTitle>Editar puntos de vida</DialogTitle>
              <DialogDescription className="px-0 py-1">
                {selectedPlayer
                  ? `Jugador: ${selectedPlayer.player_name}`
                  : "Elige un jugador activo"}
              </DialogDescription>
            </div>
          </DialogHeader>
          {selectedPlayer && (
            <div className="space-y-3 px-1 pb-1">
              <div className="flex items-center justify-center gap-3 rounded-lg bg-background/40 p-2">
                <img
                  src={
                    getSafeAvatarImages(selectedPlayer.player_name || selectedPlayer.avatar_url)
                      .standing
                  }
                  alt=""
                  className="h-14 w-14 object-contain"
                />
                <div>
                  <p className="text-sm text-muted-foreground">{selectedPlayer.player_name}</p>
                  <p className="text-2xl font-bold tabular-nums">
                    {selectedPlayer.life_points.toLocaleString()} LP
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  readOnly
                  aria-label="Valor para sumar o restar"
                  className="min-w-0 text-lg font-bold"
                  value={calcValue}
                />
                <Button
                  type="button"
                  aria-label="Sumar puntos de vida"
                  disabled={saving}
                  onClick={() => void setLifePoints("sum")}
                  className="bg-blue-200 px-3"
                  variant="icon"
                  size="icon"
                >
                  <PlusIcon />
                </Button>
                <Button
                  type="button"
                  aria-label="Restar puntos de vida"
                  disabled={saving}
                  onClick={() => void setLifePoints("rest")}
                  variant="icon"
                  size="icon"
                  className="bg-red-300 px-3"
                >
                  <MinusIcon />
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={saving}
                  onClick={() => setCalcValue("0")}
                >
                  C
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 grid grid-cols-3 gap-2">
                  {[...LIFE_POINTS_KEYS]
                    .sort((a, b) => a.order - b.order)
                    .map((lp) => (
                      <Button
                        key={lp.order}
                        type="button"
                        disabled={saving}
                        className="h-12 min-w-0 text-xl font-extrabold sm:h-14 sm:text-2xl"
                        onClick={() => handleModifyCalcValue(lp.value)}
                      >
                        {lp.value}
                      </Button>
                    ))}
                </div>
                <div className="grid grid-rows-4 gap-2">
                  {LIFE_POINTS_MODIFERS.map((md) => (
                    <Button
                      type="button"
                      disabled={saving}
                      className="h-full min-h-10 border border-white text-sm font-semibold sm:text-base"
                      key={md.order}
                      onClick={() => void updateLifePoints(md.value)}
                    >
                      {md.value === "x2" ? "×2" : md.value === "otk" ? "OTK" : md.value}
                    </Button>
                  ))}
                </div>
              </div>
              {saving && (
                <p role="status" className="text-center text-sm text-muted-foreground">
                  Guardando…
                </p>
              )}
              {saveMessage && (
                <p role="alert" className="text-sm text-red-400">
                  {saveMessage}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={avatarDialogPlayerId !== null}
        onOpenChange={(open) => {
          if (!open) setAvatarDialogPlayerId(null);
        }}
      >
        <DialogContent
          size="lg"
          className="w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl p-3 sm:p-5"
        >
          <DialogHeader className="px-1 py-2 pr-9">
            <div>
              <DialogTitle>Cambiar avatar</DialogTitle>
              <DialogDescription className="px-0 py-1">
                {avatarDialogPlayer
                  ? `Selecciona el avatar de ${avatarDialogPlayer.player_name}.`
                  : ""}
              </DialogDescription>
            </div>
          </DialogHeader>
          {avatarDialogPlayer && (
            <div className="px-1 pb-1">
              <AvatarSelector
                selectedAvatar={avatarDialogPlayer.player_name}
                onSelectAvatar={(avatar) => void onChangeAvatar(avatarDialogPlayer, avatar)}
              />
              {saving && (
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  Guardando…
                </p>
              )}
              {saveMessage && (
                <p role="alert" className="mt-2 text-sm text-red-400">
                  {saveMessage}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={leaveDialogOpen}
        onOpenChange={(open) => {
          if (!quitting) setLeaveDialogOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salir de la sala</DialogTitle>
            <DialogDescription>
              Dejarás de aparecer entre los jugadores activos. Tu historial de duelos se conservará.
            </DialogDescription>
          </DialogHeader>
          {quitError && (
            <p role="alert" className="text-sm text-red-400">
              {quitError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={quitting}
              onClick={() => setLeaveDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={quitting}
              onClick={() => void confirmLeaveLobby()}
            >
              {quitting ? "Saliendo…" : "Salir de la sala"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 gap-6">
        <Timer lobbyId={lobbyId} lobby={lobby} onLobbyUpdate={setLobby} />
        <MatchTracker lobby={lobby} players={allPlayers} isHost={false} onUpdate={refreshLobby} />
      </div>

      <Card className="panel-glass-dark">
        <CardHeader className="px-4 pb-2 pt-4">
          <div className="flex items-center gap-3">
            <TrophyIcon className="h-5 w-5 text-amber-400" />
            <CardTitle className="text-lg">Declarar ganador</CardTitle>
          </div>
        </CardHeader>
        <CardBody className="space-y-3 p-3 sm:p-4">
          <p className="text-sm text-muted-foreground">
            Elige quién ganó este duelo. Te pediremos confirmar antes de guardar el resultado.
          </p>
          {!canReportResult ? (
            <p className="rounded-lg border border-border bg-background/30 p-3 text-sm text-muted-foreground">
              Se necesitan al menos 2 jugadores activos para declarar un ganador.
            </p>
          ) : (
            activePlayers.map((candidate) => {
              const avatar = getSafeAvatarImages(candidate.player_name || candidate.avatar_url);
              return (
                <div
                  key={candidate.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-border bg-background/30 p-2 sm:flex sm:gap-3 sm:p-3"
                >
                  <img src={avatar.standing} alt="" className="h-12 w-12 shrink-0 object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{candidate.player_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {candidate.is_host ? "Anfitrión" : "Jugador"} · {candidate.games_won ?? 0}{" "}
                      victorias
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={recordingResult}
                    onClick={() => {
                      setWinnerDialogPlayerId(candidate.id);
                      setResultError("");
                    }}
                    aria-label={`Declarar ganador a ${candidate.player_name}`}
                    className="col-start-2 w-full sm:col-auto sm:w-auto"
                  >
                    <TrophyIcon className="mr-2 h-4 w-4" />
                    Ganó
                  </Button>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>

      <Dialog
        open={winnerDialogPlayerId !== null}
        onOpenChange={(open) => {
          if (!recordingResult && !open) {
            setWinnerDialogPlayerId(null);
            setResultError("");
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-1rem)] max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-xl p-3 sm:p-5">
          <DialogHeader className="px-1 py-2 pr-9 flex-col">
            <DialogTitle>Confirmar resultado</DialogTitle>
            <DialogDescription>
              {winnerDialogPlayer
                ? `¿Confirmas que ${winnerDialogPlayer.player_name} ganó este duelo? Esta acción actualizará el marcador y el historial.`
                : "El jugador seleccionado ya no está activo. Cierra este diálogo y elige a otro jugador."}
            </DialogDescription>
          </DialogHeader>
          {resultError && (
            <p role="alert" className="px-1 text-sm text-red-400">
              {resultError}
            </p>
          )}
          <DialogFooter className="flex-col-reverse px-1 pb-1 pt-3 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-auto"
              disabled={recordingResult}
              onClick={() => setWinnerDialogPlayerId(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              className="w-full sm:w-auto"
              disabled={recordingResult || !winnerDialogPlayer || !canReportResult}
              onClick={() => void recordWin()}
            >
              {recordingResult ? "Guardando…" : "Confirmar ganador"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button
        type="button"
        variant="danger"
        onClick={() => {
          setQuitError("");
          setLeaveDialogOpen(true);
        }}
        disabled={quitting}
        className="mx-auto w-auto px-3 py-2"
      >
        <XCircleIcon className="mr-2 h-5 w-5" />
        Salir de la sala
      </Button>
    </div>
  );
}
