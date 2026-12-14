import { Swords, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROSTER_OPTIONS, SIDE_COLORS } from "../utils/constants";
import type { RosterMode, RosterPlayer } from "../types";

type SetupScreenProps = {
  sideCount: number;
  players: RosterPlayer[];
  selectedPlayerIds: string[];
  rosterMode: RosterMode;
  onSideCountChange: (count: number) => void;
  onSelectedPlayersChange: (playerIds: string[]) => void;
  onRosterModeChange: (mode: RosterMode) => void;
  onStart: () => void;
};

export function SetupScreen({
  sideCount,
  players,
  selectedPlayerIds,
  rosterMode,
  onSideCountChange,
  onSelectedPlayersChange,
  onRosterModeChange,
  onStart,
}: SetupScreenProps) {
  const selectedPlayerSet = new Set(selectedPlayerIds);
  const hasEnoughPlayers =
    selectedPlayerIds.length >= sideCount &&
    selectedPlayerIds.every((id) => players.some((player) => player.id === id));

  const togglePlayer = (playerId: string) => {
    if (selectedPlayerSet.has(playerId)) {
      if (selectedPlayerIds.length <= sideCount) return;
      onSelectedPlayersChange(selectedPlayerIds.filter((id) => id !== playerId));
      return;
    }

    onSelectedPlayersChange([...selectedPlayerIds, playerId]);
  };

  return (
    <div className="flex size-full min-h-0 flex-1 items-center justify-center overflow-y-auto p-3">
      <section className="w-full max-w-5xl border border-border bg-surface-1 p-5 shadow-2xl md:p-8">
        <div className="mb-6 flex items-center gap-3 border-b border-border pb-4">
          <div className="flex size-11 items-center justify-center bg-primary/10 text-primary">
            <Swords className="size-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
              Partida local
            </p>
            <h1 className="font-display text-2xl font-black uppercase tracking-wide">
              Configuración de partida
            </h1>
          </div>
        </div>

        <div className="grid gap-7 lg:grid-cols-2">
          <section aria-labelledby="side-count-title">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                1
              </span>
              <h2 id="side-count-title" className="font-display font-bold uppercase tracking-wide">
                Número de equipos
              </h2>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SIDE_COLORS.map((color, index) => {
                const count = index + 1;
                const active = sideCount === count;
                return (
                  <button
                    key={color.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSideCountChange(count)}
                    className={`flex min-h-20 flex-col items-center justify-center gap-1 border px-2 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${color.border} ${
                      active
                        ? `${color.panel} ${color.text}`
                        : "bg-surface-1 text-muted-foreground hover:bg-surface-2"
                    }`}
                  >
                    <span className="text-xl font-black">{count}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      {color.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Los colores de los equipos son siempre los mismos: rojo, azul, amarillo y verde.
            </p>
          </section>

          <section aria-labelledby="players-title">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                2
              </span>
              <h2 id="players-title" className="font-display font-bold uppercase tracking-wide">
                Seleccionar jugadores
              </h2>
              <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" /> {selectedPlayerIds.length}{" "}
                seleccionados
              </span>
            </div>
            <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {players.map((player) => {
                const selected = selectedPlayerSet.has(player.id);
                const cannotRemove = selected && selectedPlayerIds.length <= sideCount;
                return (
                  <label
                    key={player.id}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 border px-3 py-2 transition-colors ${
                      selected
                        ? "border-primary/70 bg-surface-2"
                        : "border-border bg-surface-1 hover:border-primary/40"
                    } ${cannotRemove ? "cursor-not-allowed" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={cannotRemove}
                      onChange={() => togglePlayer(player.id)}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0 truncate font-display text-sm font-bold uppercase tracking-wide">
                      {player.name}
                    </span>
                  </label>
                );
              })}
              {players.length === 0 && (
                <p className="col-span-2 border border-border bg-surface-1 p-3 text-sm text-muted-foreground">
                  No hay jugadores disponibles para este modo de selección.
                </p>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Elige al menos un jugador por equipo. Solo estarán disponibles las cartas de personaje
              de los jugadores seleccionados.
            </p>
          </section>

          <section className="lg:col-span-2" aria-labelledby="roster-mode-title">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                3
              </span>
              <h2 id="roster-mode-title" className="font-display font-bold uppercase tracking-wide">
                Selección de personajes
              </h2>
              <span className="ml-auto text-xs text-muted-foreground">
                {players.length} jugadores disponibles
              </span>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              {ROSTER_OPTIONS.map((option) => {
                const active = rosterMode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onRosterModeChange(option.value)}
                    className={`min-h-20 border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? "border-primary/70 bg-surface-2"
                        : "border-border bg-surface-1 hover:border-primary/40 hover:bg-surface-2"
                    }`}
                  >
                    <span className="block font-display text-sm font-bold uppercase tracking-wide">
                      {option.title}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {!hasEnoughPlayers && (
          <p
            className="mt-5 border border-amber-500/40 bg-surface-1 p-3 text-sm text-amber-100"
            role="alert"
          >
            Selecciona al menos un jugador disponible para cada equipo antes de comenzar la partida.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">
            Las selecciones se guardan en este dispositivo y se borran al reiniciar la partida.
          </p>
          <Button onClick={onStart} disabled={!hasEnoughPlayers}>
            <Swords className="size-4" aria-hidden="true" /> Comenzar partida
          </Button>
        </div>
      </section>
    </div>
  );
}
