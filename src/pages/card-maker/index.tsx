import { CardMakerForm } from "@/pages/card-maker/component/card-maker-form";
import { CardPreviewWrapper } from "@/pages/card-maker/component/card-preview/card-preview-wrapper";
import { DeckImporterForm } from "@/pages/card-maker/component/deck-importer-form";
import { CardSearcherForm } from "@/pages/card-maker/component/card-searcher-form";
import { useEffect, useState } from "react";
import type { YugiohCardDraft } from "@/lib/types";
import useCardStore from "@/pages/card-maker/state";
import { downloadImageBlob } from "@/lib/tauri/download-image";
import type { CardMakerFormExportOptions } from "@/pages/card-maker/component/card-maker-form";
import { openPath } from "@tauri-apps/plugin-opener";
import { getCardMakerImagesDir } from "@/lib/tauri/card-maker-images";
import { preloadCardMakerTemplateImages } from "@/pages/card-maker/preload-card-templates";
import { Card, CardBody, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonCard, SkeletonText } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

function CardMakerView() {
  const [tab, setTab] = useState<"maker" | "deck" | "search">("maker");
  const [cards, setCards] = useState<
    (Omit<YugiohCardDraft, "img"> & { imgUrl: string; id: string })[]
  >([]);
  const [selectedImportedCardKey, setSelectedImportedCardKey] = useState<string | null>(null);
  const [deckFileName, setDeckFileName] = useState<string | null>(null);
  const [importedExportOptions, setImportedExportOptions] =
    useState<CardMakerFormExportOptions | null>(null);
  const [deckResetNonce, setDeckResetNonce] = useState(0);
  const { card: draft, setCard, resetCard } = useCardStore();
  const getImportedCardId = (card: Omit<YugiohCardDraft, "img"> & { imgUrl: string; id: string }) =>
    String(card.id);

  const getDeckFolderName = (fileName: string | null) => {
    if (!fileName) return null;
    return fileName.replace(/\.ydk$/i, "") || "deck-import";
  };

  const onImportedCardSelected = (cardId: string | null) => {
    setSelectedImportedCardKey(cardId);
    if (!cardId) {
      setImportedExportOptions(null);
      return;
    }
    setImportedExportOptions({
      id: cardId,
      folderName: getDeckFolderName(deckFileName) || undefined,
    });
  };

  const onDeckFileNameChange = (fileName: string | null) => {
    setDeckFileName(fileName);
    if (!selectedImportedCardKey) return;
    setImportedExportOptions((prev) => ({
      id: prev?.id ?? selectedImportedCardKey,
      folderName: getDeckFolderName(fileName) || undefined,
    }));
  };

  const loadImportedCardIntoDraft = async (
    card: Omit<YugiohCardDraft, "img"> & { imgUrl: string; id: string },
    cardId: string,
  ) => {
    const currentDraft = { ...draft };
    onImportedCardSelected(cardId);
    setTab("maker");

    let img: Blob | string | null = null;
    try {
      const blob = await downloadImageBlob(card.imgUrl);
      img = blob ?? null;
      if (!img) throw new Error("No se pudo descargar la imagen");
    } catch {
      img = card.imgUrl;
    }

    setCard({
      name: card.name,
      cardType: card.cardType,
      iconProfile: currentDraft.iconProfile ?? "light",
      showDescription: currentDraft.showDescription ?? true,
      showName: currentDraft.showName ?? true,
      showNameBox: currentDraft.showNameBox ?? false,
      showStatsBox: currentDraft.showStatsBox ?? true,
      pendulumDescription: card.pendulumDescription ?? "",
      description: card.description,
      descriptionTextColor: currentDraft.descriptionTextColor ?? "auto",
      descriptionTextSize: currentDraft.descriptionTextSize ?? "normal",
      attribute: card.attribute,
      monsterType: card.monsterType,
      subType: card.subType,
      isTuner: card.isTuner,
      scale: card.scale,
      linkRating: card.linkRating,
      linkMarkers: card.linkMarkers,
      stats: card.stats,
      spellType: card.spellType,
      trapType: card.trapType,
      linkMarkersOnDescription: currentDraft.linkMarkersOnDescription ?? false,
      descriptionStatsBoxColor: currentDraft.descriptionStatsBoxColor ?? "auto",
      objectFit: currentDraft.objectFit,
      descriptionImageOpacity: currentDraft.descriptionImageOpacity,
      template: currentDraft.template,
      overframe: currentDraft.overframe ?? false,
      fullArt: currentDraft.fullArt ?? false,
      overframeImg: null,
      img,
    });
  };

  const onResetAll = () => {
    resetCard();
    setCards([]);
    setSelectedImportedCardKey(null);
    setImportedExportOptions(null);
    setDeckFileName(null);
    setDeckResetNonce((n) => n + 1);
  };

  const onOpenImportedCardsFolder = async () => {
    try {
      const folderName = getDeckFolderName(deckFileName) || undefined;
      const dir = await getCardMakerImagesDir({ folderName });
      if (!dir) return;
      await openPath(dir);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-1 size-full gap-4">
      <div className="flex w-full flex-col gap-4 md:flex-row">
        <div className="w-full md:w-auto md:h-min md:max-w-115 lg:max-h-full lg:flex lg:flex-col space-y-4">
          <CardPreviewWrapper />
          {cards.length ? (
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Cartas importadas</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="text-xs flex-1 max-h-[30dvh] overflow-auto flex flex-col gap-4">
                  {cards.map((c) => {
                    const cardId = getImportedCardId(c);
                    return (
                      <button
                        key={cardId}
                        type="button"
                        onClick={() => void loadImportedCardIntoDraft(c, cardId)}
                        className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left transition-colors ${
                          selectedImportedCardKey === cardId
                            ? "border-primary bg-accent/40"
                            : "border-border hover:border-muted-foreground/60"
                        }`}
                      >
                        <img className="size-12" src={c.imgUrl} alt={c.name} />
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
                <CardFooter className="flex justify-end">
                  <Button
                    type="button"
                    className="px-3 py-2"
                    onClick={() => void onOpenImportedCardsFolder()}
                  >
                    Abrir carpeta
                  </Button>
                </CardFooter>
              </CardBody>
            </Card>
          ) : null}
        </div>
        <div className="min-w-0 flex flex-col flex-1">
          <div className="max-w-full mb-4">
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as typeof tab)}
            >
              <TabsList variant="pill" className="max-w-full overflow-auto">
                <TabsTrigger value="maker" variant="pill">
                  Creador de cartas
                </TabsTrigger>
                <TabsTrigger value="deck" variant="pill">
                  Importar mazo
                </TabsTrigger>
                <TabsTrigger value="search" variant="pill">
                  Buscar carta
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {tab === "maker" ? (
            <CardMakerForm onReset={onResetAll} exportOptions={importedExportOptions} />
          ) : tab === "search" ? (
            <div className="min-w-0">
              <CardSearcherForm />
            </div>
          ) : (
            <div className="min-w-0">
              <DeckImporterForm
                cards={cards}
                setCards={setCards}
                resetNonce={deckResetNonce}
                onDeckFileNameChange={onDeckFileNameChange}
                onImportedCardSelected={onImportedCardSelected}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CardMaker() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void preloadCardMakerTemplateImages().finally(() => {
      if (cancelled) return;
      setIsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!isReady) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className="flex w-full flex-col gap-4 md:flex-row">
          <div className="w-full md:w-105 md:flex-none space-y-4">
            <SkeletonCard className="w-full aspect-63/88" />
            <SkeletonText className="w-full h-40" />
          </div>
          <div className="min-w-0 flex-1 space-y-4">
            <SkeletonCard className="w-64 h-9" />
            <SkeletonCard className="w-full h-[60dvh]" />
          </div>
        </div>
      </div>
    );
  }

  return <CardMakerView />;
}
