import type { YugiohDescriptionTextColor, YugiohDescriptionTextSize } from "@/lib/types";
import { YUGIOH_DESCRIPTION_STATS_BOX_COLORS } from "@/lib/constants";
import type { YugiohDescriptionStatsBoxColor } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CardMakerPendulumEffect } from "./pendulum-effect";
import { SetDraftField } from "./types";
import { splitPendulumDescription } from "@/lib/split-pendulum-description";

const BOX_COLOR_LABELS: Partial<Record<YugiohDescriptionStatsBoxColor | "auto" | "void", string>> =
  {
    auto: "Automático (según tipo de carta)",
    void: "Vacío (oculta imágenes del recuadro)",
    "void-inverse": "Vacío inverso (letras negras, contorno blanco)",
    Normal: "Normal (naranja)",
    Effect: "Efecto (marrón)",
    Ritual: "Ritual (azul)",
    Fusion: "Fusión (morado)",
    Synchro: "Sincronía (blanco)",
    Xyz: "Xyz (negro)",
    Link: "Enlace (azul)",
    Trap: "Trampa (rosa)",
  };

export function CardMakerDescriptionFields(props: {
  showDescription: boolean;
  onShowDescriptionChange: (checked: boolean) => void;
  descriptionImageOpacity: number | undefined;
  onDescriptionImageOpacityChange: (value: number | undefined) => void;
  descriptionTextColor?: YugiohDescriptionTextColor;
  onDescriptionTextColorChange: (value: YugiohDescriptionTextColor) => void;
  descriptionTextSize?: YugiohDescriptionTextSize;
  onDescriptionTextSizeChange: (value: YugiohDescriptionTextSize) => void;
  label: string;
  value: string;
  onInput: (value: string) => void;
  pendulumDescription?: string;
  placeholder: string;
  isPendulum: boolean;
  isSecondaryTemplate: boolean;
  setDraftField: SetDraftField;
  descriptionType: YugiohDescriptionStatsBoxColor;
  onDescriptionTypeChange: (value: YugiohDescriptionStatsBoxColor) => void;
}) {
  const {
    showDescription,
    onShowDescriptionChange,
    descriptionImageOpacity,
    onDescriptionImageOpacityChange,
    descriptionTextSize,
    onDescriptionTextSizeChange,
    label,
    value,
    onInput,
    placeholder,
    isPendulum,
    isSecondaryTemplate,
    pendulumDescription,
    descriptionType,
    setDraftField,
    onDescriptionTypeChange,
  } = props;

  const onPendulumEffectInput = (value: string) => {
    setDraftField("pendulumDescription", value);
    const currentDescription = value;
    if (!currentDescription) return;
    const split = splitPendulumDescription(currentDescription);
    if (!split.didSplit) return;
    setDraftField("description", split.monsterDescription);
  };

  return (
    <fieldset className="space-y-4 rounded-md border p-3 sm:p-4 items-center flex flex-wrap gap-4">
      <legend>Configuracion de texto</legend>
      {!isSecondaryTemplate && (
        <Checkbox
          id="cm-show-description"
          checked={showDescription}
          onCheckedChange={onShowDescriptionChange}
          label="Mostrar descripción en la vista previa"
        />
      )}
      {isSecondaryTemplate ? null : (
        <div className="flex flex-col flex-1/6 gap-2">
          <Label className="text-sm font-medium" htmlFor="cm-box-color">
            Color del recuadro de descripción/estadísticas
          </Label>
          <Select
            value={descriptionType ?? "auto"}
            onValueChange={(v: string) =>
              onDescriptionTypeChange(v as YugiohDescriptionStatsBoxColor)
            }
          >
            <SelectTrigger id="cm-box-color" className="w-full md:w-auto">
              <SelectValue placeholder="Selecciona un color" />
            </SelectTrigger>
            <SelectContent>
              {YUGIOH_DESCRIPTION_STATS_BOX_COLORS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {BOX_COLOR_LABELS[option.value] ?? option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {!isSecondaryTemplate && !["void", "void-inverse"].includes(descriptionType) && (
        <div className="space-y-2 flex flex-col flex-1/3 gap-2">
          <Label className="text-sm font-medium" htmlFor="cm-description-opacity">
            Opacidad de la imagen de descripción
          </Label>
          <Select
            value={descriptionImageOpacity === undefined ? "auto" : String(descriptionImageOpacity)}
            onValueChange={(value: string) => {
              if (value === "auto") {
                onDescriptionImageOpacityChange(undefined);
                return;
              }
              const parsed = Number.parseFloat(value);
              onDescriptionImageOpacityChange(Number.isFinite(parsed) ? parsed : undefined);
            }}
          >
            <SelectTrigger id="cm-description-opacity" className="h-8 w-full md:w-auto">
              <SelectValue placeholder="Opacidad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Automático</SelectItem>
              <SelectItem value="0.25">25%</SelectItem>
              <SelectItem value="0.5">50%</SelectItem>
              <SelectItem value="0.75">75%</SelectItem>
              <SelectItem value="1">100%</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {!isSecondaryTemplate && (
        <div className="space-y-2 min-w-0 flex flex-col flex-1/6 gap-2">
          <Label className="text-sm font-medium" htmlFor="cm-description-text-size">
            Tamaño del texto
          </Label>
          <Select
            value={descriptionTextSize}
            onValueChange={(value: string) =>
              onDescriptionTextSizeChange(value as YugiohDescriptionTextSize)
            }
          >
            <SelectTrigger id="cm-description-text-size" className="h-8 w-full md:w-auto">
              <SelectValue placeholder="Tamaño" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">Pequeño</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="big">Grande</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex flex-col m-0 gap-2 w-full flex-1">
        <Label className="text-sm font-medium" htmlFor="cm-description">
          {label}
        </Label>
        <Textarea
          id="cm-description"
          value={value}
          spellCheck={false}
          onInput={(e) => onInput(e.currentTarget.value)}
          placeholder={placeholder}
          rows={5}
          className="w-full resize-none max-h-20"
        />
      </div>
      {isPendulum && (
        <CardMakerPendulumEffect
          onInput={onPendulumEffectInput}
          value={pendulumDescription ?? ""}
        />
      )}
    </fieldset>
  );
}
