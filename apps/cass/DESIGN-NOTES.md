# CASS design notes

What was decided and why. Nothing here is client approved. Final visual sign-off is the owner's (the creative master was not exported to the repo).

## Identity

- **Feel:** clean, warm, established. A school age service for parents at pick-up time, so plain and quick to read, not a nursery. No illustrations, cartoon children, teddy bears, rainbows or primary colours.
- **Palette** (`src/styles/site.css`, contrast computed with WCAG formulas):

  | Colour | Hex | Used for | Contrast on cream |
  |---|---|---|---|
  | Warm cream, paper | `#f7f2e8`, `#fcfaf5` | Page and bands | n/a |
  | Deep forest | `#1e3b2a` | Headings, primary button, footer | 11.0 |
  | Ink | `#1b2a21` | Body text | 13.5 |
  | Muted | `#4a5a4f` | Secondary text | 6.6 |
  | Fern text | `#3f6139` | Links, small accents | 6.3 |
  | Natural sage, soft sage | `#cbd8c2`, `#e4ebdd` | Bands, dividers, badges | decorative |
  | Muted red (on `#f3ddd6`) | `#9a3a2d` | **Only** the draft marks, form errors and the current page underline | 6.2 (5.3 on its tint) |

  Fern on forest is 2.2, so it is never used for text there. Red is deliberately rare, so a mark always means "check this".
- **Type:** Manrope for headings, DM Sans for body, self-hosted (62 KB). A comparison on the real hero copy is in `evidence/font-comparison/`. DM Sans reads slightly rounder and warmer at small sizes. Manrope is tighter in headings. The two heading faces are close, so **DM Sans alone is a lighter, defensible choice** (25 KB less, one request fewer). The Grow typography was not available to compare. Owner to choose.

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
- **Not done.** Real portraits. When approved, set `image` on a badge. Real names, roles and introductions need written consent (FACTS-NEEDED row 3).

## Life at CASS noticeboard

Printed-photograph frames with a tape strip and a slight tilt, driven by `src/data/noticeboard.json`. It is **empty, so the section does not render**. An entry needs a file, alt text, a caption and who approved it. `CASS_NOTICEBOARD_DEMO=1` at build time shows four blank labelled frames for review only (`evidence/screenshots/preview-noticeboard-demo-*.png`). No stock photographs and no invented activities.

## Motion budget

Nothing animates before the call to action. The only motion is the directory opening, the chevron turn, a 150 ms button response and smooth anchor scrolling, all switched off for `prefers-reduced-motion: reduce`. The lanyard, when it arrives, is the single signature interaction.

## Facts, marks and the production guard

Every business fact renders through `CassFact.astro`, which reads the one register (`facts/business.yaml`, per-service facts under `cass.directory`) with the lead's `resolveForRender`. `CassFact` is only a presentation layer: it gives compact tags, a dotted-underline form for running text and a tag-only form for gaps, none of which the shared `<Fact>` offers (it prints a long bracketed label). It adds no data and no logic of its own. Unconfirmed facts show a red tag (or a dotted underline in running text). Conflicts and gaps show a tag and never a value. A production build stops while any rendered fact is unverified (tested). The footer explains the marks. The final site, with verified facts, shows none of them.

## Enquiry

One form on `/` and `/contact-us`. The service picks the simulated route from `facts/routing.yaml` (six services, holiday club, working with us, general). `?service=` preselects. No file field, no child details, no medical or support fields. Nothing is sent or stored, and no follow-up exists. The Famly form stays linked.
