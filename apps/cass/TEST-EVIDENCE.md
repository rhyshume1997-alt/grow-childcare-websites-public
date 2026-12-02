# CASS test evidence

**2 Dec 2026 update (Lesley's reply).** Lanyards, managers, the staff names setting and Famly were removed, so the lanyard specs (`lanyard.spec.mjs`, `lanyard-touch.spec.mjs`, `badge-shades.spec.mjs`) and the staff unit tests were deleted, and the sections below about them are history only. New: six unit tests in `test/cass.test.mjs` (no Famly anywhere; one Meet your team section with one photograph slot; a Call button per service with its own number and no other number, general mailbox or staff name; one Grow link per page and no recruitment route; anonymous parent comments or a marked gap; concise policies) and `e2e/team-contact.spec.mjs` (the same, in Plain, Designed and Mix at every project width). The full results for this round are in `evidence/results/` (see the run summary in the commit message).

Consistency round (1 Dec 2026): one shared system for buttons, boxes, markers (with a Clean view), timeline headings, tap targets and press feedback, tested by `e2e/system.spec.mjs` (70 tests at 390 and 1440 wide). Before and after screenshots of every page of all three versions at 390 and 1440 are in `evidence/screenshots/before/` and `evidence/screenshots/after/`. Design audit: 0 findings across 76 checks. Impeccable: 90 of 90. One layout shift found and fixed on the way (the Markers switch used to make the preview bar taller when the script ran at 360px). One old intermittent failure in the lanyard Turn back mouse test (it also failed 6 of 45 runs on the commit before this round) was a test pressing a moving button: the test now waits for the button to settle, and passes 120 of 120 repeats. No app code changed for it.

Last run 2026-11-30 on `cass/options`. This branch serves three versions of the site on one link (plain, designed, mix: see `OPTIONS.md`). Every number below is for the whole build, with all three versions. Before that it is the client feedback revision (handbook information, school collection, Care Inspectorate section, editable pricing and manager profiles), on top of the final refinement (Services we cover accordion, journey, offers, Life at CASS placeholders, parent FAQ, Grow family, design check fixes), the badge refinement, Revision 4, the mobile lanyard fix (a native scroll-snap carousel in place of the custom touch physics), on top of the creative revision (Fraunces type, a compact pinned finder, the offer timetable, ID card badges) and the earlier revision (palette, mobile tests). Raw output is in `evidence/results/`. Re-run everything with the commands below. Screenshots are real renders from Chromium (see `evidence/README.md`).

## Results

| Gate | Command | Result |
|---|---|---|
| Lead unit tests | `pnpm test:unit` | 31 of 31 pass |
| CASS unit tests | `node --test apps/cass/test/*.test.mjs` | 35 of 35 pass. Three new ones cover the shared system sheet (linked last, only the two button kinds, one place for buttons, boxes and markers) and the one shared press and vibration rule. They now also cover the enquiry routing config (general mailbox, no recruitment route, simulated only, no secrets, no staff names, and each mistake caught), the pricing checks (approval gate, status rules, the private build setting), customers-only wording, the company note, and no Google Business Profile or review feature. They now also cover the three versions (pages exist once per version, every link stays inside its version, the version bar is on every version page and the choose page has none, the switcher is preview only and included from two layouts). They cover the facts data, the client supplied hours, capacities and per service options, the Care Inspectorate, manager, pricing and photograph data files, held back items, no hard coded emails, no demonstration staff, no lanyard code, the five URLs, and **a production build that stops** while rendered facts are unverified |
| Facts register | `pnpm check:facts` | Valid. The register now holds 140 facts for all three sites, 0 verified, so a production build fails by design |
| Copy lint | `pnpm check:copy` | 0 errors, 6 warnings (long sentences in cells, template strings and the data files' guidance text) |
| SEO | `pnpm check:seo cass` | 0 failures: 5 indexable pages, unique titles and descriptions, one h1, canonicals, sitemap equals indexable pages, noindex everywhere |
| Shared end to end | `pnpm test:e2e` | **120 of 120 pass** across all three apps, of which 40 are CASS (8 tests at each of 360, 390, 768, 1440 and 1920): axe with 0 serious or critical violations on every page, one h1, no horizontal overflow, skip link, reduced motion, JavaScript off, noindex, simulated enquiry with no network request, before-hydration fallback |
| CASS end to end | `pnpm exec playwright test -c apps/cass/e2e/playwright.config.mjs` | **1258 pass, 0 fail, 0 flaky** (897 skipped by design: each spec runs only in the projects it applies to). The designed version keeps all its earlier tests (re-pointed to `/designed`). The marks, requests, 44px targets, 12px text and no-overflow checks now run on every page of all three versions at every width. JSON: `evidence/results/e2e-cass.json` |
| Impeccable detector | `GROW_APP=cass pnpm gate:impeccable` (through `tools/impeccable-guard/run.sh`) | **90 of 90 page and viewport checks pass** (16 pages at 5 widths, plus the 404 and fallback pages), 0 errors, no ignore or suppression. The first run found 4 pages over the limit of 7 findings (plain at 360, 1440 and 1920, mix at 390) from `unbalanced-heading`, `straggler`, `line-length` and `flat-type-hierarchy`. They were fixed in the stylesheet, not suppressed (DESIGN-NOTES.md). After the fixes the only finding left on any page is `cream-palette` (warning, 60 of the 90 checks, at most 1 per page): the page ground is the owner's linen. Plain is white and has none. Results: `evidence/results/impeccable-gate.json` |
| Impeccable safety | `pnpm check:impeccable-safety` and the live-apply control | 17 of 17, and the control behaves as the lead documented. Live mode was never run |
| Ownership | `pnpm check:ownership origin/main` | Passes: only `apps/cass/**` changed. `pnpm-lock.yaml` untouched (the fonts were copied into `public/fonts/`, not added as dependencies) |

## The client email (30 Nov 2026): what the new tests prove (`e2e/lesley.spec.mjs`, on all three versions)

- **Enquiry routes:** a general enquiry and each service route are accepted, show a simulated success that names where it would go, and send nothing (no post, no request leaves the page, no personal details in analytics). The select is General enquiry, the six services and holiday club, a link preselects each, and a removed recruitment or training link falls back to the general enquiry.
- **Validation and errors:** an empty form, a bad email address and an over-long message are explained and linked to their fields. If the handler fails unexpectedly the visitor is told nothing was sent and shown the other routes (an alert), and the form works again afterwards. A bot that fills the hidden field sees a calm message and nothing is routed.
- **Customers only:** no recruitment, hiring, careers, HR or training wording or links on any page of any version.
- **Company note** on every page: Grow Childcare, formerly Clarkston After School Service Ltd, trading since 2014.
- **Also:** breakfast club from 7:30am, school drop off and collection prominent, Famly a direct link on every page, the January price increase column with every amount a gap, at least six photograph placeholders and no children in any brief, no Google Business Profile or reviews or map embeds, Care Inspectorate gaps with no link until verified, six services with schools, hours, base, manager and contact.

## Three versions: what the new tests prove

- **Choose page and switcher** (`e2e/versions.spec.mjs`): the site address is a choose-a-version page with no version bar. Each version page has the bar with Plain, Designed and Mix, marks the current one, and switching keeps you on the same page (`/plain/prices` to `/designed/prices`). The bar is the first stop after the skip link and every target is 44px.
- **Plain and mix**: the phone and email table has six rows with a tel and mailto link each, the four opening times are in the first box, and the Send an enquiry button and Famly link are there. All six services and holiday club are laid out in full (no accordion, no search), each with phone, email, an enquiry button that stays in its version, and the Famly link (new tab, noopener). The ten schools sit with the right services, Carlibar says breakfast club is not available and shows no breakfast time, Eaglesham has both and the Jackton note, and the six capacities are right. The school day, school collection, offers, story, photograph placeholders, eight parent questions, Care Inspectorate gaps, Grow family links, recruitment link and footer are all there. Every jump link goes somewhere.
- **Nothing moves** in plain and mix outside the lanyard: no element has a transition or animation, nothing runs, scrolling is not smooth.
- **Form**: the simulated enquiry works in both, a link preselects the service, nothing is posted and no request leaves the server. Without JavaScript the whole page is there.
- **Plain** has no lanyards and is white with Georgia at 19px or more. **Mix** keeps the six lanyards (keyboard turn over, back and Escape, reduced motion) in the linen and Source Serif 4 look.
- **Same facts everywhere**: each service has the same phone, email and hours in all three versions.
- **Shared tests**: the shared end to end suite (axe, one h1, skip link, reduced motion, noindex, simulated enquiry) passes for the choose page and every page of every version.

## Client feedback revision: what the new tests prove

- **Handbook information is exact and marked:** the four opening times, the six registered capacities, Carlibar after school care only, Eaglesham with both options and the Jackton transport note, walking buses at Riverside, Giffnock and Netherlee only. All are `unverified`, never `verified`, and a built page for Carlibar says breakfast club is not available there and shows no breakfast time.
- **School collection:** the section lists all six services, and exactly Riverside, Netherlee and Giffnock mention a walking bus.
- **Our story:** the history sentence and four headings are present. The page has no star, testimonial, Google review, Trustpilot or "out of 5" text and no iframe or rating element (also checked in every built page by a unit test).
- **Care Inspectorate:** six rows, each with a "to be verified" mark and **no link**, because no verified report address exists. A unit test checks that any link must be on a Care Inspectorate domain with a checker and a date, and the component throws at build time otherwise.
- **Pricing:** the table has current and revised (from January 2027) columns and 10 amount cells, all marked as missing, with no pound sign anywhere. Unit tests check that none of the amounts is committed.
- **Managers:** six profiles, role shown, nothing shown without an approver (unit test and build check).
- **Enquiries:** three signposted routes (general, a service, working with us) and the Famly link are present.
- **Client safe hover text:** a unit test scans every built page. Every title is one of six fixed client wordings (for example "Taken from your current website. Please confirm it is still correct."), and no title, label, data attribute or HTML comment contains a file name, "owner", "brief", "builder", "source pack", a conflict number or "live site".
- **Design audit (`evidence/design-audit.mjs`, hydrated pages, five pages at 1440 and 390, in three states: as loaded with accordions closed, accordions open, and a badge turned over):** 0 occluded text hits, 0 cramped padding, 0 side-tab accent borders, 0 hairline borders with a wide shadow, in all 22 checks. This is not the Impeccable extension itself, which cannot be run here. The first run of this audit in the closed state found 715 hits, all closed accordion content, which led to the fix described in DESIGN-NOTES.md. Results: `evidence/results/design-audit.json`.

## What the CASS end to end tests prove

- **Directory:** all seven items start closed and every detail is in the HTML with JavaScript off. Tap toggles. Enter and Space toggle. Arrow keys are not hijacked. Tab order follows the open state, and focus is drawn with a 3px outline. Deep links (`#giffnock`, `#holiday-club`, a later hash change) open the right row, scroll it into view and focus it. **Deep links also open the row with JavaScript off** (the browser reveals the closed panel). Reduced motion: opening is instant and nothing animates. Normal motion: the panel reaches full height. The accessible names are recorded in `evidence/results/directory-aria-snapshot-390.txt`.
- **Services we cover (replaced the typed finder):** there is no search box anywhere, with or without JavaScript. All seven rows start closed, open by tap or keyboard, and the ten schools map to the services the live site names.
- **Enquiry:** `?service=` preselects, unknown values fall back. Five routes (Riverside, St Clare's and Calderwood Lodge, holiday club, working with us, general) show the right simulated destination, make no external request and no non-GET request, and put no name or email in analytics. A hidden-field bot sees a calm message and is not counted. Errors are shown, linked and focused. The form has exactly five fields (no medical, support, safeguarding, child or CV field). The Famly address is exact and opens safely.
- **Drafts marked:** on every page, every unconfirmed, conflicting or missing fact is visibly marked, and no conflicting value (no time, no price) appears.
- **Managers and noticeboard:** six placeholder badges with no image, no ID number and a contact route outside any animation. The noticeboard renders nothing.
- **Layout:** no external request, no console error or warning, fonts self-hosted, every standalone link, button, field and summary at least 44px tall, no text below 12px.
- **Performance (lab):** see below.

## Mobile: what the tests prove

`e2e/mobile.spec.mjs`, in its own phone sized projects, with touch and a mobile user agent (`hasTouch`, `isMobile`). Widths: 320, 360, 375, 390, 412, 414, 430, 600 and 768, and three landscape phone sizes.

- **Service directory.** At every width every service opens, nothing scrolls sideways, text is 12px or more, and every link, button and summary is 44px tall. A deep link opens and shows the whole panel on a 320px phone. Long email addresses wrap (a 320px overflow was found and fixed).
- **School finder.** At 320, 390 and 430 it is one column with no leader dots. Typing filters, and a tap opens the service.
- **Enquiry form, native controls.** At nine widths every control fits, input text is 16px or more (so iOS does not zoom the page), targets are 44px, and the native `<select>` shows its longest option. Every service can be chosen by touch and by keyboard and the route follows. Field types give an email keyboard and autofill, with no spellcheck traps and no file field. Enter sends the form, and a mistake is shown and focused. `?service=` preselects on a phone. The home page's form works the same way.
- **Text at 200%.** At 320 and 390 wide, with text enlarged to 200%, every page reflows with no sideways scroll.
- **Landscape phones** (844x390, 667x375, 932x430): no overflow on any page, and the menu and finder work.
- **Lanyard, by touch**: see "The lanyard on a phone (Revision 4)" below. The tests are in `lanyard-touch.spec.mjs` and `lanyard.spec.mjs`.
- **Every page at every width** (`e2e/widths.spec.mjs`): `/`, `/our-services`, `/holiday-club`, `/prices`, `/contact-us`, `/enquiry-simulated` and the 404 page, at 320, 360, 390, 430, 768, 1440 and 1920 (49 tests), with every expander opened. No horizontal scroll, nothing sticking out of the screen, every input, select, textarea, button and summary inside the screen, one h1. Touch is emulated below 800px.

## The lanyard on a phone (Revision 4): what was tested, and how

**Emulated, not a handset.** Everything below ran in desktop Chromium with mobile emulation and real Chrome DevTools Protocol touch events (`Input.dispatchTouchEvent`), which go through the browser's own input pipeline, scroll handling and `touch-action` rules. **iOS Safari and Android Chrome on a real device were not available to the builder, so none of this shows how a real thumb, momentum scrolling or a real browser's touch heuristics feel.** Browsers other than Chromium were not run. A person needs to try it on real phones.

`e2e/lanyard-touch.spec.mjs`, at 320, 360, 390 and 430 px (10 tests at each, 40 in all):
- **Repeated horizontal swipes both ways.** Five swipes left, one more at the end, then five back. Each moves exactly one badge, lands exactly on a badge (within 1.5 px), keeps `data-active` in step, and never flips anything.
- **Vertical scrolling stays natural.** A gesture that starts on a badge, on the strap or on empty rail, going up and then down, scrolls the page by more than 100 px each way. The lanyard does not move sideways and nothing flips.
- **Drift.** A mostly vertical gesture with sideways drift scrolls the page and the lanyard stays on its badge. A mostly horizontal swipe with 18 px of vertical drift still swipes.
- **No accidental flips.** A swipe that starts on the middle badge does not flip it. A tap flips the middle badge and a second tap turns it back. A tap on a neighbour brings it to the middle and does not turn it. A turned badge turns back when the rail moves on.
- **Interrupted gestures.** The touch is cancelled after 40, 90 and 150 px. Each time the rail settles exactly on a badge, at most the badge the content had actually reached, nothing flips, and the next swipe works.
- **Rapid consecutive swipes.** Fourteen swipes with 20 to 90 ms between them, in both directions, end exactly on a badge with the page agreeing which one, and nothing flipped.
- **Never trapped.** At the last badge a vertical gesture still scrolls the page, and a push past the end does not slide the page sideways.
- **No pull on touch.** Dragging down on a badge never stretches its cord (the cord's scale stayed under 1.05).
- **Reduced motion.** Swiping works, no animation runs at any moment (`document.getAnimations()` stayed empty), the flip is instant and its transition is 0 s.
- **No per-frame script.** Four swipes request at most 12 animation frames in all. The old carousel requested one every frame, hundreds.

Native scroll-snap behaviour to know: a drag longer than about one badge width carries on to the next badge. A swipe of up to about a badge width moves one. At the first and last badge there is no wrap-round, so only one neighbour shows.

### Performance, old against new (lab, emulated)

`evidence/lanyard-touch-probe.mjs`: 12 swipes (6 each way) with real DevTools touch events, CPU slowed 4x, **no in-page frame sampler** (that would itself force a main-thread frame every frame). Old is the first revision's custom-physics carousel (commit `80f3a4b`). New is the native scroll-snap carousel. Every run is in `evidence/results/lanyard-performance-old-vs-new.json`.

| Median of 3 runs, old to new | 360 px | 390 px | 430 px |
|---|---|---|---|
| Main-thread busy time, ms | 13839 to 4856 (-65%) | 14205 to 4713 (-67%) | 12944 to 4146 (-68%) |
| Main-thread frame time, ms | 11431 to 4165 (-64%) | 11896 to 4033 (-66%) | 10678 to 3585 (-66%) |
| Script, ms | 1462 to 344 (-76%) | 1518 to 328 (-78%) | 1401 to 315 (-78%) |
| Style recalculation, ms | 2299 to 840 (-63%) | 2465 to 802 (-67%) | 2244 to 711 (-68%) |
| Layout, ms | 330 to 41 (-88%) | 350 to 45 (-87%) | 344 to 36 (-90%) |
| Main-thread frames | 873 to 603 (-31%) | 882 to 604 (-32%) | 881 to 640 (-27%) |
| Longest main-thread frame, ms | 53 to 42 (-21%) | 62 to 51 (-18%) | 50 to 38 (-24%) |

Average main-thread frame at the 4x slowdown: old 13.1, 13.5 and 12.1 ms, new 6.9, 6.7 and 5.6 ms, against a 16.7 ms budget.

**What this does and does not show.** It shows the main thread is doing about a third of the work, mostly because nothing runs per frame any more. It is not a frames per second figure, and **this is not evidence of 60 fps on a phone**. The scrolling itself now runs on the compositor, but GPU time, a real CPU, a real display and real touch were not measured. The longest single main-thread frame is still 38 to 51 ms at the 4x slowdown. What causes those few long frames was not investigated. Run to run variation is about 1 s of main-thread time. The root causes, with their numbers, are in `evidence/results/lanyard-root-cause.json`.

**Recording.** `evidence/recordings/mobile-lanyard.mp4` (and `.webm`) is a 390 px phone, 37 seconds, with a circle on every touch: swipes left and right, a flip and flip back, a swipe that starts on a badge (no flip), a neighbour tap, vertical scrolling that starts on a badge (up and back down), an interrupted swipe, and rapid swipes. Emulated touch, as above.

## The staff badge refinement: what the tests prove

In `e2e/lanyard.spec.mjs` (desktop mouse and phone touch) and `e2e/lanyard-touch.spec.mjs` (320, 360, 390 and 430 px, emulated touch as described above):
- **The front is simple.** The business name in the header, a photograph window marked "Sample", the name, and a visible pill. No role, service or contact link is drawn on it. The pill reads "Click for details" where a pointer is used and "Tap for details" on a touch screen (checked in both a mouse context and a touch context).
- **The badges can still be told apart.** The role and service are in each badge's accessible name (a visually hidden line), so the name of badge 1 is "Name to be supplied Service manager, Riverside Click for details Photo to be approved", and the six differ.
- **The back reads like a staff pass.** Band with "Staff" and "Sample", a role bar ("Service manager"), the name, the service, the introduction placeholder, three contact links and a Turn back control. Every element fits inside the card at every tested width (no overflow, nothing cut off). No ID number, barcode, date or credential wording.
- **Links do not flip it.** With the badge turned over, a click or tap on the card body, and clicks and taps on the Email, Call and Enquire links, leave it turned over (the link navigation was cancelled in the test so the badge could be inspected). Only **Turn back** (mouse, touch or keyboard), Escape, Enter or Space on the badge, or moving the rail on turn it back.
- **Keyboard.** After Enter the Tab order is Enquire, Email, Call, then Turn back. Enter on Turn back turns the badge back and returns focus to the badge.
- **Swiping and scrolling are unchanged.** All 40 touch tests above still pass with the new faces: swipes both ways, vertical scrolling that starts on a badge, interrupted gestures, rapid swipes, reduced motion.
- **Text size.** Every piece of text on both faces (name, service, hint, role bar, band text, introduction, links, Sample, header) is at least 12px.

Swipe cost after the redesign (same probe, 390 px, 3 runs): median main-thread frame time 4.8 s, against 4.0 s before the redesign and 11.9 s for the old custom-physics carousel. About 20 percent more than before the redesign (consistent across the three runs, the run to run noise is about 1 s), still about 59 percent below the old carousel. Emulated, lab, not a 60 fps claim.

## The lanyard: what the tests prove

All with real input, in `e2e/lanyard.spec.mjs`, at 360, 390, 768, 1440 and 1920 wide. The rail is a rail from 1145px up and a carousel below.

- **It is what it should be.** Six badges. A rail on wide screens and a carousel with six dots on narrow ones. No QR code, no barcode, no ID number, no image, no canvas, no 21st.dev media, none of the eight demonstration names. The caption has no em dash and says "tap".
- **Nothing moves by itself.** Six seconds after it settles no badge has flipped, and the page requested no animation frames while idle (the animation loop stops when the springs settle).
- **Mouse.** A badge follows a drag along the rail and returns to its place. The cord stretches when pulled and settles back. A click turns a badge over, a second click turns it back.
- **Touch** (synthetic touch events through the browser's own input pipeline, not a finger). A sideways swipe moves the carousel on by exactly one badge. **A swipe that starts on a badge scrolls the page up and down** (a vertical pan is never taken from the browser). Tapping the centred badge turns it over and back.
- **Keyboard.** One badge is in the tab order. Arrow keys, Home and End move focus. Enter and Space turn a badge over. The three contact links are reachable by Tab with a visible focus ring. Escape turns the badge back and returns focus to it.
- **Readable.** No text under 12px in either face at any width (smallest measured: 12.1px at 320). Dots are 44px tall. Contact links on a badge back are at least 24px tall.
- **Reduced motion.** A flip is instant (the final rotation is applied at once), no animation loop is left running, and there are no running animations.
- **JavaScript off.** The rail is hidden and the contact list shows all six services with their links.
- **Before it starts.** The empty section draws nothing, holds its space, and starting it moves the page by 2px or less and adds 0.005 layout shift or less.
- **Events.** Turning a badge over sends `disclosure_opened` with a service id only. Email and Call links send `email_clicked` and `phone_clicked`. No name, address or number is in any event.
- **Accessibility.** Axe finds nothing serious or critical with the rail running and with a badge turned over, and the page has no horizontal overflow.

### Lanyard performance (lab)

Headless Chromium, a 4x CPU slowdown, a scripted mouse drag, 200 to 220 frames each. Not a device test.

| Viewport | Mode | Median frame | 95th percentile | Slowest frame | Median rate |
|---|---|---|---|---|---|
| 360 | carousel | 16.7 ms | 16.8 ms | 33.4 ms | 60 fps |
| 390 | carousel | 16.7 ms | 16.8 ms | 33.3 ms | 60 fps |
| 768 | carousel | 16.7 ms | 33.3 ms | 33.4 ms | 60 fps |
| 1440 | rail | 16.7 ms | 16.8 ms | 33.3 ms | 60 fps |
| 1920 | rail | 16.7 ms | 16.8 ms | 50 ms | 60 fps |

The reserved height matches the mounted height within 1px at 17 widths from 320 to 1920 (measured), so starting the rail moves nothing. Weight of the built files (measured): the lanyard's own code is 28.8 KB, or 9.6 KB compressed, and its styles are part of the page CSS. It shares the React runtime (212 KB, 65 KB compressed) with the enquiry form, which the home page already loaded when the form came into view. Both start only when scrolled into view.

## Performance (lab, not field)

Local static server, unthrottled, no compression, Chromium. These are lab numbers for a simple site, not evidence of real-world speed. Core Web Vitals field data only exists after launch.

| | Result across 5 pages and 5 viewports |
|---|---|
| Layout shift (CLS) | 0 to 0.028 (limit 0.1). The font swap moved nothing |
| Largest contentful paint | 24 to 68 ms (limit 2,500) |
| Transfer, home | 196 KB uncompressed (was 128 KB before the serif fonts: Fraunces and Source Serif 4 are 109 KB against 62 KB for the sans pair), 7 requests, 2.4 KB of JavaScript before the lanyard and form start |
| Transfer, `/contact-us` when the form is in view | about 376 KB uncompressed, **223 KB of JavaScript** because React hydrates the form (SHARED-REQUESTS 5) |

## Defects the tests found, and fixed

| Found by | Defect | Fix |
|---|---|---|
| CASS e2e (keyboard) | After Enter, an immediate Tab skipped the opened panel's links, because the open animation also transitioned `content-visibility` and the panel wasn't focusable for about 280 ms | Only opening animates now. Closing is instant. Tested |
| CASS e2e (targets) | Nav links were 42px, contact and footer links 34px, hero link 27px | Every standalone link is at least 44px |
| Screenshot review | Contact list text split into broken grid cells. Review strip lines ran to the screen edge on mobile. Doubled "Newford Grove". Capital letters mid sentence in lists. Placeholders that repeated their own tag ("to be decided to be decided"). "school day" said twice. An unsupported "plenty of outdoor play" in the holiday club description | All fixed |
| Impeccable | "Straggler": a single word alone on the last line of several paragraphs | `text-wrap: pretty` |
| CASS e2e (finder) | A test failed about 1 run in 36 under load | The cause was the test, not the page: the script moves focus one frame after a click, and the test typed in that window. The test now waits for the focus move. 288 loaded runs pass |
| Lanyard: measuring | In rail mode the page wrapper capped the badges at about 149px wide, so text was 11.4px, below my 12px floor. My assumption that badges are at least 150px was wrong | The rail is full width, outside the wrapper, and only runs when badges can be 150px or wider. Below that it is the carousel |
| Lanyard: measuring | An empty, zero height rail is easy to scroll straight past, and `client:visible` never started it | The empty section takes its final height, so the page observes a real box |
| Lanyard: measuring | The rail was 620px tall against a 544px reserve, a 76px shift when it started | Exact reserved height from a fitted formula (error 0px). 0 to 1px shift at every width |
| Lanyard: screenshot review | The badge back was cramped: a clipped name, and a chip that collided with the links | A taller badge (104:62), a one-word chip, no flex shrinking |
| Lanyard: axe | `label-content-name-mismatch` (WCAG 2.5.3) on every badge: the `aria-label` did not contain the visible text. The original also exposed both faces' text at once | No `aria-label`. The name is the face that is showing, and the other face is hidden from assistive technology |
| Lanyard: tests | My own tests were wrong in three places (clicking an off-screen badge, a value the browser normalises, a regex that matched a timestamp) | Fixed in the tests. The page was right |
| Lead review | The CASS e2e config wrote its report, and the spec wrote performance and accessibility-tree files, into tracked `evidence/results/`, so every CI run would change tracked files | They now write to the ignored `reports/cass-e2e/`. Evidence is refreshed by copying files across by hand |
| Lead review | Two fact registers (the lead's and `src/data/cass-facts.json`) | The 70 per-service facts are in the register under `cass.directory`. I compared them first: same values and statuses, nothing extra on either side. The app file is deleted. The built copy of all pages is byte-identical before and after the switch |
| Mobile review (my own checks) | The 320px directory overflowed (a long email address). The longest select option was clipped. At 200% text the offer grid, long headline words, form fields, buttons and price table pushed the page wider | Links break (`overflow-wrap`), grids use `min()`, the select is smaller at 24rem and under with an ellipsis, the price table wraps. **At 320px the longest select option can still be shortened with an ellipsis** (accepted by the lead for the prototype: a native select cannot wrap its text, and it shows the full option when open) |
| Mobile lanyard: layout | The first fade hid the neighbouring badges, and a tighter pitch (1.08 badge widths) made badges overlap and the springs never settle | A narrow edge fade, a front-facing middle badge, and a hard limit of 1.2 badge widths, with a comment saying why |
| Revision tests | My own tests were wrong in three places (a neighbour check at 768, a too tight centring tolerance of 8px, and tapping without a touch context) | Fixed in the tests. The page was right |
| Creative revision: screenshot review | Badge print: the header's organisation name wrapped to three lines and was cut off, and a two line service name ran into the footnote | Sentence case Fraunces in the header (two lines), a smaller photo window, and a shorter footnote ("Photo to be approved") so the card fits all six, including "St Clare's and Calderwood Lodge" |
| Creative revision: screenshot review | On `/holiday-club` and `/prices` some section headings sat about 120px to the right of the others (`.prose` narrowed and centred the whole section) | The section keeps the page's left edge. Only the text inside is limited to a readable width |
| Creative revision: build | A stray brace in the CSS stopped the build | Fixed. Found by the build, not shipped |
| Creative revision: detector | `repeating-stripes-gradient` on the home page (the strap twill and rail grain) | Replaced with SVG texture tiles. The finding is gone |

## Not tested, or not possible here. Please don't read these as passes

| Not done | Why |
|---|---|
| **Impeccable critique and audit** | The 4.12.0 CLI has only `detect`. The other two are agent skills that write into lead-owned folders (SHARED-REQUESTS 2) |
| **Impeccable browser overlay and critique/audit** | The overlay is the Chrome extension and is not in the npm package, so it was not run or inspected. `detect --json --viewport` was run against the built pages at 1440x900 and 390x844 instead, and its element-level output is the finding above. A person must still run the extension at 390 and 1440. The critique and audit commands are agent skills that write into lead-owned folders (SHARED-REQUESTS 2), so they were not run |
| **Real devices, Safari, Firefox** | Only Chromium here. The open animation needs Chrome, Edge or recent Firefox and Safari. Without it, rows open instantly, which still works |
| **Screen reader testing** | Only the accessibility tree was inspected. Nobody ran VoiceOver, NVDA, JAWS or TalkBack |
| **A real finger on a real phone** | Touch tests and the recording use synthetic touch events (Chrome DevTools Protocol), which exercise the same code but not a real screen, thumb, palm, momentum scrolling or the iOS keyboard and native select sheet |
| **Read aloud copy review** | Needs a person |
| **Lighthouse and throttled CPU** | Not run. The page has almost no JavaScript apart from the contact form. The lead asked for compressed transfer size and mobile LCP at the next Lighthouse run. `font-display: swap` is set on both fonts, and both are preloaded: keep that only if Lighthouse says it helps |
| **Lanyard in Safari and Firefox** | It uses 3D transforms, `backface-visibility`, `color-mix`, container query units and `line-clamp`. All are supported by current browsers, but only Chromium was run |
| **Cross-site links** | The Part of the Grow family links have no address yet ("address to be confirmed"), because the protected preview addresses have not been supplied |
| **Care Inspectorate links** | None added. No report address was verified, and the builder will not guess one |
| **Registered capacities, hours, per service options** | Client supplied. Not checked against the Care Inspectorate register or any official record |
| **Typefaces and palette** | The fonts (Fraunces, Source Serif 4) and colours are proposals. Nobody at CASS has approved them. Contrast was computed with the WCAG formula, not seen by anyone with low vision |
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
node apps/cass/evidence/capture.mjs --states      # screenshots (desktop and mobile)
node apps/cass/evidence/record-mobile-lanyard.mjs  # the mobile lanyard recording
node apps/cass/evidence/extract-copy.mjs          # copy as built
```
