import type { HalftoneRevealProps } from "../components/HalftoneReveal/HalftoneReveal";

export const HERO_PORTRAIT_SRC = "/assets/avatars/avatar-card.webp";

/**
 * Fine-grained dot matrix for the full-bleed hero standee. The pointer
 * develops the original illustration out of the halftone field; idle drift and
 * click bursts keep it alive without any extra WebGL context beyond this one.
 */
export const HERO_HALFTONE_PROPS: HalftoneRevealProps = {
  src: HERO_PORTRAIT_SRC,
  fit: "cover",
  focusX: 0.55,
  focusY: 0.02,
  mode: "mono",
  shape: "dot",
  cellSize: 5,
  dotScale: 0.95,
  inkColor: "#f4f4f5",
  accentColor: "#f75c7e",
  paperColor: "#09090b",
  contrast: 1.18,
  brightness: 0.04,
  roughness: 0.06,
  revealRadius: 220,
  softness: 0.62,
  linger: 1.4,
  wander: true,
  clickBurst: true,
  intro: true,
};
