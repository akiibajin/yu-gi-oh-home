import { useMemo, useState } from "react";
import { MatchHeader } from "./components/match-header";
import { SelectionDock } from "./components/selection-dock";
import { SetupScreen } from "./components/setup-screen";
import { SidePanels } from "./components/side-panels";
import { buildCatalog, getRosterPlayers } from "./utils/catalog";
import { getSelectedByIdentity, getSelectionOrder, getSlotLabel } from "./utils/selection";
import type { CatalogByKey, CatalogEntry, PicksBySlot, RosterMode } from "./types";

function getDefaultPlayers(): string[] {
  return getRosterPlayers(buildCatalog("single"))
    .slice(0, 2)
    .map((player) => player.id);
}

export default function MatchGenerator() {
  const [sideCount, setSideCount] = useState(2);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>(getDefaultPlayers);
  const [rosterMode, setRosterMode] = useState<RosterMode>("single");
  const [started, setStarted] = useState(false);
  const [picks, setPicks] = useState<PicksBySlot>({});
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const catalog = useMemo(() => buildCatalog(rosterMode), [rosterMode]);
  const rosterPlayers = useMemo(() => getRosterPlayers(catalog), [catalog]);
  const rosterPlayersById = useMemo(
    () => new Map(rosterPlayers.map((player) => [player.id, player])),
    [rosterPlayers],
  );
  const selectedPlayers = useMemo(
    () =>
      selectedPlayerIds.flatMap((id) => {
        const player = rosterPlayersById.get(id);
        return player ? [player] : [];
      }),
    [rosterPlayersById, selectedPlayerIds],
  );
  const selectedPlayerIdSet = useMemo(() => new Set(selectedPlayerIds), [selectedPlayerIds]);
  const selectionOrder = useMemo(
    () => getSelectionOrder(sideCount, selectedPlayers),
    [sideCount, selectedPlayers],
  );
  const entryByKey = useMemo<CatalogByKey>(
    () => new Map(catalog.map((entry) => [entry.key, entry])),
    [catalog],
  );
  const selectedByIdentity = useMemo(
    () => getSelectedByIdentity(selectionOrder, picks, entryByKey),
    [entryByKey, picks, selectionOrder],
  );
  const selectedKeys = useMemo(() => new Set(Object.values(picks)), [picks]);
  const activeSlot = started ? selectionOrder.find((slot) => !picks[slot.id]) : undefined;
  const availableEntries = activeSlot
    ? catalog.filter(
        (entry) =>
          selectedPlayerIdSet.has(entry.identity) && !selectedByIdentity.has(entry.identity),
      )
    : [];
  const previewKey = hoveredKey ?? focusedKey;
  const previewEntry: CatalogEntry | undefined = previewKey
    ? entryByKey.get(previewKey)
    : undefined;
  const safePreviewEntry =
    activeSlot &&
    previewEntry &&
    selectedPlayerIdSet.has(previewEntry.identity) &&
    !selectedByIdentity.has(previewEntry.identity)
      ? previewEntry
      : undefined;

  const updateSides = (nextSideCount: number) => {
    setSideCount(nextSideCount);
    setSelectedPlayerIds((currentIds) => {
      const validIds = currentIds.filter((id) => rosterPlayersById.has(id));
      if (validIds.length >= nextSideCount) return validIds;

      const additionalIds = rosterPlayers
        .filter((player) => !validIds.includes(player.id))
        .slice(0, nextSideCount - validIds.length)
        .map((player) => player.id);
      return [...validIds, ...additionalIds];
    });
  };

  const updateRosterMode = (nextMode: RosterMode) => {
    const nextPlayers = getRosterPlayers(buildCatalog(nextMode));
    const nextPlayerIds = new Set(nextPlayers.map((player) => player.id));
    const nextPlayersById = new Map(nextPlayers.map((player) => [player.id, player]));
    setRosterMode(nextMode);
    setSelectedPlayerIds((currentIds) => {
      const validIds = currentIds.filter((id) => nextPlayerIds.has(id));
      const minimumPlayers = Math.max(sideCount, validIds.length);
      const additionalIds = nextPlayers
        .filter((player) => !validIds.includes(player.id))
        .slice(0, Math.max(0, minimumPlayers - validIds.length))
        .map((player) => player.id);
      return [...validIds, ...additionalIds].filter((id) => nextPlayersById.has(id));
    });
  };

  const startMatch = () => {
    if (selectedPlayers.length < sideCount) return;
    setPicks({});
    setHoveredKey(null);
    setFocusedKey(null);
    setStarted(true);
    const firstSlot = selectionOrder[0];
    setAnnouncement(
      firstSlot ? `${getSlotLabel(firstSlot)} elige primero.` : "Configuración de partida lista.",
    );
  };

  const selectEntry = (entry: CatalogEntry) => {
    if (
      !activeSlot ||
      !selectedPlayerIdSet.has(entry.identity) ||
      selectedByIdentity.has(entry.identity)
    ) {
      return;
    }

    const nextPicks = { ...picks, [activeSlot.id]: entry.key };
    const nextSlot = selectionOrder.find((slot) => !nextPicks[slot.id]);
    setPicks(nextPicks);
    setHoveredKey(null);
    setFocusedKey(null);
    setAnnouncement(
      nextSlot
        ? `${getSlotLabel(activeSlot)} eligió ${entry.displayName}. Ahora elige ${getSlotLabel(nextSlot)}.`
        : `${getSlotLabel(activeSlot)} eligió ${entry.displayName}. Todos los equipos están listos.`,
    );
  };

  const chooseRandom = () => {
    if (!activeSlot || availableEntries.length === 0) return;
    const randomIndex = Math.floor(Math.random() * availableEntries.length);
    selectEntry(availableEntries[randomIndex]);
  };

  const resetMatch = () => {
    setPicks({});
    setHoveredKey(null);
    setFocusedKey(null);
    const firstSlot = selectionOrder[0];
    setAnnouncement(
      firstSlot
        ? `Partida reiniciada. ${getSlotLabel(firstSlot)} elige primero.`
        : "Partida reiniciada.",
    );
  };

  const changeSetup = () => {
    setPicks({});
    setHoveredKey(null);
    setFocusedKey(null);
    setStarted(false);
    setAnnouncement("Configuración cambiada. Ajusta los equipos, jugadores y personajes.");
  };

  if (!started) {
    return (
      <SetupScreen
        sideCount={sideCount}
        players={rosterPlayers}
        selectedPlayerIds={selectedPlayerIds}
        rosterMode={rosterMode}
        onSideCountChange={updateSides}
        onSelectedPlayersChange={setSelectedPlayerIds}
        onRosterModeChange={updateRosterMode}
        onStart={startMatch}
      />
    );
  }

  const isComplete = selectionOrder.every((slot) => Boolean(picks[slot.id]));

  return (
    <section
      className="flex size-full min-h-0 flex-1 flex-col gap-3 overflow-hidden"
      aria-label="Creador de partidas"
    >
      <MatchHeader
        sideCount={sideCount}
        playerCount={selectedPlayers.length}
        rosterMode={rosterMode}
        onReset={resetMatch}
        onChangeSetup={changeSetup}
      />
      <SidePanels
        sideCount={sideCount}
        selectionOrder={selectionOrder}
        picks={picks}
        entryByKey={entryByKey}
        activeSlot={activeSlot}
        previewEntry={safePreviewEntry}
      />
      <SelectionDock
        catalog={catalog}
        selectedByIdentity={selectedByIdentity}
        selectedKeys={selectedKeys}
        selectedPlayerIds={selectedPlayerIdSet}
        activeSlot={activeSlot}
        availableCount={availableEntries.length}
        onHover={setHoveredKey}
        onClearHover={() => setHoveredKey(null)}
        onFocus={setFocusedKey}
        onBlur={(key) => setFocusedKey((current) => (current === key ? null : current))}
        onSelect={selectEntry}
        onRandom={chooseRandom}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
        {isComplete ? " Selección de partida completada." : ""}
      </p>
    </section>
  );
}
