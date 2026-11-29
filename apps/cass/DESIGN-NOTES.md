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

## Staff (signature component 02): static list first

- `Managers.astro` is a plain list of six badge-shaped entries. It is the real content and stays the accessible default, with contact routes in plain HTML. Each shows "Photo to be approved" and a name gap. **No real names, photographs or demonstration staff.**
- `TeamLanyardRail` is **not** copied in. Its author and licence are unverified (`docs/discovery/cass/lanyard-review.md`, SHARED-REQUESTS 6). When cleared (`cass/lanyard`), the plan from that review applies: mount it as a React island with `client:visible` over this list in a container with reserved height, remove the fake QR, barcode and ID numbers, no autoplay, replace the em dash in the caption, "Tap or press Enter" wording, and map or port the Tailwind and shadcn tokens to the CASS palette. Keep the roving tabindex, `aria-live` caption and reduced motion snap. Test drag, touch scrolling, flip, keyboard, focus, reduced motion and frame rate.

## Life at CASS noticeboard

Printed-photograph frames with a tape strip and a slight tilt, driven by `src/data/noticeboard.json`. It is **empty, so the section does not render**. An entry needs a file, alt text, a caption and who approved it. `CASS_NOTICEBOARD_DEMO=1` at build time shows four blank labelled frames for review only (`evidence/screenshots/preview-noticeboard-demo-*.png`). No stock photographs and no invented activities.

## Motion budget

Nothing animates before the call to action. The only motion is the directory opening, the chevron turn, a 150 ms button response and smooth anchor scrolling, all switched off for `prefers-reduced-motion: reduce`. The lanyard, when it arrives, is the single signature interaction.

## Facts, marks and the production guard

Every business fact renders through `CassFact.astro`, which reads the one register (`facts/business.yaml`, per-service facts under `cass.directory`) with the lead's `resolveForRender`. `CassFact` is only a presentation layer: it gives compact tags, a dotted-underline form for running text and a tag-only form for gaps, none of which the shared `<Fact>` offers (it prints a long bracketed label). It adds no data and no logic of its own. Unconfirmed facts show a red tag (or a dotted underline in running text). Conflicts and gaps show a tag and never a value. A production build stops while any rendered fact is unverified (tested). The footer explains the marks. The final site, with verified facts, shows none of them.

## Enquiry

One form on `/` and `/contact-us`. The service picks the simulated route from `facts/routing.yaml` (six services, holiday club, working with us, general). `?service=` preselects. No file field, no child details, no medical or support fields. Nothing is sent or stored, and no follow-up exists. The Famly form stays linked.
