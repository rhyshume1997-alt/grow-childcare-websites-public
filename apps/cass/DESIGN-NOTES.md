# CASS design notes

What was decided and why. Nothing here is client approved. Final visual sign-off is the owner's (the creative master was not exported to the repo).

## Identity (revised after the owner's review of the previews)

Fonts and palette are **proposals, not client approved.** The owner supplied the five colours. The builder chose the type.

**Departure from the source pack brief.** That brief named Manrope and DM Sans and a cream, sage, fern, forest and muted-red palette. The owner's revision brief replaces both, and takes precedence. The type and colour here are owner-directed and proposed, not client approved (the lead logs this as reconciliation item X8). Cumulative font weight is 109 KB after limiting Fraunces to weights 400 to 600 (two weight-only latin woff2 files, preloaded). Lab layout shift and paint were re-measured after the swap: CLS at most 0.027, LCP at most 60 ms, in `evidence/results/performance-*.json`. The `cream-palette` detector warning still fires on linen. It is counted, not ignored.

- **Feel:** warm, established and trustworthy. A school age service for parents at pick-up time, so plain and quick to read, not a nursery and not newspaper styling. No illustrations, cartoon children, teddy bears, rainbows or primary colours.
- **Palette** (`src/styles/site.css`, contrast computed with the WCAG formula):

  | Colour | Hex | Used for | Contrast |
  |---|---|---|---|
  | Warm linen | `#f5f1e7` | Page and the "parents" band | n/a |
  | Paper (a lighter linen) | `#fbf9f4` | Services, contact and cards, so not every section is the same cream | n/a |
  | Light fern | `#dde3cb` | Offer, managers and lanyard bands, the finder's list | n/a |
  | Muted olive | `#6c805b` | Rules, straps, badge tops, large type. **Not small text** | 3.8 on linen, 3.3 on fern |
  | Soft terracotta | `#b87560` | Badge tops, large accents. **Not small text** | 3.2 on linen, 2.8 on fern |
  | Deep forest | `#263f35` | Headings, buttons, the footer | 10.1 on linen, 8.6 on fern |
  | Ink | `#1f2d27` | Body text | 12.7 on linen |
  | Olive text | `#4c5f3c` | Links and small olive accents | 6.2 on linen, 5.3 on fern |
  | Terracotta text | `#8a4a37` | Draft marks, errors, the current page underline | 6.0 on linen, 5.2 on fern |

  The owner's olive and terracotta fail the 4.5 ratio for small text on every background, so each has a darker text-safe shade of the same hue, and the owner's exact colours go where contrast is not about reading: fills, rules, badge tops and large type. Linen on forest is 10.1. Olive and terracotta are never used for text on forest (2.6 and 3.1).
- **Section rhythm:** home is linen (hero), paper (Services we cover), fern (the school day), linen (What we offer), fern (managers), paper (Life at CASS), linen (Parent information), fern (Part of the Grow family), paper (contact), forest-deep footer. The inner pages alternate in the same way.
- **Type: Fraunces for headings, Source Serif 4 for body, navigation and service information.** Both are SIL OFL 1.1 and self-hosted (58 KB and 51 KB, latin subset; Fraunces has its weight axis limited to 400 to 600, see ASSET-LICENCES.md), and are recorded in `ASSET-LICENCES.md` and `THIRD-PARTY-NOTICES.md`. The choice came from a private comparison on real headings, paragraphs, service information and buttons, at 760 and 320 wide (`evidence/font-comparison/`), of Fraunces, Newsreader, Crimson Pro and Source Serif 4:
  - **Fraunces** (optical size build, SOFT 0, WONK 0, weight 450 to 500) has the most personal letterforms: a slightly soft, old-style hand that reads as a person, not a template. Restrained settings, so it is not playful or rounded. Chosen for headings.
  - **Newsreader** (the first revision's choice) is good but the most generic editorial serif of the four, and looked like a newspaper at large sizes in its optical size build.
  - **Crimson Pro** is lighter and narrower with a small x-height, so service information gets hard to read on a phone. Not used.
  - **Source Serif 4** is sturdy and open at 17px to 18px, so it carries the supporting copy. Kept.
  - Fraunces is wider than the others, so the h1 is a little smaller at phone widths and nothing overflows at 320 (tested). Headings are never bold.

## Hero and Services we cover (final refinement)

- **No empty space above the heading.** The headline starts the page, with the lede and two actions beside it.
- **Services we cover replaces the typed school finder.** There is no search anywhere. One accessible accordion lists all seven locations (six services and holiday club). Each row opens to the schools covered, the childcare options, opening times, the service manager, where to find us, and the enquiry route. The ten schools are named on each row, so a parent can see their school without typing.
- **What we offer** is three editorial compositions (breakfast club, after school care, holiday club), each with a photograph slot and four folds (opening times, arrangements, food or activities, enquire). The section opens each fold independently and works with JavaScript off.
- **From breakfast to home time** is a six step journey joined by one thin line: parent drop off, breakfast club, to school, collected from school, after school activities, parent collection. The two school run steps are larger and carry a darker line, because the school run is what sets CASS apart. No icons or illustrations. Every claim about the school run is an app level draft marked unconfirmed.
- **Life at CASS** is nine photograph frames, each a marked placeholder that describes the genuine photograph to take. Frames are 4:3 with a thin olive border and a cream surround, no rounding, no shadow, no animation. No children in any frame.
- **Parent information** is eight questions in the same fold accordion, with an aside. Nothing is invented: what is not confirmed shows a gap.
- **Part of the Grow family** sits above the contact section, and the same two links are in every footer. Addresses stay "to be confirmed" until the protected preview addresses are supplied.
- **Famly** is a plain link beside each Enquire button (it opens in a new tab). No integration.

## Client feedback revision (handbook information)

- **School collection is part of the offer.** The journey's lead sentence is larger and states the promise (breakfast, the school run, care until 6pm). The two school run steps stay the heaviest. A new band, School collection, lists the arrangement for each of the six services (walking bus at Riverside, Giffnock and Netherlee, the Jackton transport note at Eaglesham, a marked gap elsewhere), and each service's panel has its own School run row.
- **Never every option everywhere.** What a service offers comes from `local.svc.<id>.offers` (client) or, failing that, the register's unconfirmed list. The opening times row only shows breakfast club where the service runs it, and says it is not available at Carlibar. Holiday club hours and the shorter session sit on the holiday club row only.
- **Registered capacity** is its own row in each panel, marked unconfirmed, with a note that it will be checked against the Care Inspectorate register.
- **Our story and how we work** is one lead sentence (history since August 2014) and four short statements in a two by two grid with hairline tops. No testimonials, stars or review widgets anywhere.
- **Care Inspectorate** is a plain list, one row per service: name, registered capacity, then either the inspection report link or a marked gap. A link renders only for a Care Inspectorate address that someone at CASS has checked (the build refuses anything else).
- **Prices** is a table with a column for current charges and a column for the revised charges from January 2027. Every cell is a marked gap until the owner supplies approved amounts.
- **Enquiries** have three signposted routes above the form (general, a place at one service, working with us), all feeding the same simulated form. Famly stays a plain link.

## Three versions on one link (plain, designed, mix)

Lesley prefers plain, straight-to-the-point websites, so the client can now compare three versions on one preview link (see `OPTIONS.md` for how it is built and how the switcher comes out at launch).

- **Plain.** Black on white, Georgia, 20px text, link blue, square buttons and square boxes. The heading, one big Send an enquiry button and a jump list come first, then a phone and email table for all six services, then opening times and how to enquire, then every service laid out in full (schools, options, hours, school run, base, capacity, manager, Enquire and Famly). Nothing is collapsed, nothing moves, no web fonts are loaded and there are no staff lanyards (a plain list of managers). On a phone the table becomes stacked rows.
- **Designed.** Exactly the design on `cass/creative-revision`. Only the address changed (`/designed`), and the version bar sits above it.
- **Mix.** The plain page and order, in the designed palette (linen, fern, olive, terracotta, forest), Fraunces and Source Serif 4, rounded chips, a numbered school day with a thin line, and the staff lanyards with their contact list. Everything else is as plain as Plain.
- **Facts are shared, not copied.** Every version reads the same register, the same `src/data` files and the same fact paths, so marks, hours and per-service options cannot drift. A test compares each service's phone, email and hours across the three versions.
- **The version bar** is its own small look (dark bar, system sans, 44px targets), so it does not belong to any version.

### Design check findings on the three versions (investigated, none hidden)

| Finding | Verdict | What was done |
|---|---|---|
| Version bar links flagged for cramped padding | Genuine | The bar's links had no vertical padding. Padding added |
| Phone and email table header flagged as text covered by the cells below it (390 wide) | Genuine | The mobile table was hiding its header by clipping it, which a layout checker reads as covered text. The header is now `display: none` where the rows become stacked blocks with their own "Phone:" and "Email:" labels |
| The sent enquiry box has a 4px accent border on its left side (designed version) | Genuine, found only by sending the form | Replaced by an ordinary thin border all round. This also fixes the same box in the designed version, which no earlier check had sent |
| `unbalanced-heading`, `straggler`, `line-length`, `flat-type-hierarchy` advisories on plain and mix (up to 10 on one page) | Genuine | Headings wrap evenly (`text-wrap: balance`), paragraphs avoid one-word last lines (`text-wrap: pretty`), text blocks are capped at 38rem, and the heading scale is wider |
| `cream-palette` on mix | Intentional | Mix uses the owner's linen, as the designed version does. It is the owner's call |
| Plain loads no web fonts | Intentional | Plain uses the visitor's own Georgia or Times, so it makes no font request |

The audit (`evidence/design-audit.mjs`) now runs on every page of all three versions at 1440 and 390, as loaded, with accordions open, with a badge turned over (designed and mix) and with the enquiry form sent: **0 occluded, 0 cramped, 0 side-tab and 0 hairline-with-shadow in all 76 checks**.

## Template tells removed

The brief asks that the site not read as AI generated. These were the tells in the first revision, and what replaced them:

| Tell | Now |
|---|---|
| A short terracotta rule under every h2 | Removed. Terracotta is now used in a few deliberate places: the hover underline on school and service names, the unconfirmed marks, and the band that opens the "Work with us" section. Plus one badge strap and header edge |
| Three equal feature cards | A timetable (above) |
| A ring and chevron icon on every directory row | Words: "Show details" and "Hide details", each with a plus that becomes a minus |
| Repeating-gradient stripes for texture (flagged by the detector as a generated-UI signature) | The strap's twill and the rail's brushed grain are now real SVG texture tiles, and the badge header is a plain printed colour |
| Generic round-avatar profile cards | ID cards: see the lanyard section |
| A heading with a different left edge on each inner section | One left edge on every page (`.wrap.prose` was narrowing and centring itself) |

## Service directory (signature component 01)

- Native `<details>` and `<summary>`. Everything is in the first HTML response, so it is crawlable and works with JavaScript off. Items open independently (exclusive accordions hide content from people comparing and cause shifts for magnifier users).
- No headings inside `<summary>`, and no arrow-key handling or roving tabindex, because screen readers drop those headings and arrows are how keyboard users scroll. This follows the accordion guidance from the web guidance skill.
- The expansion control is words on the right of each row, "Show details" and "Hide details", with a plus that becomes a minus (decoration, hidden from assistive technology). On a phone it sits under the row text. The whole row is the target. Hairline dividers, no cards, no icon set. The open row's toggle changes from a plus to a minus.
- Opening animates the height over 280 ms with `::details-content` and `interpolate-size`, only when the visitor hasn't asked for reduced motion. **Closing is instant**, because animating both left the panel unfocusable for 280 ms (found in testing). Browsers without `interpolate-size` open instantly.
- **Deep links:** each panel's inner element carries the service id, so the browser itself opens the row for `#riverside`, even with scripting off. A short script then scrolls the row into view and focuses it.
- **No search:** the typed finder is gone. The schools are listed on each row.
- Holiday club is the seventh row, with its own venue, hours, dates, activities, manager gap and enquiry route.
- **Contact action in each row:** a button to the enquiry form with the service preselected, plus the service's email and phone.

## Staff lanyard rail (signature component 02): RETIRED on 2 Dec 2026

The lanyard, the manager list and the private staff names setting were all removed after Lesley's reply (see "Meet your team" at the end of this file). The notes below are kept as a record of the earlier previews only.

- **Source and licence.** TeamLanyardRail by DHxWhy, published on 21st.dev (https://21st.dev/@dhxwhy/components/team-lanyard-rail). MIT. The owner checked the licence on 2026-11-29. The author credit and the full MIT notice are in the header of `src/components/lanyard/TeamLanyardRail.tsx` and in `THIRD-PARTY-NOTICES.md`. The licence covers the code only, so the demonstration photographs and staff names are not used, and tests check they appear nowhere.
- **Kept from the original.** The physics (a spring pendulum per badge), the metal rail, the woven strap and clip, the retractable cord and reel, badge turning in 3D, dragging a badge along the rail, pulling the cord, the carousel with swipe on narrow screens, roving keyboard focus, the live caption, and the snap to the end state under reduced motion. That code is the original's, taken line for line.
- **Removed or changed.** The generated QR code, the barcode and the 9 digit ID. Autoplay and the swing on load. The heading, eyebrow and action props. The em dash in the caption, and "click" (now "tap"). The portrait is optional, so there is a plain silhouette. A footnote line replaces the barcode.
- **Ported to plain CSS.** The original used Tailwind classes and shadcn colour tokens. This repo has neither, so the classes became `lanyard.css` and the tokens map to the CASS palette. No new dependency and no lockfile change.
- **Readable on a phone.** The original's card text was 6.6px to 12px. Here the smallest text is 0.9em of a badge that is never narrower than 150px, so nothing is under 12px (measured: 12.1px at 320 wide, a test checks it in both faces). The badge is larger, and a little taller (104:62, was 96:62), so the back fits three real size contact links. The rail is full width (outside the page wrapper) because a rail of six readable badges needs about 1,144px. Below that it becomes the carousel.
- **ID cards, simplified (badge refinement).** The front shows only what a visitor looks for first: the CASS name in the printed header, the approved photograph (a window marked "Sample" until one exists), the name, and a visible pill that says "Click for details" where a pointer is used and "Tap for details" on a touch screen (two strings, and CSS picks one by `(hover: hover) and (pointer: fine)`). The role and service moved to the back, and stay in the badge's accessible name (a visually hidden line on the front) so six badges that all say "Name to be supplied" are still different to a screen reader. A one-line "Photo to be approved" note stays at the foot.
- **The back reads like a printed staff pass, not a website card.** A band with "Staff" and "Sample" and the slot punch, a full-width role bar in a tint of the badge's colour, the name, the service, a two line introduction, then the contact route: the first link (Enquire) on its own row, Email and Call side by side, and **Turn back**. Nothing on it is an ID number, an issue or expiry date, a barcode or a credential. The smallest text is 0.9 of the badge font size, never under 12px (tested).
- **Turning it back, and not flipping by accident.** Once a badge is turned over, a click or tap on the card itself does nothing. It is turned back by **Turn back**, by Escape, by the keyboard (Enter or Space on the badge), or by moving the rail on. The contact links and Turn back are real elements in a layer above the 3D turn, so a tap on a link is never a tap on the badge. A tap near a link that misses it cannot flip the card either.
- **Placeholders.** "Name to be supplied", "Sample" and "Introduction to be supplied by CASS." are the marks. They go when CASS approves real names, photographs and introductions (FACTS-NEEDED row 3).
- **Placeholders only.** Six badges, no photographs. Front: "Sample" in the photo window, "Name to be supplied", the service it belongs to (printed under the name, added at the owner's request through the Lead, hidden from assistive technology because the badge's name already carries it) and the Click or Tap for details pill. The separate "Photo to be approved" footnote was dropped to make room, because the Sample mark already says the photograph is a placeholder. Back: the service, "Introduction to be supplied by CASS." and Enquire, Email and Call links. Every link comes from a fact, so a production build stops while any is unverified.
- **Starts only when seen, and moves nothing.** It is a React island (`client:visible`). Before it has measured itself it draws nothing, so badges are never stacked at the left edge, and it holds the exact height it will have (a CSS formula fitted to measurements: stage height is 2.8508 x badge width + 23.28px, with no shift at any width from 320 to 1920). An empty box with no height is easy to scroll past, so the empty section takes that height too, which is what the page observes.
- **Contact routes outside it.** "Contact a manager directly" is a plain list under the rail, with Enquire, Email and Call for each service. With scripting off the rail is hidden and the list is the whole content.
- **Accessible names.** The badge button has no `aria-label`. Its name is the text printed on the face that is showing, and the other face is hidden from assistive technology, so the name never drifts from the badge (WCAG 2.5.3). Axe caught the first version, which had an `aria-label` that did not match.
- **Reduced motion.** Every animation snaps to its end state at once, and no animation loop is left running (tested).
- **Judgement calls.** The contact links on a badge back are 24px or more tall (the WCAG 2.2 minimum), not 44px as elsewhere, because they are printed on a physical card. The standalone list below them is 44px. The carousel dots are 44px tall.
- **Mobile: a native scroll-snap carousel (Revision 4).** Below 1144px the rail becomes `LanyardCarousel.tsx`: the same physical badges, straps, reels, cords and clips on the same rail, but moved by a native horizontal scroll container (`overflow-x: auto`, `scroll-snap-type: x mandatory`, `scroll-snap-stop: always`). The first revision's carousel tracked the finger itself with pointer events and a spring simulation, and it lagged and swiped unreliably on a phone. The measured causes are in `evidence/results/lanyard-root-cause.json` and summarised in "Mobile lanyard defect: root causes" below.
- **How it behaves.** The middle badge faces front and is prominent, and its neighbours are partly visible (the badge pitch is 1.2 badge widths). A swipe moves it along. A swipe up to about a badge width moves one badge. A longer drag carries on to the next one, as any native carousel does. At the first and last badge there is nothing beyond, so only one neighbour shows (the old carousel wrapped round). Tapping the middle badge turns it over. Tapping a neighbour brings it to the middle and does not turn it. A badge that is turned over turns back when the rail moves on. The dots and the arrow keys scroll the same scroller.
- **Vertical scrolling is never trapped.** There is no `touch-action` override on the carousel, so the browser keeps its own rules: a gesture that starts on a badge, on a strap or on empty rail and goes up or down scrolls the page, and the lanyard does not move. The browser also never sends a click after a scroll, so a swipe cannot flip a badge. If a touch is cancelled part way (for instance by a system gesture) the scroller settles on the nearest badge and nothing flips.
- **No pull physics on touch.** Pulling a cord conflicts with scrolling, so it is switched off on touch. The desktop rail keeps the pull, the drag along the rail and the full simulation.
- **What moves, and what does not run.** The resting tilt and the flip are CSS transitions, the cord tug is a CSS animation, and the sway is one Web Animations API damped pendulum per nearby badge (the original rail's constants), started when a swipe begins and again when it stops. There is no `requestAnimationFrame` loop, no scroll listener and no React state change per frame. The middle badge is found with an `IntersectionObserver` on a thin band down the centre of the scroller, so code runs when a badge crosses it, not every frame. Each badge slot is isolated, and the dot indicator no longer animates its width (a main-thread animation that ran at the same moment as the swing).
- **Reduced motion.** No sway, no flip transition, no tug. The badges still scroll, because the visitor is moving them.
- **Mouse on a narrow window.** A native scroller cannot be dragged with a mouse, so drag-to-scroll is added for the mouse only. Touch and pen are untouched.
- **Accessible information outside the interaction.** The "Contact a manager directly" list under the rail has every service with Enquire, Email and Call. With scripting off the rail is hidden and the list is the whole content. Reduced motion snaps with no loop. Autoplay stays off.
- **Not done.** Real portraits. When approved, set `image` on a badge. Real names, roles and introductions need written consent (FACTS-NEEDED row 3).

## Mobile lanyard defect: root causes (Revision 4)

Reported: the staff lanyards lag and will not swipe reliably on a phone. Measured on the first revision's carousel (commit 80f3a4b) in desktop Chromium with mobile emulation, real DevTools touch events and a 4x CPU slowdown, then traced and ablated (one thing switched off at a time). **All of this is emulated. No real phone, iOS Safari or Android Chrome was available.** The full numbers are in `evidence/results/lanyard-root-cause.json` and `lanyard-performance-old-vs-new.json`.

**Reliability**
- An interrupted gesture was committed as a swipe: a cancelled 80 px drag still moved a badge, and a cancelled 160 px drag moved a second one.
- The pull gesture ran at the same time as native scrolling: one vertical drag from a badge scrolled the page 181 px and stretched the cord to 2.55 times its length at once.
- Horizontal tracking in JavaScript, with a velocity estimate and a fixed threshold, is noisy when the main thread is busy, so short or slow swipes were unpredictable.

**Performance** (12 swipes, 4x slowdown, median of 3 runs at 360, 390 and 430 px)
- Every motion frame needed the main thread: about 875 main-thread frames at 12.1 to 13.5 ms each against a 16.7 ms budget, and 1.4 to 1.5 s of script.
- Four CSS custom properties were written on every badge every frame (22,350 writes in one run). They inherit, so each write invalidated the style of the whole badge. One of them was not used by any CSS.
- JavaScript-driven transforms on nested elements of a 3D, perspective, blurred subtree, on a 9,441 px page, made the browser rebuild the compositor layer list for the whole page every frame. Switching the swing and hang transforms off cut main-thread time from 8.0 s to 3.6 s. The lanyard had 79 composited layers, including six 180 x 535 px strap layers.
- The dot indicator's width animation was a main-thread animation that ran at the same moment as the swing.
- **Not the cause:** React rendering (state changes only when a swipe ends), shadows, blur, the vignette, the edge fades and the rail texture (each within the 1 s run to run noise), and layout thrash.
- A first rewrite that kept per-frame JavaScript transforms on a native scroller measured no better, so the per-frame writes had to go.

**After** (same probe, same conditions): main-thread frame time down 64 to 66 percent, main-thread busy time down 65 to 68 percent, script down 76 to 78 percent, style recalculation down 63 to 68 percent, layout down 87 to 90 percent, main-thread frames down 27 to 32 percent, average main-thread frame about 5.6 to 6.9 ms (was 12.1 to 13.5). The longest single main-thread frame fell from 50 to 62 ms to 38 to 51 ms. **This is not a 60 fps claim.** It is main-thread cost in a lab. The scrolling itself now runs on the compositor, and no GPU or real device was measured.

## Photographs

Each frame is a `Photo.astro` figure driven by `src/data/photos.json`. A frame is a marked placeholder (with a `brief` for the photograph to take) until it has a file, alt text, caption and approver, and the build throws if a photograph is marked as showing children. No stock photographs, and none are supplied yet. See `CONTENT-GUIDE.md`.

## Design check findings

The owner's Impeccable overlay reported, on the preview: "text occluded by an overlapping element" about 60 times, "cramped padding" 6 times, one "hairline border with wide shadow", one "side-tab accent border", and `cream-palette`. The overlay is a Chrome extension and cannot be run here, so `evidence/design-audit.mjs` reproduces the four layout findings on the real pages in Chromium. It runs on the hydrated page at 1440 and 390 in three states (as loaded, every accordion open, a staff badge turned over) and writes `evidence/results/design-audit.json`. Each finding was investigated separately:

| Finding | Verdict | Cause and fix |
|---|---|---|
| Text occluded, about 60 | **Genuine, fixed** (two causes) | 1) Closed accordions. A closed `<details>` hides its content, but the browser still laid it out and reported a real size and position, under the rows that follow, so every closed answer looked like text covered by the next row (7 rows with about 8 text items each is about the 60 the owner saw). Fix: `details:not([open]) > :not(summary) { display: none }`. The content is still in the HTML, deep links and the open button reveal it. 2) The staff badge. The face turned away stayed in the page, and the drawn copy of Email, Call and Turn back stayed under the real links. Fix: the inactive face is hidden when the flip ends (a delayed `visibility`), and the drawn copy is hidden once the real links show. Frames in the middle of a turn still overlap, because that is the flip. They last 0.7 seconds and are intentional |
| Cramped padding, 6 | **Genuine, fixed** | Badge footer, toggle labels, mobile nav, small chips and the step numbers had less padding than their text size warrants. Padding raised on each |
| Side-tab accent border | **Genuine, fixed** | A 3px terracotta rule on the left of the open directory panel. Removed |
| Hairline border with a wide shadow | **Genuine, fixed** | The old finder card. Removed with the finder |
| `cream-palette` | **Intentional, not changed** | The page ground is the owner's own linen colour `#F5F1E7`. Changing it is the owner's call |

Result: 0 occluded, 0 cramped, 0 side-tab and 0 hairline-with-shadow in all 22 checks (five pages at two widths, three states on the home page).

## Motion budget

Nothing animates before the call to action. The only motion is the directory opening, the chevron turn, a 150 ms button response and smooth anchor scrolling, all switched off for `prefers-reduced-motion: reduce`. The lanyard, when it arrives, is the single signature interaction.

## Facts, marks and the production guard

Every business fact renders through `CassFact.astro`, which reads the one register (`facts/business.yaml`, per-service facts under `cass.directory`) with the lead's `resolveForRender`. `CassFact` is only a presentation layer: it gives one small pill (the same pill in running text and for gaps), which the shared `<Fact>` does not offer (it prints a long bracketed label). It adds no data and no logic of its own. Unconfirmed facts show an amber pill, gaps a grey one and conflicts a red one. There is no dotted underline through body text any more. Conflicts and gaps show a tag and never a value. A production build stops while any rendered fact is unverified (tested). The footer explains the marks. The final site, with verified facts, shows none of them.

## Enquiry

One form on `/` and `/contact-us`. The service picks the simulated route from `facts/routing.yaml` (six services, holiday club, working with us, general). `?service=` preselects. No file field, no child details, no medical or support fields. Nothing is sent or stored, and no follow-up exists. The Famly form stays linked.


## Customers only (client email, 30 Nov 2026)

The site is for customers. The "Work with us" section, the recruitment and training routes, the HR mailbox and the "We're hiring" line were removed from all three versions, and a test scans every built page for staff or recruitment wording. The service managers stay as the customer's first point of contact (contact list, role line, badges), and the team and how the service runs live in `src/data/team.json`.

## Our services shows every service open (Designed)

On the Our services page of the Designed version every service starts open, with its schools, childcare options, opening times, school run, base, capacity, manager and enquiry button already showing, with JavaScript off too. Each row keeps a Hide details control that folds it away and Show details that opens it again. The home page keeps the compact closed overview, with a link to the full list. In every version the Our services link in the header lands on the list itself (`/our-services#services`), so the first service is on the screen on desktop and phone. Mix and Plain already show every service in full.


## One shared system (consistency round, 30 Nov 2026)

Rhys found the boxes, buttons and badges inconsistent. Everything now comes from one stylesheet, `src/styles/system.css`, linked last on every page of all three versions, so the three versions cannot drift apart. The per-site sheets keep only layout and identity.

- **Buttons:** two kinds only. Primary is solid, secondary is an outline. Both are at least 48px tall, with one radius, padding, weight and arrow, a single border (no nested double borders), and side by side buttons are the same height. Show details and Hide details are a smaller outline button with the same press feel. Famly stays a plain direct link, styled as a secondary button.
- **Boxes and cards:** one border weight, radius, padding and spacing scale, and no shadow, so a hairline border never meets a wide shadow. Photo frames share the same 6px radius.
- **Markers:** one small pill with one colour logic (amber unconfirmed, grey to be supplied or to be decided, red conflict). No dotted underlines. The preview bar has a **Markers** switch copied from the Wedding site: Annotated (the default), Clean (every marker, legend and review strip hidden) and Notes (each pill says why). The choice is remembered on that browser. It is preview only and has no effect on the live site, which has no markers because production builds only allow verified facts.
- **Timeline:** all six step headings are the same size and weight.
- **Tap targets:** 44px minimum everywhere; markers wrap rather than overflow at 320px and at 200% text.
- **Press feedback, one rule for every button and button-like link, including Show details and Hide details:** a clear hover, a pressed state that scales to 0.97 with a slightly darker fill over 160ms on cubic-bezier(0.23, 1, 0.32, 1) (the same press as the Wedding sites; it replaced the old 2px dip with a shorter shadow, they are not stacked). Only transform and colours are listed in the transition, never `all`, and hover only applies where a real pointer can hover (`hover: hover` and `pointer: fine`), and a visible keyboard focus ring. On touch devices that support it, a 10ms `navigator.vibrate` on press, feature detected (iPhone Safari has no vibration, so the visual press carries it there), never on disabled controls, never with reduced motion, no sound. Reduced motion removes the movement and the transition. Plain gets the same feedback and no extra decoration. It is one CSS block plus one delegated script handler, not per button code, and adds under 1KB of script.
- **A layout shift found and fixed:** the Markers switch used to appear only when the script ran, which made the preview bar two rows taller at 360px and pushed the page down. Its space is now reserved from first paint.

## Staff names (private setting, 1 Dec 2026)

Real staff names are not stored in the public repository. `src/lib/staff.ts` reads the private build setting `CASS_STAFF_JSON` (format in CONTENT-GUIDE.md), checks it in plain words, and fills the manager badges, the contact list and the office team. With the setting absent every badge keeps its placeholder, so the public build is complete without it. Only people whose audience includes "cass" are shown, so the HR and recruitment contact for Grow never appears (customers only). Photographs, introductions and quotes cannot be loaded this way. A badge with a real name and no photograph says "No photo" in the photo window instead of "Sample", and the right hand label in the band on its back is left out because it ran into the clip.

## Staff badge shades (1 Dec 2026)

The six staff badges were four tones repeating, with one terracotta and two lighter olives whose header line ("Clarkston After School Service") was under 4.5:1. They are now six close shades of the one green family, so no two are identical, there is no terracotta, and every text element on every badge is at 4.5:1 or better (lowest measured 4.81). Each tone sets the strap and edge stripe; its darker "deep" sets the printed header and the card text. The values are in `components/lanyard/lanyard.css` (`--lr-tone-1` to `6`, `--lr-deep-1` to `6`), and `item.tone` cycles through six. The numbers for every element, front and back, before and after, are in `evidence/results/badge-contrast.md`, measured on real rendered pixels by `evidence/measure-badge-contrast.mjs`. `e2e/badge-shades.spec.mjs` keeps the six shades different and green, and the front text at 4.5:1.

## Meet your team, contact, Grow link, comments and policies (2 Dec 2026, Lesley's reply)

- **One section, one photograph.** The lanyards, the managers list, the office team list and the private `CASS_STAFF_JSON` setting are gone. `MeetTeam.astro` is a heading, one warm line and one `Photo` frame (slot `team-photo`). No names, roles, bios, social details or per person cards. The frame is the same shared Photo component as Life at CASS, so it keeps the shared box rule, the marker for an unapproved image and the press feel. It is on Plain, Designed and Mix, with one set of styles in `system.css` (`.team-photo`).
- **Contact by service.** `CallService.astro` gives every service a Call button (the secondary button style) with its own mobile number. The Directory, the plain service list, Our services, Contact us and Holiday club use it. One general enquiries link opens the form on the general route. Lesley's own number, the general mailbox and the old general contact are not printed anywhere, and the enquiry form no longer receives mailbox addresses (`routingForClient` replaces each with "on file").
- **No Famly.** Every Famly link, label, analytics call and error message was removed. Error messages now say "call your service directly".
- **Recruitment replaced.** The footer has one small "Looking for work? See Grow Childcare" line on every page and every version. No recruitment section, route or mailbox.
- **Parent comments.** `Testimonials.astro` reads `testimonials.json` and shows each comment as an anonymous quote ("A parent"). The data refuses any name or extra field. The live site's comments are loaded by a script that could not be read from the build environment, so the list is empty and the section shows a marked gap until they are pasted in.
- **Policies in brief.** `Policies.astro` shows the handbook's headings as a short list and says the full policies are in the Family Handbook. Nothing from the handbook is copied.

## Lesley's rewrite (2 Dec 2026): plain voice, her section order, deep green on cream

- **Voice.** The home page copy is Rhys's approved text, word for word (the welcome paragraph was replaced by his update). Rhys is writing the rest of the copy himself, so the wording on the other pages (the questions, the holiday club page, the service headings and the Contact us page) is working text for him to replace. A test checks every built page for stock phrases (journey, nurturing, tapestry, foster, vibrant and similar), em dashes and more than one exclamation mark (two on the home pages, for his welcome).
- **Order (all three versions).** Home (about us), What we do (three short pieces, nothing to open), Meet the people behind CASS (one group photo spot, no names), Our services (one section per service), What parents say, Life at CASS, FAQs, Part of the Grow Childcare family, Get in touch. The menu under the top of the page uses Lesley's headings. The school-day journey, the offer section, the story section, the policies section and the separate Care Inspectorate section are gone.
- **Our services.** One section per service, the same on the home page and Our services: "Come and meet our [service] team", the approved line, what it runs, where it is, the school run, phone, email, Enquire and Call buttons, and its Care Inspectorate number and capacity. Holiday club has its own section. A row of links jumps to a service.
- **Look.** Deep forest green (#263F35) on linen (#F5F1E7) with the sage and fern tints from the earlier builds (a brighter green, #184F31, was tried and set aside because Rhys preferred the sage), in the same type and the same shared button, card and marker rules. The top of the home page is deep green (or a full-width photo once one is approved). Plain keeps its classic white page, Georgia type and blue links, with a light grey top band; Designed and Mix take the green and cream.
- **Our services is a click-down accordion.** Each service (and holiday club) is a native details panel, collapsed by default, opened by its name or the Show details button, any number open at once. Same content inside. It works by keyboard, on phones and with scripting off, and a link to a service opens it. What we do stays plain text.
- **Photographs (Mix and Designed).** Eight real photographs from the current site, shown whole in a Polaroid-style frame in each version's own card colour (soft shadow, a very small tilt on desktop only), lazy-loaded. The children-at-the-fountain photograph is a wide scenic crop shown full width under the opening words, faded into the page colour at the top and bottom. Lesley chose Mix and asked for the photographs there, with Designed too; Plain keeps its marked placeholders so the three can still be compared.
- **Phones (390px).** Cards have less padding, the service rows are trimmed, and photo ideas that still wait for a photograph stay small so the gallery does not run on.
- **Rhys's feedback of 8 Dec 2026 (Designed and Mix; Plain unchanged).** (1) The hero and the page banners now stand apart from the header and the section below: a lighter green body (the hero), a light fern body (the page banners), and a 6px terracotta edge above and below each. Words and buttons are as they were. (2) The fountain photo sits in a soft white mat like a Polaroid, and the mat fades into the page colour on all four sides, so there is no hard box. (3) What we do has no boxes: three bold headings side by side with thin green vertical lines on a wide screen, and stacked with thin horizontal lines on a phone. (4) The first service box on Mix was "cut off" because old list rules in `simple.css` (`.svc:first-child { border-top: 0 }` plus extra padding) still applied to the accordion rows; those rules are removed, so every row has the same full border and no empty strip. (5) The parents heading is "What our parents have to say about us" (also in the On this page menu) and each comment is in curly quotes. (6) Contact: the "A general question" line is replaced by Rhys's dropdown wording; the form's dropdown already offers General enquiry, each service and holiday club. (7) The three holiday club photos sit in one straight line (wrapping one under the other on a phone). (8) Public service emails are not in the page source: `EmailLink.astro` writes two reversed, encoded pieces and `enhance.ts` assembles the link on load; with scripting off the visitor gets a link to the enquiry form for that service. Phone numbers are unchanged.
- **Rhys's feedback of 8 Dec 2026, second note (Designed and Mix).** (1) FAQ answers are warmer and use bullets where a list reads better (hours, what the children eat, school holidays, cost). Lesley's three answers (school travel, what the children eat, how to book) keep her exact sentences; only the food answer is split into bullets. (2) A fact's tag no longer leaves a loose space behind when markers are hidden, so full stops sit straight after the word (the gap now comes from the tag's own margin). (3) The banner edges are green, not terracotta, and one clean colour per banner, a single thick line with no pin stripe: light green on the dark hero, dark green on the light page banners. (4) The short holiday club session is called Half day (10am until 3pm) on the holiday club, services and contact pages and in the price table; the times are unchanged.
- **Clean by default (for Lesley's link).** The review markers are off in the default build: no Annotated/Clean/Notes bar, no "Private prototype" strip, no key in the footer, no unconfirmed / to be supplied / to be decided tags, no photo marker text, and no placeholder-initials note. Photo placeholders are plain neutral boxes. A row or list item that would only have held a missing fact is left out (the price table shows a dash instead). The content is unchanged, including the placeholder initials A.B. to G.H. under the comments. The switch is one build flag, `CASS_MARKERS` (`src/lib/markers.ts`): `CASS_MARKERS=1 pnpm build:cass` brings every marker, the bar and the key back for internal review. The facts, their statuses and FACTS-NEEDED.md are untouched. The pages stay `noindex, nofollow` and robots.txt disallows everything outside a production build. The footer line "Private prototype. Not for publication." is kept.
- **Testing both builds.** The main suites (`node --test apps/cass/test/*.test.mjs` and the Playwright config) test the review build: run `CASS_MARKERS=1 pnpm build:cass` first. `test/clean.test.mjs` and `e2e/clean.spec.mjs` test the default build and skip themselves on a review build. The Impeccable gate runs on the default build, the one visitors see.
- **Design polish round (Designed; no wording, facts, photos, fonts or colours changed).** Done under Emil Kowalski's rules (good defaults, equal heights in a row, press feedback that scales 0.97 over 160ms on an ease-out curve, hover only where a pointer can hover, no `transition: all`, reduced motion respected) and the Impeccable gate. (1) Hero buttons: already a matched pair (one solid, one outline, same height, padding, radius and 2px border); now locked by a test. (2) Section rhythm: every band has 80px above and below on a wide screen and 48px on a phone, and the last child in a band adds no margin. (3) On this page: quiet pills (1px line, no shadow, 44px tall), the same look as Go to your service. (4) Show details is 48px tall and larger type; every service row has the same padding on both sides. (5) Parent comments: equal-height cards with 24px by 28px inside. (6) Life at CASS: four across on a wide screen (two full rows of four), two across on a tablet, one on a phone, the same gap both ways. (7) Prices: a light header row; the dashes and the January 2027 note are untouched. (8) FAQs: every question heading is the standard heading size and weight (22.4px, 500); the More information links all have the same arrow. (9) Meet the people: the empty frame is a soft tint with a quiet edge; the caption stays. (10) Footer: three tidy columns and one link style (underlined, thicker on hover). Skipped on purpose: nothing that was asked. Left alone: the shared button press (a 3px shadow press from the consistency round, covered by existing tests); changing it to a scale press is a separate decision.
