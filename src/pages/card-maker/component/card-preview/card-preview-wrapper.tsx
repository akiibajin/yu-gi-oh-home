import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CardPreview } from "../card-preview";
import { useEffect, useState } from "react";

type CardSize = "large" | "standard";

const STORAGE_KEY = "card-maker.card-size";

function getStoredSize(): CardSize {
  if (typeof window === "undefined") return "standard";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "standard" || stored === "large") return stored;
  return "standard";
}

export function CardPreviewWrapper() {
  const [size, setSize] = useState<CardSize>(getStoredSize);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, size);
  }, [size]);

  return (
    <Tabs
      value={size}
      onValueChange={(value) => setSize(value as CardSize)}
      className="space-y-2"
    >
      <TabsList variant="pill">
        <TabsTrigger value="standard" variant="pill">
          Yu-Gi-Oh
        </TabsTrigger>
        <TabsTrigger value="large" variant="pill">
          Magic
        </TabsTrigger>
      </TabsList>
      <CardPreview size={size} />
    </Tabs>
  );
}
