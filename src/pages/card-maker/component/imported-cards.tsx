import { useMemo, useState } from "react";
import type { YugiohCardDraft } from "@/lib/types";
import { Card, CardBody, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ImportedCard = Omit<YugiohCardDraft, "img"> & { imgUrl: string; id: string };

interface ImportedCardsProps {
  cards: ImportedCard[];
  selectedCardKey: string | null;
  onSelect: (card: ImportedCard, cardId: string) => void;
  onOpenFolder: () => void;
}

export function ImportedCards({
  cards,
  selectedCardKey,
  onSelect,
  onOpenFolder,
}: ImportedCardsProps) {
  const [query, setQuery] = useState("");
  const filteredCards = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return cards;
    return cards.filter((card) => card.name.toLocaleLowerCase().includes(normalizedQuery));
  }, [cards, query]);

  if (cards.length === 0) return null;

  return (
    <Card className="size-full">
      <CardHeader className="py-2">
        <CardTitle>Cartas importadas</CardTitle>
      </CardHeader>
      <CardBody>
        <div className="flex flex-col gap-3">
          <Input
            type="search"
            value={query}
            onInput={(event) => setQuery(event.currentTarget.value)}
            placeholder="Buscar carta importada..."
            aria-label="Buscar carta importada"
            size="sm"
          />
          <div className="text-xs flex-1 max-h-[30dvh] overflow-auto flex flex-col gap-4">
            {filteredCards.length ? (
              filteredCards.map((card) => {
                const cardId = String(card.id);
                return (
                  <button
                    key={cardId}
                    type="button"
                    onClick={() => onSelect(card, cardId)}
                    className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left transition-colors ${
                      selectedCardKey === cardId
                        ? "border-primary bg-accent/40"
                        : "border-border hover:border-muted-foreground/60"
                    }`}
                  >
                    <img className="size-12" src={card.imgUrl} alt={card.name} />
                    <span className="truncate">{card.name}</span>
                  </button>
                );
              })
            ) : (
              <p className="py-2 text-center text-muted-foreground">
                No se encontraron cartas importadas.
              </p>
            )}
          </div>
        </div>
        <CardFooter className="flex justify-end">
          <Button type="button" className="px-3 py-2" onClick={onOpenFolder}>
            Abrir carpeta
          </Button>
        </CardFooter>
      </CardBody>
    </Card>
  );
}
