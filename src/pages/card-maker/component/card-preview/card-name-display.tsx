import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import fitty from "fitty";
import { YugiohMonsterType } from "@/lib/types";

export function CardNameDisplay(props: {
  displayName: string;
  showName: boolean;
  showNameBox: boolean;
  colorName: string;
  isColorNameCustom: boolean;
  nameBgUrl: string | undefined;
  overframeImgUrl: string | null;
  monsterType?: YugiohMonsterType;
  isSecondaryTemplate: boolean;
}) {
  const {
    displayName,
    showName,
    showNameBox,
    nameBgUrl,
    colorName,
    isColorNameCustom,
    overframeImgUrl,
    monsterType = "Effect",
    isSecondaryTemplate,
  } = props;
  const [shadowColor, setShadowColor] = useState("text-shadow-outline-inverse");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const titleEl = textRef.current;
    if (!titleEl) return;

    const baseFontSizePx = 18;

    const instance = fitty(titleEl, {
      minSize: 11,
      maxSize: baseFontSizePx,
      multiLine: true,
    });

    return () => {
      instance.unsubscribe();
    };
  }, [displayName, showName, overframeImgUrl, nameBgUrl]);

  if (!showName) return null;
  const hasBlackLetter = ["Effect", "Synchro", "Normal"].includes(monsterType);
  return (
    <div
      className={cn(
        "relative flex min-h-8 justify-center",
        showNameBox && nameBgUrl
          ? "-bottom-2.5 -mx-5.5 w-[calc(100%+2.5rem)] items-end"
          : "items-center w-full",
        isSecondaryTemplate && "-bottom-1.75",
      )}
    >
      {showNameBox && nameBgUrl ? (
        <img
          src={nameBgUrl}
          alt="name background"
          className="absolute w-full max-w-full object-fill z-5"
        />
      ) : null}
      <div
        className={cn(
          "relative z-20 flex flex-1 w-full max-w-75 justify-center items-center",
          showNameBox && nameBgUrl ? "mx-auto h-10" : undefined,
        )}
        ref={containerRef}
      >
        <p
          id="card-name"
          onClick={() =>
            setShadowColor((prev) =>
              prev === "text-shadow-outline-inverse"
                ? "text-shadow-outline"
                : "text-shadow-outline-inverse",
            )
          }
          style={{ color: isColorNameCustom ? (hasBlackLetter ? "black" : "white") : colorName }}
          className={cn(
            "text-center text-lg z-2 font uppercase absolute top-0.5 tracking-tighter! mx-auto leading-5 inline-block",
            hasBlackLetter ? "text-black" : "text-white",
            overframeImgUrl ? (nameBgUrl ? "" : `${shadowColor} -top-2`) : "-top-3",
          )}
          ref={textRef}
        >
          {displayName}
        </p>
      </div>
    </div>
  );
}
