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

## Not done, and why

- **Lighthouse and real Core Web Vitals.** Not run. Only transfer size and layout shift were measured. LCP and INP need a Lighthouse run or field data.
- **Impeccable overlay review in a real Chrome with the extension** (standards ask for 390 and 1440). Not possible here. A person needs to do it and write `docs/reviews/grow-<date>.md`.
- **Screen reader and real-device checks** (VoiceOver, TalkBack, iOS Safari). Not done. Axe passes, but axe doesn't prove usability.
- **Reading the copy aloud.** Not done by a person.
- **Contrast of the amber flags and white-on-forest footer** passes axe, but a human look is still advisable.
- **Cross-browser.** Chromium only.
- **No access-protected preview exists.** No deployment was made, so Deployment Protection is untested.

## Outstanding dependencies

See `FACTS-NEEDED.md` (11 items), `SHARED-REQUESTS.md` (4 items) and `COPY-REVIEW.md` (questions for Lesley). Search Console data and domain ownership are still needed for the overlap decision. Hosting, access protection and the commercial account are owner decisions.
