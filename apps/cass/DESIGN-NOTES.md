# CASS design notes

What was decided and why. Nothing here is client approved. Final visual sign-off is the owner's (the creative master was not exported to the repo).

## Identity (revised after the owner's review of the previews)

Fonts and palette are **proposals, not client approved.** The owner supplied the five colours. The builder chose the type.

**Departure from the source pack brief.** That brief named Manrope and DM Sans and a cream, sage, fern, forest and muted-red palette. The owner's revision brief replaces both, and takes precedence. The type and colour here are owner-directed and proposed, not client approved (the lead logs this as reconciliation item X8). Cumulative font weight is 109 KB (two weight-only latin woff2 files, preloaded). Lab layout shift and paint were re-measured after the swap: CLS at most 0.027, LCP at most 60 ms, in `evidence/results/performance-*.json`. The `cream-palette` detector warning still fires on linen. It is counted, not ignored.

- **Feel:** warm, established and trustworthy. A school age service for parents at pick-up time, so plain and quick to read, not a nursery and not newspaper styling. No illustrations, cartoon children, teddy bears, rainbows or primary colours.
- **Palette** (`src/styles/site.css`, contrast computed with the WCAG formula):

  | Colour | Hex | Used for | Contrast |
  |---|---|---|---|
  | Warm linen | `#f5f1e7` | Page and the "parents" and "recruitment" bands | n/a |
  | Paper (a lighter linen) | `#fbf9f4` | Services, contact and cards, so not every section is the same cream | n/a |
  | Light fern | `#dde3cb` | Offer, managers and lanyard bands, the finder's list | n/a |
  | Muted olive | `#6c805b` | Rules, straps, badge tops, large type. **Not small text** | 3.8 on linen, 3.3 on fern |
  | Soft terracotta | `#b87560` | The recruitment band's top border, badge tops, large accents. **Not small text** | 3.2 on linen, 2.8 on fern |
  | Deep forest | `#263f35` | Headings, buttons, the recruitment band, the footer | 10.1 on linen, 8.6 on fern |
  | Ink | `#1f2d27` | Body text | 12.7 on linen |
  | Olive text | `#4c5f3c` | Links and small olive accents | 6.2 on linen, 5.3 on fern |
  | Terracotta text | `#8a4a37` | Draft marks, errors, the current page underline | 6.0 on linen, 5.2 on fern |

  The owner's olive and terracotta fail the 4.5 ratio for small text on every background, so each has a darker text-safe shade of the same hue, and the owner's exact colours go where contrast is not about reading: fills, rules, badge tops and large type. Linen on forest is 10.1. Olive and terracotta are never used for text on forest (2.6 and 3.1).
- **Section rhythm:** home is linen (hero), fern (offer), paper (services), fern (managers), linen (parents), forest (recruitment, terracotta top border), paper (contact), forest-deep footer. The inner pages alternate in the same way.
- **Type: Newsreader for headings, Source Serif 4 for body, navigation and service information.** Both are SIL OFL 1.1, self-hosted (58 KB and 51 KB, latin, weight axis only) and recorded in `ASSET-LICENCES.md` and `THIRD-PARTY-NOTICES.md`. The optical size builds were tried and rejected: at headline size they turn narrow and high contrast, which reads as newspaper (`evidence/font-comparison/`). Headings are weight 600 (Newsreader), body 17px to 18px at 1.6 to 1.7. Fallback is Georgia. Newsreader and Source Serif 4 are close in spirit and different enough to tell headings from copy.

## Hero and school finder (revised)

- **The empty space is gone.** The old hero centred the headline against a tall finder card, which left about 300px of nothing above it. The headline and lede now start at the top of the hero, the actions follow, and the finder sits **under them, full width**, instead of beside them.
- **The finder is a school list, not a widget.** A left panel carries the title, a one line prompt and the search box (an underlined field, not a boxed input). The right panel is the list: school names with the service name after them, joined by dotted leaders like a printed school list. All ten schools are plain links in the HTML, so it works with JavaScript off, and search filters them. At 1440 the whole list is on the first screen with the headline.
- Below 44rem the panels stack and the leaders are dropped. A native control is never replaced.
- **Photography and noticeboard details:** none used. No photograph or staff fact is approved (FACTS-NEEDED rows 3 and 11). The noticeboard component stays and renders nothing until an approved entry exists.

## Service directory (signature component 01)

- Native `<details>` and `<summary>`. Everything is in the first HTML response, so it is crawlable and works with JavaScript off. Items open independently (exclusive accordions hide content from people comparing and cause shifts for magnifier users).
- No headings inside `<summary>`, and no arrow-key handling or roving tabindex, because screen readers drop those headings and arrows are how keyboard users scroll. This follows the accordion guidance from the web guidance skill.
- One chevron in a ring, next to the name, rotates when open. Hairline dividers. No icon set, no cards.
- Opening animates the height over 280 ms with `::details-content` and `interpolate-size`, only when the visitor hasn't asked for reduced motion. **Closing is instant**, because animating both left the panel unfocusable for 280 ms (found in testing). Browsers without `interpolate-size` open instantly.
- **Deep links:** each panel's inner element carries the service id, so the browser itself opens the row for `#riverside`, even with scripting off. A short script then scrolls the row into view and focuses it.
- **School finder:** all ten schools are plain links. With JavaScript on, a search box filters them. It never removes anything from the HTML.
- Holiday club is the seventh row, with its own venue, hours, dates, activities, manager gap and enquiry route.
- **Contact action in each row:** a button to the enquiry form with the service preselected, plus the service's email and phone.

## Staff lanyard rail (signature component 02)

- **Source and licence.** TeamLanyardRail by DHxWhy, published on 21st.dev (https://21st.dev/@dhxwhy/components/team-lanyard-rail). MIT. The owner checked the licence on 2026-11-29. The author credit and the full MIT notice are in the header of `src/components/lanyard/TeamLanyardRail.tsx` and in `THIRD-PARTY-NOTICES.md`. The licence covers the code only, so the demonstration photographs and staff names are not used, and tests check they appear nowhere.
- **Kept from the original.** The physics (a spring pendulum per badge), the metal rail, the woven strap and clip, the retractable cord and reel, badge turning in 3D, dragging a badge along the rail, pulling the cord, the carousel with swipe on narrow screens, roving keyboard focus, the live caption, and the snap to the end state under reduced motion. That code is the original's, taken line for line.
- **Removed or changed.** The generated QR code, the barcode and the 9 digit ID. Autoplay and the swing on load. The heading, eyebrow and action props. The em dash in the caption, and "click" (now "tap"). The portrait is optional, so there is a plain silhouette. A footnote line replaces the barcode.
- **Ported to plain CSS.** The original used Tailwind classes and shadcn colour tokens. This repo has neither, so the classes became `lanyard.css` and the tokens map to the CASS palette. No new dependency and no lockfile change.
- **Readable on a phone.** The original's card text was 6.6px to 12px. Here the smallest text is 0.9em of a badge that is never narrower than 150px, so nothing is under 12px (measured: 12.1px at 320 wide, a test checks it in both faces). The badge is larger, and a little taller (104:62, was 96:62), so the back fits three real size contact links. The rail is full width (outside the page wrapper) because a rail of six readable badges needs about 1,144px. Below that it becomes the carousel.
- **Placeholders only.** Six badges: "Name to be supplied", "Service manager", the service, and "Name and photo to be approved". The back has "Introduction to be supplied by CASS.", an "Unconfirmed" mark and Enquire, Email and Call links. Every link comes from a fact, so a production build stops while any is unverified. There are no photographs.
- **Starts only when seen, and moves nothing.** It is a React island (`client:visible`). Before it has measured itself it draws nothing, so badges are never stacked at the left edge, and it holds the exact height it will have (a CSS formula fitted to measurements: stage height is 2.8508 x badge width + 23.28px, with no shift at any width from 320 to 1920). An empty box with no height is easy to scroll past, so the empty section takes that height too, which is what the page observes.
- **Contact routes outside it.** "Contact a manager directly" is a plain list under the rail, with Enquire, Email and Call for each service. With scripting off the rail is hidden and the list is the whole content.
- **Accessible names.** The badge button has no `aria-label`. Its name is the text printed on the face that is showing, and the other face is hidden from assistive technology, so the name never drifts from the badge (WCAG 2.5.3). Axe caught the first version, which had an `aria-label` that did not match.
- **Reduced motion.** Every animation snaps to its end state at once, and no animation loop is left running (tested).
- **Judgement calls.** The contact links on a badge back are 24px or more tall (the WCAG 2.2 minimum), not 44px as elsewhere, because they are printed on a physical card. The standalone list below them is 44px. The carousel dots are 44px tall.
- **Mobile: a swipeable rail (revision).** Below 1144px the rail becomes a carousel of the same physical badges on the same rail and cords, not profile cards. The middle badge is larger and faces front, and its neighbours show about a fifth of their width on each side, with a narrow fade at the edges (the first version's wide fade hid them). Swipe sideways to move along. Tap the middle badge to turn it over, tap a neighbour to bring it to the middle, pull the cord by touch, and use the dots. The caption on a touch screen reads "Swipe to see each manager. Tap a badge to turn it over."
- **Vertical scrolling is never trapped.** The rail has `touch-action: pan-y`, so the browser keeps vertical scrolling. A finger that starts on a badge and moves up or down scrolls the page (tested with real CDP touch events, up and down). Horizontal movement is the lanyard's.
- **Carousel spacing.** The pitch between badges is 1.2 badge widths. 1.08 was tried to show more of the neighbours, but it made neighbouring badges overlap, and the springs never settled, so the animation loop never stopped. 1.2 is a hard limit and has a comment saying why.
- **Accessible information outside the interaction.** The "Contact a manager directly" list under the rail has every service with Enquire, Email and Call. With scripting off the rail is hidden and the list is the whole content. Reduced motion snaps with no loop. Autoplay stays off.
- **Not done.** Real portraits. When approved, set `image` on a badge. Real names, roles and introductions need written consent (FACTS-NEEDED row 3).

## Life at CASS noticeboard

Printed-photograph frames with a tape strip and a slight tilt, driven by `src/data/noticeboard.json`. It is **empty, so the section does not render**. An entry needs a file, alt text, a caption and who approved it. `CASS_NOTICEBOARD_DEMO=1` at build time shows four blank labelled frames for review only (`evidence/screenshots/preview-noticeboard-demo-*.png`). No stock photographs and no invented activities.

## Motion budget

Nothing animates before the call to action. The only motion is the directory opening, the chevron turn, a 150 ms button response and smooth anchor scrolling, all switched off for `prefers-reduced-motion: reduce`. The lanyard, when it arrives, is the single signature interaction.

## Facts, marks and the production guard

Every business fact renders through `CassFact.astro`, which reads the one register (`facts/business.yaml`, per-service facts under `cass.directory`) with the lead's `resolveForRender`. `CassFact` is only a presentation layer: it gives compact tags, a dotted-underline form for running text and a tag-only form for gaps, none of which the shared `<Fact>` offers (it prints a long bracketed label). It adds no data and no logic of its own. Unconfirmed facts show a red tag (or a dotted underline in running text). Conflicts and gaps show a tag and never a value. A production build stops while any rendered fact is unverified (tested). The footer explains the marks. The final site, with verified facts, shows none of them.

## Enquiry

One form on `/` and `/contact-us`. The service picks the simulated route from `facts/routing.yaml` (six services, holiday club, working with us, general). `?service=` preselects. No file field, no child details, no medical or support fields. Nothing is sent or stored, and no follow-up exists. The Famly form stays linked.
