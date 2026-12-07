import { PLAYERS_IMAGES, TAG_IMAGES } from "@/lib/avatars";
import type { CatalogEntry, RosterMode } from "../types";

const normalizeIdentity = (value: string) => value.trim().toLocaleLowerCase();

function splitName(key: string) {
  const separatorIndex = key.indexOf(" - ");
  if (separatorIndex === -1) return [key, ""] as const;
  return [key.slice(0, separatorIndex).trim(), key.slice(separatorIndex + 3).trim()] as const;
}

export function buildCatalog(mode: RosterMode): CatalogEntry[] {
  const entries: CatalogEntry[] = [];

  if (mode === "single" || mode === "mixed") {
    for (const [key, images] of Object.entries(PLAYERS_IMAGES)) {
      const [owner, avatar] = splitName(key);
      entries.push({
        key: `single:${key}`,
        image: images.standing,
        identity: `single-owner:${normalizeIdentity(owner)}`,
        ownerLabel: owner,
        playerName: owner,
        displayName: avatar || key,
        category: "single",
      });
    }
  }

  if (mode === "tag" || mode === "mixed") {
    for (const [key, images] of Object.entries(TAG_IMAGES)) {
      const [tagIdentity, teammate] = splitName(key);
      entries.push({
        key: `tag:${key}`,
        image: images.standing,
        identity: `tag-identity:${normalizeIdentity(tagIdentity)}`,
        ownerLabel: "Tag team",
        playerName: tagIdentity,
        displayName: teammate ? `${tagIdentity} + ${teammate}` : key,
        category: "tag",
      });
    }
  }

  return entries.sort((a, b) => {
    const categoryOrder = a.category.localeCompare(b.category);
    if (categoryOrder !== 0) return categoryOrder;
    const ownerOrder = a.ownerLabel.localeCompare(b.ownerLabel);
    return ownerOrder || a.displayName.localeCompare(b.displayName);
  });
}

export function getRosterPlayers(catalog: CatalogEntry[]) {
  const playersByIdentity = new Map<string, string>();
  for (const entry of catalog) {
    if (!playersByIdentity.has(entry.identity)) {
      playersByIdentity.set(entry.identity, entry.playerName);
    }
  }

  return Array.from(playersByIdentity, ([id, name]) => ({ id, name })).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
