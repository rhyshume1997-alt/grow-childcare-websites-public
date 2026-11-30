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

## Update: visual revision requested by the owner (29 November 2026)

Fonts and palette are **owner proposals, not client approved**. Functionality, page structure and the stationery concept are unchanged.

### Typography
- **Calligraphy (Pinyon Script)** stays for signature lines and stationery details:
  - the hero headline and the place card;
  - "Seating plan" and the seat names;
  - Polaroid captions;
  - "Kindly reply", the RSVP heading and the thank-you.
- **Cormorant Garamond** (500 to 600) for section, page, panel, step and comparison headings.
- **Lora** for running text, navigation, labels, buttons and form controls.

Both fonts are SIL OFL 1.1, self-hosted with their licence files (`ASSET-LICENCES.md`). DM Sans is removed.

A specimen was rendered at 360 and 1440 before choosing:
- Lora reads very well at 16 to 17px on a phone.
- Cormorant is thin at small sizes, so it's never used below about 21px or for running text.

### Palette
Ivory `#F9F4EC`, dusty blush `#E9C9BC`, muted rose `#C99F8A`, soft sage `#929984` and deep cocoa `#493B35`, plus derived paper shades:
- cream bands `#F3EBE0`;
- blush bands `#F5E4DC`;
- linen table `#EFE2D6`;
- stationery `#FFFCF8`.

Primary buttons are cocoa. Sage is decoration only (thistle, a team placeholder, one Polaroid).

Contrast, measured with the WCAG formula:

| Colour | Contrast across paper surfaces | Use |
|---|---|---|
| Cocoa text | 8.4 to 10.7:1 | Main text |
| Secondary text `#6E5D55` | 4.9 to 6.3:1 | Secondary text (not used on blush) |
| Label rose `#8A5745` | 4.7 to 6:1 | Small labels |
| Field borders `#8C7A71` | 4.1:1 on white | Form inputs |
| Muted rose | about 2:1 | Decorative only |
| Soft sage | about 2.7:1 | Decorative only |

### Hero
- The sign is smaller: the headline was capped at 6.2rem and is now 4.6rem, with tighter padding.
- The sign and The Little Guest Experience place card now stand side by side on a linen ledge (a table runner), both resting on the same surface.
- The place card is upright with its back panel visible above the fold, like a real tent card, rather than a rotated floating card.
- Measured, with the service description and primary button visible without scrolling at every size:

| Screen | Primary button bottom | Viewport height |
|---|---|---|
| 960×700 | 563px | 700px |
| 1024×768 | 567px | 768px |
| 1280×720 | 598px | 720px |
| 1366×768 | 606px | 768px |
| 1440×900 | 608px | 900px |
| 1920×1080 | 613px | 1080px |

  The place card is also fully visible at every desktop size above, and nothing overflows.

### Mobile enquiry form
- `tests/form-widths.mjs` (also in the app tests) measures every control at 320, 360, 390, 430 and 768. That's inputs, the date control, the select, the textarea and the reveal field, on `/enquire` and on the home RSVP card. Every control now shares one left and one right edge, and nothing overflows.
- The same check on the **previous build** (Chromium) showed equal control widths there too. Its only fault was a 12 to 13px page overflow at 320, caused by the header.
- The box that looked wider was most likely iOS Safari's native date control, which has an intrinsic minimum width. WebKit isn't installed in this environment, so that can't be reproduced here. The fix uses the standard approach: no native appearance, `min-width: 0`, full width, the value aligned left, and `min-width: 0` on every fieldset and field. **It needs confirming on a real iPhone.**
- Tick-box groups were breaking words ("Ceremon/y") at 320. They now size their columns from a readable minimum: one column at 320 and 360, two at 390 and 430, four at 768. No word is broken mid-way.
- No overflow clipping was used to hide anything.

### Lanyards and badges
This site has no lanyards; the lanyard component belongs to the CASS site. The badges here (the "Seated" mark and the fact flags) were checked on phones, with no overflow at 320.

### Review views (prototype bar)
- **Annotated** is the default, because the standards require visible flags in previews.
- **Clean** hides the individual status flags so the composition can be judged. The flags, the `data-verify` markers and the register stay in the page.
- **Notes** outlines every item still to confirm.
- `?view=clean` opens a view directly.

### Evidence after the revision

| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0/0, SEO 0 failures across all three sites, safety 17/17 |
| Shared end-to-end | 40/40 |
| App tests | 21 pass (new: the clean view, form widths at 5 sizes, and the hero fold at 3 desktop sizes) |
| Impeccable | 25/25, at most 4 findings, 0 errors |
| Ownership against `main` | Clean |

Lighthouse on mobile:

| Page | Simulated | DevTools-throttled |
|---|---|---|
| Home | 99, LCP 2.0 s | 96, LCP 2.2 s |
| Our childcare | 99, LCP 2.0 s | 96, LCP 2.2 s |
| Enquire | 91, LCP 3.3 s (the known simulation artefact) | 97, LCP 2.1 s |

Every page scores 100 for accessibility and best practices, with CLS 0 and TBT 0.

Screenshots in `docs/screenshots/`:
- every page at 360, 390, 768, 1440 and 1920;
- the home and enquiry pages, plus the form fields, at 320 and 430;
- the clean view at 390 and 1440 (`clean-*.jpg`);
- the form states.

## Update: creative revision, the invitation envelope (29 November 2026)

This replaces the earlier, shorter visual brief. Fonts and palette remain **owner proposals, not client approved**. Functionality, SEO, enquiry logic and page structure are unchanged.

### Typography
- Five pairings were set with the real copy at 1440 and 390 (`docs/typography/README.md` and the two comparison images): Bodoni Moda, GFS Didot, EB Garamond, Cormorant Garamond and Lora.
- **Chosen: Pinyon Script plus EB Garamond only**, two families in all. Bodoni's hairlines break up on phones, GFS Didot has one weight and sets wide, and Cormorant is too thin for running text.
- EB Garamond carries headings, running text, navigation, labels and form controls, at 18 to 19px body size on phones. Calligraphy stays for signature lines only.
- No sans, no rounded type, nothing heavier than 500, and no spaced-out capitals: labels are italic notes in label rose.
- Licences: both are SIL OFL 1.1, self-hosted with their licence files. Cormorant and Lora are removed (`ASSET-LICENCES.md`), and the font preloads now point at the files actually shipped.

### Palette
Ivory `#F9F4EC`, dusty blush `#E9C9BC`, antique rose `#C99F8A`, champagne `#D8C4A5` and deep cocoa `#493B35`. Sage appears only on the thistle and one print. Text colours and contrast are as in the table further down.

### The invitation (home page enquiry)
- **Closed:** a paper envelope with a wax seal, addressed "To the happy couple and their little guests", under "Open your invitation". It replaces the hero enquiry button. The nav "Enquire" link and a "Prefer a plain form?" link to `/enquire` stay.
- **Opening:**
  1. the seal releases;
  2. the flap swings back on its hinge;
  3. the card slides up out of the pocket, comes forward, and unfolds into the RSVP form.

  About a second in all, using composite-only properties.
- **Nobody has to watch it:**
  - focus moves to the card's heading the moment it starts;
  - any key or tap finishes the sequence at once;
  - reduced motion opens it instantly;
  - without JavaScript the card is already open and the form posts to `/enquiry-simulated`.
- **Closing:** Escape or "Put it back in the envelope" folds it away and returns focus to the envelope.
- **While sealed:** the card is `inert` and isn't drawn.
- **Elsewhere on the page:** the closing "Kindly reply" note opens the same invitation.
- **The invitation form** asks for the essentials plus the little guests' rough number and ages. Submission is simulated only.

### Hero, place card and seating plan
- **Hero:** less vertical space. The words sit on the left and the invitation on the right; on phones the invitation follows the words directly. The whole envelope is in the first screen at 390×844.
  - "Every little guest deserves a place" stays as the headline.
  - The Little Guest Experience is a place card linking to the full explanation.
  - The old linen ledge is removed: it cut through the links in the new layout.
- **Seating plan:** printed place cards pinned to a framed board. The prints stay as Polaroids, now holding the planned shot as text ("Photograph to come") rather than clip art.

### Impeccable after the revision
- **Gate:** 25/25.
- **Remaining findings:** exactly one per page and viewport, `cream-palette`, which the brief pins (ivory). That leaves zero generic AI-design findings and zero errors.
- **Fixed on the way:**
  - nested-card styling on the print placeholders;
  - card text drawn behind the sealed envelope (occlusion and a contrast advisory);
  - an 86-character measure in the intro;
  - a one-word caption line at 360.
- **`/privacy`** isn't in the shared gate, so it was run separately at 390 and 1440: `cream-palette` only.
- **The open invitation**, checked by forcing the open state, shows two things:
  - `text-occlusion` on the card heading. This is a false positive: a hit test at the centre of each line returns the card's own text, because the card is painted above the envelope (z-index 6).
  - `first-viewport-column-overflow` at 1440. That's expected once the form is open, and it isn't the landing state.
- **One real problem found the same way:** the opened flap rose into the hero's approval flag on phones. Fixed by shortening the flap to 52% of the envelope and reserving the room for it.

### Evidence after the creative revision

| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0/0, SEO 0 failures, safety 17/17 |
| App tests | 29 pass, 19 skipped by design. Seven of the passing tests cover the invitation: keyboard, Escape and focus; skipping; reduced motion; phone tap and send; no JavaScript; the closing-note opener; analytics once. Two cover the clean-view notice |
| Mobile form widths | 320, 360, 390, 430 and 768, on `/enquire` and inside the open invitation: every control shares one width, nothing overflows (`reports/wedding-form-widths/`) |
| Shared end-to-end | 30/40 against `main`. The 10 failures are the two "simulated enquiry" tests at five widths, because on `/` the form is inside the closed envelope. **Fixed in `lead/e2e-enquiry-opener`** (2ef3a34), which passes 40/40 against this branch. It reaches `main` with the owner's merge. One reduced-motion failure was seen once in a full run, then passed 31 times in a row |
| Ownership against `main` | Wedding files only |

Lighthouse on mobile, local build, lab data:

| Page | Simulated | DevTools-throttled |
|---|---|---|
| Home | 86, LCP 3.6 s | 97, LCP 2.1 s |
| Our childcare | 97, LCP 2.4 s | 97, LCP 2.1 s |
| Enquire | 87, LCP 3.6 s (same artefact) | 97, LCP 2.0 s |

- **Home's simulated LCP:** this is the simulation artefact already noted for `/enquire`. The envelope's paper grain is a data-URI background, which the simulation chains behind the scripts. The observed LCP is 149 ms.
- **Every page:** accessibility 100, best practices 100, CLS 0.
- **SEO 66:** this is the prototype's deliberate `noindex`, the only failing SEO audit.

Screenshots in `docs/screenshots/`:
- every page at 360, 390, 768, 1440 and 1920, with full-page shots at 390 and 1440;
- the clean view, full page, for Home, Our childcare and Enquire;
- the invitation sealed, mid-opening and open at 390 and 1440, plus the open card at 320, 430 and 768 (`invitation-*.jpg`).

Recordings of the envelope opening, filling in a name and folding away, desktop 1440 and phone 390: `docs/evidence/invitation-recording/*.webm`. They're made by `tests/record.mjs`.

### Design review (Impeccable critique, Assessment A, isolated)

A separate reviewer, who hadn't seen the detector output, critiqued the build using the Impeccable critique method, with typeset and clarify as lenses. The first pass scored it 22/32 ("Acceptable") and raised four serious issues, all now fixed:

| Serious finding | Fix |
|---|---|
| At 1440 the opened invitation left an empty left column, about 2,000px tall | The headline and place card stay pinned beside the open form |
| The team photo placeholder was a page-wide empty slab | A small framed portrait beside the copy. The credentials are quiet notes, not dashed boxes |
| Our childcare dropped the stationery idea and opened on dashed placeholders | The thistle replaces the rule ornament, the head is left-aligned, the Little Guest Experience place card stands beside it, and "How it works" is a printed order of the day. The home page's steps use the same card |
| Reviewer wording visible to couples ("To be agreed with the client", "Whether to publish them is the client's decision") | Moved into `data-verify`, the review layer |

Moderate items fixed in the same pass:
- **Prints on phones:** they show only "Photograph to come" (the shot description was clipped).
- **Seating board on phones:** a third card peeks in, with a "Six moments. Swipe for the rest." line.
- **Enquire:**
  - one intro line, and the reassurance and medical warning appear once each (at the send button and at the message box);
  - no lowercase "Complimentary? not agreed yet" fragment;
  - the prototype failure switch is hidden in clean view;
  - the thank-you actions are spaced, and the legends are roman.
- **The open invitation:** the plain-form link hides, and phones scroll the opened card into view.
- **The button** "Tell us about your day" now reads "Start your enquiry".

**A second, independent pass found no serious issues**, and at most 6 moderate-plus-minor findings on any page and viewport:

| Page | 1440 | 390 |
|---|---|---|
| Home | 2 moderate, 4 minor | 2 moderate, 3 minor |
| Our childcare | 2 moderate, 4 minor | 1 moderate, 3 minor |
| Enquire | 1 moderate, 2 minor | 1 moderate, 1 minor |

What's left is mostly deliberate:
- **Placeholder wording:** "method to be confirmed", "To be supplied", "Photograph to come" and the footer's "Company details: to be supplied". The facts policy requires a placeholder for every unverified fact, never a value. Real content replaces each one once the client confirms it.
- **Mild template patterns it noted:** centred section heads, the FAQ accordion, and the twin nanny and crèche comparison cards. The FAQ and comparison come from the SEO research; restyle them if the owner wants.
- **Clean view:** the prototype bar now says "Flags are hidden in this view. Some details aren't confirmed yet." (lead request). Annotated stays the default.

## Update: revisions 3 and 4, the table plan and every audience (29 November 2026)

Typography, colours and the envelope animation are unchanged. All wording is proposed, awaiting Lesley's approval. Enquiries remain simulated.

### The table plan (replaces the seating board)
- **The board:** one framed reception seating board.
  - A painted champagne moulding with mitred corners, lit from the top left.
  - A gilt bead and inner lip, a bevelled linen mat, and a faint glass sheen.
  - One continuous printed sheet mounted inside.
- **The sheet:**
  - an invented couple ("Isla & Callum", Saturday, 12 June), "Please find your seat" and botanical sprigs;
  - eight tables named after Scottish plants, each with five invented guests;
  - a small blush mark against guests "bringing little ones", with a key.

  The names are illustrative: the caption and the visually hidden summary say so, and the name lists are hidden from screen readers.
- **The Little Guests:** a table printed on the same sheet, with a double rule and a sprig.
  - It lists the five moments of the day (ceremony, drinks and photos, wedding breakfast, speeches, evening).
  - Choosing a moment (an ARIA tab set: arrows, Home, End) shows a printed note tucked beside the frame on wide screens, and under it on smaller ones.
  - The note says how childcare fits that moment, with unconfirmed details through `<Fact>`.
  - Without JavaScript every note shows. The board reads complete without any interaction.
- **Phones and tablets:**
  - The same frame and sheet, recomposed. All eight tables stay: four to a row on tablets, two on phones.
  - On phones The Little Guests moves to the foot of the sheet, so its note follows straight after the board.
- **Removed:** the old seating board component, its styles and tests.

### Every audience
- **Hero:** keeps "Every little guest deserves a place." with the new supporting line: "Whether you're planning a wedding or joining the celebrations, we'll help make sure the little guests are part of the day too."
- **New "Whoever you are at the wedding" section:** couples, guests, family helping out, planners and organisers, and venues.
- **New FAQs:**
  - "I'm a guest. Can I ask about childcare for my own children?"
  - "I'm a planner or a venue. Can we talk?"
- **Neutral wording throughout:** headings, buttons, FAQs, steps, meta descriptions and the service description now say "the celebration", "the venue" and "the day", not "your wedding" and "your venue".
- **Guest arrangements are never promised.** Everywhere the site says it will check with "whoever is organising the wedding, or the venue" before anything is arranged, and that no place is promised until confirmed. These lines are marked `data-verify`, because Lesley still has to confirm the process (`FACTS-NEEDED.md`).
- **Over-promises removed:** "Parents always know where their children are", "every joke gets its laugh" and "hand them back happy".

### Envelope and enquiry form
- **Envelope:** "For the little guests / An invitation to talk about childcare". Above it: "Open your invitation / to start a childcare enquiry". The button's accessible name says the same. Underneath: "Prefer a standard form? Use the enquiry page."
- **The card says:** "An enquiry about childcare, not an RSVP to the wedding." The button reads "Send your enquiry" everywhere.
- **"Who's making the enquiry?"** comes first, with the six options from the brief. It adapts:
  - the date and venue labels;
  - the "still being arranged" boxes;
  - the number choices (a guest gets 1, 2, 3, 4 or more);
  - the childcare-needs question (a guest is asked whose wedding it is);
  - an organisation field for planners;
  - a short note for guests, family, planners, venues and others;
  - the thank-you message.

  Booking terms aren't shown to guests or venues.
- **"Childcare needs":** a new section in both forms, covering which parts of the day and what would help. It says not to include children's names, or medical, support or safeguarding details.
- **Children:** the form asks only for rough numbers and age bands, never anything that identifies a child.
- **Under the button:** "Sending this doesn't confirm that childcare is available or reserve a date."
- **"Optional":** the form says once that only the name and email are needed, instead of eight "(optional)" tags.
- **Analytics:** gets the enquirer category only (`enquirer: guest`), never anything typed.
- **Every pathway:** `docs/evidence/enquiry-pathways.md` records what the form asks and says for all six answers, on the enquiry page (desktop) and in the invitation (phone), including the analytics event.

### Design review (Impeccable critique, isolated)
- **Revision 3 first pass:**
  - Serious: The Little Guests read as a web tab widget, and phones hid four tables.
  - Moderate: a flat frame; couple-only and RSVP wording; guest number bands up to "More than 30"; no message box in the envelope.
- **All fixed in revision 4:** as above, plus the frame moulding, a portrait sheet, a date line, and the key reading "Bringing little ones".
- **Kept deliberately:** the six enquirer options use the exact wording of the brief.
- **Detector findings fixed on the way:**
  - nested cards on the mounted sheet: its border line and the mat's recess moved to decorative layers, and it casts a drop shadow;
  - repeating stripes in the frame grain;
  - "(optional)" repeated eight times.

### Evidence after revisions 3 and 4
| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0 errors, 0 warnings. SEO 0 failures. Safety 17/17 |
| App tests | 35 pass, 21 skipped by design. New since revision 3: the table plan (board, keyboard, tap, no-JS), all six enquiry pathways, the "confirms nothing, identifies no child" check, and a guest replying through the envelope on a phone |
| Every enquiry pathway | 12/12: six answers on `/enquire` at 1440 and six inside the invitation at 390 (`docs/evidence/enquiry-pathways.md`) |
| Mobile form widths | 320, 360, 390, 430 and 768, on both forms: one shared width, nothing overflows |
| Impeccable gate | 25/25. One finding per page and viewport (`cream-palette`, pinned by the brief); `/privacy` checked separately, same result |
| Shared end-to-end | 30/40 against `main`: the same two "simulated enquiry" tests at five widths. 40/40 with the lead's fix on `lead/e2e-enquiry-opener` (dd7f64a in the public repo) |
| Ownership against `main` | Wedding files only |

Lighthouse on mobile, local build, lab data:

| Page | Simulated | DevTools-throttled |
|---|---|---|
| Home | 96, LCP 2.5 s | 97, LCP 2.2 s |
| Our childcare | 96, LCP 2.5 s | 97, LCP 2.1 s |
| Enquire | 86, LCP 3.8 s (the known simulation artefact) | 97, LCP 2.1 s |

Every page scores accessibility 100, best practices 100 and CLS 0. SEO 66 is the prototype's deliberate `noindex`.

New in `docs/screenshots/`:
- `table-plan-390.jpg`, `-768`, `-1440` and `-1920`;
- `state-table-plan-moment-*.jpg`;
- `enquire-<couple|guest|family|planner|venue|other>-<390|1440>.jpg`;
- the full-page clean views, refreshed.

The envelope recordings are refreshed, and the accessibility-tree snapshots now cover the table plan and the guest pathway.

## Update: stationery enhancements (30 November 2026)

Owner design notes. The envelope, the framed table plan, the typography and the palette are unchanged. Each new piece of stationery is used once, where it suits the content. All wording is proposed, awaiting Lesley's approval.

- **"A date to remember" (the enquiry success card):**
  - What it shows: after a successful simulated enquiry, a stationery card with the event date from the form (for example "Saturday 12 June 2027"), "Date to be decided" or the rough date given. It says "For your little guests" to couples, guests and family, and "For the little guests" to planners, venues and others.
  - What it says: "Enquiry received", a thank-you, and "Childcare arrangements are yet to be confirmed. This card isn't a booking and doesn't reserve the date." It's never called a save the date.
  - Download: "Download this card" draws it on the visitor's own device (canvas, the page's own fonts, no libraries or services) and saves a 1200×1600 PNG. The PNG also says it's a prototype and that nothing was sent.
- **Order of the Day (home, replacing the closing note):** a printed card with a satin ribbon.
  - Visitors tick the parts of the celebration they might want childcare for.
  - "Add to my enquiry" opens the invitation at the top of the page with those parts already ticked.
  - Without JavaScript it's a plain form to `/enquire?moments=…`, and the enquiry page also reads that link.
  - It says it's a guide to interest, not a package, and that nothing is booked.
- **Order of service booklet (Our childcare, "How it works"):** a cover and a page either side of a saddle-stitched fold; on phones the cover sits above the page. Home keeps its three steps as plain printed lines, so the booklet isn't repeated.
- **The Little Guest Experience as a menu (Our childcare hero):** an arched menu card with courses running from "To begin" to "To finish". No options or activities are approved yet, so:
  - each course is proposed wording or a flagged register item;
  - "the activities on offer" is marked missing;
  - the whole list is marked `data-verify`.
- **A welcome from Lesley (home team section):** one guestbook page with ruled lines and photo corners, replacing the separate portrait placeholder. Lesley's own words aren't in the register, so none were written for her: the entry is a flagged placeholder until she supplies them.

New register requests: `welcome_from_lesley` and `activities` (`FACTS-NEEDED.md`).

### Evidence after the stationery enhancements

| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0 errors, 0 warnings. SEO 0 failures. Safety 17/17 |
| App tests | 39 pass, 23 skipped by design. New: the Order of the Day (carries into the invitation; link and no-JS form for the enquiry page) and the success card (the date, "enquiry received", "yet to be confirmed", never reserved; downloads with no network requests; "to be decided" without a date) |
| Every enquiry pathway | 12/12 (`docs/evidence/enquiry-pathways.md`) |
| Mobile form widths | Unchanged, all pass at 320 to 768 |
| Impeccable gate | 25/25, with one finding per page and viewport (`cream-palette`, pinned by the brief) |
| Shared end-to-end | 30/40 against `main`, and 40/40 with the lead's fix (dd7f64a) |
| Ownership against `main` | Wedding files only |

New screenshots: `stationery-<menu|order-of-service|guestbook|order-of-the-day|a-date-to-remember>-<390|1440>.jpg`.

## Update: a more readable script (30 November 2026)

At Rhys's request, Pinyon Script is replaced with **Petit Formal Script**: free (SIL OFL), nearly upright, with a much larger x-height and more open letters. The comparison of seven free scripts is in `docs/typography/`.

- **Where the script is used:** only for short display words (names, short headings, signatures). The home headline, the enquiry page headline and the Polaroid captions are now in EB Garamond.
- **Sizes:** no script text is under 22px (the phone logo); everything else is 24px or more.
- **Contrast:** every script element is at least 4.5:1 on its background at 1440 and 390. The downloadable card's sign-off now uses the readable rose.
- **Checks:** all tests and gates are unchanged:
  - unit 31/31; `pnpm check` clean; app tests 39 pass;
  - Impeccable 25/25, with only `cream-palette`;
  - shared e2e (including axe contrast) 30/40 against `main`, and 40/40 with the lead's fix;
  - form widths pass; Wedding files only.

## Update: design check fixes and the Grow family (30 November 2026)

### Design check findings: what each was, and the fix
I measured each finding on the pages and in the interactive states the URL scan can't reach: the opened invitation, the success card and the guest note. For that I used static snapshots of those states plus a browser audit of the same rules. Nothing was hidden, and no rule or check was disabled.

| Finding | Cause | Fix |
|---|---|---|
| Text occluded (2) | The opened RSVP card rested over the lower half of the envelope, where "For the little guests / An invitation to talk about childcare" is printed. The layering is intentional; the overlap wasn't | The card now rests in front of the envelope's bottom edge, below the address, like a reply card propped against its envelope. The address stays readable, and the opening animation is unchanged |
| Repeating-gradient stripes (1) | An overridden repeating-gradient rule for the guestbook's ruled lines was still in the stylesheet | Removed. The lines are a small SVG tile |
| Hairline border with wide shadow (3, measured 4) | The opened invitation card, the "On the day" and "The plan" cards, and the place card each had an outer hairline plus a soft wide shadow | Each keeps its shadow and its inner printed line, and loses the outer hairline. The success card inside the form card now lifts with a drop shadow |
| Tight line height (2, plus script headings) | "Whoever you are" labels, the guestbook title, the couple's names and "Order of Service" wrap with line height below 1.3 | Raised to 1.3 or more (1.25 for the script headings) |
| Cramped padding (2) | The review flags had 3px of vertical padding inside their dashed border, and the success card's date line sat tight to its rule | Flags 8px by 11px; the date line has more room |
| Line length (1, measured more at tablet widths) | Single-column paragraphs ran to 82 to 103 characters at 768 to 1920 (FAQ answers, steps, notes, form hints, privacy) | A 29em measure (about 75 characters in EB Garamond). Re-measured at 390 to 1920: none over 80 |

**Also fixed (found while testing):** the shared reduced-motion test failed intermittently when the whole suite ran at once. The site shortened motion to 1ms rather than removing it, so a style change on load could be caught mid-transition. Reduced motion now means no animations or transitions at all. Result: 50 repeats pass, and three full runs with the lead's fix pass 40/40.

**Still outstanding, by design:**
- `cream-palette`: the brief pins the ivory.
- Large display headings at a line height of 1.08 to 1.12: normal for display type, and readable.

### Part of the Grow family
- **Home:** a new section after the team. It's a small printed family tree with botanical branches: Grow Childcare at the top, then Clarkston After School Service and Wedding Crèche Scotland ("You are here").
- **Footer:** "The Grow family", with both links, on every page.
- **Our childcare:** one line in "Where we work".
- **The relationship is marked proposed everywhere:**
  - the visible words "proposed relationship, still to be confirmed", which stay in clean view;
  - `grow.role_as_parent_brand` through `<Fact>` (proposed);
  - `data-verify`.
- **Links:**
  - Previews go to the approved protected preview addresses (https://gcw-grow-preview.vercel.app and https://gcw-cass-preview.vercel.app).
  - A production build uses the domains in `@grow/config`, and is blocked until they're verified (`src/lib/family.ts`).
  - Shared request filed to move this into `@grow/config`.
  - Clicks are tracked as `sister_link_clicked`.

### Interacted states, checked as the owner's overlay sees them (lead request, 30 Nov)
The detector was run without project config at 1440 and 390 on static snapshots of 12 hydrated, interacted states:
- the envelope opened;
- the success card, on the home page and on the enquiry page;
- the guest note, the validation errors and a failed send;
- the whole home page scrolled through, with the evening moment chosen, the Order of the Day ticked and every FAQ open;
- Our childcare with every FAQ open;
- the Notes view of all three pages.

| Finding | Verdict |
|---|---|
| Text occlusion, envelope address under the opened card | **Fixed** in the layout: the card rests below the address |
| Notes view: a "To confirm" badge floating over the next item (reported as grey on colour) | **Fixed**: badges sit in the flow under their item |
| Notes view: content flush against the dashed review outline (cramped padding) | **Fixed**: marked blocks get 10 to 12px of inner space |
| Side-tab accent border | Not present: the only side bar (the guest note) is on a square box |
| `cream-palette` | **Intentional**: the brief pins the ivory |

Result: no findings other than `cream-palette` on any page or any of the 12 states, at either width.
- **The sealed card** truly doesn't render while closed (`visibility: hidden`, `inert`).
- **The Polaroids** overlap their neighbours only by their tilt, never over text (checked in the scrolled-through state).

### Evidence
| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0 errors, 0 warnings. SEO 0 failures. Safety 17/17 |
| App tests | 40 pass, 24 skipped by design (new: Grow family links and proposed marking) |
| Impeccable gate | 25/25, with only `cream-palette`. The detector without project config, on the pages and on the open, success and guest states: `cream-palette` only |
| Shared end-to-end | 30/40 against `main` (the same known enquiry tests), 40/40 with the lead's fix |
| Form widths, enquiry pathways | Pass; 12/12 |
| Ownership | Wedding files only |

New screenshots: `family-<390|1440>.jpg` and `invitation-open-propped-<390|1440>.jpg`, plus the refreshed full set.

## Update: client feedback revision (30 November 2026)

The client broadly agrees with the creative direction. The envelope, the table plan, the stationery and the readable type are unchanged. All wording is proposed, awaiting Lesley's approval. Enquiries remain simulated.

### Positioning and services
- **Tailored childcare** for each wedding and event is now said plainly on the home page and Our childcare. Nothing suggests one arrangement suits every event.
- **"A wedding crèche or a babysitter: which do you need?"** replaces the nanny comparison, keeping "wedding nanny" in the copy for search.
  - **The crèche:** the client's figures are shown, but flagged unverified: up to 32 children, aged 3 months to 12 years, Care Inspectorate registration CS2026000473. A `data-verify` marker says to check them against the official register before publication.
  - **Babysitting:** a separate service, stated not to be covered by the crèche's registration. How it's regulated is marked missing.
  - **Staffing:** depends on the children's ages and individual needs. There's no ratio table, and no insurance or qualification claims.
  - **How the facts are flagged:** they aren't in the shared register yet, so `src/lib/pendingFacts.ts` renders them exactly like `<Fact>`, with the same flag, and a production build refuses them. They're requested in `FACTS-NEEDED.md`.

### Menu, options and collections
- **The menu (Our childcare hero):** "To start" is The Little Guest Experience. "Add to your menu" has six options:
  - additional childcare practitioners;
  - extended hours;
  - teepee hire;
  - party bags;
  - toys, games and play equipment;
  - something for your event.
- **"Ways to put it together":** three collections named for how much of the day is covered (The Ceremony, The Celebration, The Last Dance), not Bronze, Silver and Gold. Each says it can be changed.
- **Prices:** editable fields are ready in `src/data/menu.ts`, all `null` with `PRICES_PUBLISHED = false`. Every item shows "Priced for your event". The client's indicative charges are **not** in the repo, which is public.

### Availability calendar
- **In the form:** "Check availability on the calendar" opens a printed month card.
  - States: available for enquiry, availability unconfirmed (a dotted ring) and unavailable (a soft strike, and it can't be chosen).
  - Past days are disabled, and the keyboard works (arrows, Page Up and Page Down, Home and End, Enter).
- **Choosing a date** fills the form's date field. A line underneath says "This doesn't reserve the date". It also works the other way: a typed date is described the same way.
- **Data:** clearly fictional sample data ("Demonstration dates only: not real availability or bookings"). `src/data/availability.json` holds only a date and a state.
- **`docs/availability.md`** covers:
  - how dates are updated with no new services;
  - how Lesley's existing Google or Outlook calendar could later supply busy dates as free/busy only, without exposing event details;
  - what needs approval before anything is connected.

  Nothing is connected or installed.

### Enquiry routing
- **Booking enquiries go to the director.** That's any enquiry about a particular wedding or event: couples, guests, family, planners, and venues with a date.
- **General questions go to the general office.**
- **Configurable:** `src/data/recipients.ts` decides the route, and the form sends it, even without JavaScript.
- **Recipient addresses** belong in the shared routing table, once supplied and the email service is verified. None are in the repo. Until the lead adds the director's route, the app adds it with no inbox (shared request filed).
- **Payment:** no online payment. The FAQ says an invoice follows once the plan is agreed (`data-verify`).

### Order of the Day, envelope, acknowledgement and the Grow family
All kept as built: the Order of the Day ticks carry into the form, the envelope opens into it, the "A date to remember" card acknowledges the enquiry, and "Part of the Grow family" links to Grow and CASS.

### Evidence
| Check | Result |
|---|---|
| Unit tests | 31/31 |
| `pnpm check` | Copy 0 errors, 0 warnings. SEO 0 failures. Safety 17/17 |
| App tests | 46 pass, 26 skipped by design. New: calendar (browse, choose, unavailable can't be chosen, fills the date, doesn't reserve), calendar keyboard, routing (director and office), services (flags, babysitting separate, no prices) |
| Impeccable gate | 25/25, with only `cream-palette`. The detector without config on the interacted states, including the calendar: `cream-palette` only |
| Shared end-to-end | 30/40 against `main` (the known enquiry tests), 40/40 with the lead's fix |
| Form widths, pathways | Pass; 12/12 |
| Ownership | Wedding files only |

New screenshots: `revision-<calendar-chosen|creche-or-babysitting|service-menu|collections>-<390|1440>.jpg`, plus the refreshed full set.

## Client-review readiness (30 November 2026)

The lead's checklist, item by item:

| # | Item | Status |
|---|---|---|
| 1 | Latest client brief in full | Done: positioning, crèche and babysitting, menu with options and collections, availability calendar, Order of the Day, envelope and acknowledgement, routing, Grow family. **Blocked on the client** (see `docs/CLIENT-QUESTIONS.md`): verification of the registration, capacity and ages; approved prices; recipient addresses; a real calendar source |
| 2 | Grow and CASS links | Footer on every page, the home section and Our childcare all go to https://gcw-grow-preview.vercel.app and https://gcw-cass-preview.vercel.app. A production build needs verified domains |
| 3 | Desktop and mobile layouts reviewed | Every page at 1440 and 390: `evidence/*-desktop-1440.jpg`, `evidence/*-mobile-390.jpg` |
| 4 | Impeccable, including hydrated and interacted states | Gate 25/25. The detector without config on 13 interacted states at both widths, and every finding investigated (sections above). Only `cream-palette` remains, intentional: the brief pins the ivory |
| 5 | Bespoke interactions with reduced motion | `tests/readiness.mjs`, results in `evidence/readiness-checks.txt`: no animations running; table plan; Order of the Day into the envelope; envelope open and Escape; keepsake card and download; booklet and menu; Grow links; calendar; simulated sending. All pass |
| 6 | Unconfirmed information visibly marked | Status flags via `<Fact>` and `PendingFact`, `data-verify` markers in the Notes view, and visible "proposed" or "to be confirmed" wording that stays in the clean view |
| 7 | Email simulated only | `simulateEnquiry`, with no network requests (checked). No recipient addresses in the repo |
| 8 | Availability is demonstration data | `src/data/availability.json` is labelled DEMONSTRATION DATA, and the calendar says "Demonstration dates only: not real availability or bookings". No client calendar and no integration |
| 9 | No children in photography | The site has no photographs at all (0 image files, 0 `<img>`). Polaroids and portraits are text placeholders |
| 10 | No confidential information | No prices, budgets, VAT, contract or deposit details, personal emails, private notes or keys in `apps/wedding-creche` (scanned) |
| 11 | No internal provenance visible to the client (lead request) | Every review note (`data-verify`, shown in the Notes view) and every pending-fact tooltip is rewritten as a request to Lesley ("Please confirm…"), and the Notes view shows the note as written. There are no file names, register keys or internal terms. New app test: every page, plus the Notes view and the guest note, is scanned for owner, brief, builder, source pack, lead, Rhys, file names and conflict IDs, in visible text, comments, title, aria-label, alt, placeholder, content and data-verify. **Passes.** Tooltips from the shared `<Fact>` still show register sources until the lead's lead/fact-client-labels (2e28d1a) is merged. With that fix applied temporarily (not committed), the strict check passes and every tooltip is client-safe |

## Not done, and why

- **Overlay review in the Impeccable Chrome extension:** the standards make this a person's job in a real browser at 390 and 1440. It needs a protected preview, which doesn't exist yet.
- **Real performance on a production host:** nothing is deployed. The lab numbers are above.
- **A screen reader pass:** VoiceOver on iOS and macOS, and NVDA on Windows, on the seating board and the RSVP form. This needs a person. The accessibility-tree snapshots in `evidence/aria/` show what those tools will be given.
- **A real device check:** emulated phones only so far (320 to 430, plus iPhone 13 touch emulation). Above all, confirm on a real iPhone that the date field now matches the other fields' width, and that the envelope opens smoothly in Safari.
- **Creative master (05):** couldn't be exported, according to the owner. The visual direction follows the brief.
- **Conflicts X1, X2 and X6:** owner decisions, all documented in `docs/SEO.md`.
- **Grow wedding-overlap keyword split:** not agreed. It's the lead's decision through `docs/discovery/grow/wedding-overlap.md`.

## Three versions for review (branch wedding/options, 30 Nov 2026)
See `docs/VERSIONS.md`. Plain, Designed and Mix are served on one site under `/plain`, `/designed` and `/mix`, with a preview-only switcher.
- **Designed is unchanged.** Its built pages were compared with the `wedding/pr` build. The only differences are the `/designed` addresses and the version bar.
- **Build:** 15 pages.
- **Unit tests:** 31/31.
- **Checks:** copy lint 0 errors and 0 warnings; SEO 0 failures; safety 17/17.
- **App tests:** 94 passed. That includes `versions.spec.mjs` (the choice page, the switcher, Plain and Mix, and the same facts in every version) and the strict scan for internal wording over every version.
- **Shared e2e:** 40/40 with the Lead's spec (dd7f64a), including axe, one h1 and no overflow on every page of all three versions. Main's older spec has 10 known failures, because it can't open a form behind a button.
- **Impeccable gate:** 60/60. The only remaining finding is `cream-palette` on the Designed and Mix pages: the brand palette both are asked to keep. Plain has no findings.
- **Interacted states** (calendar open, errors shown, success card) on Plain and Mix at 390 and 1440: no findings on Plain, and `cream-palette` only on Mix.
- **Findings fixed while building:**
  - single-word last lines (balanced wrapping);
  - long lines (a measure in `ch`, narrower for EB Garamond);
  - the enquiry page's two columns of very different lengths (now one column);
  - a small label above the Mix menu heading (removed);
  - choice buttons whose spoken name didn't match their text (fixed);
  - a line that wouldn't wrap on phones (fixed).
- **Screenshots:** first screen of each page at 1440 and 390 in `docs/evidence/versions/`.

## Lesley's email of 30 Nov 2026: checklist (all three versions)
Tests: `tests/lesley.spec.mjs`, plus the existing app, versions and shared suites.

| # | Point | Status |
|---|---|---|
| 1 | Availability calendar driven by a data file, with a guide | Done and tested. See `src/data/availability.json` and `docs/availability.md`. Picking a date fills the form and nothing is reserved |
| 1 | No online payment anywhere; bookings invoiced through Xero | Done and tested. No payment fields or services. The menu, FAQ and At a glance say so |
| 2 | CS2026000473; up to 32 children aged 3 months to 12 years, in a crèche setting | Done and tested. Shown unverified, with "To be verified against the Care Inspectorate register before publishing" |
| 3 | Babysitting is a separate, non-registered service, by the same staff | Done and tested. It's labelled "Not registered" and "the same team as the crèche" (unverified) |
| 4 | Tailored to each wedding, event and family; staffing follows national standards; no ratio detail | Done and tested. The h1 on every version says it. No ratios appear anywhere (tested) |
| 5 | Bronze, silver and gold style menu with extras; editable placeholder prices | Done and tested. Bronze, Silver and Gold collections; "Price to follow" placeholders; real prices only via private build settings (`docs/MENU-AND-PRICES.md`) |
| 6 | Patterns from the reference sites | Partly. The sites are blocked from this environment and search found little. The patterns already in place are tiers, extras, crèche vs babysitting, how it works and FAQs. Nothing was copied |
| 7 | Insurance wording neutral, with no named insurer | Done and tested. "Specialist insurance is arranged for each booking" (unverified) is the only insurance wording |
| 8 | Bookings to Lesley, general enquiries to hello@growchildcare.co.uk; simulated | Done and tested. Delivery is ready to switch on (`docs/ENQUIRY-DELIVERY.md`) and nothing is sent |
| 9 | No Google reviews or business profile | Done and tested. No widgets, ratings, maps or profile links |
| 10 | All of it on /plain, /designed and /mix | Done and tested |

**Gates on the final build:**
- unit tests: 31/31;
- copy lint: 0 errors, 0 warnings;
- SEO: 0 failures;
- safety: 17/17;
- app tests: 148 passed;
- shared e2e with the Lead's spec: 40/40 (main's older spec: 30/40, the known opener failures);
- Impeccable: 60/60 (cream-palette only, on Designed and Mix).
