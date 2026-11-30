# Grow: private type comparison (2026-11-29)

**Private. Not part of the site build and not deployed.** Standalone pages that use the site's real copy at the site's real sizes. Fonts and palette are **proposals, not client approved**.

## What was inspected first

The live Grow site (`docs/discovery/grow/evidence/live-snapshot-2026-11-28/home.html`) sets its **"Grow Childcare" wordmark in Libre Baskerville**, its old H1 in Italiana, its section headings in Gentium Basic and its body in Quicksand (the rounded sans, now removed). Lesley said she likes the original font, so Libre Baskerville was the baseline to beat.

## Files

- `compare-headings.html` and `heading-p1..p4.jpg`: four heading candidates over Spectral, on evergreen and chalk, at desktop sizes (H1 66 px) and mobile sizes (H1 35 px, 390 px wide).
- `compare-supporting.html` and `supporting-t-*.jpg`: four supporting faces under the chosen headings.
- `fonts/`: the exact woff2 files and each family's licence text. `metrics.json`: measurements.
- First attempt: the screenshots were invalid, because a quoting bug made every panel fall back to a sans. Caught by eye and regenerated. The metrics were never affected.

## Heading candidates (regular weight only, so nothing is bold)

| Heading candidate | woff2 (regular + italic) | x-height / cap-height | Headline width | Real italic | Verdict |
|---|---|---|---|---|---|
| Libre Baskerville | 40.7 KB | 0.53 / 0.77 | 11.62 em | Yes | Sturdy and wide. Reads heavy at headline size. **It is the face the live Grow site uses for its own wordmark.** |
| Libre Caslon Display | 23.7 KB | 0.43 / 0.69 | 8.21 em | No (browser fakes a slant) | Beautiful at 40 px and up. Hairlines go spindly at 20 to 22 px, so it fails at service-name size. No real italic. |
| Baskervville | 36.3 KB | 0.44 / 0.72 | 10.06 em | Yes | Warm, classical, lighter than Libre Baskerville. Holds up at 20 px on mobile. Real italic. |
| Instrument Serif | 42.1 KB | 0.51 / 0.72 | 7.73 em | Yes | Narrow, very current. It is the condensed display serif now seen across generated sites, and it cramps at 20 px. Rejected for that reason. |

Measured in headless Chromium with canvas `measureText` at 100 px. Headline width is "Growing with families." in ems, so a smaller number means a narrower face.

## Supporting candidates

| Supporting candidate | woff2 | x-height | Average character width | Verdict |
|---|---|---|---|---|
| Spectral | 65.7 KB | 0.45 | 0.446 em | Refined, light, excellent italic. Pairs naturally with Baskervville. **Chosen.** |
| Newsreader | 45.8 KB | 0.45 | 0.426 em | Close second. Slightly tighter and smaller. Good italic. |
| Source Serif 4 | 39.2 KB | 0.5 | 0.482 em | Sturdier, wide. Button text gets cramped at 390 px. Reads as a default web serif. |
| Source Sans 3 | 30.6 KB | 0.49 | 0.416 em | Very readable but loses the editorial warmth. A sans under serif headings feels generic. |

## Decision

- **Headings: Baskervville** (regular and italic). Lighter and warmer than Libre Baskerville, true italic, readable at 20 px on mobile, 36 KB for both cuts.
- **Wordmark: Libre Baskerville**, the original brand face, in the header only (20 KB). Keeps continuity with the typeface Lesley said she likes. If she would rather have it everywhere, it is one CSS variable (`--head`).
- **Text, navigation and buttons: Spectral** (400, 500 and 400 italic). The 600 weight is dropped to keep the type light and to save about 23 KB.
- **Rejected:** Instrument Serif (current-trend look, cramped at small sizes), Libre Caslon Display (too fine below 40 px, no italic).

## Licences (checked in each package's `LICENSE`)

All eight families are **SIL Open Font Licence 1.1**: Baskervville, Libre Baskerville, Libre Caslon Display, Instrument Serif, Spectral, Newsreader, Source Serif 4 and Source Sans 3. Self-hosting and commercial use are allowed. Only the chosen fonts go into the site, from the `@fontsource` npm packages. The others exist here only as comparison files in a private repository. Licence texts are in `fonts/LICENSE-*.txt`.

## Loading performance

Above the fold the site preloads Baskervville 400, Libre Baskerville 400, Spectral 400, 500 and 400 italic: about 103.0 KB, `font-display: swap`, self-hosted, no third-party request. Layout shift and LCP are measured in `TEST-EVIDENCE.md`.

## Mobile readability

Body text is 18 px (Spectral's x-height is 0.45, smaller than Libre Baskerville's 0.53, so 18 px rather than 17 px is the floor). The smallest headings, the service names, are 20 px, which is why a face with fine hairlines was rejected. Running text is never below 15 px. Small labels, flags and captions are 12 to 13 px.
