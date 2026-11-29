# Wedding Crèche Scotland: prototype QA evidence

Branch `wedding/foundation`, based on `origin/lead/scaffold` (8e8f666). Run on 28 and 29 November 2026 in the builder's cloud session: Node 22.23.5, pnpm 10.28.0, Playwright 1.63.0, Impeccable 4.12.0 through `tools/impeccable-guard/run.sh`. Builds are local only. Nothing was deployed.

This is a port of the builder's earlier static prototype into the lead's Astro scaffold. It keeps the markup and CSS, routes every registered fact through `<Fact>`, and applies the fixes from the independent design review.

## Gates

| Gate | Command | Result |
|---|---|---|
| Pre-checks before writing | `pnpm test:unit && pnpm check:impeccable-safety` | 29/29 unit tests, 15/15 safety checks |
| Build | `pnpm build:wedding` | 7 routes: `/`, `/our-childcare`, `/enquire`, `/privacy`, `/enquiry-simulated`, `/404`, plus `robots.txt` and `sitemap.xml` |
| Facts register | `pnpm check:facts` | Valid. 0 of 46 facts verified, so a production build will fail by design |
| Copy lint | `pnpm check:copy` | 0 errors, 0 warnings |
| SEO | `pnpm check:seo` | Wedding Crèche: 6 pages checked, 3 indexable, no failures. The command exits 1 only because the CASS and Grow apps aren't built in this session |
| Impeccable safety | `pnpm check:impeccable-safety` | 15/15 |
| Shared end-to-end | `GROW_APP=wedding-creche pnpm test:e2e` | **40/40 pass** at 360, 390, 768, 1440 and 1920. Covers axe (0 serious or critical issues), one h1, no overflow, skip link, reduced motion, JavaScript off, the before-hydration fallback, noindex, simulated routing and analytics. Raw output: `evidence/shared-e2e-results.json` |
| App interaction tests | `pnpm exec playwright test -c apps/wedding-creche/tests/playwright.config.mjs` | **12 pass, 4 skipped by design.** Keyboard tests run on desktop, touch tests on a phone viewport. Raw output: `evidence/interactions-results.json` |
| Impeccable gate | `GROW_APP=wedding-creche pnpm gate:impeccable` | **25/25 page-viewport checks pass.** Maximum 4 findings (limit 7), 0 at error severity, raw and configured counts identical (no ignores). Raw output: `evidence/impeccable-gate.json` |
| Ownership | `pnpm check:ownership origin/lead/scaffold` | See the commit notes. Only `apps/wedding-creche/**` is changed |

### What the app interaction tests cover

- **Welcome sign:** the headline and enquiry button are on screen at first paint, with no animation.
- **Seating board, keyboard:**
  - arrows wrap, and Home and End jump to either end;
  - Tab moves into the open panel;
  - only one card is in the tab order;
  - `disclosure_opened` fires.
- **Seating board, touch (390px):** a tap selects, the chosen card and its detail are on screen together, targets are at least 44px, and there's no overflow.
- **JavaScript off:** all six moments and all six keepsakes are readable.
- **Facts:**
  - every fact rendered on `/`, `/our-childcare` and `/enquire` shows its status flag;
  - no `£` appears anywhere, so prices are never rendered.
- **Full RSVP:**
  - the "not decided yet" boxes disable the date and reveal "Roughly when?";
  - a past date is caught;
  - the error summary is focused;
  - on success, the thank-you is focused, the title changes and the aside hides;
  - the events run `enquiry_started`, `enquiry_failed`, `enquiry_submitted`, with no typed value in any of them.
- **Simulated send failure:** every answer is kept, the explanation is focused, and the button is re-enabled.
- **Form contents:** no medical, support, safeguarding or child-name fields.

### Impeccable findings left in

| Finding | Where | Why it stays |
|---|---|---|
| `cream-palette` (warning) | Every page | The source pack brief specifies ivory and cream. Impeccable's own guidance says the brief wins on pinned palettes. Contrast is checked by axe on every page |
| `shape-assembled-illustration` (advisory) × 2 | Home | The Polaroid line drawings are deliberate, labelled stand-ins until approved photographs exist, as the prototype scope requires |
| `straggler` (advisory) | Home at 360 and 390 | A single word on a line in one paragraph at narrow widths. `text-wrap: pretty` is already applied |
| `oversized-h1` (warning) | Home at 1440 | The welcome-sign headline is the page's signature, sized like a real welcome sign. Remove it if the owner disagrees |

No rules were disabled and no ignore entries were added. `docs/exceptions.md` is unchanged.

**Method note for the lead.** In this environment, URL-mode `detect` works when it's left to its own browser, and returned real findings (3 to 10 per page before fixes). The silent empty result I reported earlier came from my own `PUPPETEER_EXECUTABLE_PATH` override in the old repo, not from the gate. Before this project's rules existed, I also ran `impeccable live-server` once in the old public repo to capture the overlay. Live mode is now banned, and I haven't used it here.

## Fixes made while porting

**Accessibility (axe, shared suite)**
- The contact line in the dark footer was 1.87:1. It's now light text.
- The brand link's `aria-label` didn't contain its visible text. The label is removed, so the visible text is the name.
- Tick boxes were 20px, and a floated group label had collapsed one grid to zero width. They're now 24px, properly laid out and spaced.

**Detector**
- The wordmark's "Scotland" is raised from 9.6px to 11px.
- Fact flags are raised from 11.5px to 13px, with more padding.
- The complimentary-plan note moved off the welcome sign, which had three repeated flags. It's still shown, marked, on `/our-childcare` and `/enquire`.

**From the independent design review**
- Focus ring is peach on dark surfaces.
- Input borders use `--ink-soft` (about 6:1).
- The selected seating card has a full border and a printed "Seated" mark. The feature card's rule order is fixed.
- On phones the seating cards are a swipeable row, so card and detail sit together.
- Descender spacing added under script headings.
- The intro heading breaks one sentence per line.
- Practical headings (steps, comparison) are set in DM Sans. Polaroid captions are at least 24px.
- The error boxes' side stripe is removed. Fieldset rules no longer cut through the legends.
- The script font falls back to a serif instead of `cursive`, which is Comic Sans on Windows. Pinyon uses `font-display: block`.
- The Little Guest Experience now links to its own section on `/our-childcare`, shown as a placeholder with no invented inclusions.
- `/our-childcare` has enquiry actions mid-page. The six-card grid is now one stationery sheet.
- The process steps use one wording everywhere, and "We'll call" became "by phone or email, whichever suits you".
- The form asks for "Date of your wedding or event".
- After sending, the page keeps its h1, the title changes, the aside hides, and messages scroll clear of the sticky header before focus.
- The empty-seat 404 now draws the place card.
- The generic leaf sprig is replaced by a thistle.

## What is marked or left out on purpose

**Shown only through `<Fact>`, with a visible status flag**
- the core message;
- the support line;
- the RSVP heading;
- The Little Guest Experience name;
- the complimentary plan (a placeholder: no terms);
- service area, registration and staff checks, and experience (missing: placeholders);
- company details (missing);
- the Grow contact used as the fallback (unverified).

**Marked for confirmation** (`data-verify`, shown by the "Show what still needs confirming" toggle): operational details such as meals, evening care, staffing method, age bands, reply time and the little guests' table. Each one is also listed in `FACTS-NEEDED.md`.

**Not rendered at all**
- prices (a client decision, C-11);
- credentials as fact;
- real staff;
- photos of anyone;
- the pet-sitting service;
- FAQPage JSON-LD, because the answers aren't verified;
- `parentOrganization`.

**Never collected:** children's names, medical, support or safeguarding details. The form needs only a name and an email. Everything else is optional and banded.

## Confidentiality review of the port

A search of `src`, `public`, `dist`, `docs`, `tests` and `tools` found:
- no client names;
- no CASS references;
- no commercial terms (no "£" outside the test that checks for it, no fee);
- no personal email addresses;
- no meeting or workbook material.

The only contact details on the pages are the Grow email and phone. They come from the register, are marked as seen on Grow's live site, and are flagged "Unverified".

## Screenshots

`docs/screenshots/`:
- every page at 360, 390, 768, 1440 and 1920 (`<page>-<width>.jpg`);
- full-page captures of home, our-childcare and enquire at 390 and 1440 (`-full.jpg`);
- states at 390 and 1440: form errors, failed send, thank-you, selected seating card, and review mode (`state-*.jpg`).

Regenerate with `node apps/wedding-creche/tests/shoot.mjs` while the static server runs on port 4301.

## Update: SEO research integrated (29 November 2026)

The lead's `lead/scaffold` 1002dff added the SEO research and the keyword bands. See `docs/SEO.md`.
- Titles now follow the research drafts, all 60 characters or fewer.
- Nanny or crèche, costs and coverage are anchored sections with answer-first headings (conflict X2, the lead's interim recommendation).
- Two research FAQs added: cost, and booking ahead.
- Breadcrumb markup removed from `/enquire`, which has no visible breadcrumb (file 07 rule).
- No bare "professional" in this app's copy (X1). The register's hero line stays flagged "Proposed".

Every gate was rerun afterwards, with the same results:
- shared end-to-end 40/40;
- app interactions 12 pass;
- Impeccable 25/25, at most 4 findings, 0 errors;
- copy lint clean;
- SEO check clean for Wedding Crèche.

The lead then asked for a rebase onto `lead/scaffold`. The rebased history (on `eddcecb`) is on the branch `wedding/review-fixes`. The force-push to `wedding/foundation` was blocked as destructive in this session, so that branch is unchanged at `c0e4dee`. Moving it is the owner's call.

## Update: lead review fixes (29 November 2026, rebased onto lead/scaffold eddcecb)

- **Required.** "Your date is only booked once you've agreed a plan with us and we've confirmed it in writing." is no longer hard-coded. It renders through `<Fact path="wedding_creche.booking_terms">` (proposed, flagged) in the home FAQ and the Our childcare FAQ. In the React thank-you card, the Astro page resolves it with `resolveForRender`, so the production guard still applies, and passes it in with the same flag markup.
- **Same principle, applied wider.** The other operational claims now go through their new register entries, shown as placeholders with a "Missing" flag, or are dropped:
  - staffing (home card, plan sheet, FAQ);
  - ages, meals and dietary, and parent visits (FAQs);
  - evening care and meals (seating cards);
  - the little guests' table;
  - team and event photos;
  - set-up specifics (dropped).

  Two `data-verify` markers remain, and both are open decisions rather than claims: the form's age bands, and whether to publish prices.
- **Structured data.** `/enquire` has no BreadcrumbList. The `Service` description on `/our-childcare` now matches the visible lede word for word.
- **Lists.** `FactItem.astro` is replaced by the lead's `<Fact path index>`. The shared request is closed.
- **Process check.** No Impeccable process or live-server port (84xx) is running in this container (`ps` and `ss` checked).

Every gate was rerun afterwards:
- unit 31/31;
- shared end-to-end 40/40;
- app interactions 12 pass;
- Impeccable 25/25, at most 4 findings, 0 errors;
- copy lint 0 errors and 0 warnings;
- SEO and safety clean;
- ownership clean (only `apps/wedding-creche/**`).

## Update: Lighthouse and the accessibility tree (29 November 2026)

**Lighthouse 12** was run against the local static build, so these are lab numbers rather than field data. Mobile uses the default simulated slow 4G. Desktop uses the desktop preset.

| Page | Performance (mobile / desktop) | Accessibility | Best practices | SEO | Mobile LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 99 / 100 | 100 | 100 | 66 | 2.1 s | 0 | 0 ms |
| `/our-childcare` | 99 / 100 | 100 | 100 | 66 | 2.1 s | 0 | 0 ms |
| `/enquire` | 91 / 100 | 100 | 100 | 66 | 3.3 s simulated, **1.9 s** with DevTools throttling | 0 | 0 ms |

- **SEO 66 is expected.** The only failing audit is `is-crawlable`, because previews must be `noindex` (standards). With that removed at launch, the rest pass.
- **`/enquire` simulated LCP.** The headline actually paints at about 120 ms, after the module scripts load. Lighthouse's simulation therefore counts the 212 KB React runtime as a dependency of the headline. Measured with real (DevTools) throttling, LCP is 1.9 s (home 2.1 s), inside the 2.5 s target.

  The script font now uses `font-display: swap`, which is safe since the fallback is Georgia. The full form hydrates with `client:idle` instead of `client:load`.

  INP can only be confirmed from field data after launch (standards).

**Accessibility tree.** `tests/aria-snapshot.mjs` writes the tree that assistive technology receives for the seating board and the RSVP form, in their key states, to `evidence/aria/*.yml`. Two fixes came from reading it:
- The tabs announced the decorative "Seated" mark. It now has empty alternative text, because the selected state is already announced.
- Each panel took its name from the whole card text. Panels are now named by their own heading.

The thank-you line also no longer repeats "Your date". **This isn't a screen reader test.** VoiceOver and NVDA passes still need a person (below).

Every gate was rerun afterwards:
- unit 31/31;
- shared end-to-end 40/40;
- app interactions 12 pass;
- Impeccable 25/25, at most 4 findings, 0 errors;
- copy lint, SEO, safety and ownership clean.

## Not done, and why

- **Overlay review in the Impeccable Chrome extension:** the standards make this a person's job in a real browser at 390 and 1440. It needs a protected preview, which doesn't exist yet.
- **Real performance on a production host:** nothing is deployed. The lab numbers are above.
- **A screen reader pass:** VoiceOver on iOS and macOS, and NVDA on Windows, on the seating board and the RSVP form. This needs a person. The accessibility-tree snapshots in `evidence/aria/` show what those tools will be given.
- **A real device check:** emulated phones only so far, at 360 and 390, plus iPhone 13 touch emulation.
- **Creative master (05):** couldn't be exported, according to the owner. The visual direction follows the brief.
- **Conflicts X1, X2 and X6:** owner decisions, all documented in `docs/SEO.md`.
- **Grow wedding-overlap keyword split:** not agreed. It's the lead's decision through `docs/discovery/grow/wedding-overlap.md`.
