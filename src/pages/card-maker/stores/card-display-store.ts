import type {
  MonsterTypeIconProfile,
  YugiohDescriptionStatsBoxColor,
  YugiohDescriptionTextColor,
  YugiohDescriptionTextSize,
  YugiohTemplate,
} from "@/lib/types";
import { create } from "zustand";

export interface CardDisplayState {
  showName?: boolean;
  colorName: string;
  isColorNameCustom: boolean;
  showNameBox?: boolean;
  showDescription?: boolean;
  showStatsBox?: boolean;
  template?: YugiohTemplate;
  iconProfile?: MonsterTypeIconProfile;
  descriptionTextColor?: YugiohDescriptionTextColor;
  descriptionTextSize?: YugiohDescriptionTextSize;
  secondaryDescriptionTextSize?: number;
  descriptionImageOpacity?: number;
  descriptionStatsBoxColor?: YugiohDescriptionStatsBoxColor;
  setDisplay: (value: Partial<Omit<CardDisplayState, "setDisplay" | "resetDisplay">>) => void;
  resetDisplay: () => void;
}

const initialDisplay: Omit<CardDisplayState, "setDisplay" | "resetDisplay"> = {
  showName: true,
  showNameBox: false,
  colorName: "auto",
  isColorNameCustom: false,
  showDescription: true,
  showStatsBox: true,
  template: "primary",
  iconProfile: "light",
  descriptionTextColor: "auto",
  descriptionTextSize: "normal",
  secondaryDescriptionTextSize: 16,
  descriptionImageOpacity: undefined,
  descriptionStatsBoxColor: "auto",
};

const useCardDisplayStore = create<CardDisplayState>((set: any) => ({
  ...initialDisplay,
  setDisplay: (value: any) => set((state: any) => ({ ...state, ...value })),
  resetDisplay: () => set(() => ({ ...initialDisplay })),
}));

export default useCardDisplayStore;
