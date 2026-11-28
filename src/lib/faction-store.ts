import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Faction } from "@/lib/factions";

interface FactionState {
  faction: Faction;
  setFaction: (faction: Faction) => void;
}

export const useFactionStore = create(
  persist<FactionState>(
    (set) => ({
      faction: "human",
      setFaction: (faction) => set({ faction }),
    }),
    {
      name: "bear-storage",
    },
  ),
);
