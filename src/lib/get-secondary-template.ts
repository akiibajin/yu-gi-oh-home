import { CARD_TEMPLATES_BASE_URL } from "./get-type-card-bg";
import type { YugiohCardType, YugiohMonsterType } from "./types";

const secondaryAsset = (fileName: string) => `${CARD_TEMPLATES_BASE_URL}/secondary/${fileName}`;

export const SECONDARY_TEMPLATE_FILES = {
  normal: secondaryAsset("normal-template.webp"),
  effect: secondaryAsset("effect-template.webp"),
  ritual: secondaryAsset("ritual-template.webp"),
  fusion: secondaryAsset("fusion-template.webp"),
  synchro: secondaryAsset("synchro-template.webp"),
  xyz: secondaryAsset("xyz-template.webp"),
  link: secondaryAsset("link-template.webp"),
  spell: secondaryAsset("spell-template.webp"),
  trap: secondaryAsset("trap-template.webp"),
  field: secondaryAsset("field-template.webp"),
  "normal-pendulum": secondaryAsset("normal-pendulum-template.webp"),
  "effect-pendulum": secondaryAsset("effect-pendulum-template.webp"),
  "fusion-pendulum": secondaryAsset("fusion-pendulum-template.webp"),
  "synchro-pendulum": secondaryAsset("synchro-pendulum-template.webp"),
  "xyz-pendulum": secondaryAsset("xyz-pendulum-template.webp"),
  "ritual-pendulum": secondaryAsset("ritual-pendulum-template.webp"),
} as const;

export const SECONDARY_DESCRIPTION_FILES = {
  normal: secondaryAsset("normal-description.webp"),
  effect: secondaryAsset("effect-description.webp"),
  ritual: secondaryAsset("ritual-description.webp"),
  fusion: secondaryAsset("fusion-description.webp"),
  synchro: secondaryAsset("synchro-description.webp"),
  xyz: secondaryAsset("xyz-description.webp"),
  link: secondaryAsset("link-description.webp"),
  spell: secondaryAsset("spell-description.webp"),
  trap: secondaryAsset("trap-description.webp"),
  field: secondaryAsset("field-description.webp"),
} as const;

export const SECONDARY_BORDER_FILES = {
  normal: secondaryAsset("normal-border.webp"),
  effect: secondaryAsset("effect-border.webp"),
  ritual: secondaryAsset("ritual-border.webp"),
  fusion: secondaryAsset("fusion-border.webp"),
  synchro: secondaryAsset("synchro-border.webp"),
  xyz: secondaryAsset("xyz-border.webp"),
  link: secondaryAsset("link-border.webp"),
  spell: secondaryAsset("spell-border.webp"),
  trap: secondaryAsset("trap-border.webp"),
  field: secondaryAsset("field-border.webp"),
};

const MONSTER_TEMPLATES: Record<
  YugiohMonsterType,
  keyof typeof SECONDARY_TEMPLATE_FILES | undefined
> = {
  Normal: "normal",
  Effect: "effect",
  Spirit: "effect",
  Gemini: "effect",
  Ritual: "ritual",
  Fusion: "fusion",
  Synchro: "synchro",
  Xyz: "xyz",
  Link: "link",
  Token: undefined,
  "Pendulum Normal": "normal-pendulum",
  "Pendulum Effect": "effect-pendulum",
  "Pendulum Fusion": "fusion-pendulum",
  "Pendulum Synchro": "synchro-pendulum",
  "Pendulum Xyz": "xyz-pendulum",
  "Pendulum Ritual": "ritual-pendulum",
  Trap: "trap",
};

const getTemplateKey = (
  type: YugiohMonsterType | null,
  card: YugiohCardType,
): keyof typeof SECONDARY_TEMPLATE_FILES => {
  if (card === "Spell") return "spell";
  if (card === "Trap") return "trap";
  if (card === "Field") return "field";
  return (type && MONSTER_TEMPLATES[type]) || "effect";
};

const getSecondaryTemplate = (type: YugiohMonsterType | null, card: YugiohCardType): string =>
  SECONDARY_TEMPLATE_FILES[getTemplateKey(type, card)];

export const getSecondaryDescription = (
  type: YugiohMonsterType | null,
  card: YugiohCardType,
): string => {
  const templateKey = getTemplateKey(type, card);
  const descriptionKey = templateKey.endsWith("-pendulum")
    ? templateKey.replace("-pendulum", "")
    : templateKey;
  return (
    SECONDARY_DESCRIPTION_FILES[descriptionKey as keyof typeof SECONDARY_DESCRIPTION_FILES] ??
    SECONDARY_DESCRIPTION_FILES.effect
  );
};

export const getSecondaryBorder = (
  type: YugiohMonsterType | null,
  card: YugiohCardType,
): string => {
  const templateKey = getTemplateKey(type, card);
  const descriptionKey = templateKey.endsWith("-pendulum")
    ? templateKey.replace("-pendulum", "")
    : templateKey;
  return (
    SECONDARY_BORDER_FILES[descriptionKey as keyof typeof SECONDARY_BORDER_FILES] ??
    SECONDARY_BORDER_FILES.effect
  );
};

export default getSecondaryTemplate;
