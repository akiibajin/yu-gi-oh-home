import { getMonsterTypeIcon, SPELL_ICONS } from "@/lib/constants";
import { YugiohCardDraft } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FC, useMemo, useState } from "react";
import MonsterLevel from "./monster-level";

interface CardStatsProps {
  draft: Partial<YugiohCardDraft>;
  isSecondaryTemplate: boolean;
  resolvedOverframeImgUrl: string | null;
  iconImg?: string;
  typeCardImg: {
    description: string;
    stats?: string | undefined;
    border?: string | undefined;
  };
}

const CardStats: FC<CardStatsProps> = (props) => {
  const { draft, iconImg, typeCardImg, isSecondaryTemplate, resolvedOverframeImgUrl } = props;
  const isMonster = draft.cardType === "Monster";
  const isXyz = isMonster && (draft.monsterType?.includes("Xyz") ?? false);
  const isLink = isMonster && (draft.monsterType?.includes("Link") ?? false);
  const isXyzOrLink = Boolean(isXyz || isLink);
  const isFusion = isMonster && (draft.monsterType?.includes("Fusion") ?? false);
  const [overrideColor, setOverrideColor] = useState("");
  const colorStats = useMemo(() => {
    if (isXyzOrLink || isFusion) return "text-white";
    return "text-black";
  }, [isXyzOrLink, isFusion]);
  const monsterTypeIcon = isMonster
    ? getMonsterTypeIcon(draft.attribute === "DIVINE" ? "dark" : draft.iconProfile, draft.subType)
    : "";
  const iconFallback = SPELL_ICONS.Normal;
  const toggleColorStats = () => {
    setOverrideColor((prev) =>
      !!prev ? "" : colorStats === "text-white" ? "text-black" : "text-white",
    );
  };
  return isMonster ? (
    <div
      onClick={toggleColorStats}
      className={cn(
        "absolute top-3.25 left-0 w-full flex h-12",
        isLink ? "justify-start pl-1" : "justify-between",
        isSecondaryTemplate && "top-1.25 justify-evenly",
      )}
    >
      {!isSecondaryTemplate && draft.showStatsBox !== false && (
        <img
          className={cn("w-full opacity-70 absolute", resolvedOverframeImgUrl && "z-0 -mt-4 h-15")}
          src={typeCardImg.stats ?? ""}
          alt="ATK"
        />
      )}
      <div
        className={cn(
          "relative w-1/2 flex items-center justify-start",
          isSecondaryTemplate && "gap-1",
        )}
      >
        {isMonster && (
          <MonsterLevel
            level={draft.stats!.level}
            isXyz={isXyz}
            isTuner={draft.isTuner}
            linkRating={draft.linkRating}
            linkMarkers={draft.linkMarkers}
            isLink={isLink}
          />
        )}
        <span
          className={cn(
            "relative z-10 w-26 -top-1.5 h-full max-h-9 text-5xl tracking-tighter text-center",
            colorStats,
            overrideColor,
            resolvedOverframeImgUrl
              ? !overrideColor
                ? colorStats === "text-white"
                  ? "text-shadow-outline"
                  : "text-shadow-outline-inverse"
                : overrideColor === "text-white"
                  ? "text-shadow-outline"
                  : "text-shadow-outline-inverse"
              : "",
          )}
        >
          {draft.stats!.atk}
        </span>
      </div>
      <div
        className={cn(
          "relative flex items-center mr-0.5",
          isLink ? "justify-end w-full" : "justify-between",
          isSecondaryTemplate && "gap-1",
        )}
      >
        <span
          className={cn(
            "relative z-4 w-26 -top-1.5 h-full max-h-9 text-5xl tracking-tighter text-center",
            colorStats,
            overrideColor,
            resolvedOverframeImgUrl
              ? !overrideColor
                ? colorStats === "text-white"
                  ? "text-shadow-outline"
                  : "text-shadow-outline-inverse"
                : overrideColor === "text-white"
                  ? "text-shadow-outline"
                  : "text-shadow-outline-inverse"
              : "",
            isLink && "opacity-0",
          )}
        >
          {draft.stats!.def ?? 0}
        </span>
        <div className="size-14 relative z-4 rounded-full border-4 border-black">
          <img
            src={iconImg ? iconImg : iconFallback}
            className={cn("size-full")}
            alt={`Icono de ${draft.cardType}`}
          />
          {monsterTypeIcon ? (
            <img
              src={monsterTypeIcon}
              alt={`Icono de ${draft.subType}`}
              className="size-[95%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            />
          ) : null}
        </div>
      </div>
    </div>
  ) : (
    <img
      src={iconImg ? iconImg : iconFallback}
      alt={`Icono de ${draft.cardType}`}
      className={cn(
        "size-14 absolute right-4 z-2 top-4",
        isSecondaryTemplate
          ? draft.cardType === "Trap"
            ? "top-0 right-2"
            : "top-4.5 right-4"
          : "",
      )}
    />
  );
};

export default CardStats;
