# Asset and dependency licences: CASS

Record every font, image, icon, component (including 21st.dev and the lanyard) and npm dependency before use.

| Asset or package | Origin URL | Licence | Commercial use allowed | Attribution needed | Checked by, date |
|---|---|---|---|---|---|
| astro 7.4.13 | npm | MIT | Yes | No | lead, 2026-11-28 |
| react, react-dom 19.3.1 | npm | MIT | Yes | No | lead, 2026-11-28 |
| Manrope (variable, latin subset, `public/fonts/manrope-latin-wght-normal.woff2`) | https://www.npmjs.com/package/@fontsource-variable/manrope 5.3.0, from https://github.com/sharanda/manrope | SIL Open Font License 1.1 (package metadata and the licence text it ships: `public/fonts/MANROPE-OFL.txt`) | Yes | The licence text travels with the font file. Not modified. Not sold on its own | CASS builder, 2026-11-29 |
| DM Sans (variable, latin subset, `public/fonts/dm-sans-latin-wght-normal.woff2`) | https://www.npmjs.com/package/@fontsource-variable/dm-sans 5.3.0, from https://github.com/googlefonts/dm-fonts | SIL Open Font License 1.1 (`public/fonts/DM-SANS-OFL.txt`) | Yes | As above | CASS builder, 2026-11-29 |
| Chevron icon (inline SVG in `site.css`) | Drawn for this project (one path) | Own work | Yes | No | CASS builder, 2026-11-29 |
| Photographs | None used | n/a | n/a | n/a | n/a |
| TeamLanyardRail | Prompt supplied in `docs/source-pack/original/sources/`. 21st.dev page and author unknown | **Unverified. Not used, not copied.** The demonstration staff names and photographs in it are never used (a unit test checks the names appear nowhere) | **Unknown** | Unknown | Blocked, see SHARED-REQUESTS 6 |
| Playwright, axe-core, Impeccable 4.12.0 (repo dev tools) | npm | Lead's record | Dev tools only | No | lead |

Fonts are self-hosted from the app's own `public/fonts/`. No page requests a font from Google or any other host (a test checks every page).
Not yet verified: the Fontsource packages copy the upstream OFL files. The upstream repositories were not opened separately.
