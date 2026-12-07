import NumberFlow from "@number-flow/react";
import { FC, type CSSProperties } from "react";

interface FlipNumberProps {
  number: number;
  className?: string;
  style?: CSSProperties;
}

const FlipNumberComponent: FC<FlipNumberProps> = ({ number, className = "text-lg", style }) => {
  return <NumberFlow value={number} className={className} style={style} />;
};

export default FlipNumberComponent;
