import React, { lazy, Suspense } from "react";

const TechText = lazy(() => import("../effects/TechText/TechText"));

export interface SectionHeadingProps {
  /** Heading element id referenced by the parent section's `aria-labelledby`. */
  id: string;
  /** Visible and screen-reader chapter title. */
  title: string;
  /** CSS class prefix (`about` or `works`) so existing chapter rules apply unchanged. */
  prefix: "about" | "works";
  /** Compact mobile font size for the TechText canvas. */
  compact: boolean;
  /** Enables interactive letter dragging on desktop widths. */
  wide: boolean;
}

/**
 * Shared interactive TechText chapter heading used by About and Works so both
 * titles stay locked to identical typography, baseline metrics, and motion.
 */
export const SectionHeading: React.FC<SectionHeadingProps> = React.memo(
  ({ id, title, prefix, compact, wide }) => (
    <div className={`${prefix}-head__title`}>
      <h2 id={id} className="sr-only">
        {title}
      </h2>
      <div className={`${prefix}-tech-text`} aria-hidden="true">
        <Suspense fallback={<span className={`${prefix}-title-fallback`}>{title}</span>}>
          <TechText
            text={title}
            fontFamily={'"Inter Variable", system-ui, sans-serif'}
            fontWeight={700}
            fontSize={compact ? 64 : 132}
            letterSpacing={-0.04}
            color="#f4f4f5"
            accentColor="#f4f4f5"
            align="left"
            reach={220}
            softness={0.75}
            dashLength={5}
            dashGap={4}
            strokeWidth={1.4}
            lineStyle="dashed"
            reveal="letter"
            specks={12}
            draggable={wide}
            bounce={0.45}
            sweep
            speed={1}
            clickKick
            intro="type"
            introDuration={1.6}
            replayOnEnter
          />
        </Suspense>
      </div>
    </div>
  )
);

SectionHeading.displayName = "SectionHeading";
