# Grow: test evidence (run 2026-11-28 to 29, local, against `apps/grow/dist`)

Raw output of the final run: `evidence/gate-run-2026-11-28.txt`. Nothing was deployed. No network request leaves the local server.

| Gate | Result |
|---|---|
| `pnpm test:unit` | 30 of 30 pass |
| `pnpm check:facts` | Valid. 0 of 51 facts verified, as expected |
| `pnpm check:copy` | 0 errors, 0 warnings |
| `pnpm check:seo grow` | 0 failures (7 pages, 5 indexable) |
| Shared e2e (`GROW_APP=grow pnpm test:e2e`) | 40 of 40 pass: 7 pages at 360, 390, 768, 1440 and 1920, axe (0 serious or critical), one h1, no horizontal overflow, skip link, reduced motion, JavaScript off, no-JavaScript form fallback, noindex, simulated enquiry, validation errors |
| Grow-specific e2e (`apps/grow/tests`) | 30 pass, 2 skipped by design (desktop-only drawing checks on mobile) |
| `pnpm gate:impeccable` | 35 of 35 page-viewport checks pass. **Maximum 1 finding per page and viewport** (limit 7), 0 errors. The one finding everywhere is `cream-palette`, the brief's mandated palette. Documented in `EXCEPTIONS.md`, awaiting owner approval. Raw and configured counts match. No ignores used |
| `pnpm check:impeccable-safety` | 15 of 15 pass. Impeccable ran only through the guard. Live mode never used |
| Production guard | **Fails as designed**: `Production build blocked: fact "grow.address" is unverified`. The site can't ship until rendered facts are verified |

## What the Grow-specific tests prove

- Both service routes are links in the initial HTML with JavaScript off, and point where the registry says.
- Links are usable before the drawing runs, so there's no animation gate.
- One SVG branch per service. The drawing starts hidden, completes on first view and doesn't replay. Under reduced motion, or with no JavaScript, it shows complete and `document.getAnimations()` is empty.
- Choosing a route shows its nudge, fires `service_selected`, routes the simulation correctly and leaks no personal data. `?topic=cass` preselects CASS.
- The form asks for no medical, support, safeguarding, CV or file details.
- Held-back credential claims never render. Every unverified or proposed fact on Home shows a visible flag.
- No prices, teepees, party bags or pet care on any Grow page.
- JSON-LD parses and contains no sub-organisation, review, rating, founding date or credential.
- Total transfer on Home under 500 KB, and layout shift under 0.1 (both measured, with the drawing running).

## Screenshots (real renders, built output, `evidence/screenshots/`)

- Home at 360, 390, 768, 1440, 1920: `home-<width>.png`
- About, Our services, Contact at 390 and 1440. Privacy at 390.
- Drawing sequence at 150, 700, 1400 and 3000 ms, desktop and mobile: `growth/`. Static shots use reduced motion, so they show the finished state.

## Bugs found and fixed during testing

1. Axe `label-content-name-mismatch` on the brand link. Fixed.
2. Impeccable flagged side-tab border, stragglers, unbalanced headings, kicker above heading and a skipped heading level (h1 to h3 on Our services). Fixed in CSS and markup, with no rules suppressed.
3. The desktop drawing rendered as broken dashes. Found only by capturing frames. Replaced with a clip reveal (see `DESIGN-NOTES.md`).

## Review round 2 (2026-11-29, branch `grow/review-fixes`)

All gates re-run after the changes below: `evidence/gate-run-2026-11-29-review-fixes.txt` (unit 31/31, shared e2e 40/40, Grow e2e 30 pass and 2 skipped by design, Impeccable 35/35 with at most 1 finding, safety 17/17, copy and SEO clean).

### Lighthouse 13.6.0 (`evidence/lighthouse/summary.json`, plus full reports for Home)

Local build on loopback, headless Chromium, Lighthouse's default mobile (simulated slow 4G, 4x CPU) and desktop presets. **Lab data, not field data.**

| Page | Perf (m / d) | Accessibility | Best practices | SEO | LCP m / d (ms) | TBT m / d (ms) | CLS (max) | Transfer |
|---|---|---|---|---|---|---|---|---|
| Home | 100 / 100 | 100 | 100 | 66 | 901 / 241 | 17 / 0 | 0 | 69 KB |
| About | 100 / 100 | 100 | 100 | 66 | 751 / 201 | 0 / 0 | 0.024 | 56 KB |
| Our services | 100 / 100 | 100 | 100 | 66 | 751 / 201 | 0 / 0 | 0 | 56 KB |
| Contact | 100 / 100 | 100 | 100 | 66 | 751 / 203 | 0 / 0 | 0.001 | 284 KB |
| Privacy | 100 / 100 | 100 | 100 | 66 | 750 / 201 | 0 / 0 | 0.001 | 54 KB |
| 404 | 100 / 100 | 100 | 100 | 66 | 752 / 201 | 0 / 0 | 0.001 | 54 KB |

- Every page is 100 on performance, accessibility and best practices, on mobile and desktop.
- **SEO is 66 everywhere for one reason: `is-crawlable`.** Previews are `noindex` on purpose. It is the only failing binary audit. It must pass at launch, so rerun on the production build.
- LCP is below 2.5 s, CLS below 0.1 and TBT below 200 ms on every run. TBT is only a stand-in for INP. **INP needs field data after launch.**
- Contact is heavier (284 KB) because it loads the React form island. Home has the form too, but the island only loads when the form scrolls into view.
- Lighthouse was run with `pnpm dlx lighthouse@13.6.0`. It is not added as a dependency.

### Accessibility-tree snapshots (`evidence/a11y-tree/`)

Playwright `ariaSnapshot()` of the header and nav, hero routes, service list, form initial, form with errors, form with the wedding route nudge, form after the simulated success, and Our services. **This is evidence of what the browser exposes. It is not a screen reader pass.** What it shows:

- The growth SVG is `aria-hidden` and absent from the tree. Each service is a list item with a heading and a link.
- The hero routes are a labelled list of two links. The wedding route goes to its on-page explanation, not a dead link.
- Invalid fields are exposed as `[invalid]` with their message next to them. The route nudge appears in the tree when a route is chosen. The simulated success is in the `status` region.
- The h1 includes the proposed-fact flag in its accessible name (see `SHARED-REQUESTS.md`). The lead has decided this is intended in previews.

### Fixes made in this round

| Found by | Problem | Fix |
|---|---|---|
| A11y tree | The pending wedding link read "Ask us about it here", meaningless when links are listed | Now "Ask us about childcare for weddings and events", built from the service label |
| Motion review | Hover styles applied on touch devices, where they stick after a tap | All hover rules are inside `@media (hover: hover) and (pointer: fine)` |
| Motion review | Leaf stagger of 120 ms (mobile 250 ms) was slow, and leaves started at 20% scale | 80 ms (mobile 150 ms) and 50% start scale |

## Not done, and who needs to do it

These need a person or a different environment. **They are not done.**

| Check | Why it can't be done here | Needed before |
|---|---|---|
| Impeccable Chrome extension overlay at 390 and 1440, notes in `docs/reviews/grow-<date>.md` | Needs a real Chrome with the extension | Client review |
| VoiceOver (macOS and iOS) and NVDA (Windows) walkthroughs | No screen reader available | Client review |
| A real phone, iOS Safari and Android Chrome | No device. Touch hover, the 100vh bar, text size and form zoom are untested on hardware | Client review |
| Motion, 21st.dev and Tobias Donadon review | **Those hosts return 403 from the sandbox proxy**, so I couldn't read them. See `DESIGN-NOTES.md`. Needs someone with access, or the hosts allowed | Client review |
| Reading all copy aloud | Needs a person | Copy sign-off |
| Production-build Lighthouse (SEO crawlable audit) and field INP | Needs a live, indexable build | Launch |
| Cross-browser (Firefox, Safari) | Chromium only here | Client review |
| Deployment Protection check | No preview has been deployed | First preview |

## Outstanding dependencies

See `FACTS-NEEDED.md` (11 items), `SHARED-REQUESTS.md` (4 items) and `COPY-REVIEW.md` (questions for Lesley). Search Console data and domain ownership are still needed for the overlap decision. Hosting, access protection and the commercial account are owner decisions.
