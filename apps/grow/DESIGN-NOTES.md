# Grow: design notes (revision 2, 2026-11-29)

Brief from the owner, drafted in the Lesley Manson chat: Grow is the parent brand, so it should be the most **established, sophisticated and understated** of the three sites, compact and professional. Fonts and palette below are **proposals, not client approved**.

## Typography

### What I inspected first (the live Grow site, captured 2026-11-28)

The client said she likes the original Grow font, so I mapped which face the current page uses for what (from `docs/discovery/grow/evidence/live-snapshot-2026-11-28/home.html`):

| Face | Where the current site uses it |
|---|---|
| **Libre Baskerville** | The **"Grow Childcare" wordmark** in the header and hero, and the "More" and "Learn More" links |
| Italiana | The old H1, "Bespoke childcare services for weddings and events" |
| Gentium Basic | Section headings ("About Us", "What we do") |
| Quicksand (rounded sans) | Body text and the price list |
| Cabin, Sofia | Loaded, with no visible use found |

### Decision

- **Headings and the wordmark: Libre Baskerville.** It is the face the original brand already uses for its own name, so this is a return to the original, not a new choice. Likely the font she means. It is still **to confirm with Lesley**.
- **Text, navigation and buttons: Spectral** (proposed in the brief, not on the current site). It pairs well with Libre Baskerville: lighter, more even colour, good at reading sizes, with a real italic. I used its italic for the lede and for Wedding Crèche Scotland's heading.
- **Removed:** Quicksand (the rounded sans, as asked) and Italiana. Gentium Basic is not used. Spectral covers its job.
- Sizes: body 18 px at 1.65 line height, H1 up to about 66 px at 1.13, natural proportions, no letter-spaced capitals on long text.
- Licences: both are **SIL Open Font Licence 1.1** (copyright files checked in `node_modules/@fontsource/*/LICENSE`), self-hosted from `@fontsource`, no Google Fonts request. Commercial use and self-hosting are allowed. Recorded in `ASSET-LICENCES.md`.
- Four faces are **preloaded** (Libre Baskerville 400, Spectral 400, 500 and 400 italic) so text does not reflow when they arrive. Lighthouse caught a layout-shift regression without this (see `TEST-EVIDENCE.md`).

## Palette (proposed)

| Token | Value | Use |
|---|---|---|
| Warm chalk | `#FAF7F0` | Page background |
| Pale eucalyptus | `#E4E6D5` | Alternate sections, the CASS window |
| Muted sage | `#A8B49B` | Hairlines and ornament only |
| Botanical green | `#536F59` | Control borders, labels on chalk, hover fills |
| Deep evergreen | `#233D32` | Text, primary buttons, the Wedding panel, the footer |

Measured contrast: evergreen on chalk **11.0:1**, evergreen on eucalyptus **9.3:1**, chalk on evergreen **11.0:1**, botanical green on chalk **5.2:1**, sage on evergreen **5.4:1**. Two limits follow from the numbers. Botanical green on eucalyptus is **4.4:1**, under 4.5, so it never carries text there (I changed link hover to a thicker underline for that reason). Sage on chalk is **2.0:1**, so it is decoration only.

Sections alternate chalk and eucalyptus, with the evergreen footer closing the page. The differences are deliberately small.

## The hero drawing

- **A botanical engraving, drawn in code.** `lib/botanical.mjs` generates it at build time from the services list. Fine lines, tapered double-line stems with cross hatching, leaves with a midrib, veins and shading, blossoms with petals and stamens. No cartoon shapes, no icons.
- **One branch per service.** The left branch carries broad leaves (Clarkston After School Service). The right carries slender leaves, blossoms and buds (Wedding Crèche Scotland). Adding a service adds a branch, and `motif` in `src/data/services.mjs` picks its foliage.
- **Opaque leaf fills** so overlapping leaves sit in front of one another, as in an engraving. Veins are sized to the leaf's width at each point so none poke through the edge (found and fixed at 2× zoom).
- **Animation.** It grows once, on first view, in about three seconds: the trunk rises, the branches draw, then leaves and blossoms unfold in order. Stems use stroke-dash drawing. Leaves use opacity and a small scale. Frames: `evidence/screenshots/growth/`.
- **Without motion** it is the finished drawing. Reduced motion and no JavaScript both show it complete, with no animation running. These are tested.
- **Never gates the links.** The service links are plain HTML in the first screen, independent of the drawing. The drawing is `aria-hidden`.
- **Desktop:** in the empty right half of the hero. **Mobile:** recomposed under the headline and links, sized so that at 360 by 800 and 390 by 844 the headline, both service links and the whole drawing are in the first screen with no scrolling (tested).

## Buttons

Square corners (2 px) instead of pills, a 1 px border with a **second hairline set inside it**, Spectral 500 at 17 px, a fine 1.25 px arrow, and a quiet press at 98.5%. Primary is evergreen, secondary is outlined, and a light variant sits on the dark panel. On phones the hero links and the form button are full width, so they align with the form controls. Hover styles apply only to real hover devices.

## Each sister business has its own look (a proposal)

| | Clarkston After School Service | Wedding Crèche Scotland |
|---|---|---|
| Panel | Chalk page, evergreen rule with a second fine rule inside (a ledger) | Deep evergreen, chalk type |
| Window | Square, eucalyptus | Arched |
| Heading | Libre Baskerville roman | Libre Baskerville italic |
| Plant | Broad leaves | Slender leaves and blossoms |
| Button | Outlined | Outlined in chalk |

These are Grow's own treatment, driven by `theme` and `motif` in `src/data/services.mjs`. They are **not the sister sites' brands**. The CASS and Wedding Crèche builders own those identities, so these should be aligned with them before anything is shown to the client.

## Forms

Every control has one width, one left edge, a minimum height of 48 px and a 17 px font, so iOS does not zoom. The select is restyled to match the inputs. The button is full width on phones. Tested at 360, 390, 768 and 1440.

## Preserved

SEO (titles, descriptions, canonicals, sitemap, robots, JSON-LD unchanged), the simulated enquiry and its analytics events, the service links, the facts register and its flags, and the private-prototype restrictions. `vercel.json` still sends `noindex` and keeps `main` deployments off. **Nothing has been deployed**, so there is no preview to protect yet. Deployment Protection must be on before any preview goes up.

## Inspiration and licences

- No third-party component, image or code is used. The drawing is generated code written for this project.
- Motion, 21st.dev and Tobias Donadon remain **unreviewed** (the hosts return 403 from the sandbox allowlist, and the owner has decided to leave that blocked). I reviewed motion only against the local Emil Kowalski skill: strong ease-out, short press feedback, hover gated for touch, nothing animated that doesn't need it.
- No animation library is installed.

## Known limits

- The service windows say "Approved photograph to come". Real, consented photographs are still needed.
- The wedding card has no outbound link until its domain exists.
- The amber flags make the prototype busier than the finished site will be.
- At tablet width (768) the hero stacks, with the drawing centred under the links.
