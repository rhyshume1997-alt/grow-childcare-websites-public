# CASS test evidence

Last run 2026-11-29 on `cass/review-fixes`, rebased onto `lead/scaffold` b24c362 after the lead's review (the first run, on `cass/foundation` 89f00a1, had the same CASS results). Raw output is in `evidence/results/`. Re-run everything with the commands below. Screenshots are real renders from Chromium (see `evidence/README.md`).

## Results

| Gate | Command | Result |
|---|---|---|
| Lead unit tests | `pnpm test:unit` | 31 of 31 pass |
| CASS unit tests | `node --test apps/cass/test/*.test.mjs` | 11 of 11 pass. They cover the facts data, held back items, no hard coded emails, no demonstration staff, no lanyard code, the five URLs, and **a production build that stops** while rendered facts are unverified |
| Facts register | `pnpm check:facts` | Valid. The register now holds 140 facts for all three sites, 0 verified, so a production build fails by design |
| Copy lint | `pnpm check:copy` | 0 errors, 1 warning (the price table's cell text counts as one long "sentence") |
| SEO | `pnpm check:seo cass` | 0 failures: 5 indexable pages, unique titles and descriptions, one h1, canonicals, sitemap equals indexable pages, noindex everywhere |
| Shared end to end | `GROW_APP=cass pnpm test:e2e` | **40 of 40 pass** (8 tests at each of 360, 390, 768, 1440 and 1920): axe with 0 serious or critical violations on every page, one h1, no horizontal overflow, skip link, reduced motion, JavaScript off, noindex, simulated enquiry with no network request, before-hydration fallback |
| CASS end to end | `pnpm exec playwright test -c apps/cass/e2e/playwright.config.mjs` | **210 of 210 pass** (42 tests at each of the five viewports). Detail below |
| Impeccable detector | `GROW_APP=cass pnpm gate:impeccable` (through `tools/impeccable-guard/run.sh`) | **35 of 35 page and viewport checks pass.** Findings: 1 per check, always `cream-palette` (warning). Maximum 1 against a limit of 7. 0 errors. Configured and raw counts are identical, and no ignore exists |
| Impeccable safety | `pnpm check:impeccable-safety` and the live-apply control | 17 of 17, and the control behaves as the lead documented. Live mode was never run |
| Ownership | `pnpm check:ownership origin/lead/scaffold` | Passes: only `apps/cass/**` changed. `pnpm-lock.yaml` untouched (the fonts were copied into `public/fonts/`, not added as dependencies) |

## What the CASS end to end tests prove

- **Directory:** all seven items start closed and every detail is in the HTML with JavaScript off. Tap toggles. Enter and Space toggle. Arrow keys are not hijacked. Tab order follows the open state, and focus is drawn with a 3px outline. Deep links (`#giffnock`, `#holiday-club`, a later hash change) open the right row, scroll it into view and focus it. **Deep links also open the row with JavaScript off** (the browser reveals the closed panel). Reduced motion: opening is instant and nothing animates. Normal motion: the panel reaches full height. The accessible names are recorded in `evidence/results/directory-aria-snapshot-390.txt`.
- **Finder:** with JavaScript off the search box is hidden and all ten schools are plain links. With it on, typing filters, a count is announced, no match is handled, and a link opens that service. All ten school to service mappings match the live site.
- **Enquiry:** `?service=` preselects, unknown values fall back. Five routes (Riverside, St Clare's and Calderwood Lodge, holiday club, working with us, general) show the right simulated destination, make no external request and no non-GET request, and put no name or email in analytics. A hidden-field bot sees a calm message and is not counted. Errors are shown, linked and focused. The form has exactly five fields (no medical, support, safeguarding, child or CV field). The Famly address is exact and opens safely.
- **Drafts marked:** on every page, every unconfirmed, conflicting or missing fact is visibly marked, and no conflicting value (no time, no price) appears.
- **Managers and noticeboard:** six placeholder badges with no image, no ID number and a contact route outside any animation. The noticeboard renders nothing.
- **Layout:** no external request, no console error or warning, fonts self-hosted, every standalone link, button, field and summary at least 44px tall, no text below 12px.
- **Performance (lab):** see below.

## Performance (lab, not field)

Local static server, unthrottled, no compression, Chromium. These are lab numbers for a simple site, not evidence of real-world speed. Core Web Vitals field data only exists after launch.

| | Result across 5 pages and 5 viewports |
|---|---|
| Layout shift (CLS) | 0 to 0.037 (limit 0.1) |
| Largest contentful paint | 28 to 60 ms (limit 2,500) |
| Transfer, home | 128 KB uncompressed, 6 requests, 2.4 KB of JavaScript |
| Transfer, `/contact-us` when the form is in view | about 318 KB uncompressed, **222 KB of JavaScript** because React hydrates the form (SHARED-REQUESTS 5) |

## Defects the tests found, and fixed

| Found by | Defect | Fix |
|---|---|---|
| CASS e2e (keyboard) | After Enter, an immediate Tab skipped the opened panel's links, because the open animation also transitioned `content-visibility` and the panel wasn't focusable for about 280 ms | Only opening animates now. Closing is instant. Tested |
| CASS e2e (targets) | Nav links were 42px, contact and footer links 34px, hero link 27px | Every standalone link is at least 44px |
| Screenshot review | Contact list text split into broken grid cells. Review strip lines ran to the screen edge on mobile. Doubled "Newford Grove". Capital letters mid sentence in lists. Placeholders that repeated their own tag ("to be decided to be decided"). "school day" said twice. An unsupported "plenty of outdoor play" in the holiday club description | All fixed |
| Impeccable | "Straggler": a single word alone on the last line of several paragraphs | `text-wrap: pretty` |
| CASS e2e (finder) | A test failed about 1 run in 36 under load | The cause was the test, not the page: the script moves focus one frame after a click, and the test typed in that window. The test now waits for the focus move. 288 loaded runs pass |
| Lead review | The CASS e2e config wrote its report, and the spec wrote performance and accessibility-tree files, into tracked `evidence/results/`, so every CI run would change tracked files | They now write to the ignored `reports/cass-e2e/`. Evidence is refreshed by copying files across by hand |
| Lead review | Two fact registers (the lead's and `src/data/cass-facts.json`) | The 70 per-service facts are in the register under `cass.directory`. I compared them first: same values and statuses, nothing extra on either side. The app file is deleted. The built copy of all pages is byte-identical before and after the switch |

## Not tested, or not possible here. Please don't read these as passes

| Not done | Why |
|---|---|
| **Impeccable critique and audit** | The 4.12.0 CLI has only `detect`. The other two are agent skills that write into lead-owned folders (SHARED-REQUESTS 2) |
| **Impeccable browser overlay** | A person must run the Chrome extension at 390 and 1440 (technical standards) |
| **Real devices, Safari, Firefox** | Only Chromium here. The open animation needs Chrome, Edge or recent Firefox and Safari. Without it, rows open instantly, which still works |
| **Screen reader testing** | Only the accessibility tree was inspected. Nobody ran VoiceOver, NVDA, JAWS or TalkBack |
| **Touch scrolling and dragging** | There is no draggable component yet (the lanyard isn't built). Taps are tested, not swipes |
| **Read aloud copy review** | Needs a person |
| **Lighthouse and throttled CPU** | Not run. The page has almost no JavaScript apart from the contact form |
| **Lanyard** | Not built, so none of its drag, flip, carousel or performance behaviour is tested |
| **Cross-site links** | Related-site links go to the Grow domain, which is unverified |
| **Deployment protection** | No Vercel project exists. Nothing was deployed |

## Re-run

Test runs write to the ignored `reports/cass-e2e/` (CASS e2e) and `reports/impeccable/` (detector). To refresh the evidence, copy `results.json` to `evidence/results/e2e-cass.json`, and the `performance-*.json` and aria snapshot files across.

```bash
pnpm install --frozen-lockfile
pnpm build:cass
pnpm test:unit && node --test apps/cass/test/*.test.mjs
pnpm check:facts && pnpm check:copy && pnpm check:seo cass && pnpm check:impeccable-safety
GROW_APP=cass pnpm test:e2e
pnpm exec playwright test -c apps/cass/e2e/playwright.config.mjs
GROW_APP=cass pnpm gate:impeccable
node apps/cass/evidence/capture.mjs --states      # screenshots
node apps/cass/evidence/extract-copy.mjs          # copy as built
```
