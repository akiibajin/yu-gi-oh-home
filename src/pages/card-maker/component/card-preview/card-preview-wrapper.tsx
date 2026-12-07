import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CardPreview } from "../card-preview";
import { useLocalStorage } from "@uidotdev/usehooks";

type CardSize = "large" | "standard";

const STORAGE_KEY = "card-size";

export function CardPreviewWrapper() {
  const [size, setSize] = useLocalStorage<{ value: CardSize }>(STORAGE_KEY, { value: "standard" });

  return (
    <Tabs
      value={size.value}
      onValueChange={(value: CardSize) => setSize({ value })}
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
      <CardPreview size={size.value} />
    </Tabs>
  );
}
