# Audit follow-up (audited commit c206480): findings, changes and proposals

Source: the approved scope refinement relayed from the website audit. The Website Master Standards Rev 1, Website Consistency Auditor Rev 3 and the audit report themselves were not available in this environment, so each finding below was re-measured from the live build and judged against the instructions as written.

## Implemented
| Finding | Result |
|---|---|
| **G-01** "Send enquiry (simulation)" on the chooser, 21px tall | **Confirmed and fixed.** It is the chooser's simulated contact form button (a real preview control; it still only simulates, nothing is sent). Cause: the chooser loaded `plain.css` but not the shared `ui.css`, so the button had lost its styling. The chooser now loads `ui.css` and `PressFeedback`. Measured 54px tall, 4px corners, at 360, 390, 768, 1024, 1440 and 1920, no sideways scroll. Wording, colours and behaviour unchanged. |
| **G-06** list capitalisation and fragments | **Five small standardisations** (meaning and facts unchanged, no official business name touched): About "at a glance" values all start with a capital (display only; the register wording is unchanged); management team contact links read "Contact the director / Contact HR and training / Contact office administration" (were "Contact Director / Contact Office administration"); the enquiry type list is parallel ("General question", "School, professional or partner enquiry"; were "A general question", "A school, professional or partner enquiry" beside bare topics); email is listed before phone on the home, contact and footer blocks (home had phone first); "grown ups" is now "grown-ups". Left as they are on purpose: the lower case comma lists of values, the fragment checklist on Training ("To be supplied by the team"), link titles that match their page headings, and the marker wording (each marker means something different). |

Files changed: `src/pages/index.astro`, `src/styles/ui.css`, `src/data/enquiry.mjs`, `src/data/services.mjs`, `src/data/team.mjs`, `src/views/Team.astro`, `src/views/HomeSimple.astro`, `tests/grow.spec.mjs` (3 new tests), and this file.

## Investigated only (no change made)
- **G-02, the 33px marker controls:** these are the preview version bar and its View switch (Plain | Designed | Mix, Annotated | Clean | Notes). Preview furniture, documented as preview only, removed at launch with `GROW_SWITCHER=off`, not part of the production design. Left unchanged. (The measured height is 33px on every version.)
- **G-03, 12.48px (Designed) and 12.8px (Mix) text:** 12.48px is the "Childcare" half of the Designed wordmark lockup (`.brand-sub`, brand identity, repeated in the link's accessible name); 12.8px is the preview banner "Private prototype. Draft copy. Amber = unconfirmed." (preview annotation, hidden by the Clean view, contrast about 7:1 on Mix). Neither is body copy. No readability failure demonstrated, so no change and no global size increase. Other sub-14px text is the marker pill (13px), photograph captions, the small uppercase footer headings and the at-a-glance labels (13px): annotation or small print.
- **G-05, repeated WebSite JSON-LD:** every block parses. Two types are used: `Organization` (home and About, with an `@id`) and `WebSite`, no page repeats a type, and both declare only the name "Grow Childcare" and the home URL; there is no conflict, no unverified fact and no unapproved type. Left unchanged. (Optional, not a defect: give `WebSite` an `@id` and link it to the Organization; it is in the shared `@grow/seo` package, which the lead owns.)

## Held back (not built)
- **G-04 proposed metadata (for approval):**
  - Contact: title `Contact Grow Childcare | Enquiries, careers and training`; description `Contact Grow Childcare: general enquiries to office administration, recruitment and training questions to HR. Families should use our two childcare websites.` (The current description, "Choose a service and we'll send you to the right team", is out of date.)
  - Staff: title `For existing staff | Staff contacts and signposts | Grow Childcare`; description `Signposts for people who work with Grow Childcare, and how to ask office administration or HR. This is not a staff portal and has no sign-in.`
  - "draft placeholder" occurs in: the footer link "Privacy notice (draft placeholder)" in `SimpleShell.astro` and `DesignedLayout.astro` (35 built pages, 41 occurrences in total), and the Privacy page title and meta description (`views/Privacy.astro`, three versions). The page body also says it is a placeholder. All stay until the client confirms the privacy notice and a compliance review is done; nothing here implies approved legal content.
- **G-06 names:** no official name or capitalisation changed. To confirm with the client: "Clarkston After School Service" (and whether "Ltd" belongs), "Wedding Crèche Scotland" (accent, capital C), and the abbreviation "CASS" used in the register wording on About.

## Not covered by this round
Photographic contrast (no photographs are used yet), hover and pressed states, screen reader and real-device keyboard checks, reduced motion on a real device, and an editorial read of every page by a person. The editorial review above is a read of the Plain text, which all three versions share, plus the scan of every list; it is not exhaustive.

## G-07 (approved): "Register my interest" on the Designed careers page
- **Applied (own commit):** on a light band the primary button is evergreen with a chalk label (`.band form.enquiry button` in `designed.css`, existing tokens only). Dimensions, alignment, type, spacing and press behaviour are unchanged. Plain and Mix are not touched; the dark and green forms keep the chalk button. Only the careers form sits on a light band.
- **Measured contrast (WCAG):** chalk label on evergreen 11.0:1 (needs 4.5); evergreen button against the chalk band 11.0:1 (needs 3); keyboard focus ring (`#8a5a00`) against the chalk band 5.54:1.
- **States checked** (test and screenshots at 390 and 1440, `evidence/audit-followup/g07-btn-*`): resting, hover (fill darkens), pointer down (moves 2px, darker), release (back at rest, same size), keyboard focus (3px ring).
- **Field borders: NOT applied.** The sage token (`--sage`, `#a8b49b`) fails: 2.03:1 against the chalk band and 2.15:1 against the field fill (needs 3:1). **Proposal for approval:** use the existing `--green` token (`#536f59`), a 1px border on the fields on the light band only: 5.18:1 against the band and 5.50:1 against the field fill.
- The off-screen skip link is unchanged: it is off screen at rest and appears with a 2px outline on keyboard focus.

## Contrast pass: header navigation and every button, in every state
Measured with a script that forces rest, hover, keyboard focus and pressed on every nav link, brand link, button and form button on six pages of each version at 390 and 1440 (2,152 measurements), compositing semi-transparent fills over what is behind them. Targets: text 4.5:1, non-text edge 3:1, focus ring 3:1.

- **Header navigation (About, Careers, Training, For families, Contact):** the text measured 11.0:1 on the dark green in every state, so the text itself was not low. The probable cause of the audit overlay warning is the Designed underline, which was drawn as a sage `background` gradient on the link: a checker that reads a gradient on the link compares the chalk text with sage. It is now a real 2px chalk line (a pseudo-element), and the link has no background image. Designed nav underline: before a 1px sage gradient background (5.42:1 against the header, and chalk text over a sage gradient reads as about 2.03:1 to a checker); after a 2px chalk line (11.0:1). Same slide-in on hover, focus and for the current page; reduced motion removes the slide.
- **One real failure found and fixed:** the Mix brand link ("Grow Childcare") turned dark green on the dark green header when hovered or pressed (1.21:1) because the generic link hover colour won. It now stays chalk on hover.
- **Everything else passes** in all three versions and all four states, with no change needed: primary buttons, secondary buttons, form buttons, the preview bar and the skip link.

| Version | Control | Worst label or text contrast, before | after | Worst edge (non-text), after | Worst focus ring, after |
|---|---|---|---|---|---|
| designed | brand | 11:1 (rest) | 11:1 | n/a | 11 |
| designed | nav | 11:1 (rest) | 11:1 | n/a | 11 |
| designed | primary | 6.18:1 (active) | 6.18:1 | 5.18 | 5.18 |
| designed | secondary | 5.43:1 (active) | 5.43:1 | 10.09 | 5.25 |
| mix | brand | 1.21:1 (hover) | 11:1 | n/a | 8.33 |
| mix | nav | 11:1 (rest) | 11:1 | n/a | 8.33 |
| mix | primary | 11:1 (rest) | 11:1 | 9.29 | 4.68 |
| mix | secondary | 7.55:1 (active) | 7.55:1 | 11.76 | 5.93 |
| plain | brand | 13.58:1 (hover) | 13.58:1 | n/a | 4.72 |
| plain | nav | 10.04:1 (rest) | 10.04:1 | n/a | 4.72 |
| plain | primary | 10.04:1 (rest) | 10.04:1 | 8.97 | 4.22 |
| plain | secondary | 6.48:1 (active) | 6.48:1 | 10.04 | 4.72 |

Evidence: `evidence/audit-followup/nav-*` (before and after, rest, hover, keyboard focus, brand hover, at 390 and 1440). Tests: "contrast: navigation and every button, in every state" (header text at rest and hover, no gradient on nav links, underline 3:1, brand hover, label 4.5:1 and edge 3:1 for every button at rest, hover and pressed).

## "For people who work with us, or would like to." (home, Work with us)
- **Cause:** only in Designed. The three plates below draw their top rules as borders, and the heading's lede line had no space before them (0.7px at 360, 390 and 1440; 2.4px with text at 200%), so the sentence and its Draft marker sat on the rule segments and across the gap between them. Plain and Mix have no rules there and were already clear (16.7px or more).
- **Fix:** one rule in `designed.css`, `.section-head + .plates { margin-top: 2.25rem }` (the plates' own row gap), which touches only that heading followed by plates. Now 36.7px clear at 360, 390 and 1440, and 74.4px with text at 200%. Plain and Mix unchanged. Test: "Work with us (home)". Evidence: `evidence/audit-followup/work-with-us-designed-*`.
