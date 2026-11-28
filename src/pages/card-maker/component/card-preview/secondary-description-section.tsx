import { cn } from "@/lib/utils";

interface SecondaryDescriptionSectionProps {
  backgroundImage: string;
  className?: string;
  text: string;
  fontSize: number;
  borderImage: string;
}

export function SecondaryDescriptionSection(props: SecondaryDescriptionSectionProps) {
  const { backgroundImage, className, text, fontSize, borderImage } = props;
  return (
    <div className={`relative min-h-0 overflow-hidden`}>
      <img src={borderImage} className="w-full relative z-1 container h-2.5" />
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 size-full object-fill"
      />
      <p
        className={cn(
          "relative z-1 whitespace-pre-line wrap-break-word px-2 my-0.5 leading-tight tracking-tighter text-black",
          className,
        )}
        style={{ fontSize }}
      >
        {text}
      </p>
    </div>
  );
}
