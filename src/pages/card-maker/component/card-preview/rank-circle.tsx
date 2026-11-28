import type { LinkMarker } from "@/lib/types";
import { DOMAttributes } from "react";

const CARD_TEMPLATE_BASE_URL =
  "https://ksaccwfvblnjylviusju.supabase.co/storage/v1/object/public/images/card-templates/";

const cardTemplate = (fileName: string) => `${CARD_TEMPLATE_BASE_URL}${fileName}`;

const optionA = cardTemplate("cristal 5.webp");
const optionB = cardTemplate("cristal 6.webp");
const optionC = cardTemplate("cristal 7.webp");
const arrowRed = cardTemplate("cristal-3.webp");
const arrowBlack = cardTemplate("cristal-4.webp");

interface RankCircleProps {
  linkMarkers: LinkMarker[];
  linkRating: number;
  option: "A" | "B" | "C";
  handleClickStar: DOMAttributes<HTMLDivElement>["onClick"];
}

function RankCircle(props: RankCircleProps) {
  const { linkMarkers, linkRating, option, handleClickStar } = props;
  const imgCircle = option === "A" ? optionA : option === "B" ? optionB : optionC;
  const active = new Set<LinkMarker>(linkMarkers ?? []);
  const value = linkRating;

  const arrows: { marker: LinkMarker; className: string }[] = [
    {
      marker: "Top",
      className: "absolute left-1/2 -translate-x-1/2 -top-[3px] rotate-0",
    },
    {
      marker: "Top-Right",
      className: "absolute top-0.75 -right-0.25 rotate-[45deg]",
    },
    {
      marker: "Right",
      className: "absolute top-1/2 -translate-y-1/2 -right-[7.5px] rotate-[90deg]",
    },
    {
      marker: "Bottom-Right",
      className: "absolute bottom-0.5 -right-0 rotate-[135deg]",
    },
    {
      marker: "Bottom",
      className: "absolute left-1/2 -translate-x-1/2 -bottom-1.25 rotate-[180deg]",
    },
    {
      marker: "Bottom-Left",
      className: "absolute bottom-0.5 -left-0 -rotate-[135deg]",
    },
    {
      marker: "Left",
      className: "absolute top-1/2 -translate-y-1/2 -left-[7.5px] -rotate-[90deg]",
    },
    {
      marker: "Top-Left",
      className: "absolute top-1 -left-0 -rotate-[45deg]",
    },
  ];
  return (
    <div
      className="relative z-10 flex items-center justify-center bg-transparent size-12 overflow-visible"
      onClick={handleClickStar}
    >
      <img
        src={imgCircle}
        alt={`Opción de rango ${option}`}
        className="size-full absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2"
      />
      <p className="text-white leading-8.5 relative mt-px size-9 rounded-full text-center text-shadow-outline font-extrabold text-4xl">
        {value}
      </p>
      {arrows.map((a) => (
        <img
          key={a.marker}
          src={active.has(a.marker) ? arrowRed : arrowBlack}
          alt={`Marcador de enlace: ${a.marker}`}
          className={`${a.className} w-4`}
        />
      ))}
    </div>
  );
}

export default RankCircle;
