import React, { lazy, Suspense } from "react";

const SoftAurora = lazy(() => import("../effects/SoftAurora/SoftAurora"));

export type SectionBackgroundVariant = "aurora" | "spotlight";

interface SectionBackgroundProps {
  variant: SectionBackgroundVariant;
  /** Override SoftAurora vertical band position (0 bottom .. 1 top). */
  bandHeight?: number;
  /** Enable pointer bend & click pulse on SoftAurora (default true). */
  interactive?: boolean;
}

/**
 * Full-bleed background stage per section. WebGL aurora is code-split lazily so
 * Hero first paint never downloads it.
 */
export const SectionBackground: React.FC<SectionBackgroundProps> = React.memo(
  ({ variant, bandHeight, interactive = true }) => {
    return (
      <div className={`section-bg section-bg--${variant}`} aria-hidden="true">
        {variant === "aurora" && (
          <Suspense fallback={null}>
            <SoftAurora
              speed={0.6}
              scale={1.5}
              brightness={1}
              color1="#f7f7f7"
              color2="#e100ff"
              noiseFrequency={2.5}
              noiseAmplitude={1}
              bandHeight={bandHeight ?? 0.18}
              bandSpread={1}
              octaveDecay={0.1}
              layerOffset={0.35}
              colorSpeed={1}
              spectrum={1}
              tilt={0}
              enableMouseInteraction={interactive}
              mouseInfluence={0.22}
              clickPulse={interactive}
              intro={false}
              opacity={0.95}
            />
          </Suspense>
        )}

        {variant === "spotlight" && <div className="section-bg__spotlight" />}
      </div>
    );
  }
);

SectionBackground.displayName = "SectionBackground";
