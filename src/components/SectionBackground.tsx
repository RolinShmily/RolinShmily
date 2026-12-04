import React from "react";
import { LightRays } from "./LightRays";
import { SoftAurora } from "./SoftAurora";
import DotField from "./DotField/DotField";
import LetterGlitch from "./LetterGlitch/LetterGlitch";

export type SectionBackgroundVariant = "hero-rays" | "dot-field" | "letter-glitch" | "aurora" | "spotlight";

interface SectionBackgroundProps {
  variant: SectionBackgroundVariant;
}

/**
 * One full-bleed background stage per snap section. Every canvas component
 * owns its IntersectionObserver + visibility pause, so off-screen sections
 * idle without rendering.
 */
export const SectionBackground: React.FC<SectionBackgroundProps> = React.memo(({ variant }) => {
  return (
    <div className={`section-bg section-bg--${variant}`} aria-hidden="true">
      {variant === "hero-rays" && (
        <LightRays
          raysOrigin="top-center"
          raysColor="#eceef5"
          raysSpeed={0.7}
          lightSpread={0.72}
          rayLength={2.1}
          rayDensity={1.05}
          raySharpness={0.32}
          glow={0.5}
          haze={0.28}
          atmosphere={0.28}
          intensity={0.76}
          saturation={0.22}
          followMouse
          mouseInfluence={0.12}
          cursorShadow
          clickPulse
          opacity={0.8}
        />
      )}

      {variant === "dot-field" && (
        <DotField
          dotRadius={1.35}
          dotSpacing={22}
          pattern="grid"
          gradientFrom="#f75c7e"
          gradientTo="#f4f4f5"
          gradientAngle={135}
          cursorRadius={220}
          bulgeStrength={0.55}
          twist={0}
          glowColor="#f75c7e"
          glowRadius={170}
          glowIntensity={0.5}
          baseOpacity={0.28}
          waveAmplitude={0}
          sparkle
          speed={0.8}
          interactive
          holdToZoom
          intro
          opacity={0.9}
        />
      )}

      {variant === "letter-glitch" && (
        <LetterGlitch
          glitchColors={["#f75c7e", "#f4f4f5"]}
          baseColor="#ffffff"
          fontSize={15}
          spacing={0.62}
          density={0.82}
          baseOpacity={0.085}
          glitchAmount={0.34}
          speed={0.85}
          smooth
          interactive
          cursorRadius={150}
          clickEffect="burst"
          flow={0.45}
          edgeFade={0.14}
          centerFade={0.42}
          intro
        />
      )}

      {variant === "aurora" && (
        <SoftAurora
          speed={0.42}
          scale={1.45}
          brightness={0.8}
          color1="#dcd9e8"
          color2="#f75c7e"
          noiseFrequency={2.2}
          noiseAmplitude={0.92}
          bandHeight={0.24}
          bandSpread={0.82}
          octaveDecay={0.14}
          layerOffset={0.42}
          colorSpeed={0.5}
          spectrum={0.52}
          tilt={-3}
          enableMouseInteraction
          mouseInfluence={0.18}
          clickPulse
          intro={false}
          opacity={0.62}
        />
      )}

      {variant === "spotlight" && (
        <>
          <div className="section-bg__spotlight" />
        </>
      )}
    </div>
  );
});

SectionBackground.displayName = "SectionBackground";
