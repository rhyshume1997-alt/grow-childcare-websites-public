# Asset and dependency licences: CASS

Record every font, image, icon, component (including 21st.dev and the lanyard) and npm dependency before use.

| Asset or package | Origin URL | Licence | Commercial use allowed | Attribution needed | Checked by, date |
|---|---|---|---|---|---|
| astro 7.4.13 | npm | MIT | Yes | No | lead, 2026-11-28 |
| react, react-dom 19.3.1 | npm | MIT | Yes | No | lead, 2026-11-28 |
| Fraunces (variable, optical size and weight axes, SOFT and WONK at their default of 0, latin subset, `public/fonts/fraunces-latin-opsz-normal.woff2`, 58 KB, weight axis limited to 400 to 600 with fontTools `varLib.instancer`, the only change; the site uses weights 400 to 600) | https://www.npmjs.com/package/@fontsource-variable/fraunces 5.3.0, from https://github.com/undercasetype/Fraunces | SIL Open Font License 1.1 (package metadata and the licence text it ships: `public/fonts/FRAUNCES-OFL.txt`) | Yes | The licence text travels with the font file. Modified only by limiting the weight axis (the OFL allows it, and the shipped licence declares no Reserved Font Name). Not sold on its own. A proposal for the owner to approve, not a client approved choice | CASS builder, 2026-11-29 |
| Source Serif 4 (variable, weight axis only, latin subset, `public/fonts/source-serif-4-latin-wght-normal.woff2`, 51 KB) | https://www.npmjs.com/package/@fontsource-variable/source-serif-4 5.3.0, from https://github.com/adobe-fonts/source-serif | SIL Open Font License 1.1 (`public/fonts/SOURCE-SERIF-4-OFL.txt`) | Yes | Not modified, because its upstream (Adobe) licence has not been checked and may declare a Reserved Font Name, which would forbid a modified copy under the same name | CASS builder, 2026-11-29 |
| Chevron icon (inline SVG in `site.css`) | Drawn for this project (one path) | Own work | Yes | No | CASS builder, 2026-11-29 |
| Photographs | None used | n/a | n/a | n/a | n/a |
| TeamLanyardRail (ported to `src/components/lanyard/`) | https://21st.dev/@dhxwhy/components/team-lanyard-rail, author DHxWhy | **MIT.** Checked by the project owner on the 21st.dev page, 2026-11-29. The licence covers the component code only | Yes | **Yes.** Author credit and MIT notice are in the file header and in `THIRD-PARTY-NOTICES.md` | Owner, 2026-11-29. Builder could not open 21st.dev, so the year in the copyright line is still to be confirmed |
| TeamLanyardRail demonstration photographs and names | 21st.dev | **Not covered by the licence. Not used.** Tests check none appear | n/a | n/a | n/a |
| Playwright, axe-core, Impeccable 4.12.0 (repo dev tools) | npm | Lead's record | Dev tools only | No | lead |

Fonts are self-hosted from the app's own `public/fonts/`. No page requests a font from Google or any other host (a test checks every page).
Manrope and DM Sans (the first prototype's fonts) were removed in the first revision, and Newsreader (its replacement) in the creative revision after a private comparison. Their licence files went with them. Crimson Pro (OFL 1.1) was compared and not used.
Not yet verified: the Fontsource packages copy the upstream OFL files. The upstream repositories were not opened separately, so the licence files are as shipped by Fontsource. The Source Serif 4 licence file as shipped names "Google Inc." only, with no Adobe copyright line, which should be checked against the upstream repository before launch.
