import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarCard } from "./avatar-card";
import { getSlotLabel } from "../utils/selection";
import { SIDE_COLORS } from "../utils/constants";
import type { CatalogEntry, SelectedByIdentity, SelectionSlot } from "../types";

type SelectionDockProps = {
  catalog: CatalogEntry[];
  selectedByIdentity: SelectedByIdentity;
  selectedKeys: Set<string>;
  selectedPlayerIds: Set<string>;
  activeSlot?: SelectionSlot;
  availableCount: number;
  onHover: (key: string) => void;
  onClearHover: () => void;
  onFocus: (key: string) => void;
  onBlur: (key: string) => void;
  onSelect: (entry: CatalogEntry) => void;
  onRandom: () => void;
};

type CatalogGroupProps = Pick<
  SelectionDockProps,
  | "selectedByIdentity"
  | "selectedKeys"
  | "selectedPlayerIds"
  | "activeSlot"
  | "onHover"
  | "onClearHover"
  | "onFocus"
  | "onBlur"
  | "onSelect"
> & { entries: CatalogEntry[] };

function CatalogGroup({
  entries,
  selectedByIdentity,
  selectedKeys,
  selectedPlayerIds,
  activeSlot,
  onHover,
  onClearHover,
  onFocus,
  onBlur,
  onSelect,
}: CatalogGroupProps) {
  return (
    <div className="grid min-h-0 content-start grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-2 overflow-y-auto px-1">
      {entries.map((entry) => {
        const selectedBy = selectedByIdentity.get(entry.identity);
        const isSelectedPlayer = selectedPlayerIds.has(entry.identity);
        const accentSideIndex = selectedBy?.sideIndex ?? activeSlot?.sideIndex;
        const sideColor = accentSideIndex === undefined ? undefined : SIDE_COLORS[accentSideIndex];
        return (
          <AvatarCard
            key={entry.key}
            entry={entry}
            selected={selectedKeys.has(entry.key)}
            unavailable={!isSelectedPlayer || Boolean(selectedBy)}
            unavailableBy={selectedBy ? getSlotLabel(selectedBy) : undefined}
            unavailableReason={
              selectedBy
                ? "Personaje ya seleccionado"
                : !isSelectedPlayer
                  ? "Jugador no seleccionado"
                  : undefined
            }
            sideColor={sideColor}
            onHover={() => onHover(entry.key)}
            onClearHover={onClearHover}
            onFocus={() => onFocus(entry.key)}
            onBlur={() => onBlur(entry.key)}
            onSelect={() => onSelect(entry)}
          />
        );
      })}
    </div>
  );
}

export function SelectionDock({
  catalog,
  selectedByIdentity,
  selectedKeys,
  selectedPlayerIds,
  activeSlot,
  availableCount,
  onHover,
  onClearHover,
  onFocus,
  onBlur,
  onSelect,
  onRandom,
}: SelectionDockProps) {
  const splitIndex = Math.ceil(catalog.length / 2);
  const leftEntries = catalog.slice(0, splitIndex);
  const rightEntries = catalog.slice(splitIndex);

  return (
    <section
      className="flex min-h-0 flex-1 flex-col border border-border bg-surface-0 p-2"
      aria-label="Cartas de selección de personajes"
    >
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <p className="truncate text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
          {activeSlot ? `${getSlotLabel(activeSlot)} · Elige un personaje` : "Selección completada"}
        </p>
        <p className="shrink-0 text-[10px] text-muted-foreground">
          {activeSlot ? `${availableCount} disponibles` : "Todos los personajes elegidos"}
        </p>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        <CatalogGroup
          entries={leftEntries}
          selectedByIdentity={selectedByIdentity}
          selectedKeys={selectedKeys}
          selectedPlayerIds={selectedPlayerIds}
          activeSlot={activeSlot}
          onHover={onHover}
          onClearHover={onClearHover}
          onFocus={onFocus}
          onBlur={onBlur}
          onSelect={onSelect}
        />

        <div className="flex w-19 flex-col items-center justify-center border-x border-border/70 px-2 md:w-28">
          <Button
            onClick={onRandom}
            disabled={!activeSlot || availableCount === 0}
            className="h-auto min-h-16 w-full flex-col gap-1 px-2 py-3 text-[10px] md:min-h-20 md:text-xs"
            aria-label={
              activeSlot
                ? `Elegir un personaje aleatorio para ${getSlotLabel(activeSlot)}`
                : "Selección de partida completada"
            }
          >
            <Dices className="size-5" aria-hidden="true" />
            <span>Aleatorio</span>
          </Button>
          <span className="mt-2 text-center text-[9px] uppercase leading-tight text-muted-foreground">
            {activeSlot ? "Selección aleatoria" : "Listo"}
          </span>
        </div>

        <CatalogGroup
          entries={rightEntries}
          selectedByIdentity={selectedByIdentity}
          selectedKeys={selectedKeys}
          selectedPlayerIds={selectedPlayerIds}
          activeSlot={activeSlot}
          onHover={onHover}
          onClearHover={onClearHover}
          onFocus={onFocus}
          onBlur={onBlur}
          onSelect={onSelect}
        />
      </div>
    </section>
  );
}
