# Evidence

All screenshots are real renders of the built site in Chromium, taken by `capture.mjs`. None are mock-ups.

| Folder or file | What |
|---|---|
| `screenshots/<version>/<page>-<width>.jpg` | Full page, five pages of each of the three versions (plain, designed, mix), at 390 and 1440 wide (JPEG, quality 80) |
| `screenshots/<version>/first-screen-<width>.png` | What a visitor sees first on each version's home page at 1440 and 390 |
| `screenshots/choose-a-version-<width>.png` | The choose-a-version page at 1440 and 390 |
| `screenshots/state-directory-riverside-open-*.png` | A deep link (`/our-services#riverside`) opening a service |
| `screenshots/state-directory-keyboard-focus-*.png` | Keyboard focus on a service row |
| `screenshots/state-enquiry-error-*.png`, `state-enquiry-simulated-success-*.png` | The enquiry form's error and simulated acknowledgement |
| `screenshots/state-no-javascript-directory-*.png` | The directory with JavaScript off |
| `screenshots/lanyard-<width>.png`, `lanyard-flipped-<width>.png` | The staff lanyard as a rail (1440) and as a swipeable carousel with partly visible neighbours (768 and 390), then a badge turned over by keyboard |
| `screenshots/lanyard-reduced-motion-flipped-1440.png` | The same flip under reduced motion (instant) |
| `screenshots/state-no-javascript-managers-*.png` | The managers section with JavaScript off: the rail is hidden and the contact list carries everything |
| `screenshots/section-<name>-<width>.png` | The home page sections at 390 and 1440: Services we cover, the school day journey, What we offer, Life at CASS (placeholders), Parent information, Part of the Grow family, the footer |
| `results/gates-summary.txt` | Output of every gate in the final run |
| `results/design-audit.json` | The four overlay findings (occluded text, cramped padding, side-tab border, hairline with wide shadow) measured on the hydrated pages at 1440 and 390 in three states: as loaded, accordions open, badge turned over. Made by `design-audit.mjs` |
| `results/e2e-cass.json` | Playwright results for the CASS tests (copied by hand from `reports/cass-e2e/results.json`) |
| `results/impeccable-gate.json` | Impeccable detector results per page and viewport |
| `results/performance-<width>.json` | Lab layout shift, paint time and transfer size |
| `results/directory-aria-snapshot-390.txt` | The directory's accessibility tree |
| `results/lanyard-frames-<width>.json` | Frame times while dragging the lanyard under a 4x CPU slowdown (lab) |
| `font-comparison/` | The private comparison of Fraunces, Newsreader, Crimson Pro and Source Serif 4 on the real hero headline, lede, service information and button, at 760 and 320 wide (A to E). Fraunces headings with Source Serif 4 body was chosen |
| `results/gates-summary.txt` and the files beside it | Gate output, Playwright results (cass, lanyard, mobile and widths specs), detector results, performance and lanyard frame times |
| `recordings/mobile-lanyard.mp4`, `.webm` | The lanyard on a 390px phone, 39 seconds, a circle on every touch: swipes both ways, flip, a tap on the back that does not turn it back, the Turn back control, no flip after a swipe, a neighbour tap, vertical scrolling that starts on a badge, an interrupted swipe, rapid swipes. **Emulated touch in Chromium, not a handset.** Made by `record-mobile-lanyard.mjs` |
| `results/lanyard-root-cause.json` | Why the old mobile lanyard lagged and swiped unreliably: the reliability defects and the measured performance causes, with numbers |
| `results/lanyard-performance-old-vs-new.json` | Main-thread cost of 12 real-touch swipes, old custom-physics carousel against the native scroll-snap one, 3 runs at each of 360, 390 and 430 px, CPU slowed 4x. Re-run with `lanyard-touch-probe.mjs` (emulated) |
| `copy-as-built.md` | The exact text of every page, with marks |

Test runs write to the ignored `reports/cass-e2e/`, so a run never changes a tracked file. When refreshing the evidence, copy `results.json` to `results/e2e-cass.json`, and `performance-*.json` and `directory-aria-snapshot-390.txt` into `results/`.

Regenerate: `pnpm build:cass && node apps/cass/evidence/capture.mjs --states && node apps/cass/evidence/extract-copy.mjs && node apps/cass/evidence/record-mobile-lanyard.mjs`.

**Note (2 Dec 2026):** the lanyard screenshots, recordings and results listed above were made for the earlier previews. The lanyard was removed after Lesley's reply, so they are history. New screenshots of the Meet your team, parent comments and policies sections (Plain, Designed and Mix at 390 and 1440) are in `screenshots/team-contact/`.
