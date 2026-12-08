# Third-Party Notices

This repository incorporates or redistributes the following third-party source
code, libraries, and font software. Each entry preserves its copyright notice,
source reference, local usage paths, modification summary (where applicable),
and original license text.

Standard npm build and runtime packages declared in `package.json` retain their
respective upstream licenses as recorded in `package-lock.json`.

## Summary

| Name | Version / Snapshot | License | Local Scope |
| --- | --- | --- | --- |
| React Bits | 2026 | MIT + Commons Clause License Condition v1.0 | `src/components/effects/`, `src/components/common/SpecularButton.tsx`, `src/components/navigation/` |
| OGL | `1.0.11` | `Unlicense` | `src/components/effects/WarpText/WarpText.tsx`, `src/components/effects/RippleDistortion/RippleDistortion.tsx` |
| Inter (`@fontsource-variable/inter`) | `5.3.0` | `OFL-1.1` | `src/styles/index.css`, `src/styles/base.css` |
| JetBrains Mono (`@fontsource-variable/jetbrains-mono`) | `5.3.0` | `OFL-1.1` | `src/styles/index.css`, `src/styles/base.css` |
| Great Vibes (`@fontsource/great-vibes`) | `5.3.0` | `OFL-1.1` | `src/styles/index.css`, `src/styles/base.css` |

---

## React Bits

- License: MIT + Commons Clause License Condition v1.0
- Copyright: Copyright (c) 2026 David Haz
- Source: https://www.reactbits.dev
- Used in: `src/components/effects/`, `src/components/common/SpecularButton.tsx`, `src/components/navigation/OptionWheel.tsx`, `src/components/navigation/StaggeredMenu.tsx`, `src/styles/buttons.css`, `src/styles/navigation.css`
- Compliance note: The Commons Clause restricts selling, sublicensing, or redistributing the components themselves — alone, in a bundle, or as a ported version. This repository uses the adapted components solely as part of its own website (`www.srprolin.com`) and does not redistribute them as a component library, template pack, or hosted service.

### Adapted Components

| Component | Source | Local Path | Modifications |
| --- | --- | --- | --- |
| AnimatedContent (motion language) | https://www.reactbits.dev/animations/animated-content | `src/components/effects/AnimatedContent/` | Reimplemented zero-dependency in CSS + IntersectionObserver with hysteresis replay; no GSAP code copied |
| FlexCarousel | https://www.reactbits.dev/components/flex-carousel | `src/components/effects/FlexCarousel/FlexCarousel.tsx` | Rewritten on raw WebGL2 instead of ogl; scroll-driven mode, wrap-loop seek rebase, flat center display zone with dynamic S-curve flank glass stretch, 14-tap decoupled RGB dispersion and time-driven ambient wave float (cached FBO pass), caption-aware vertical framing, caption panel and Visit button added; `focusOnClick` enlarge ported from upstream |
| GlassSurface | https://www.reactbits.dev/components/glass-surface | `src/components/effects/GlassSurface/` | Rewritten dependency-free: rounded-rect distance-field map, SVG-filter refraction with frosted fallback (no WebGL path, no arbitrary `shape`) |
| GlassIcons | https://www.reactbits.dev/c/components/glass-icons | `src/components/effects/GlassIcons/` | Port of the upstream WebGL2 source. Local modifications: per-item `iconColor` glyph colour; wide (non-square) tiles via per-item `width` + global `tileHeight`, vec2 geometry uniforms (`uExtent` / `uHalf`), non-square displacement maps; `plateAlign="left"` orb anchoring; `inlineLabels` renders the platform name inside the plate; `hover="track"` directional parallax |
| HalftoneReveal | https://www.reactbits.dev/animations/halftone-reveal | `src/components/effects/HalftoneReveal/` | Drawing-buffer pixel budget; mobile tap-to-toggle mode; static image fallback on unavailable/lost WebGL context |
| LightRays | https://www.reactbits.dev/backgrounds/light-rays | `src/components/effects/LightRays/LightRays.tsx` | Rewritten on raw WebGL2; offscreen/hidden-tab pause, pointer short-circuit, and DPR cap |
| MorphSlider | https://www.reactbits.dev/components/morph-slider | `src/components/effects/MorphSlider/` | Rewritten dependency-free on raw WebGL2 with fluid noise displacement transition, touch swipe navigation, idle rAF sleep, and static CSS fallback |
| OptionWheel | https://www.reactbits.dev/components/option-wheel | `src/components/navigation/OptionWheel.tsx` | Dependency-free curved arc rail synced with scroll-spy; restricts wheel/drag/keyboard navigation to internal sections while keeping external links clickable |
| RippleDistortion | https://www.reactbits.dev/c/animations/ripple-distortion | `src/components/effects/RippleDistortion/` | Offscreen/background rendering pause and zero-FPS idle rAF sleep; static image fallback on context loss; redraw after texture decode; soft-saturated in-place ripple reveal aligned to base sketch |
| ScrambledText | https://www.reactbits.dev/text-animations/scrambled-text | `src/components/effects/ScrambledText/` | Rewritten without GSAP/SplitText; same public props and behaviour; word-group wrapping and viewport replay |
| SlingButton | https://www.reactbits.dev/micro/sling-button | `src/components/effects/SlingButton/` | Rewritten without Motion/Hugeicons; hand-written spring physics and inline SVG icon |
| SoftAurora | https://www.reactbits.dev/backgrounds/soft-aurora | `src/components/effects/SoftAurora/SoftAurora.tsx` | Rewritten on raw WebGL2; offscreen/hidden-tab pause and optional pointer interaction |
| SpecularButton | https://www.reactbits.dev/c/components/specular-button | `src/components/common/SpecularButton.tsx`, `src/styles/buttons.css` | Rewritten dependency-free as pure-CSS pill buttons with separated crisp outer outline ring (zero JS / Canvas 2D / rAF) |
| StaggeredMenu | https://www.reactbits.dev/components/staggered-menu | `src/components/navigation/StaggeredMenu.tsx`, `src/styles/navigation.css` | Pure-CSS port (zero GSAP) with staggered pre-layers, masked item reveal, rotating trigger, and scroll lock |
| StarBorder | https://www.reactbits.dev/components/star-border | `src/components/effects/StarBorder/` | Port of the upstream Canvas 2D implementation; `as`/`theme`/`direction` dropped, `radius` exposed as `rounding`, explicit `href`/`target`/`rel`/`title`/`onClick` instead of `...rest`; hidden-tab pause added |
| TechText | https://www.reactbits.dev/text-animations/tech-text | `src/components/effects/TechText/` | Port of the upstream TypeScript source. Local modification: `ensureLayout` fits/baselines from font metrics ('H'/'p') instead of the per-string ink box, with a fixed capped left margin, `TOP_PAD` for pixel readouts, and viewport re-entry replay |
| WakeSlider | https://www.reactbits.dev/micro/wake-slider | `src/components/effects/WakeSlider/` | Rewritten without motion/react; spring + velocity integrator on one rAF, same markup/CSS contract |
| WarpText | https://www.reactbits.dev/text-animations/warp-text | `src/components/effects/WarpText/` | Verbatim port with viewport re-entry replay |

### Original License Text (React Bits)

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software as part of
an application, website, or product, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

Commons Clause Restriction

You may use this Software, including for any commercial purpose, so long as you
do not sell, sublicense, or redistribute the components themselves — whether alone,
in a bundle, or as a ported version.

The same restriction covers the React Bits tools (Background Studio, Texture Lab,
Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in
the sound library. You may not sell, sublicense, or redistribute the tools or the
sounds themselves, or offer the tools or a substantially similar copy of them as a
hosted service — whether alone, in a bundle, or as a ported version.

What you make with the tools is yours to use. You can use exported code, images,
videos, and audio files in any personal or commercial application, website, or
product, including paid ones. You may not sell or redistribute the exports on
their own, either individually or as the product itself, such as a sound, texture,
background, or template pack.

No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## OGL 1.0.11

- License: `Unlicense`
- Author: Nathan Gordon (`oframe`)
- Source: https://github.com/oframe/ogl (`npm: ogl@1.0.11`)
- Used in: `src/components/effects/WarpText/WarpText.tsx`, `src/components/effects/RippleDistortion/RippleDistortion.tsx`
- Original license text:

```text
This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.

In jurisdictions that recognize copyright laws, the author or authors
of this software dedicate any and all copyright interest in the
software to the public domain. We make this dedication for the benefit
of the public at large and to the detriment of our heirs and
successors. We intend this dedication to be an overt act of
relinquishment in perpetuity of all present and future rights to this
software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org>
```

---

## Self-Hosted Fonts (SIL OFL 1.1)

The production bundle redistributes the following WOFF / WOFF2 font files via
Fontsource packages. All three font families are licensed under the SIL Open
Font License, Version 1.1 (`OFL-1.1`), whose full text is preserved below.

### Inter (`@fontsource-variable/inter` 5.3.0)

- License: `OFL-1.1`
- Copyright: `Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)`
- Source: https://github.com/rsms/inter (packaged via https://fontsource.org/fonts/inter)
- Used in: `src/styles/index.css`, `src/styles/base.css` (bundled to `dist/assets/inter-*.woff2`)

### JetBrains Mono (`@fontsource-variable/jetbrains-mono` 5.3.0)

- License: `OFL-1.1`
- Copyright: `Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)`
- Source: https://github.com/JetBrains/JetBrainsMono (packaged via https://fontsource.org/fonts/jetbrains-mono)
- Used in: `src/styles/index.css`, `src/styles/base.css` (bundled to `dist/assets/jetbrains-mono-*.woff2`)

### Great Vibes (`@fontsource/great-vibes` 5.3.0)

- License: `OFL-1.1`
- Copyright: `Copyright 2010 The Great Vibes Pro Project Authors (https://github.com/googlefonts/great-vibes)`
- Source: https://github.com/googlefonts/great-vibes (packaged via https://fontsource.org/fonts/great-vibes)
- Used in: `src/styles/index.css`, `src/styles/base.css` (bundled to `dist/assets/great-vibes-*.woff` and `.woff2`)

### Original License Text (OFL-1.1)

```text
Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)
Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) JetBrainsMono-Italic[wght].ttf: Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)
Copyright 2010 The Great Vibes Pro Project Authors (https://github.com/googlefonts/great-vibes)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
```

---

## Trademarks & Brand Marks

Third-party product names, platform logos, and brand marks displayed in
`assets/icons/about/` and `src/components/common/SvgSprite.tsx` remain the
trademarks or property of their respective owners and are used solely for
identification and outbound links.
