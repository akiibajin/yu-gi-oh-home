import { useState } from "react";
import type { CatalogEntry, SideColor } from "../types";

type AvatarCardProps = {
  entry: CatalogEntry;
  selected: boolean;
  unavailable: boolean;
  unavailableBy?: string;
  unavailableReason?: string;
  sideColor?: SideColor;
  onHover: () => void;
  onClearHover: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onSelect: () => void;
};

export function AvatarCard({
  entry,
  selected,
  unavailable,
  unavailableBy,
  unavailableReason,
  sideColor,
  onHover,
  onClearHover,
  onFocus,
  onBlur,
  onSelect,
}: AvatarCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <button
      type="button"
      disabled={unavailable}
      aria-pressed={selected}
      aria-label={`${entry.playerName}, ${entry.displayName}${unavailable ? `, ${unavailableBy ? `ya elegido por ${unavailableBy}` : (unavailableReason ?? "no disponible")}` : ""}`}
      onMouseEnter={onHover}
      onMouseLeave={onClearHover}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={onSelect}
      className={`group relative flex min-w-0 flex-col overflow-hidden border text-left transition-all focus-visible:z-10 focus-visible:outline-none ${
        selected
          ? (sideColor?.cardSelected ?? "border-primary bg-surface-2 ring-2 ring-primary")
          : unavailable
            ? "cursor-not-allowed border-border/50 bg-surface-1 brightness-75"
            : `border-border bg-surface-1 hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-primary ${sideColor?.cardHover ?? "hover:border-primary/60"} ${sideColor?.cardFocus ?? ""}`
      }`}
      title={
        unavailableBy
          ? `Ya seleccionado por ${unavailableBy}`
          : (unavailableReason ?? entry.displayName)
      }
    >
      <span className="relative flex h-[clamp(76px,13vh,150px)] w-full items-center justify-center overflow-hidden bg-surface-0 p-2">
        {!imageFailed ? (
          <img
            src={entry.image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="h-full w-full min-w-20 min-h-20 object-contain transition-transform duration-200 group-hover:scale-[1.04]"
          />
        ) : (
          <span className="text-4xl text-primary/40" aria-hidden="true">
            ◆
          </span>
        )}
        {selected && (
          <span
            className={`absolute right-1.5 top-1.5 rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase ${sideColor?.pickedBadge ?? "bg-primary text-primary-foreground"}`}
          >
            Elegido
          </span>
        )}
        {unavailable && !selected && (
          <span className="absolute inset-x-1 bottom-1 rounded-sm bg-black/75 px-1 py-1 text-center text-[9px] font-semibold uppercase text-white/80">
            {unavailableReason ?? "Unavailable"}
          </span>
        )}
      </span>
      <span className="min-w-0 p-2">
        <span className="block truncate font-display text-xs font-bold uppercase tracking-wide text-foreground">
          {entry.displayName}
        </span>
        <span className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground">
          {entry.category === "single" ? entry.ownerLabel : "Dúo"}
          {unavailableBy ? ` · ${unavailableBy}` : ""}
        </span>
      </span>
    </button>
  );
}
