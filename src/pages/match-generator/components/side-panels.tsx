import { SIDE_COLORS } from "../utils/constants";
import { getSlotLabel } from "../utils/selection";
import type { CatalogByKey, CatalogEntry, PicksBySlot, SelectionSlot } from "../types";

type SidePanelsProps = {
  sideCount: number;
  selectionOrder: SelectionSlot[];
  picks: PicksBySlot;
  entryByKey: CatalogByKey;
  activeSlot?: SelectionSlot;
  previewEntry?: CatalogEntry;
};

export function SidePanels({
  sideCount,
  selectionOrder,
  picks,
  entryByKey,
  activeSlot,
  previewEntry,
}: SidePanelsProps) {
  return (
    <div
      className="grid min-h-42.5 max-h-[60%] flex-[0_1_60%] gap-2 overflow-hidden"
      style={{ gridTemplateColumns: `repeat(${sideCount}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: sideCount }, (_, sideIndex) => {
        const color = SIDE_COLORS[sideIndex];
        const sideSlots = selectionOrder.filter((slot) => slot.sideIndex === sideIndex);
        const sideNumber = sideIndex + 1;

        return (
          <section
            key={sideIndex}
            aria-label={`Equipo ${sideNumber}, ${color.name}`}
            className={`flex min-h-0 w-full flex-col border ${color.border} ${color.panel}`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-current/15 px-3 py-2">
              <h2
                className={`font-display text-sm font-black uppercase tracking-wider ${color.text}`}
              >
                Equipo {sideNumber}
              </h2>
              <span
                className={`rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase ${color.badge}`}
              >
                {color.name}
              </span>
            </div>
            <div className="grid min-h-0 w-full flex-1 grid-cols-1 content-start gap-2 overflow-y-auto p-2">
              {sideSlots.map((slot) => {
                const picked = picks[slot.id] ? entryByKey.get(picks[slot.id]) : undefined;
                const preview = activeSlot?.id === slot.id ? previewEntry : undefined;
                const shownEntry = preview ?? picked;
                const isActive = activeSlot?.id === slot.id;

                return (
                  <div
                    key={slot.id}
                    className={`flex min-h-0 min-w-0 flex-col border bg-surface-2 p-2 ${
                      isActive ? "border-primary/80 ring-1 ring-primary/40" : "border-border/60"
                    }`}
                  >
                    <div className="flex h-[clamp(110px,19vh,220px)] min-h-0 w-full items-center justify-center overflow-hidden bg-surface-0">
                      {shownEntry ? (
                        <img
                          src={shownEntry.image}
                          alt={shownEntry.displayName}
                          className="size-full object-contain"
                        />
                      ) : (
                        <span className="text-4xl text-white/20" aria-hidden="true">
                          ?
                        </span>
                      )}
                    </div>
                    <div className="w-full min-w-0 pt-2">
                      <p
                        className={`truncate font-mono text-[10px] font-bold uppercase ${isActive ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {getSlotLabel(slot)}
                        {isActive ? " · ELIGIENDO" : ""}
                      </p>
                      <p className="mt-1 truncate font-display text-xs font-bold uppercase text-foreground">
                        {shownEntry?.displayName ??
                          (isActive ? "Elige un personaje" : "Esperando selección")}
                      </p>
                      {shownEntry && (
                        <p className="truncate text-[10px] text-muted-foreground">
                          {shownEntry.category === "single" ? shownEntry.ownerLabel : "Dúo"}
                          {preview ? " · vista previa" : ""}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
