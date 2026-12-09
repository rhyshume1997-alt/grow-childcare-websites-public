# Grow: design notes (creative revision 3, 2026-11-29)

Brief (owner, drafted in the Lesley Manson chat): Grow is the parent brand, so it should feel **elegant and established, warm, personal and down to earth**. It must not read as AI generated: no generic templates, stock icons, gradient blobs or vague marketing lines. **Fonts and palette are proposals, not client approved.** Functionality, service links, enquiry behaviour and SEO foundations are unchanged.

## What I inspected first

The revision 2 build (Libre Baskerville headings, Spectral text, chalk hero, two framed panels), the live Grow site's typography (see below), and the source pack's creative, SEO and attention guidance. I kept everything that worked (the simulated enquiry, the service data, the facts register, JSON-LD, sitemap and robots, the tests) and rebuilt the visual layer.

## Typography: compared before choosing

Full write-up with measurements, licences and screenshots: `evidence/type-comparison/README.md`.

- **Original brand type.** The live Grow site sets its **"Grow Childcare" wordmark in Libre Baskerville**, its old H1 in Italiana, section headings in Gentium Basic and body in Quicksand (the rounded sans, now removed). Lesley said she likes the original, so Libre Baskerville was the baseline.
- **Compared** on real site copy at real sizes, on evergreen and chalk, desktop and mobile: Libre Baskerville, Libre Caslon Display, Baskervville and Instrument Serif for headings, over Spectral. Then Spectral, Newsreader, Source Serif 4 and Source Sans 3 for text.
- **Chosen:**
  - **Headings: Baskervville** (regular and italic). Warmer and lighter than Libre Baskerville, a true italic, and it holds up at 20 px on mobile.
  - **Wordmark: Libre Baskerville**, in the header only. It keeps the original brand face Lesley likes. One CSS variable swaps it.
  - **Text, navigation and buttons: Spectral** (400, 500, 400 italic).
- **Rejected:** Instrument Serif (the condensed display serif now common on generated sites, and cramped at small sizes), Libre Caslon Display (beautiful at headline size, spindly at 20 px, no real italic).
- **No bold anywhere.** Headings are weight 400. The heaviest weight in use is 500. A test checks every page. No rounded or playful lettering loads (a test lists the loaded font families).
- **Licences:** all SIL OFL 1.1, self-hosted from `@fontsource`, no third-party request. Recorded in `ASSET-LICENCES.md`.
- **Loading:** six woff2 files, about 122 KB, `font-display: swap`. The five used above the fold are preloaded. Layout shift is 0.000 on every page.
- **Mobile readability:** 18 px body, 20 px smallest heading, nothing running below 15 px. Measured x-heights are in the comparison.

## Colour and sections

The five proposed colours, used with stronger steps between sections: **deep evergreen** (header, hero, the Wedding Crèche band, footer), **chalk** (services head, the CASS band), **pale eucalyptus** (About), **botanical green** (the contact and enquiry section), with **sage** for hairlines and labels on the dark ground.

| Pair | Contrast |
|---|---|
| Evergreen on chalk | 11.0:1 |
| Chalk on evergreen | 11.0:1 |
| Evergreen on eucalyptus | 9.3:1 |
| Chalk on botanical green | 5.2:1 |
| Sage on evergreen (labels) | 5.4:1 |
| Botanical green on eucalyptus | 4.4:1, so **never used for text there** |

**Texture.** A very faint paper grain on the dark, green and eucalyptus sections (SVG noise, about 1 KB). Two things I learned:

1. **Colour of the fibres matters for contrast.** Light fibres on the green section lowered chalk text from 5.2:1 to 4.45:1 (Impeccable's pixel-sampling detector caught what axe's flat-colour check could not). The green section now uses dark fibres.
2. **It must not be a background image.** Lighthouse showed mobile LCP rising from 1.2 s to 2.3 s (Contact 3.2 s), and named the *section* as the LCP element. A large `background-image` becomes an LCP candidate, and the noise was slow to paint. A pseudo-element did not help (its image is attributed to the section). Using the same noise as a **CSS mask**, coloured by the section, fixed it: **LCP equals FCP on every page again**.

No gradients are used for decoration (a test checks that only the one-pixel nav underline uses one), and no pill shapes (a test checks every control's radius is 3 px or less).

## The growing plant (signature interaction)

A bespoke botanical engraving, generated in code (`lib/botanical.mjs`, rendered by `lib/plant-svg.mjs`). Fine lines, tapered double-line stems with cross hatching, leaves with a midrib, veins and shading, five-petal blossoms with stamens. Curved, asymmetric branches, secondary twigs and an opposite leaf pair for rhythm. It does not read as an org chart: one stem divides organically and the two branches have different foliage.

**Sequence** (one run, about 3.9 s, no loop; times from the generator for the two services):

| Time | What happens |
|---|---|
| 0.00 s | A small almond **seed** appears, with a few fine lines of soil |
| 0.35 to 1.55 s | A **stem** grows up from the seed |
| 1.15 to 2.55 s | The **left branch** (Clarkston After School Service) grows out |
| 1.37 to 2.77 s | The **right branch** (Wedding Crèche Scotland) grows out, staggered behind it |
| 1.5 to 2.8 s | **Twigs** start from each branch as it passes them |
| from 1.6 s | **Each leaf unfolds** (scale and rotation from folded against the stem) at the moment the stem reaches it. Not a fade |
| about 2.4 to 3.6 s | **Blossoms** open petal by petal (90 ms apart), then the stamens |
| 2.7 s and 2.9 s | The **printed labels** appear with their leader lines, last |

The finished plant then stays as a permanent part of the hero.

- **Lightweight.** Plain SVG: stroke-dash drawing for stems and leaders, transforms and opacity for leaves, petals and seed. No library, no extra dependency, no 3D. It starts when the hero is visible and never delays content or links.
- **Does not hurt LCP.** Lighthouse: LCP equals FCP on all 12 runs (see `TEST-EVIDENCE.md`).
- **Reduced motion, or no JavaScript, shows the finished plant at once**, including the labels. Recorded and tested.
- **Printed labels.** Plate-style captions above each tip with a numeral and a fine leader: "i Clarkston After School Service", "ii Wedding Crèche Scotland". They are pointer-only links (`tabindex="-1"`, inside an `aria-hidden` plant). **The two conventional service links stay visible, keyboard reachable and independent**, in the first screen of HTML.
- **Discreet interaction.** Hovering or focusing a hero service link thickens its branch and brightens its label and leader (and the other way round). Pointer and keyboard.
- **Room for more services.** One branch and one label per service, from `src/data/services.mjs`. Labels are laid out in rows so they never overlap, and the canvas grows headroom as needed. Tested for 1 to 6 services, and rendered for 3 and 4 (`evidence/screenshots/future-services-*.jpg`). The service bands alternate light and dark for any new service.
- **Each section's look is one object.** A service's presentation lives in its `look` in `src/data/services.mjs` (`band`, `frame`, `side`, `heading`), and the markup exposes it as data attributes that the stylesheet follows. To restyle one section, for example if a sister site's own identity changes, edit that one object. Nothing else in the site names a section's look. A service with no `look` alternates the two defaults. This refactor was checked pixel for pixel: the Home and Our services renders are identical before and after.
- **Desktop:** the plant fills the empty right half of the hero. **Mobile:** the full animation is kept and the hero is recomposed. The plant sits directly beneath the two service links, labels above its tips, so headline, links and plant stay together. At 360 by 800 and 390 by 844 the headline, both links, the plant and its labels are all in the first screen with no scrolling (tested). The header also fits one row.

## Service sections: two presentations, not repeated cards

| | Clarkston After School Service | Wedding Crèche Scotland |
|---|---|---|
| Ground | Chalk | Deep evergreen with grain |
| Structure | Window on the left, text right | Text left, **arched** window right |
| Frame | Square, evergreen rule plus a second fine rule outside (a ledger) | Arch with a second arch inside |
| Heading | Roman, numeral "i." | Italic, numeral "ii." |
| Plant | Broad leaves | Slender leaves and blossoms |

The numerals echo the plate labels in the hero. These looks are **Grow's own proposals**, in Grow's five colours. The sister sites' builders own their real identities, and the lead's decision is that alignment goes the other way: each sister site sets its own. If the owner later approves sister accent colours, they would be decorative marks only, never text. Either change is an edit to the `look` object (or a new field in it).

## Buttons and forms

Square-cornered (2 px), a 1 px border with a **second hairline inside it**, Spectral 500, a fine 1.25 px arrow, a quiet 98.5% press. Colours follow the section: chalk on the dark grounds, evergreen on light. Hover applies only to real hover devices. The enquiry form sits on botanical green with paper-coloured fields. **Every control has one width, one left edge, a 48 px minimum height and 17 px text** at 360, 390, 768 and 1440, and the button is full width on phones (tested).

## Copy

Warm and plain, no new claims. Changes this round: "Grow Childcare is the name behind our childcare services" (was "brings together"), removed "its own team" wherever it appeared (unverified), and the contact line now says "Not sure which service you need? Just ask. We'd rather point you the right way than have you guess." Details and questions for Lesley: `COPY-REVIEW.md`. Business history, credentials and company relationships are **not published as fact**: they show as flagged placeholders or are held back, and the production build refuses to render unverified facts.

## Preserved

SEO (titles, descriptions, canonicals, sitemap, robots, JSON-LD), URLs, the simulated enquiry and analytics events, service links, the facts register and its flags, and the private-prototype restrictions. `vercel.json` still sends `noindex` and keeps `main` deployments off. **Nothing has been deployed**, so there is no preview yet. Deployment Protection must be on before any preview exists.

## Inspiration and licences

No third-party component, image or code is used. The plant is generated code written for this project. Motion, 21st.dev and Tobias Donadon remain **unreviewed** (the hosts are blocked and the owner has chosen to leave them blocked). No animation library is installed.

## Known limits

- Photo windows say "Approved photograph to come". Real, consented photographs are needed.
- The wedding card has no outbound link until its domain exists.
- The amber flags make the prototype busier than the finished site will be.
- The Impeccable detector's one remaining finding is `cream-palette` (see `EXCEPTIONS.md`).
- At tablet width (640 to 895 px) the hero stacks, with the plant centred under the links.

---

## Creative revision 3b: the botanical spine (supersedes the hero-only plant above)

The plant is no longer an isolated hero illustration. One continuous stem is the visual spine of the home page and of Our services. It starts in the hero, crosses into the chalk section, and winds down the gutter between each service's window and text. The first branch ends at Clarkston After School Service, the second at Wedding Crèche Scotland. Each branch finishes at a real link, so the drawing and the service sections read as one composition.

**How it is built (no library, no CMS)**
- `lib/spine.mjs` is pure geometry: it turns measured rectangles into waypoints and builds centripetal Catmull-Rom splines, branches, leaves and blooms. The same page always gives the same plant (seeded).
- `lib/spine-svg.mjs` is pure markup.
- `lib/spine-client.mjs` measures the live DOM (so the SVG follows the real page composition at any width), grows a front down the stem as the visitor scrolls, rebuilds on resize and after fonts load, and exposes a small test hook.
- The overlay is `position:absolute`, `pointer-events:none`, `aria-hidden`, and never changes layout or scroll. Ink is light over the dark hero and dark below it (two clipped copies of the same art, because CSS rules do not reach `<use>` instances).
- Reduced motion, and a failed script, show the finished drawing. With JavaScript off the hero keeps its static plant and both services are plain links.

**Branches and labels.** Each branch label is a real `<a class="branch-link">` placed above the service's picture window. Its text and address come from `src/data/services.mjs` (`branchLink`). CASS shows its site's host name. Wedding Crèche Scotland has no confirmed domain yet, so its label reads "Ask about weddings and events" and goes to the Contact route. No production domain is invented. The conventional visible links (hero routes and the button in each section) are separate and unchanged. Hovering or focusing either one highlights its branch.

**Service identities.** Following the owner's brief, the two sections now carry their own proposed palettes (defined once in `PALETTES`): CASS in linen, fern and olive with a terracotta accent used for decoration only, Wedding Crèche Scotland in ivory and blush with a rose label colour and a stationery card. These come from the sister builders' proposals and are not client approved. Text colours are the darker, contrast-safe steps.

**Adding a service.** Add one object to `SERVICES`. It gets a palette key, a look, a branch, a label, a section and a sprig automatically. Geometry is unit-tested for 1 to 6 services in both layouts.

**Mobile.** The stem runs down the left margin (the page gets extra left padding at narrow widths) and each branch reaches in to its label. It is composed for narrow screens, not the desktop drawing scaled down. Desktop mode starts at 56rem.

**Known limits.** The page is short, so growth finishes early: about half the stem grows on arrival and the rest by roughly a fifth of the way down (`evidence/spine-growth-vs-scroll.json`). More services make the page longer and the effect more gradual.

---

## Revision 4: one continuous stem

From the design review: the drawing read as several separate pictures across the background changes. Changes, and only these:
- **One ink.** The stem is drawn once, in a single mid-tone ink (`#6f8f78`, about 3.3:1 on chalk and 3.4:1 on evergreen, decorative only). The earlier light-over-dark and dark-over-pale copies, and the clip at the hero edge, are gone, so the line no longer changes colour at the seam. Branches use the same ink and line weight as the trunk, so each branch is visibly part of the same plant.
- **No competing drawings.** The sprig illustrations inside the service picture windows are removed. The only plant on the page is the main stem. The windows keep their "Approved photograph to come" labels. The static hero plant remains only as the no-JavaScript fallback.
- **Branch ends.** The first branch ends at the Clarkston After School Service label, the second at the Wedding Crèche Scotland label. Both are real links, reachable by keyboard, and the normal visible buttons are unchanged.
- **Destinations.** CASS uses its confirmed address from the site registry. Wedding Crèche Scotland has no confirmed domain, so its branch label links to the Contact enquiry route and carries a visible "Address unconfirmed" flag. No domain is invented.
- Mobile keeps the full stem along the left margin. Reduced motion shows the finished drawing at once.

Evidence: `evidence/screenshots/spine-*.jpg`, `evidence/recordings/spine-scroll-*.mp4` (ends with a click on the Wedding branch link), `evidence/links-check.json` (all four links: where they point, keyboard reach, and where a click lands; the external CASS request is stubbed offline), `evidence/spine-growth-vs-scroll.json`.

---

## Revision 5: the hero plant ("Rooted in care")

From the owner's design notes. The opening screen now shows the relationship between the two businesses without scrolling. Dark green identity, type, botanical line style and the "Growing with families" headline are unchanged.

- **One plant in the hero.** Roots and a shared stem rise from the bottom centre and fork into two substantial branches: left to Clarkston After School Service, right to Wedding Crèche Scotland. Smaller branches (twigs) leave the trunk and each branch, and leaves unfold as the stem reaches them. Each business name is set at the end of its branch as a prominent, real link.
- **Values are the leaves.** Each value is a leaf-shaped label that carries its word along its centre vein, turned to follow the leaf (words on leaves that point left are flipped so they never read upside down). There are no separate handwritten words on stems. The shared values (care, trust, safety, professionalism, experience) grow on the trunk; the first branch carries fun, friendship, confidence, play, belonging and familiar faces; the second carries inclusion, reassurance, flexibility, celebration, personal care and peace of mind. Leaves are sized to their word (the longest, "professionalism", has the longest leaf) so the lettering is 15.5px on the wide plate and 13.5px on the portrait one (about 12.7px rendered at 390 wide), and the unfold animation reveals the word as its leaf opens. Outlines and words take a quiet tint per group (shared: chalk; first branch: fern; second branch: blush), still inside the dark green. Smaller plain leaves and twigs fill the gaps. A placement pass keeps every leaf inside the plate and clear of the other leaves, the stems and the printed names. Lettering uses the existing Spectral italic; no new fonts. With more than two businesses the big leaves run out of room: the generator places what fits and reports the rest in `dropped` (a design limit, tested).
- **Wording is a proposal.** Registration, qualifications, insurance and professional claims need verification before publication. The page carries a visible "Proposed wording" note under the plant and the drawing's text description says the words are proposed. See `FACTS-NEEDED.md`. The values live in `src/data/services.mjs` (`SHARED_VALUES`, and `values` on each service).
- **Links.** The two names link to the same destinations as the branch labels lower on the page: CASS to its confirmed address, Wedding Crèche Scotland to the Contact enquiry, marked "Address unconfirmed" because its domain is not confirmed. No domain is invented. The normal visible route buttons under the headline are unchanged and work with or without the drawing. Hovering or focusing a route button, a name, or a lower branch label highlights the matching branch.
- **Animation.** On load, once: roots, then stem, then both branches, then twigs, with leaves unfolding and words and names appearing as the stem reaches them (about five seconds). Plain CSS animation (delays and durations are written into the markup by `lib/hero-plant.mjs`), so no script is needed. Reduced motion shows the finished plant at once.
- **Mobile.** A portrait composition, not the desktop plate scaled down: both names above their branch ends, wrapped over two lines, with every word readable (at least 12px rendered). At 390 by 844 the headline, both route buttons, both names and both branches are in the first screen; the lower trunk and roots are just below it.
- **Page-length stem.** It stays, and now starts as a small shoot at the foot of the hero, under the hero plant's roots, then grows down through the services as before. The hero plant is the shared stem and the lower vine is a separate, quieter drawing, so the page does not repeat itself.
- **Weight.** Leaves are drawn from a small pool of shapes reused with `<use>`, so the whole home page HTML stays small. Home mobile Lighthouse: performance 100, LCP equals FCP at 1.35 s, layout shift 0.
- **More services.** The generator takes any number of services: with two it forks left and right, with more it fans out and staggers the names. Tested for 1 to 4.

---

## Revision 6: design-check fixes, and connected business links

### Design-check fixes (each investigated, none hidden or switched off)
Measured with `scripts/type-audit.mjs` (contrast against the real background, line height, characters per line, padding in boxes; output in `evidence/type-audit.txt`) and locked in by tests.
- **Low contrast (4 places)**: the private-prototype bar (5.2:1 on its green), the wording note under the plant (5.4:1), the "Approved photograph to come" captions (5.3:1) and the footer headings (5.4:1). All small text now clears 7:1: a deeper bar green, eucalyptus instead of sage for the note and headings, and the section's strong colour for captions. Also checked: the words inside the leaves (SVG text, which automated contrast checks skip) are 8.0:1 shared, 7.1:1 first branch and 7.4:1 second branch against their own leaf fill, after deepening the leaf fills slightly.
- **Tight line height**: two-line headings were 1.18 to 1.2. Now h2 1.32, h3 and service names 1.34, the plant's business names 1.4, buttons 1.4 (the shared `.btn` shorthand had been resetting it to 1.25), the label above each window 1.45, chips 1.4. The home h1 is 1.18: a single large display line on desktop, so its two-line phone case stays compact. The audit still lists it because the measuring tool reads the inner span; it is deliberate.
- **Line length (2 places)**: the wording note under the plant ran about 74 characters a line, and the privacy paragraph 65. The note is now capped at 56ch and prose paragraphs at 62ch.
- **Cramped padding (2 places)**: the amber flags and chips (`.draft`, `.fact-flag`) had 0.1em to 0.2em of vertical padding. Now 0.3em, no wrapping. The audit still lists the legal line in the footer: it is a rule above text, not a box, so nothing is cramped.
- **Layering and animation, checked rather than hidden.** The page-length stem sits over the page by design (pointer-transparent, `aria-hidden`); a test confirms no drawn stem point lands on a heading, paragraph, button, business label or picture window at 390, 768 and 1440. Branch ends overlapped the label arrow (desktop) and the first letter of the label (mobile), so the ends now stop short of the label and the tip leaf is smaller. The hero plant's names sit over the drawing by design; a test confirms no word leaf overlaps a name. The growth animation is CSS-only, runs once and is switched off for reduced motion.

### Connected businesses
- **One destination per business, used everywhere.** `destinationFor()` in `src/data/services.mjs` gives each business one address, and every link on Grow goes through `CrossLink.astro`: the hero route buttons, the two names on the plant, the branch labels, the service buttons, the footer, the About page and the enquiry nudges. A test checks every link to a business on every page has the same address.
- **During development** the links go to the approved options aliases (CASS `https://gcw-cass-options.vercel.app`, Wedding Crèche Scotland `https://gcw-wedding-options.vercel.app`). They open without a sign-in; the `gcw-*-preview` project domains sit behind Vercel Authentication and must not be linked.
- **For launch**, build with `GROW_LINKS=production`. Links then go to the business's own domain from `@grow/config`, and the build stops unless that domain is `verified`. A business with no confirmed domain falls back to the on-site enquiry. Today CASS is `unverified`, so a production build is correctly blocked until the owner confirms it.
- **Wedding Crèche Scotland stays marked "Address unconfirmed"** next to its link in the hero, on its branch label, in the footer and on About, and its section says its production address is still to be confirmed (with a route to ask).
- **Grow's own look.** The footer lists the businesses in Grow's own serif and spacing with a one-line description each, not a shared navigation bar. The sister sites' links back to Grow are theirs to build.

---

## Revision 6b: overlay findings, investigated one by one

The owner's Impeccable Chrome overlay sees the hydrated page after the animation; the CLI gate sees the first paint. Both were run: the CLI detector against the finished state at 1440 and 390 (`scripts/impeccable-post-animation.mjs`, attached over CDP after the plant finishes and the page-length stem is fully grown) reports only `cream-palette`, the documented exception. The overlay's extra checks were reproduced by measurement (`scripts/occlusion-audit.mjs`: every letter of every text is hit-tested for anything painted over it, plus bounding-box overlaps between words and names), which found real problems:
- **Leaf words under other leaves, stems and words (fixed).** Value leaves were checked with three coarse circles, so neighbouring leaf outlines, the branch line and other words could land over a word. Leaves now use five circles following their real width, keep clear of every other stem, and reserve the bounding box of their lettering so no two words overlap even by bounding box. Longest words are placed first. Verified per letter at 1440 and 390 on every page: nothing painted over any text.
- **Near-vertical lettering (fixed).** Some words ran almost straight up a leaf. No value leaf now leans more than 76 degrees from horizontal (tested).
- **Stem and branch ends over label text (fixed).** Branch ends stopped on the label's arrow (desktop) and first letter (mobile); they now stop short with a smaller tip leaf.
- **Hero names over the drawing (intentional).** The two business names are real links set at the branch ends, over the plate by design. No word leaf overlaps a name (tested).
- **Page-length stem over the page (intentional).** It sits above content by design but is pointer-transparent and never over text (tested for headings, paragraphs, buttons, labels and picture windows).
- **"Childcare" in the header at 390 (false positive).** (Resolved) The brand second word was visually hidden on narrow screens and the hit-test saw its unclipped box. With the navigation now on its own row on narrow screens there is room to show the word at every width, so there is nothing left to excuse and the test has no exclusion.
- **Cramped padding, hairline border with wide shadow, side-tab accent border.** Padding on flags and chips was raised to 0.3em earlier. Grow's stylesheet contains no `box-shadow` and no left or right accent borders (`grep` finds none), so the shadow and side-tab rules have nothing to match.
- **cream-palette (documented exception)** in `EXCEPTIONS.md`, unchanged.

---

## Revision 7: Grow as the organisation (recruitment and professional site)

The client has revised Grow's purpose. Grow now represents the wider organisation and serves prospective staff, existing staff and childcare professionals. Clarkston After School Service and Wedding Crèche Scotland remain the customer-focused websites. The dark botanical identity, type and the animated plant are unchanged.

**Structure.** Home, About (the organisation), Careers, Training and development, Meet the management team, Professional partnerships, For existing staff, Our services (the two customer websites), Contact, Privacy. The header carries five links (About, Careers, Training, Our services, Contact; on narrow screens they take their own row under the name). The footer is the permanent navigation to every section and to both businesses.

**Hero.** "Growing with families." stays, with the plant: central stem, two branches, value words inside the leaves, the two business names as links. Two clear routes are added without crowding: two buttons ("Careers at Grow", "Professional enquiries") directly under the headline, and the family links ("Looking for childcare for your family?") reduced to a quiet line of text links. On desktop the whole plant, roots included, is still in the first screen at 1440 by 900. On phones the plant follows the headline and both business names and the branches are in the first screen; the buttons and family links follow the plant.

**Home order.** Hero, then one editorial introduction ("One organisation, two services") which explains the relationship and leads straight into the two business bands where the page-length stem runs, then Work with us (careers, training, the management team), professional partnerships and existing staff, then the enquiry form. The page-length stem still starts under the hero plant's roots and still ends at the two businesses.

**Organisation (About).** Where we started (2014 and the history sentence, both from the register and flagged unverified), how the pieces fit together (Grow Childcare is the organisation behind both services, each with its own website, links to both) and who the site is for. Whether the services are separate companies or branches is not known, so the page says it is still to be confirmed and does not claim a structure. Company details show the register's flagged values, with the legal entity marked missing.

**Careers.** Four editorial plates (working within childcare, career development, the working environment, staff training), then Available roles, then Recruitment enquiries. Vacancies are an editable layout: `VACANCIES` in `src/data/careers.mjs`, rendered by `lib/vacancies.mjs`. An entry shows only if `approved` is true and `source` names who approved it and when; salary, hours and closing date show only if supplied. With none approved (today) the page offers a general expression of interest and says no vacancies are listed. Nothing states a salary, qualification, benefit or vacancy.

**Training.** An approach section with no courses, qualifications or accreditations, a visible list of what the team still needs to supply, and a route to HR.

**Meet your team.** One team photograph (a marked placeholder until approved: adults only, no children) and one warm draft line, on `/team`. No names, roles, biographies, social details or per-person cards, as the client asked (`src/data/team.mjs`, same approach as CASS).

**Partnerships.** Schools, childcare professionals, potential partners, other organisations; factual, no partners named, one professional-enquiry route.

**Existing staff.** `src/data/staff.mjs` lists approved existing resources only. None are supplied, so the page says so. No portal, sign-in, documents, training platform or HR system, and the page says it is not a staff portal.

**Enquiries.** Four selectable routes (general, recruitment, training, professional) plus links out to the two customer businesses, which are never emailed from Grow. Simulated by default; live emails through Resend are built and switched off (`api/enquiry.mjs`, `ENQUIRY-GOING-LIVE.md`): every route's mailbox is a private setting, none is in the repository.

Revision 7 note: the Baskervville italic face is now preloaded with the other fonts. Without it the large italic numerals on the careers page swapped late on phones and caused a layout shift of 0.001; with the preload every page measures 0.

---

## Revision 8: nothing internal reaches the client

The shared `<Fact>` showed the register's internal source note as a hover tooltip ("owner brief", "source pack Rev 1, Grow builder.md", and so on). The lead's shared fix is on `lead/fact-client-labels`. Grow does not wait for it: `src/components/Fact.astro` and `ContactLink.astro` use `lib/client-labels.mjs` (the same four wordings: not supplied yet, taken from your current website, draft wording for your approval, your current website gives different answers), and a hidden value shows "To be supplied" instead of the register's internal path. The register itself is unchanged. The test "nothing internal reaches the client" scans the whole built output (every html, xml, txt, svg and json file: visible text, title, aria, alt and data attributes, HTML comments) for the words owner, brief, builder, source pack, project lead, Rhys, discovery, file names, fact paths, conflict and decision IDs, and checks every hover note is one of the four client-safe wordings. Before the fix the scan found "owner brief. Not stated on any live site." and "source pack Rev 1, Grow builder.md" in the home page.

Revision 8b: a missing fact placeholder can no longer push the page sideways (`.fact` and `.fact-flag` wrap; regression tests at 360, 390 and 768 with both the old and the new placeholder wording). The occlusion audit adds its stylesheet as a constructable stylesheet so it also runs under a strict style CSP (adopted from the technical-review session).


---

## Revision 9: three versions on one link (`grow/options`)

Lesley can look at three versions of Grow on one address and flip between them. See `OPTIONS.md` for the whole picture, including how to remove the switcher at launch.

- **`/` choose a version**, then **`/plain`**, **`/designed`** and **`/mix`**, each with the same ten pages (`/plain/careers` and so on). A small bar at the top of every page (Version: Plain | Designed | Mix) switches to the same page in another version. It is preview-only: one component and one stylesheet, switched off by `GROW_SWITCHER=off`.
- **Designed** is the current design exactly as it was on `grow/pr`. Its stylesheet is byte-identical (same content hash); the only differences in its HTML are the `/designed` link prefix, canonical addresses and the switcher bar. Its home page still has the growing plant, the words inside the leaves, the page-length stem and every bespoke interaction.
- **Plain** is the straight-to-the-point, old school version: system serif type (Georgia), 20px text, black on white, blue underlined links, square boxes and rules, one strong button style. No plant, no web fonts, no animation or transition anywhere. The first screen holds what Grow is, both businesses as big buttons (to the same addresses, the Wedding one marked "Address unconfirmed") and how to get in touch (phone, email, a message button), then the detail below. The values wording is a plain list marked "Proposed wording".
- **Mix** keeps the Plain layout and clarity and wears some of Grow's identity: the green and chalk palette, a dark green header and footer, Baskervville headings, Spectral text, and a small leaf touch: a static sprig beside the opening words and the values words as leaf-shaped labels (marked "Proposed wording"). No animation.
- **One place for the facts.** All data (`src/data/`), the Fact, ContactLink, CrossLink, EnquiryForm, ContactSection, BusinessList and Values components, and the text of the shared pages are written once. A test checks the words of the shared pages are identical in all three versions. Each version has only its own layout and stylesheet, which are sent only to that version's pages. Only the home page and Our services differ in structure.
- **Shared gate and the choose page.** The shared end-to-end suite (lead-owned) expects the site's home page to carry the enquiry form, navigation and fallback, so the choose-a-version page carries a small contact block with the same simulated form, and there is an un-versioned `/enquiry-simulated` fallback. At launch the choose page goes away with the other versions.
- **Mobile first screen.** Plain and Mix fit the headline, the two business buttons and the phone and email in the first screen at 390 by 844 (not counting the preview-only version bar) by compacting the header and notice bar on narrow screens.

### Revision 9b: design-check findings, version by version
Measured with `scripts/type-audit.mjs` (per version), `scripts/occlusion-audit.mjs` and `scripts/impeccable-post-animation.mjs`, plus the shared gates.
- **Fixed:** a stray one-word last line on the Plain About page (`text-wrap: pretty`); two-line buttons and names at line height 1.3 (now 1.4); the version bar's padding (now fixed pixel units, identical on every version); the leaf labels' padding on Mix; a 0.007 layout shift on the Plain contact page when the form loads (the page grew past one screen and a scrollbar appeared; `scrollbar-gutter: stable`); duplicate titles and descriptions across the three versions (each version's pages carry a version suffix); the choose page and the shared end-to-end suite (the home-page form).
- **Intentional, with the reason:** `cream-palette` on Designed and Mix: the chalk page colour is Grow's proposed palette (documented in `EXCEPTIONS.md`). Plain, on white, has no finding.
- **Tool estimates, not defects:** one paragraph on Careers (the "no vacancies" note) is estimated at 68 characters a line by the audit, against a CSS cap of 62ch on Designed and 54ch on Plain and Mix; the type audit's padding list names only paragraphs that have a rule above them (a border, not a box) and the version bar's buttons are measured against the audit's 0.3em rule at 0.32em.
- **Outstanding:** none in Plain. The Designed and Mix findings above are the documented exception. People-only checks (screen readers, a real phone, Firefox and Safari) are not done.

### Revision 10: one interface system (all three versions)
One shared stylesheet, `src/styles/ui.css`, loaded after each version's own CSS. The versions supply only colour, type family, button weight (Plain Georgia bold 700, Mix and Designed Spectral 500: the heaviest face each already loads, so no extra font file) and the lift token (Plain has no shadow). Everything else is defined once.
- **Buttons:** two types, primary (solid) and secondary (outline). 48px minimum height, 4px corners, 2px border, `0.6em 1.2em` padding, an arrow after the label, no inner or double border. Buttons side by side stretch to the same height. Submit buttons use the same rule.
- **Press feedback (one shared rule):** hover darkens (secondary: soft tint); pressed scales to 0.97 (no dip, shadow unchanged), fill darker, 160ms cubic-bezier(0.23, 1, 0.32, 1), only transform and colours animated (Rhys chose "match" on 8 Dec, replacing the 2px dip); 3px keyboard focus ring. Reduced motion keeps the fill change and drops the movement. Haptics: `PressFeedback.astro` (about 500 bytes) sends a 10ms `navigator.vibrate` on press where supported, feature-detected, nothing on disabled buttons or with reduced motion, nothing on iPhone Safari (the visual press carries it there). No sound. The Clean view only removes annotations, so press feedback stays on (it is part of the real button).
- **Boxes:** 1px border, 4px corners, 1.25rem padding (1rem on phones), no shadow, no outline, no inner border. The Designed service windows lost their second outline (ledger) and inner arch and inset borders (stationery, arch); the arch silhouette of the illustration window stays as the Designed signature.
- **Markers:** one pill (13px, weight 500, amber, 999px radius, 1px border, system font) for Draft, To be verified, Proposed awaiting approval, Address unconfirmed and Unverified. No dashed boxes or dotted underlines anywhere (tested). The flag wording lost its brackets.
- **Link rows (the two businesses):** `.family-links`: equal columns, same bold underline and arrow, the marker always on its own line below the link, one column on phones and in footers.
- **Tap targets:** navigation, footer, list and heading links, buttons and form controls are at least 44px (tested on every page at 390 and 1440).
- **Preview switch:** the preview bar gained View: Annotated, Clean, Notes. Clean hides every marker, note and the prototype banner; Notes lists them; the choice is kept for the session. Preview only, removed with the version bar.
- **Documented exceptions:** the Plain and Mix "no transition" rule now allows the 160ms press feedback on buttons only (Rhys asked for it on all three). Designed's "no pill shapes" now covers buttons and inputs only; the markers are pills by request. Button corners are 4px on all three (Plain was square, Designed 2px).
- **Audit:** `node apps/grow/scripts/ui-audit.mjs` lists every button, marker and box variant, small tap targets, dotted or dashed lines and unequal button pairs across all pages, versions and both widths. Before: 14 button variants, 5 marker variants, 13 box variants, 100+ small targets, 2 unequal pairs. After: one button shape per version, one marker, one box, 0 small targets, 0 unequal pairs.
