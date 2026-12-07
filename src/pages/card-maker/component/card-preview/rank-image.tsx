import { CARD_TEMPLATE_BASE_URL } from "@/lib/constants";
import type { LinkMarker } from "@/lib/types";
import { cn } from "@/lib/utils";

const cardTemplate = (fileName: string) => `${CARD_TEMPLATE_BASE_URL}${fileName}`;

const arrowRed = cardTemplate("cristal-3.webp");

interface RankImageProps {
  linkMarkers: LinkMarker[];
  linkRating: number;
  option: "A" | "B" | "C";
  className?: string;
}

function RankImage(props: RankImageProps) {
  const { linkMarkers, option, className } = props;
  const active = new Set<LinkMarker>(linkMarkers ?? []);

  const arrows: { marker: LinkMarker; className: string }[] = [
    {
      marker: "Top",
      className: cn("absolute left-1/2 -translate-x-1/2", option === "B" ? "-top-4" : "-top-0.5"),
    },
    {
      marker: "Top-Right",
      className: cn(
        "absolute rotate-[45deg]",
        option === "B" ? "-top-2.5 -right-2.5" : "-top-0.75 -right-2.5",
      ),
    },
    {
      marker: "Right",
      className: cn(
        "absolute top-1/2 -translate-y-1/2 -right-4.5 rotate-[90deg]",
        option === "B" ? "-right-4.5" : "-right-2",
      ),
    },
    {
      marker: "Bottom-Right",
      className: cn(
        "absolute bottom-[0.45px] -right-0.25 rotate-[135deg]",
        option === "B" ? "-bottom-2.5 -right-2.5" : "-bottom-0.75 -right-2.5",
      ),
    },
    {
      marker: "Bottom",
      className: cn(
        "absolute left-1/2 -translate-x-1/2 bottom-0.5 rotate-[180deg]",
        option === "B" ? "-bottom-2.75" : "-bottom-0.75",
      ),
    },
    {
      marker: "Bottom-Left",
      className: cn(
        "absolute bottom-[0.45px] -left-0.5 -rotate-[135deg]",
        option === "B" ? "-bottom-2.5 -left-2.5" : "-bottom-0.75 -left-2.5",
      ),
    },
    {
      marker: "Left",
      className: cn(
        "absolute top-1/2 -translate-y-1/2 -left-4.5 -rotate-[90deg]",
        option === "B" ? "-left-4.5" : "-left-2",
      ),
    },
    {
      marker: "Top-Left",
      className: cn(
        "absolute -top-0 -left-0.5 -rotate-[45deg]",
        option === "B" ? "-top-2.5 -left-2.5" : "-top-0.75 -left-2.5",
      ),
    },
  ];
  const activeArrows = arrows.filter((a) => active.has(a.marker));
  return (
    <div
      className={cn(
        "absolute z-10 top-0 left-0 flex items-center justify-center bg-transparent size-full",
        className,
      )}
    >
      {activeArrows.map((a) => (
        <img
          key={a.marker}
          src={arrowRed}
          alt={`Marcador de enlace: ${a.marker}`}
          className={`${a.className} w-8 h-5 object-contain`}
        />
      ))}
    </div>
  );
}

export default RankImage;
