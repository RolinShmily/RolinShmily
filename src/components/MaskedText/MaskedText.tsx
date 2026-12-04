import React, { type CSSProperties, type ReactNode } from "react";
import "./MaskedText.css";

export interface MaskedPalette {
  from: string;
  mid: string;
  to: string;
  glow?: string;
}

export interface MaskedTextProps {
  children: ReactNode;
  palette: MaskedPalette;
  /** Per-word stagger for the drifting fill, in seconds. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * MaskedText — zero-dependency take on React Bits Masked Heading.
 *
 * The word stays real, selectable text; a brand-coloured mesh is painted
 * through the glyphs with `background-clip: text` and drifts slowly. No GSAP,
 * no SVG clipPath and no duplicated DOM copy, so it remains accessible and the
 * About links keep working as ordinary anchors.
 */
export const MaskedText: React.FC<MaskedTextProps> = ({
  children,
  palette,
  delay = 0,
  className = "",
  style,
}) => {
  const mesh = [
    `radial-gradient(120% 140% at 18% 0%, ${palette.from}, transparent 62%)`,
    `radial-gradient(110% 120% at 82% 110%, ${palette.to}, transparent 60%)`,
    `linear-gradient(115deg, ${palette.from} 0%, ${palette.mid} 48%, ${palette.to} 100%)`,
  ].join(", ");

  return (
    <span
      className={`masked-text${className ? ` ${className}` : ""}`}
      style={
        {
          "--mask-mesh": mesh,
          "--mask-color": palette.mid,
          "--mask-glow": palette.glow ?? "transparent",
          "--mask-delay": `${delay}s`,
          ...style,
        } as CSSProperties
      }
    >
      {children}
    </span>
  );
};

export default MaskedText;
