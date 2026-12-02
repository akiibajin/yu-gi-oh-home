import {
  getMonsterTypesForProfile,
  YUGIOH_ATTRIBUTES,
  YUGIOH_MAX_STARS,
  YUGIOH_MONSTER_TYPES,
} from "@/lib/constants";
import type {
  MonsterType,
  YugiohCardAttribute,
  YugiohCardDraft,
  YugiohMonsterStats,
  YugiohMonsterType,
} from "@/lib/types";
import useCardStore from "@/pages/card-maker/state";
import type { SetDraftField } from "./types";
import { clampInt } from "./utils";
import { InputEvent } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, Label } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ATTRIBUTE_LABELS: Record<YugiohCardAttribute, string> = {
  DARK: "OSCURIDAD",
  LIGHT: "LUZ",
  EARTH: "TIERRA",
  WATER: "AGUA",
  FIRE: "FUEGO",
  WIND: "VIENTO",
  DIVINE: "DIVINO",
};

const MONSTER_TYPE_LABELS: Record<YugiohMonsterType, string> = {
  Normal: "Normal",
  Effect: "Efecto",
  Gemini: "Géminis",
  Spirit: "Espíritu",
  Ritual: "Ritual",
  Fusion: "Fusión",
  Synchro: "Sincronía",
  Xyz: "Xyz",
  Link: "Enlace",
  "Pendulum Effect": "Péndulo (Efecto)",
  "Pendulum Normal": "Péndulo (Normal)",
  "Pendulum Fusion": "Péndulo (Fusión)",
  "Pendulum Synchro": "Péndulo (Sincronía)",
  "Pendulum Xyz": "Péndulo (Xyz)",
  "Pendulum Ritual": "Péndulo (Ritual)",
  Token: "Ficha",
  Trap: "Trampa",
};

const SUBTYPE_LABELS: Record<MonsterType, string> = {
  Aqua: "Aqua",
  Beast: "Bestia",
  "Beast-Warrior": "Bestia guerrera",
  "Creator God": "Dios creador",
  "Magical Knight": "Guerrero mágico",
  Yokai: "Yokai",
  "Celestial Warrior": "Guerrero celestial",
  "High Dragon": "Dragón alto",
  Cyberse: "Ciberso",
  Cyborg: "Ciborg",
  Dinosaur: "Dinosaurio",
  "Divine-Beast": "Bestia divina",
  Dragon: "Dragón",
  Fairy: "Hada",
  Fiend: "Demonio",
  Fish: "Pez",
  Galaxy: "Galaxia",
  Insect: "Insecto",
  Illusion: "Ilusión",
  Machine: "Máquina",
  Plant: "Planta",
  Psychic: "Psíquico",
  Pyro: "Piro",
  Reptile: "Reptil",
  Rock: "Roca",
  "Sea Serpent": "Serpiente marina",
  Spellcaster: "Lanzador de conjuros",
  Thunder: "Trueno",
  Warrior: "Guerrero",
  "Winged Beast": "Bestia alada",
  Wyrm: "Wyrm",
  Zombie: "Zombi",
};

export function CardMakerMonsterOptions(props: {
  draft: Partial<YugiohCardDraft>;
  isPendulum: boolean;
  isLink: boolean;
  setDraftField: SetDraftField;
  setStatsField: <K extends keyof YugiohMonsterStats>(key: K, value: YugiohMonsterStats[K]) => void;
}) {
  const { draft, isPendulum, isLink, setDraftField, setStatsField } = props;
  const card = useCardStore().card;
  const setCard = useCardStore().setCard;
  const isLinkOrXyz = ["Xyz", "Link", "Pendulum Xyz"].includes(card.monsterType ?? "Effect");

  const handleInput = (e: InputEvent<HTMLInputElement>) => {
    const parsed = Number.parseInt(e.currentTarget.value, 10);
    setCard({
      ...card,
      stats: {
        ...card.stats!,
        level: Number.isFinite(parsed) ? clampInt(parsed, 1, YUGIOH_MAX_STARS) : 1,
      },
    });
  };

  return (
    <fieldset className="space-y-4">
      <legend className="px-1 text-sm font-medium">Opciones de monstruo</legend>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-4 *:min-w-0 place-items-center">
        {!isLinkOrXyz && (
          <Checkbox
            id="cm-is-tuner"
            checked={draft.isTuner}
            onCheckedChange={(checked: boolean) => setDraftField("isTuner", checked)}
            label="¿Es Cantante?"
            />
        )}
        <div className="space-y-2 min-w-0 flex flex-col w-full gap-1">
          <Label className="text-sm font-medium" htmlFor="cm-attribute">
            Atributo
          </Label>
          <Select
            value={card.attribute}
            onValueChange={(value: string) =>
              setCard({ ...card, attribute: value as YugiohCardAttribute })
            }
          >
            <SelectTrigger id="cm-attribute" className="w-full">
              <SelectValue placeholder="Atributo" />
            </SelectTrigger>
            <SelectContent>
              {YUGIOH_ATTRIBUTES.map((a) => (
                <SelectItem key={a.title} value={a.title}>
                  <div className="flex gap-2 items-center">
                  <img className="size-4" src={a.img} alt={a.title} />
                    {ATTRIBUTE_LABELS[a.title] ?? a.title}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 min-w-0 flex w-full flex-col">
          <Label className="text-sm font-medium truncate" htmlFor="cm-monster-type">
            Tipo de carta monstruo
          </Label>
          <Select
            value={card.monsterType ?? ""}
            onValueChange={(value: string) =>
              setCard({ ...card, monsterType: value as YugiohMonsterType })
            }
          >
            <SelectTrigger id="cm-monster-type" className="w-full">
              <SelectValue placeholder="Tipo de Carta" />
            </SelectTrigger>
            <SelectContent className="max-h-50 overflow-auto">
              {YUGIOH_MONSTER_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {MONSTER_TYPE_LABELS[t] ?? t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 min-w-0 w-full flex flex-col">
          <Label className="text-sm font-medium truncate" htmlFor="cm-sub-type">
            Tipo de Monstruo
          </Label>
          <Select
            value={draft.subType ?? ""}
            onValueChange={(value: string) =>
              setCard({ ...draft, subType: value as MonsterType })
            }
          >
            <SelectTrigger id="cm-sub-type" className="w-full truncate">
              <SelectValue placeholder="Tipo de monstruo" />
            </SelectTrigger>
            <SelectContent className="max-h-50 overflow-auto">
              {getMonsterTypesForProfile(draft.iconProfile).map((a) => (
                <SelectItem key={a.title} value={a.title}>
                  <div className="flex gap-2 items-center">
                  <img className="size-4" src={a.img} alt={a.title} />
                    {SUBTYPE_LABELS[a.title] ?? a.title}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-2 2xl:grid-cols-4 *:min-w-0">
        {isPendulum ? (
          <div className="space-y-2 min-w-0">
            <Label className="text-sm truncate font-medium mr-2" htmlFor="cm-scale">
              Escala Péndulo
            </Label>
            <Input
              id="cm-scale"
              className="w-full"
              type="number"
              min={0}
              max={13}
              value={String(draft.scale ?? 0)}
              onInput={(e) => {
                const parsed = Number.parseInt(e.currentTarget.value, 10);
                const next = Number.isFinite(parsed) ? clampInt(parsed, 0, 13) : 0;
                setDraftField("scale", next);
              }}
            />
          </div>
        ) : null}
        {!isLink ? (
          <div className="space-y-2 min-w-0">
            <Label className="text-sm font-medium" htmlFor="cm-level">
              Estrellas (Nivel)
            </Label>
            <Input
              id="cm-level"
              className="w-full"
              type="number"
              min={1}
              max={YUGIOH_MAX_STARS}
              value={String(draft.stats?.level)}
              onInput={handleInput}
            />
          </div>
        ) : null}

        <div className="space-y-2 min-w-0">
          <Label className="text-sm font-medium" htmlFor="cm-atk">
            ATK
          </Label>
          <Input
            id="cm-atk"
            className="w-full"
            type="text"
            value={String(draft.stats?.atk)}
            onInput={(e) => setStatsField("atk", e.currentTarget.value)}
            placeholder="0, ?, ∞, x0000"
          />
        </div>

        {!isLink ? (
          <div className="space-y-2 min-w-0">
            <Label className="text-sm font-medium" htmlFor="cm-def">
              DEF
            </Label>
            <Input
              id="cm-def"
              className="w-full"
              type="text"
              value={String(draft.stats?.def)}
              onInput={(e) => setStatsField("def", e.currentTarget.value)}
              placeholder="0, ?, ∞, x0000"
            />
          </div>
        ) : null}
      </div>
    </fieldset>
  );
}
