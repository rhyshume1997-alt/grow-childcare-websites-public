# Grow: test evidence (creative revision 3, 2026-11-29, branch `grow/review-fixes`)

Everything below was run locally against `apps/grow/dist`. Nothing was deployed and no request leaves the local server. Raw output of the final gate run: `evidence/gate-run-2026-11-29-creative-revision.txt`. Earlier rounds: `gate-run-2026-11-28.txt`, `gate-run-2026-11-29-review-fixes.txt`, `gate-run-2026-11-29-redesign.txt`.

## Gates on the final build

| Gate | Result |
|---|---|
| `pnpm test:unit` | 31 of 31 |
| `pnpm check:facts` | Valid. 0 of 140 facts verified, as expected |
| `pnpm check:copy` | 0 errors, 0 warnings |
| `pnpm check:seo grow` | 0 failures (7 pages, 5 indexable) |
| `pnpm check:impeccable-safety` | 17 of 17 |
| Shared e2e (`GROW_APP=grow`, five viewports) | 40 of 40: axe 0 serious or critical on every page, one h1, no horizontal overflow, skip link, reduced motion, JavaScript off, noindex, simulated enquiry, validation errors |
| Grow app tests (`apps/grow/tests`) | **76 pass, 0 fail, 0 skipped** (was 38 two rounds ago) |
| `pnpm gate:impeccable` (detector) | 35 of 35 page-viewport checks pass. **No page has more than 1 finding** (limit 7), 0 errors, raw and configured counts identical, no ignores. The only finding is `cream-palette`, on **19 of 35** (it was 35 of 35). The other 16 have none |
| Production guard | **Fails as designed**: `Production build blocked: fact "grow.address" is unverified` |
| `pnpm check:ownership origin/main` | Pass |

**About Impeccable.** I ran the **detector** (`impeccable detect`) through the guard, at every page and viewport. Impeccable's critique and audit are agent skills that the CLI does not run, so **those were not run**, and I haven't described the detector as one. The overlay review in real Chrome is still a person's job (below).

## What the 76 Grow tests prove

- **The plant grows in order.** Sampled every 30 ms from page load: a seed appears first, the stem finishes before the branches, the first leaf opens, and the printed labels appear last, all within about five seconds.
- **Leaves unfold, they don't fade.** A leaf's transform is sampled through the run: it starts folded (thin), passes through partly open, rotates as it opens while fully opaque, and ends at full size.
- **It animates once.** The stem starts undrawn, passes through partial states, finishes, and does not replay after scrolling away and back.
- **Reduced motion and no JavaScript show the finished plant immediately**, with `document.getAnimations()` empty.
- **Labels.** One per service, containing the service name, linked to the right place, pointer-only (`tabindex="-1"`), inside the plant, inside the `aria-hidden` box. The two conventional links are visible, not hidden from the keyboard, and in the initial HTML.
- **Link and branch interaction.** Hovering a service link marks its label and thickens its branch (by at least 40%), and leaving clears it.
- **Hero, mobile.** At 360 by 800 and 390 by 844, with no scrolling: both service links, the whole plant, every label (inside the screen edges), and the header navigation on one row.
- **Hero, desktop.** The plant is in the right half beside the copy.
- **Future services.** For 1 to 6 services: one branch and one label each, everything inside the canvas, labels never overlap, deterministic output, and a sprig has no seed or labels. **This test found a real flaw** (labels collided at 4 or more services), which I fixed.
- **Typography.** Only Baskervville, Libre Baskerville and Spectral load, nothing is above weight 500 on any page, headings use Baskervville, the wordmark uses Libre Baskerville, text uses Spectral.
- **Sections.** The four palette colours are all in use, no pill shapes (radius 3 px or less), no decorative gradients, and the two service bands are built differently (ledger window left on chalk, arch window right on evergreen).
- **Section looks come from one object per service.** Every service has a complete `look` in the data file and the markup reflects it, a service with no look alternates the defaults, any field can be overridden alone, and the heading style follows the data. The refactor that introduced this was verified **pixel-identical** (zero differing pixels on Home at 1440 and 390 and Our services at 1440).
- **Form controls** share width and left edge at 360, 390, 768 and 1440, are at least 44 px tall, at least 16 px type, and the button is full width on phones.
- Carried over and still passing: route chooser and `?topic=`, analytics with no personal data, simulated routing, no medical or CV fields, held-back claims never rendered, every unconfirmed fact flagged, no prices or wedding detail on Grow, JSON-LD limited to verified properties, robots and sitemap, page weight under 500 KB and layout shift under 0.1.

## Lighthouse 13.6.0 (lab data, not field data)

Local build, headless Chromium, default mobile (simulated slow 4G, 4x CPU) and desktop presets. Each cell is mobile / desktop. Source: `evidence/lighthouse/summary.json`, plus full Home reports.

| Page | Performance | Accessibility | Best practices | SEO | FCP (ms) | **LCP (ms)** | TBT (ms) | CLS | Transfer |
|---|---|---|---|---|---|---|---|---|---|
| Home | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 1203 / 322 | 1203 / 322 | 0 / 0 | 0 / 0 | 243 KB |
| About | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 900 / 242 | 900 / 242 | 0 / 0 | 0 / 0 | 130 KB |
| Our services | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 1051 / 335 | 1051 / 335 | 0 / 0 | 0.0 / 0 | 202 KB |
| Contact | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 901 / 241 | 901 / 241 | 0 / 0 | 0 / 0 | 358 KB |
| Privacy | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 901 / 257 | 901 / 257 | 0 / 0 | 0 / 0 | 129 KB |
| 404 | 100 / 100 | 100 / 100 | 100 / 100 | 66 / 66 | 901 / 245 | 901 / 245 | 0 / 0 | 0 / 0 | 128 KB |

- **LCP equals FCP on every run.** The LCP element is the headline text, so the illustration and texture add nothing to LCP.
- **SEO is 66 on every page for one reason: `is-crawlable`.** Previews are `noindex` on purpose. It must pass on a production build, which still needs to be run.
- INP can't be measured in the lab. TBT of 0 is only a stand-in. **INP needs field data after launch.**
- Home transfers 243 KB in the lab run: six font files about 122 KB, HTML about 100 KB (it carries three plants, uncompressed by the local test server, so a real host would send less) and the stylesheet. Contact is 358 KB because the form island loads React.

## Regressions and flaws found in this round (and fixed)

| Found by | Problem | Fix |
|---|---|---|
| Looking at my own comparison | The first type-comparison screenshots were invalid: a quoting bug made every panel fall back to a sans | Regenerated. Noted in the comparison README |
| Impeccable detector | Chalk text on the green section measured 4.45:1 (below 4.5) because light grain fibres lifted the green. Axe's flat-colour check passed it | The green section uses dark fibres |
| **Lighthouse** | **Mobile LCP rose from 1.2 s to 2.3 s on Home and reached 3.2 s on Contact (score 93).** The LCP element was the section: the grain was a `background-image`, a candidate that was slow to paint | Grain is now a CSS mask. LCP equals FCP everywhere, scores 100. A pseudo-element alone did not fix it |
| Tests (future services) | Labels collided at 4 or more services, and a top label touched the canvas edge | Row-based label layout using real heights, and automatic headroom |
| Screenshots | Header navigation wrapped to two rows on mobile and overflowed at 360 px | One row, tightened at small widths. Tested |
| Screenshots | A text block on Our services was centred while everything else aligned left | Fixed the wrapper |
| Accessibility script | A check looked for the old element and reported empty | Corrected and regenerated |

## Screenshots and evidence (real renders)

- `evidence/screenshots/`: Home at 360, 390, 768, 1440 and 1920 (`home-<width>.jpg`). About, Our services and Contact at 390 and 1440. Privacy at 390. Screenshots use reduced motion, so they show the finished state. JPEG at 86% because the grain makes PNGs very large.
- **Recordings of the full growth** (`evidence/recordings/`, H.264): `plant-growth-desktop-1440x900.mp4` (7 s), `plant-growth-mobile-390x844.mp4` (7 s), and **`plant-reduced-motion-desktop-1440x900.mp4`**, which shows the finished plant from the first frame. I extracted frames from the videos themselves to confirm they show seed, stem, branches, leaves, blossoms and labels in order.
- **Timed frames and contact sheets** (`animation-sequence-desktop.jpg`, `animation-sequence-mobile.jpg`, and `growth/`): 0.1, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6 and 5.0 s after load, plus the reduced-motion first frame for both.
- `hero-drawing-2x.jpg`: the finished plant at 2x. `future-services-3.jpg` and `future-services-4.jpg`: the same generator with more services.
- `evidence/type-comparison/`: the private type comparison, with measurements and licences.
- `evidence/a11y-tree/`: accessibility-tree snapshots. **They show what the browser exposes. They are not a screen reader pass.** They show the three drawings are `aria-hidden`, the hero exposes exactly its two service links, each service has a heading and a link, the generated numeral is not in the heading's name, and the form's invalid, nudge and success states.

## Not done, and who needs to do it

| Check | Why it can't be done here | Needed before |
|---|---|---|
| Impeccable Chrome extension overlay at 390 and 1440, and Impeccable's critique and audit skills | Needs a real Chrome with the extension and the skills | Client review |
| VoiceOver and NVDA walkthroughs | No screen reader available | Client review |
| A real phone, iOS Safari and Android Chrome | No device. The mask-image grain, the select control and the address-bar height are untested on hardware | Client review |
| Motion, 21st.dev and Tobias Donadon review | Hosts blocked by the sandbox allowlist. The owner has decided to leave it blocked | Owner decision |
| Reading all copy aloud, and Lesley's tone | Needs a person. I have no source for Lesley's own voice beyond the brief | Copy sign-off |
| Typography and palette sign-off | They are proposals, not client approved | Client review |
| Aligning the two service looks with the CASS and Wedding Crèche identities | Those builders own them | Before client review |
| Production-build Lighthouse and field INP | Needs a live, indexable build | Launch |
| Firefox and Safari | Chromium only here | Client review |
| Deployment Protection check | No preview deployed. Must be on before any preview | First preview |

## Outstanding dependencies

`FACTS-NEEDED.md`, `SHARED-REQUESTS.md`, `COPY-REVIEW.md` (questions for Lesley). Search Console data and domain ownership are still needed for the overlap decision.

---

## Creative revision 3b: botanical spine

| Check | Result |
|---|---|
| Unit tests | pass |
| Copy lint, SEO check, Impeccable safety | 17 of 17 |
| Shared e2e (five viewports, axe) | 120 of 120 |
| Grow app tests | 108 of 108. New: overlay is aria-hidden and pointer-transparent, one branch per service ending at its link, growth follows scroll and never un-grows, leaves unfold, reduced motion complete at once, JavaScript off, branch labels are keyboard links with a visible focus ring and highlight their branch, no stem over text at 390, 768 and 1440, narrow gutter and no sideways scroll, deterministic output, Our services page, pure geometry for 1 to 6 services in wide and narrow modes |
| Impeccable detector | 35 of 35 page-viewport checks pass, 0 errors. Detector only; critique and audit skills were not run |
| Lighthouse 13.6.0 (lab) | All six pages, mobile and desktop (12 runs): performance, accessibility and best practices 100. SEO 66 only because previews are `noindex`. LCP equals FCP on every run (home mobile 1.36 s, desktop 0.33 s). Layout shift 0, blocking time 0. `evidence/lighthouse/summary.json` |

**Evidence files**
- `evidence/screenshots/spine-*.jpg`: full-page home at 1440, 768, 390 and 360, and Our services at 1440 and 390, with the finished drawing (reduced motion).
- `evidence/recordings/spine-scroll-desktop-1440x900.mp4` and `spine-scroll-mobile-390x844.mp4`: the stem growing as the page is scrolled, then hovering and focusing both service links.
- `evidence/spine-growth-vs-scroll.json`: how much of the stem is drawn at each scroll position.
- Scripts: `scripts/record-spine.mjs` regenerates all of it.

**Not done (people-only):** Chrome overlay review, screen reader passes, a real phone, Firefox and Safari, field INP. Performance is lab data only. Older hero-plant screenshots and recordings were replaced by the above.

---

## Revision 4: one continuous stem

Grow app tests 108 of 108 (the sprig test now asserts there are none; spine selectors follow the single ink layer). Shared e2e, Impeccable detector and Lighthouse results are recorded in the commit's gate run (`evidence/gate-run-2026-11-29-revision-4.txt`). Link evidence: `evidence/links-check.json`. Same people-only checks remain open as above.

---

## Revision 5: the hero plant

| Check | Result |
|---|---|
| Unit tests, copy lint, SEO check, Impeccable safety | 31 of 31, 17 of 17 |
| Shared e2e (five viewports, axe) | 120 of 120 |
| Grow app tests | 144 of 144. New: names are real links to the registry destinations with the Wedding one marked unconfirmed; every proposed value on the plant, as the word inside a leaf, in both compositions; lettering at least 12px and never over a name; grows once (nothing at 250 ms, all finished by 7 s, no replay); leaves unfold; reduced motion finished at once with no animation; route-button hover highlights branch and name; names keyboard reachable with a focus ring; pure generator for 1 to 4 services in wide and narrow modes (every word leaf inside the plate, long enough for its word, clear of the other leaves; with two businesses every word fits; deterministic) |
| Impeccable detector | 35 of 35 page-viewport checks pass, 0 errors (detector only; critique and audit skills were not run) |
| Lighthouse 13.6.0 (lab) | All six pages, mobile and desktop: performance 100, accessibility 100, best practices 100. SEO 66 only because previews are `noindex`. Home mobile LCP equals FCP at 1.35 s. Layout shift 0 |

Evidence (`evidence/`): `screenshots/hero-first-screen-*.jpg` (the opening screen at 1440, 1100, 390 and 360), `screenshots/hero-growth-frames-*.jpg` (timed frames of the growth on load), full-page `screenshots/spine-*.jpg`, `recordings/spine-scroll-*.mp4` (the hero growing on load, hovering and focusing both names, then scrolling the page-length stem), `links-check.json` (all six links, three per business: hero name, lower branch label, visible button, with their destinations, keyboard reach and what a click does; the external CASS request is stubbed offline), `lighthouse/summary.json`. Regenerate with `scripts/record-spine.mjs`.

Not done (people-only): Chrome overlay review, screen readers, a real phone, Firefox and Safari, field INP.

---

## Revision 6: design-check fixes and connected links

| Check | Result |
|---|---|
| Unit tests, copy lint, SEO check, Impeccable safety | 31 of 31, 17 of 17 |
| Shared e2e (five viewports, axe) | 120 of 120 |
| Grow app tests | 164 of 164. New: every link to a business has one address on every page; links go to the approved preview websites in development; Wedding stays marked unconfirmed in the hero, branch label, section, footer and About (CASS is not); launch mode links only verified domains, falls back to the enquiry for an unconfirmed one and throws for an unverified one; footer is Grow's own list; small text 7:1; words in leaves 7:1 on their leaf; line heights; line length; chip padding; no stem over a business label |
| Impeccable detector | 35 of 35 page-viewport checks pass (detector only; critique and audit skills not run) |
| Lighthouse 13.6.0 (lab) | six pages, mobile and desktop: see `evidence/lighthouse/summary.json` (LCP equals FCP, layout shift 0) |
| Type audit | `evidence/type-audit.txt`: contrast 0, measure 0; leading and padding list only the two deliberate items explained in DESIGN-NOTES |

Evidence: first-screen and full-page screenshots, hero growth frames, scroll recordings, `links-check.json` (nine links: hero name, branch label and button for each business, with the preview destinations; the external preview requests are stubbed offline, so nothing was opened).

Not done (people-only): the preview websites were not opened from here (they need a sign-in), Chrome overlay review, screen readers, a real phone, Firefox and Safari, field INP. A production build is blocked by design until CASS is verified.

---

## Revision 7: Grow as the organisation

| Check | Result |
|---|---|
| Unit tests, copy lint, SEO check, Impeccable safety | 31 of 31, 17 of 17 |
| Shared e2e (five viewports, axe, one h1, no sideways scroll; now covers all ten pages from the sitemap) | 120 of 120 |
| Grow app tests | 224 of 224. New: every page has one h1, the five-link header and the permanent footer navigation (sections and both businesses); hero adds exactly two buttons and keeps the family links; home order; About history flagged and no legal structure claimed; careers with no vacancy shows an expression of interest and invents nothing (no pay, benefit or qualification); the vacancy layout (approved with a named source only, optional fields only when supplied, escaped); training offers no course or accreditation; four team profiles with nothing invented; partnerships names no partner; staff page has no form, sign-in or upload; four enquiry routes simulate to office administration, HR, HR and office administration and send nothing; `?topic=` opens each route; the occlusion check also runs on Careers and Team |
| Impeccable CLI gate | 60 of 60 page-viewport checks pass (ten pages, five viewports); only the documented `cream-palette` exception. Detector only; critique and audit skills not run |
| Impeccable detector after the animation (CDP, hydrated, plant finished, stem fully grown, 1440 and 390, ten pages) | only `cream-palette` (`evidence/impeccable-post-animation.txt`) |
| Occlusion audit (every letter hit-tested, finished state, 1440 and 390, ten pages) | 0 items (`evidence/occlusion-audit.txt`) |
| Type audit | contrast 0, leading 0, measure 0 (`evidence/type-audit.txt`) |
| Lighthouse 13.6.0 (lab) | see `evidence/lighthouse/summary.json` |

Evidence: first-screen shots and full-page screenshots of every page at 1440 and 390 (`evidence/screenshots/page-<page>-desktop-1440.jpg` and `page-<page>-mobile-390.jpg`), the scroll recording and the link check (`evidence/recordings/`, `evidence/links-check.json`). Not done (people-only): screen readers, a real phone, Firefox and Safari, and the preview websites themselves (sign-in needed).

## Revision 8: client-safe provenance
Grow app tests 232 of 232 (eight new: built-output scan for internal provenance, hover notes are client-safe, the label rule, comments and attributes on the home page). Unit 31 of 31, `pnpm check` 17 of 17, shared e2e 120 of 120. The Impeccable gate result for this commit is in `evidence/gate-run-2026-11-30-revision-8.txt`.


---

## Revision 9: three versions

The Grow suite runs every test against each version (projects `plain-desktop`, `plain-mobile`, `designed-desktop`, `designed-mobile`, `mix-desktop`, `mix-mobile`); tests specific to one version skip on the others. Results, screenshots of every page of every version at 1440 and 390 (`evidence/screenshots/<version>/`), the audits (`evidence/type-audit.txt`, `occlusion-audit.txt`, `impeccable-post-animation.txt`) and the link check (`evidence/links-check.json`) are recorded in `evidence/gate-run-options.txt`.
