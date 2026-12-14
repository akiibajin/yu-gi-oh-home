import type { RosterMode, SideColor } from "../types";

export const SIDE_COLORS: SideColor[] = [
  {
    name: "Rojo",
    border: "border-red-500/60",
    panel: "bg-surface-1",
    text: "text-red-300",
    badge: "bg-red-500/20 text-red-200",
    cardHover: "hover:border-red-400 hover:bg-red-950",
    cardFocus: "focus-visible:border-red-400 focus-visible:ring-red-400",
    cardSelected: "border-red-400 bg-red-950 ring-2 ring-red-500/70 shadow-lg shadow-red-500/30",
    pickedBadge: "bg-red-500 text-white",
  },
  {
    name: "Azul",
    border: "border-blue-500/60",
    panel: "bg-surface-1",
    text: "text-blue-300",
    badge: "bg-blue-500/20 text-blue-200",
    cardHover: "hover:border-blue-400 hover:bg-blue-950",
    cardFocus: "focus-visible:border-blue-400 focus-visible:ring-blue-400",
    cardSelected:
      "border-blue-400 bg-blue-950 ring-2 ring-blue-500/70 shadow-lg shadow-blue-500/30",
    pickedBadge: "bg-blue-500 text-white",
  },
  {
    name: "Amarillo",
    border: "border-yellow-400/70",
    panel: "bg-surface-1",
    text: "text-yellow-200",
    badge: "bg-yellow-400/20 text-yellow-100",
    cardHover: "hover:border-yellow-300 hover:bg-yellow-950",
    cardFocus: "focus-visible:border-yellow-300 focus-visible:ring-yellow-400",
    cardSelected:
      "border-yellow-300 bg-yellow-950 ring-2 ring-yellow-400/70 shadow-lg shadow-yellow-400/30",
    pickedBadge: "bg-yellow-400 text-black",
  },
  {
    name: "Verde",
    border: "border-green-500/60",
    panel: "bg-surface-1",
    text: "text-green-300",
    badge: "bg-green-500/20 text-green-200",
    cardHover: "hover:border-green-400 hover:bg-green-950",
    cardFocus: "focus-visible:border-green-400 focus-visible:ring-green-400",
    cardSelected:
      "border-green-400 bg-green-950 ring-2 ring-green-500/70 shadow-lg shadow-green-500/30",
    pickedBadge: "bg-green-500 text-white",
  },
];

export const ROSTER_OPTIONS: {
  value: RosterMode;
  title: string;
  description: string;
}[] = [
  {
    value: "single",
    title: "Personajes individuales",
    description: "Elige entre las distintas versiones de cada jugador.",
  },
  { value: "tag", title: "Dúos", description: "Elige entre los equipos de dos jugadores." },
  {
    value: "mixed",
    title: "Combinado",
    description: "Combina personajes individuales y equipos de dos.",
  },
];
