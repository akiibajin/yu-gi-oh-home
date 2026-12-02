import { Label } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";


export function CardMakerPendulumEffect(props: {
  value: string;
  onInput: (value: string) => void;
}) {
  const { value, onInput } = props;
  return (
    <div className="flex-1 w-full flex gap-2 flex-col">
      <Label className="text-sm font-medium" htmlFor="cm-pendulum-description">
        Efecto Péndulo
      </Label>
      <Textarea
        id="cm-pendulum-description"
        value={value}
        spellCheck={false}
        className="w-full resize-none max-h-20"
        onInput={(e) => onInput(e.currentTarget.value)}
        placeholder="Texto del efecto péndulo..."
        rows={4}
      />
    </div>
  );
}
