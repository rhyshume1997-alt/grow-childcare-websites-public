# Design Experiment Rev 1 (Wedding)

Internal design experiment for Rhys (brief of 9 Dec 2026, with the Lead's notes: private repo, branch `claude/pensive-planck-lo93y0`,
`docs/lesley-experiment-rev1/BRIEF.md` and `Local_Business_Site_Design_Playbook_v4.md`). Not for Lesley, not for launch.

- Branch `wedding/experiment-rev1`, from `wedding/options` @ `e7f83f2`. Pushed only to the public repo's explicit URL. Never merged.
- Only `apps/wedding-creche/` changes. No package or lockfile changes.
- Concept: "Little guests, big memories".

## Hard rules for this branch

| Rule | How it's met |
| --- | --- |
| "Design Experiment Rev 1" on every page | `src/components/ExperimentLabel.astro`, a slim strip at the very top of every layout (and `/admin`) |
| Enquiries simulated whatever the env says | `src/lib/experiment.ts` forces the form props off (no live form, no Turnstile, no live calendar). `api/_lib/experiment.mjs`: every function's Vercel entry ignores `process.env` (no Resend, no Turnstile, no store), so `/api/enquiry` answers "not live", `/api/availability` 503, `/api/admin` "not set up" |
| Booking system off | Same: no store is ever read, and the calendar never asks `/api/availability` |
| noindex on every host | Every page's robots meta is `noindex, nofollow` whatever `SITE_ENV` says; `robots.txt` always disallows `/`; `vercel.json` still sends `X-Robots-Tag` noindex for every host |
| Today's copy, nothing invented | All words come from the current content files. Missing facts stay hidden. No placeholders brought back |
| Only approved photos | There are **no approved wedding photographs** in the repo (`FACTS-NEEDED.md`: `wedding_creche.event_photos`, `wedding_creche.team_photo`). So: no photos, and no empty photo frames. The opening is built from the stationery itself. Outstanding |
| Emil and Impeccable | Press scale(0.97), 160ms, no `transition: all`; hover only on hover-capable pointers; reduced motion respected; equal heights in a row; 80px section rhythm on desktop, 48px on phones |

Tests that prove the safeguards: `test/experiment.test.mjs`.

## Creative decisions

Each is a decision, made without asking, per the brief.

1. **The page is a wedding stationery suite laid on a table.** The opening is the invitation itself, with the envelope behind it (blush, flap open) and the "at a glance" enclosure card tucked against its edge. The sections that follow are the other pieces of a suite, each with a job: a letter (the welcome), a ruled register (the credentials), the order of service booklet (what we provide), the seating plan (kept), the breakfast menu (what we get up to), a price list without prices (the packages), a folded place card (The Little Guest Experience), and the reply card (the calendar and the form). This is a recomposition, not a re-skin: the old page was a run of centred sections and rounded cards; the new one has one object per section.
2. **No photographs.** The brief asks for larger photography, but no wedding photograph is approved (see Outstanding). The CASS photos show after-school children, so they are not used. Instead of empty frames, the opening is made immersive by the paper objects themselves, at a larger scale. The polaroid placeholder is gone from the default build (the review build keeps its "Photo to follow" marker).
3. **Paper and linen, drawn, not pictured.** A fine SVG grain on the page and cards, and a faint linen weave on the champagne bands. Both are data URIs: no images, no gradients, no glows, no glass.
4. **Palette.** The site's ivory (`#f9f4ec`), champagne (`#efe4d3`, deep `#d8c4a5`), cocoa (`#493b35`) and the blush the date card already used (`#f1e1d8`, deep `#c99f8a`). Nothing new; the blush is promoted from an accent to a surface (envelope, booklet cover, place-card band, next-steps slip).
5. **Type.** EB Garamond everywhere, larger and calmer (display headings up to 4.4rem, ledes larger). Script only in the logo (header and footer), as the house tests already require. No italics, capitals or small caps as decoration. The brand lockups I first put on the invitation and booklet were removed: the logo is already in the header, and they pushed the main button below the fold.
6. **Printed corners.** `--ui-radius` 6px to 2px, for every version (one radius site-wide is a house rule). Cards read as cut card, not app tiles. Buttons stay solid cocoa, 48px, with the existing press.
7. **One rule, not frames in frames.** Each card has one fine champagne border and a soft lift shadow. I tried inset double rules first; they break the "no frame inside a frame" standard, so they went.
8. **Repetitive cards removed.** Packages, the audiences ("Couples aren't the only ones...") and the cost factors on Our childcare are now ruled rows (heading left, words right); the credentials are a numbered register; how it works is a written timeline. Card grids remain only where the content is a pair to compare (crèche or babysitter), where equal heights help.
9. **The enquiry action stays in reach.** The sticky header keeps "Make an enquiry" on every page; the opening's "Book your date" is above the fold from 360x740 to 1920x1080 (checked: 1280x720 included). No extra floating bar.
10. **The closing is the back of the envelope**: cocoa, a flap, and a blush seal with a serif W (no script, no icon).
11. **The footer is the back cover**: cocoa board with a blush rule. (A light footer was tried and rejected: the footer's text is ivory.)
12. **Inner pages** get a printed title page (larger heading, a fine double rule under the head) and a text index instead of pills on Our childcare. The service menu, the comparison and the enquiry form become paper cards on linen; "What happens next" is a blush slip beside the reply card.
13. **The calendar keeps its phone fit** (320px safe, biggest tap target that fits); it now sits on a paper card.

## Preserved

- Every word on the site (content files untouched). Every section of the home page in the same order, and every hook the tests and scripts rely on (`data-invite-card`, `data-order-of-service`, `data-seating-board`, `data-credentials`, `data-audiences`, `data-faq-chat`, `data-booking-section`, `#book-your-date`, `#enquire`).
- The seating plan, its interactions and its card (unchanged component). The order of service icons. The calendar and its mobile fit. The enquiry form and its steps, validation and simulated send.
- The sticky header, the footer content, the registration line, noindex, the redirects, the simulated success.
- Press feedback scale(0.97) at 160ms on an ease-out curve; hover only for fine pointers; reduced motion: no transitions at all.
- 80px section rhythm on desktop and 48px on phones, one heading-to-content gap.

## Changed

- `src/views/OneHome.astro`: new markup for the suite (see decision 1). The old scoped styles are replaced by `src/styles/experiment.css`.
- `src/styles/experiment.css` (new, loaded last, scoped to the one design): palette, textures, every section, Our childcare, Enquire, page heads, footer.
- `src/styles/system.css`: `--ui-radius` 6px to 2px.
- `src/components/ExperimentLabel.astro`: uses each version's body font, so Plain still downloads no web fonts.
- Tests updated where they pinned the old look (not behaviour): `as-is` (no empty photo frame), `home-copy` (audiences selector; no polaroid in the default build), `design-review` (the statement split without a photo; costs as rows; the review-build marker kept), `ui-system` (2px radius on buttons and the place card).

## Outstanding

- Approved wedding photographs (and consent) for the larger photography the brief asks for. None exist yet (`wedding_creche.event_photos`, `wedding_creche.team_photo`).
- Lesley's section 11 requested changes are CASS items, not wedding ones: nothing from that list applies to this site, so nothing is outstanding from it here.
- "Website Creative Director Master", "Website Master Standards" and "Website Consistency Auditor" were not available (Lead's note 2).
- A real look at the Designed and Plain versions: they share the new 2px corner but were otherwise not redesigned (the one design is the experiment).
- Known flake under load: `versions.spec` "the same enquiry pathways" (plain) can time out waiting for hydration in the full run; it passes on its own (3/3). Also the older `lesley.spec:72` on the review build.

## Progress log
- Safeguards done and tested (`test/experiment.test.mjs`, 2/2): label on every page, forced simulation, booking off, noindex,
  robots.txt closed. `test/enquiry-live-build.test.mjs` removed (its live builds can't happen here); the handler unit tests
  (`enquiry-live`, `bookings`, `turnstile`) still test the handlers' own logic, which only an explicit test env can reach.
- Baseline screenshots of the current version: taken (360 to 1920), outside the repo.
- Styles written (`src/styles/experiment.css`); suite screenshots compared with the baseline at 360, 390, 768, 1440 and 1920, no sideways scroll on any page.
- Revised after review: footer back to cocoa (light footer unreadable); inset double rules replaced by one border (frame-in-frame rule); hero tightened so the main button is above the fold at 1280x720; timeline numbers moved out of absolute positioning; timeline pinned to one column below 56rem (it fell into a lopsided two-column grid at 768).
- Gates: see the commit message for the exact commands and results.
