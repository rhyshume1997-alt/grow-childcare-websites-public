# Third-party notices: CASS

Software and fonts in `apps/cass` that were written by someone else, with the licence each one carries. The tooling the whole repo uses is in `docs/asset-licences.md`.

## TeamLanyardRail (MIT): no longer used

**Removed on 2 Dec 2026.** CASS no longer has staff badges or a lanyard: the team is one photograph (see `DESIGN-NOTES.md`). The component and every file from it were deleted from this app. The notice is kept so the history of the earlier previews stays accurate.

| | |
|---|---|
| Component | Team Lanyard Rail |
| Author | DHxWhy |
| Source | https://21st.dev/@dhxwhy/components/team-lanyard-rail (published on 21st.dev) |
| Licence | MIT |
| How the licence was checked | By the project owner, on the component's 21st.dev page, on 2026-11-29. The builder could not open 21st.dev from the build environment, so this notice repeats what the owner reported. |
| Where it is used | `src/components/lanyard/TeamLanyardRail.tsx` (the port, desktop rail), `src/components/lanyard/lanyard-shared.tsx` (the badge, strap, clip and geometry code moved out of it unchanged, with the licence notice repeated in its header), `src/components/lanyard/LanyardCarousel.tsx` (the touch carousel: new code that reuses the shared pieces and the original's swing constants) and `src/components/lanyard/lanyard.css` (their styles) |
| Credit and notice in the file | The header of `TeamLanyardRail.tsx` carries the author credit, the source address and the full MIT licence text |
| Modified | Yes. The changes are listed in the file header and in `DESIGN-NOTES.md` |

**Not covered by the licence, and not used.** The demonstration photographs (hosted on 21st.dev) and the demonstration staff names that came with the component. The licence covers the component code only. None of that media or those names are in this repository. A unit test checks that none of the eight demonstration names appear anywhere in source or in the built pages, and a browser test checks that nothing is loaded from 21st.dev.

To confirm before the licence line below is final: the year in the copyright line. The 21st.dev page was not available to the builder, so the line gives the author only.

### MIT licence text

```
MIT License

Copyright (c) DHxWhy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fonts (SIL Open Font Licence 1.1)

| Font | Copyright | Where |
|---|---|---|
| Fraunces | 2020 The Fraunces Project Authors (https://github.com/undercasetype/Fraunces) | `public/fonts/fraunces-latin-opsz-normal.woff2`, licence in `public/fonts/FRAUNCES-OFL.txt` |
| Source Serif 4 | Copyright as named in the shipped licence file (Google Inc.; the upstream project is https://github.com/adobe-fonts/source-serif) | `public/fonts/source-serif-4-latin-wght-normal.woff2`, licence in `public/fonts/SOURCE-SERIF-4-OFL.txt` |

Both were copied unchanged from the `@fontsource-variable` npm packages (version 5.3.0), latin subset (Fraunces: the optical size build, SOFT and WONK at 0. Source Serif 4: the weight-only build). The full licence text travels with each file. Both licences allow commercial use and self-hosting. Neither font is sold on its own. The fonts are a proposal and are not client approved.
