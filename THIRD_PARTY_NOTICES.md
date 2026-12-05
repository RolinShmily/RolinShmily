# Third-Party Notices

This project includes components adapted from **React Bits** (https://www.reactbits.dev),
Copyright (c) 2026 David Haz, licensed under the MIT License with the Commons Clause
License Condition v1.0.

The Commons Clause restricts selling, sublicensing or redistributing the components
themselves — alone, in a bundle, or as a ported version. This repository uses the
components as part of its own website and does not redistribute them as a component
library or hosted service.

## Adapted components

| Component | Source | Local path | Modifications |
| --- | --- | --- | --- |
| AnimatedContent (motion language) | https://www.reactbits.dev/animations/animated-content | `src/hooks/useScrollReveal.ts`, `.reveal` in `src/styles/index.css` | Reimplemented in CSS/IntersectionObserver; no GSAP code copied |
| DotField | https://www.reactbits.dev/backgrounds/dot-field | `src/components/DotField/` | Verbatim port |
| FlexCarousel | https://www.reactbits.dev/components/flex-carousel | `src/components/FlexCarousel.tsx` | Rewritten on raw WebGL2 instead of ogl; scroll-driven mode, caption panel and Visit button added; `focusOnClick` enlarge ported from upstream |
| GlassSurface | https://www.reactbits.dev/components/glass-surface | `src/components/GlassSurface/` | Rewritten dependency-free: rounded-rect distance-field map, SVG-filter refraction with frosted fallback (no WebGL path, no arbitrary `shape`) |
| GlassIcons | https://www.reactbits.dev/c/components/glass-icons | `src/components/GlassIcons/` | Port of the upstream WebGL2 source. Local modifications: per-item `iconColor` glyph colour; wide (non-square) tiles via per-item `width` + global `tileHeight`, vec2 geometry uniforms (`uExtent` / `uHalf`), non-square displacement maps; `inlineLabels` renders the platform name inside the plate |
| HalftoneReveal | https://www.reactbits.dev/animations/halftone-reveal | `src/components/HalftoneReveal/` | Drawing-buffer pixel budget; static image fallback on unavailable/lost WebGL context |
| LetterGlitch | https://www.reactbits.dev/backgrounds/letter-glitch | `src/components/LetterGlitch/` | Verbatim port |
| LineSidebar | https://www.reactbits.dev/components/line-sidebar | `src/components/LineSidebar/` | Adapted: real anchors, controlled active state, right-rail layout, reduced-motion opt-out |
| PillNav | https://www.reactbits.dev/components/pill-nav | `src/components/PillNav/` | Verbatim port |
| RippleDistortion | https://www.reactbits.dev/c/animations/ripple-distortion | `src/components/RippleDistortion/` | Offscreen/background rendering pause; static image fallback on context loss; redraw after the texture decodes so the crop uses real dimensions; tint now reveals the source colour under the brush |
| ScrambledText | https://www.reactbits.dev/text-animations/scrambled-text | `src/components/ScrambledText/` | Rewritten without GSAP/SplitText; same public props and behaviour; word-group wrapping |
| ScrollReveal | https://www.reactbits.dev/text-animations/scroll-reveal | `src/components/ScrollReveal/` | Rewritten without GSAP/ScrollTrigger; enter-mode word/chars/lines reveal via IntersectionObserver + CSS transitions |
| ScrollExpand (expansion math) | https://www.reactbits.dev/c/animations/scroll-expand | `src/components/ScrollTransitions.tsx` | Rewritten scroll driver; adapted clip-path/scale math only |
| SlingButton | https://www.reactbits.dev/micro/sling-button | `src/components/SlingButton/` | Rewritten without Motion/Hugeicons; hand-written spring physics and inline SVG icon |
| SpecularButton | https://www.reactbits.dev/c/components/specular-button | `src/components/SpecularButton.tsx` | Rewritten dependency-free on Canvas 2D; locked-highlight mode added |
| StarBorder | https://www.reactbits.dev/components/star-border | `src/components/StarBorder/` | Port of the upstream Canvas 2D implementation; `as`/`theme`/`direction` dropped, `radius` exposed as `rounding`, explicit `href`/`target`/`rel`/`title`/`onClick` instead of `...rest` |
| TechText | https://www.reactbits.dev/text-animations/tech-text | `src/components/TechText/` | Port of the upstream TypeScript source. Local modification: `ensureLayout` fits/baselines from font metrics ('H'/'p') instead of the per-string ink box, with a fixed capped left margin and a `TOP_PAD` so the pixel-value readout stays inside the canvas |
| WakeSlider | https://www.reactbits.dev/micro/wake-slider | `src/components/WakeSlider/` | Rewritten without motion/react; spring + velocity integrator on one rAF, same markup/CSS contract |
| WarpText | https://www.reactbits.dev/text-animations/warp-text | `src/components/WarpText/` | Verbatim port |

## Other dependencies

| Package | License | Use |
| --- | --- | --- |
| [ogl](https://github.com/oframe/ogl) | MIT | WebGL renderer used by WarpText and RippleDistortion |

## License text

MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of
an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

### Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you
do not sell, sublicense, or redistribute the components themselves — whether alone,
in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab,
Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in
the sound library. **You may not sell, sublicense, or redistribute the tools or the
sounds themselves, or offer the tools or a substantially similar copy of them as a
hosted service — whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images,
videos, and audio files in any personal or commercial application, website, or
product, including paid ones. **You may not sell or redistribute the exports on
their own, either individually or as the product itself, such as a sound, texture,
background, or template pack.**

### No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
