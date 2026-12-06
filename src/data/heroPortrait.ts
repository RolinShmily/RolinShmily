import type { HalftoneRevealProps } from "../components/effects/HalftoneReveal/HalftoneReveal";

export const HERO_PORTRAIT_SRC = "/assets/avatars/avatar-card.webp";

/**
 * Fine-grained dot matrix for the full-bleed hero standee. The pointer alone
 * develops the original illustration out of the halftone field — `wander` is
 * off, so the brush rests (and the rAF loop halts) whenever the pointer is
 * away, and click bursts remain available. `fit: "cover"` bleeds the figure
 * past the standee box so its own edges never show as a hard cut; the CSS
 * mask on `.hero-art__portrait` then dissolves what is left. `focusY: 0`
 * anchors the crop to the top of the source, keeping the face — which sits in
 * the top third of the illustration — in frame.
 */
export const HERO_HALFTONE_PROPS: HalftoneRevealProps = {
  src: HERO_PORTRAIT_SRC,
  fit: "cover",
  focusX: 0.5,
  focusY: 0,
  mode: "mono",
  shape: "dot",
  cellSize: 5,
  dotScale: 0.95,
  inkColor: "#f4f4f5",
  accentColor: "#f4f4f5",
  paperColor: "#09090b",
  contrast: 1.18,
  brightness: 0.04,
  roughness: 0.06,
  revealRadius: 220,
  softness: 0.62,
  linger: 1.4,
  wander: false,
  clickBurst: false,
  intro: true,
};
