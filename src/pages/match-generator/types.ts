export type RosterMode = "single" | "tag" | "mixed";
export type EntryCategory = "single" | "tag";

export type CatalogEntry = {
  key: string;
  image: string;
  identity: string;
  ownerLabel: string;
  playerName: string;
  displayName: string;
  category: EntryCategory;
};

export type SideColor = {
  name: string;
  border: string;
  panel: string;
  text: string;
  badge: string;
  cardHover: string;
  cardFocus: string;
  cardSelected: string;
  pickedBadge: string;
};

export type RosterPlayer = {
  id: string;
  name: string;
};

export type SelectionSlot = {
  id: string;
  sideIndex: number;
  playerIndex: number;
  playerName: string;
};

export type PicksBySlot = Record<string, string>;
export type CatalogByKey = Map<string, CatalogEntry>;
export type SelectedByIdentity = Map<string, SelectionSlot>;
