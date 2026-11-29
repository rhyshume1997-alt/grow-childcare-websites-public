# Grow: test evidence (revision 2, 2026-11-29, branch `grow/review-fixes`)

Everything below was run locally against `apps/grow/dist`. Nothing was deployed and no request leaves the local server. Raw output of the final gate run: `evidence/gate-run-2026-11-29-redesign.txt`. Earlier rounds: `evidence/gate-run-2026-11-28.txt` and `evidence/gate-run-2026-11-29-review-fixes.txt`.

## Gates on the final build

| Gate | Result |
|---|---|
| `pnpm test:unit` | 31 of 31 |
| `pnpm check:facts` | Valid. 0 of 140 facts verified, as expected |
| `pnpm check:copy` | 0 errors, 0 warnings |
| `pnpm check:seo grow` | 0 failures (7 pages, 5 indexable) |
| `pnpm check:impeccable-safety` | 17 of 17 |
| Shared e2e (`GROW_APP=grow`, five viewports) | 40 of 40: axe 0 serious or critical on every page, one h1, no horizontal overflow, skip link, reduced motion, JavaScript off, noindex, simulated enquiry, validation errors |
| Grow app tests (`apps/grow/tests`) | 38 pass, 0 fail, 0 skipped |
| `pnpm gate:impeccable` | 35 of 35. **At most 1 finding per page and viewport** (limit 7), 0 errors. The one finding everywhere is `cream-palette`, now the chalk and eucalyptus palette. Recorded in `EXCEPTIONS.md` and `docs/exceptions.md`. No ignores used |
| Production guard | **Fails as designed**: `Production build blocked: fact "grow.address" is unverified` |
| `pnpm check:ownership origin/main` | Pass |

## What the Grow tests prove

- **Hero, mobile:** at 360 by 800 and 390 by 844, both service links and the whole drawing sit inside the first screen, with no scrolling. **Hero, desktop:** the drawing is in the right half beside the copy.
- **Animation:** a timeline sampled every 50 ms shows the stem starts undrawn, passes through partial states, ends complete, and does not replay after scrolling away and back. There are more than 20 leaves and blossoms. One drawn branch per service.
- **Without motion:** under reduced motion, and with JavaScript off, the drawing is complete from the first frame, and `document.getAnimations()` is empty.
- **Links never wait for the drawing.** Both hero routes are real links in the initial HTML and point where `data/services.mjs` says.
- **Form controls** (name, email, select, message, button) share one width and one left edge at 360, 390, 768 and 1440, are at least 44 px tall, use at least 16 px text so iOS doesn't zoom, never overflow, and the button is full width on phones.
- The route chooser, `?topic=` preselect, analytics (no personal data), simulated routing, no medical or CV fields, held-back claims never rendered, every unconfirmed fact flagged, no prices or wedding detail on Grow, JSON-LD limited to verified properties, robots and sitemap, page weight under 500 KB and layout shift under 0.1 (all carried over and still pass).

## Lighthouse 13.6.0 (lab data, not field data)

Local build, headless Chromium, default mobile (simulated slow 4G, 4x CPU) and desktop presets. Each cell is mobile / desktop. Source: `evidence/lighthouse/summary.json`, plus full Home reports.

| Page | Performance | Accessibility | Best practices | SEO | LCP (ms) | TBT (ms) | CLS | Transfer |
|---|---|---|---|---|---|---|---|---|
| Home | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 1203 / 338 | 0 / 0 | 0.0 / 0.0 | 236 KB |
| About | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 751 / 202 | 0 / 0 | 0.0 / 0.0 | 131 KB |
| Our services | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 1051 / 284 | 0 / 0 | 0 / 0 | 199 KB |
| Contact | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 751 / 263 | 0 / 0 | 0.0 / 0.0 | 359 KB |
| Privacy | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 750 / 260 | 0 / 0 | 0.0 / 0.0 | 129 KB |
| 404 | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 750 / 201 | 0 / 0 | 0.0 / 0.0 | 128 KB |

- **SEO is 66 on every page for one reason: `is-crawlable`.** Previews are `noindex` on purpose. It must pass on a production build, which still needs to be run.
- INP can't be measured in the lab. TBT of 0 is only a stand-in. **INP needs field data after launch.**
- Home transfers 236 KB in the lab run (it was 69 KB before the redesign): the six web font files are about 130 KB, the HTML is 93 KB (mostly the markup for the three drawings) and the stylesheet is 13 KB. The local test server doesn't compress, so a real host would send less HTML. Contact is 359 KB because the form island loads React.

## Regression found and fixed in this round

Lighthouse on the first redesigned build showed **layout shift of 0.131 on About (mobile)**, above the 0.1 threshold, and blocking time of 126 ms on Home (mobile). The shifts were paragraphs reflowing as the wider web fonts replaced the fallback. Fix: preload the four above-the-fold font files. Re-run: **layout shift 0.000 and blocking time 0 on every page**.

## Other fixes made in this round

| Found by | Problem | Fix |
|---|---|---|
| Close-up at 2x | Vein ticks poked past leaf outlines | Veins now stop inside the leaf's width at that point |
| Close-up at 2x | Overlapping translucent leaves showed each other's lines through | Opaque fills, so later leaves sit in front |
| Frame capture | First animation sketch (stroke-dash on a stretched SVG) drew broken dashes (earlier round) | Replaced, and the new drawing is sampled in a test |
| Contrast calculation | Botanical green on eucalyptus is 4.4:1 | Never used for text there. Link hover is now a thicker underline |
| Copy lint | SVG path strings read as copy | Generator moved out of `src/` (noted in `SHARED-REQUESTS.md`) |
| Tablet screenshot | Drawing small at 768 | Scaled up between 640 and 895 px |

## Screenshots and animation evidence (real renders, `evidence/screenshots/`)

- Home at 360, 390, 768, 1440 and 1920 (`home-<width>.png`). About, Our services and Contact at 390 and 1440. Privacy at 390.
- **Animation frames** from page load at 100, 500, 900, 1400, 2000, 2700 and 4000 ms, desktop and mobile (`growth/`), plus the reduced-motion first frame for both (`growth/*-reduced-motion-at-0ms.png`).
- Screenshots use reduced motion, so they show the finished state.
- Accessibility-tree snapshots in `evidence/a11y-tree/`. **These are evidence of what the browser exposes, not a screen reader pass.** They show the three drawings are `aria-hidden`, each service is a list item with a heading and a link, and the form's invalid, nudge and success states.

## Not done, and who needs to do it

| Check | Why it can't be done here | Needed before |
|---|---|---|
| Impeccable Chrome extension overlay at 390 and 1440 | Needs a real Chrome with the extension | Client review |
| VoiceOver and NVDA walkthroughs | No screen reader available | Client review |
| A real phone, iOS Safari and Android Chrome | No device. Touch behaviour, the address-bar height and the select control on iOS are untested on hardware | Client review |
| Motion, 21st.dev and Tobias Donadon review | Hosts blocked by the sandbox allowlist. The owner has decided to leave it blocked | Owner decision |
| Reading all copy aloud | Needs a person | Copy sign-off |
| Typography and palette sign-off by Lesley | They are proposals, not client approved | Client review |
| Aligning the two service looks with the CASS and Wedding Crèche identities | Those builders own them | Before client review |
| Production-build Lighthouse and field INP | Needs a live, indexable build | Launch |
| Firefox and Safari | Chromium only here | Client review |
| Deployment Protection check | No preview deployed. Must be on before any preview | First preview |

## Outstanding dependencies

`FACTS-NEEDED.md` (typography and palette confirmation added), `SHARED-REQUESTS.md`, `COPY-REVIEW.md` (questions for Lesley). Search Console data and domain ownership are still needed for the overlap decision.
