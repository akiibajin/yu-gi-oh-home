import type {
  CatalogByKey,
  PicksBySlot,
  RosterPlayer,
  SelectedByIdentity,
  SelectionSlot,
} from "../types";

export function getSelectionOrder(sideCount: number, players: RosterPlayer[]): SelectionSlot[] {
  if (sideCount < 1 || players.length === 0) return [];

  const basePlayersPerSide = Math.floor(players.length / sideCount);
  const remainder = players.length % sideCount;
  const playersPerSide = Array.from(
    { length: sideCount },
    (_, sideIndex) => basePlayersPerSide + (sideIndex < remainder ? 1 : 0),
  );
  const playersBySide: RosterPlayer[][] = [];
  let nextPlayerIndex = 0;

  for (const sidePlayerCount of playersPerSide) {
    playersBySide.push(players.slice(nextPlayerIndex, nextPlayerIndex + sidePlayerCount));
    nextPlayerIndex += sidePlayerCount;
  }

  const order: SelectionSlot[] = [];
  const maxPlayersOnSide = Math.max(...playersPerSide);

  for (let playerIndex = 0; playerIndex < maxPlayersOnSide; playerIndex += 1) {
    for (let sideIndex = 0; sideIndex < sideCount; sideIndex += 1) {
      const player = playersBySide[sideIndex][playerIndex];
      if (player) {
        order.push({
          id: `side-${sideIndex}-player-${player.id}`,
          sideIndex,
          playerIndex,
          playerName: player.name,
        });
      }
    }
  }

  return order;
}

export function getSlotLabel(slot: SelectionSlot) {
  return `Equipo ${slot.sideIndex + 1} · ${slot.playerName}`;
}

export function getSelectedByIdentity(
  selectionOrder: SelectionSlot[],
  picks: PicksBySlot,
  entryByKey: CatalogByKey,
): SelectedByIdentity {
  const selectedByIdentity: SelectedByIdentity = new Map();

  for (const slot of selectionOrder) {
    const key = picks[slot.id];
    const entry = key ? entryByKey.get(key) : undefined;
    if (entry) selectedByIdentity.set(entry.identity, slot);
  }

  return selectedByIdentity;
}
