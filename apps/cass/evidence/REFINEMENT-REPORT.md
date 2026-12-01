# CASS scope refinement report (1 Dec 2026)

Branch `cass/options`, audited commit `1c6a695`. C-01, C-02, C-03 and C-05 were accepted by the owner and are committed for a review preview (see Acceptance below). No production deployment. No genuine enquiry was submitted.
The three documents named in the brief (Website Master Standards Rev 1, Website Consistency Auditor Rev 3, the CASS audit report) are not in the repository, so the work follows the findings as listed in the brief.

## Corrections made

| Ref | Finding on the current branch | Change | File |
|---|---|---|---|
| C-01 | Confirmed by real browser navigation: on the choose-a-version page (`/`) five links return 404 (`/our-services#services`, `/holiday-club`, `/prices`, `/contact-us`, `/our-services`). Site pages exist only inside a version. | Header and footer links on the choose page now open the Designed pages (`/designed/...`). Inside a version nothing changes. Brand link and the three version links untouched. | `src/layouts/Simple.astro` |
| C-02 | Confirmed: the "Call" links are 34.1 (Designed), 35.6 (Plain) and 37.8px (Mix) wide, 44px tall, at every width. | Padding cancelled by an equal negative margin widens the box to 45 to 49px without moving a word. Gap to neighbours stays positive, so boxes never overlap. | `src/styles/system.css` |
| C-03 | The "Show" controls are the lanyard position dots (aria-label "Show <name>"), 28 x 44px and touching. They appear at carousel widths (up to 1024px) on Mix and Designed. The Mix and Plain homepages have no details toggles; the Designed "Show details" toggles are already 100px+ wide and 44px tall. | Dot boxes are now 44 x 44px (`min-width: 2.75rem`). The visible 8px dots and 24px active pill are unchanged. The only visible effect is wider spacing between the dots. Six dots are 264px wide, so they fit at 320px. | `src/components/lanyard/lanyard.css` |
| C-05 | Confirmed by Chrome's font inspection. Mix headings, body, buttons and pills render Fraunces and Source Serif 4 (Georgia there is only the deliberate fallback). The unintended fallback: Mix lanyard names and organisation lines (`.lr-name`, `.lr-org`, `.lr-back-name`) rendered in the system serif because `lanyard.css` reads `--display`, defined only in the Designed sheet. | `--display: var(--head)` on `body.s-mix`, the existing approved token. Mix badges now match Designed. Plain declares Georgia on purpose and is unchanged. | `src/styles/simple.css` |
| tests | New permanent checks for all of the above | `e2e/refinement.spec.mjs` (36 pass, 4 skipped at widths where the rail has no dots) | `e2e/refinement.spec.mjs` |

## Click areas recorded (`evidence/results/click-areas-refinement.json`)

Measured and clicked in a real browser at 360, 390, 768, 1024, 1440 and 1920. 0 failures: every box at least 44 x 44, no overlaps, no sideways scroll, mouse click at the left and right edge of each box, a touch tap on mobile widths, and the keyboard (Enter, and Space on dots) each activated only that control.

| Control | Before | After |
|---|---|---|
| Call, Plain / Designed / Mix | 35.6 / 34.1 / 37.8 x 44 | 46.8 / 45.3 / 49 x 44 |
| Email (62 to 68px) and Enquire (81 to 89px) | already wide enough | slightly wider, same text position |
| Lanyard dots (Mix, Designed) | 28 x 44 | 44 x 44 |

## Investigated, no change

- **C-04, 13.3px text:** no body copy is 13.3px. The 13.33px reading is the empty lanyard dot buttons (default control size, no text). Other text under 14px is the marker pills (13px) and the printed words on badge faces (13.5px): deliberate, above the 12px floor. Left unchanged.
- **C-07, 68 character title (`/plain`):** "After School Care East Renfrewshire | Clarkston After School [Plain]". The `[Plain]` tag is a preview-only marker (8 characters). The same title in Designed is 60 characters. It is accurate and useful, so it is not shortened.
- **C-09 sitemap index:** one `sitemap.xml` with 16 URLs. An index is only needed for several sitemaps or very large sites. Not required. `robots.txt` is `Disallow: /` and every page is noindex because this is a private preview, so indexing was not touched.
- **C-09 HSTS:** not set in `vercel.json`. Vercel adds HSTS on its own domains and managed domains, but the deployed host is blocked from this environment, so the header could not be observed. Not verified.
- **C-09 llms.txt:** an optional discovery file, not required. Not created.
- **C-09 favicon (unresolved requirement):** there is no favicon or icon asset anywhere in the repository (CASS `public/` holds only fonts, and no other app has one), and no icon link in the layouts. No new brand asset was created. An approved favicon is needed.

## Held back (nothing built)

- **C-06, imagery classification:** CSS or SVG images in the source: two tiny inline SVG textures in `lanyard.css` (`.lr-rail-grain`, `.lr-strap::before`) are decorative and need no equivalent. Lanyard SVGs (icons, silhouette, hook) are all `aria-hidden`, decorative, with the name and role in text beside them. Staff portrait `<img>` uses `alt=""` with the name as adjacent text: decorative, acceptable. Editorial `Photo` slots show a text placeholder until approved, then require alt text, caption and approver in the build. No missing accessible equivalent found. Proposed, not done: none required.
- **C-08, structured data:** the pages currently carry only `WebSite` and `Organization` (name and URL). Useful additions once the facts are verified and approved: `LocalBusiness` or `ChildCare` for each of the six services (address, telephone, opening hours), `ContactPoint`, and `areaServed`. Every fact is currently unconfirmed, so nothing was added.

## Other observations (not changed)

- Plain's header link "Prices" is 41.5px wide (44px tall), meets the 24px WCAG minimum but not 44px. Not in the reported list, so unchanged.
- The arrow on buttons (U+2192) is not in the Source Serif latin subset, so it renders from a system font. Consistent in appearance but not the webfont.
- The choose-page fix sends its links to the Designed version. The brief did not say which version is intended, so this is an interpretation (Designed is "the current design", and the existing tests treat it as the default). Changing it is one line.

## Verification

- Build, CASS unit 35/35, lead unit 31/31, `pnpm check` (copy 0 errors, SEO 0 failures, impeccable safety 17/17), ownership passes, shared e2e 120/120.
- CASS e2e 1294 passed (the 1258 existing plus the 36 new refinement tests), 0 failed, 0 flaky.
- Impeccable gate 90/90. Chooser: 9 internal links, none broken.

## Not verified here, accurately

- **Lanyard interaction, keyboard, reduced motion:** covered only by the existing automated suites (lanyard mouse, touch, keyboard and reduced-motion specs, all passing), emulated in Chromium. No real iPhone or Android, no screen reader, no manual walk-through.
- **Photographic contrast:** not assessable. There are no real photographs, only placeholders and silhouettes. Needs checking when approved photos arrive.
- **Editorial:** no copy was changed in this round, and no new editorial review was done. Every fact is still marked unconfirmed.
- **HSTS and the deployed headers:** not observable from this environment.
- **Vibration on a real phone:** untested (from the earlier round).

## Files changed

- `apps/cass/src/layouts/Simple.astro`
- `apps/cass/src/styles/system.css`
- `apps/cass/src/styles/simple.css`
- `apps/cass/src/components/lanyard/lanyard.css`
- `apps/cass/e2e/refinement.spec.mjs` (new)
- `apps/cass/evidence/REFINEMENT-REPORT.md` (this file, new)
- `apps/cass/evidence/results/click-areas-refinement.json` (new), `e2e-cass.json` and `impeccable-gate.json` (refreshed)
- `apps/cass/evidence/screenshots/refinement/before/` and `after/` (new, 28 images each: call links with their click boxes outlined, lanyard dots, Mix lanyard type)


## Acceptance and preview (1 Dec 2026)

Accepted: C-01, C-02, C-03, C-05. Closed: C-04, C-07. C-06 accepted for the current decorative assets (real photographs will need alt text and a contrast check). C-08 is held until the business facts are confirmed. The favicon (C-09) stays outstanding until CASS supplies an approved asset: none was invented or borrowed. No sitemap index and no llms.txt. The Plain "Prices" link was not changed.

- **Chooser:** Designed is the default destination of the choose-a-version page's header and footer links. That is a preview decision, not the client's final choice. Inside Plain, Designed or Mix, every internal link stays in that version unless the visitor uses the version bar.
- **Navigation verified in a real browser** at 390 and 1440 wide: all 15 internal anchors on the choose page were clicked (9 distinct targets) and each opened a real page with a heading. Across the five pages of each version, 79 (Plain), 89 (Designed) and 79 (Mix) internal links stay in their own version, and the version bar offers the same page in each of the three versions. 0 failures.
- **Dot spacing:** the six 44px dots are one row (264px wide), centred, with no wrapping or sideways overflow at 320 to 1024px. The visible 8px dots and the 24px active pill are unchanged, and only the gaps are wider.
- **Left as it was:** the Georgia fallback in the font stacks, the small marker text (13px) and the printed badge typography (13.5px).

### Before and after, `evidence/screenshots/refinement/before/` and `after/`
At 390 and 1440 wide: `chooser-nav-*.png` and `chooser-after-click-prices-*.png` (the Prices link goes from the 404 page to the Designed prices page), `lanyard-mix-*.png` and `lanyard-designed-*.png` (the whole lanyard block), `type-lanyard-mix-*.png` (badge names, now Fraunces), `calls-*-*.png` (call links with their click boxes outlined) and `dots-*-*.png` (the position dots with their click boxes outlined). The other widths (360, 768, 1024, 1920) are also in the folders.

### Recording
`evidence/recordings/refinement-lanyard-mix-390.mp4` (and `.webm`, 14 seconds, made by `evidence/record-refinement-lanyard.mjs`): Mix at 390 wide with a circle at each touch point: taps near the edge of four dots, a swipe, a badge turned over and back with Turn back. This is Chromium with emulated touch, not a real phone.

### Still outstanding (not done, not claimed)
Testing on real phones and tablets; a screen reader walk-through; a manual reduced-motion walk-through (the automated reduced-motion tests pass); photographic contrast (there are no real photographs yet); a full editorial review of the copy (nothing was reviewed in this round; every fact is still marked unconfirmed); the favicon; the content gap items in the gap check (service pages, prices, handbook content, routing addresses).
