import { RotateCcw, Settings2, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROSTER_OPTIONS } from "../utils/constants";
import type { RosterMode } from "../types";

type MatchHeaderProps = {
  sideCount: number;
  playerCount: number;
  rosterMode: RosterMode;
  onReset: () => void;
  onChangeSetup: () => void;
};

export function MatchHeader({
  sideCount,
  playerCount,
  rosterMode,
  onReset,
  onChangeSetup,
}: MatchHeaderProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
      <div className="flex min-w-0 items-center gap-3">
        <Swords className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg font-black uppercase tracking-wide">
            Selección de personajes
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {sideCount} equipos · {playerCount} jugadores ·{" "}
            {ROSTER_OPTIONS.find((option) => option.value === rosterMode)?.title}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onReset}>
          <RotateCcw className="size-3.5" aria-hidden="true" /> Reiniciar partida
        </Button>
        <Button variant="ghost" size="sm" onClick={onChangeSetup}>
          <Settings2 className="size-3.5" aria-hidden="true" /> Cambiar configuración
        </Button>
      </div>
    </header>
  );
}
