# Three versions on one link (branch cass/options)

The client can compare three versions of the CASS site on one preview link and flip between them with a small bar at the top.

| Address | What it is |
|---|---|
| `/` | The designed version's home page (the one design in the preview; its other pages are under `/designed`). Nothing on the site links to Plain or Mix |
| `/plain` and its pages | **Plain.** The straight-to-the-point version: classic black on white, Georgia, big text, the phone and email table straight under the heading, every service laid out in full, nothing collapsed, nothing that moves. No staff lanyards (a plain list of managers) |
| `/designed` and its pages | **Designed.** Exactly the design on `cass/creative-revision` (accordion directory, journey, editorial offers, lanyards) |
| `/mix` and its pages | **Mix.** The plain structure and clarity, with the palette (linen, fern, olive, terracotta, forest), Fraunces and Source Serif 4, a numbered school day with a thin line, and the staff lanyards |

Each version has the same five pages: home, `/our-services`, `/holiday-club`, `/prices`, `/contact-us` (for example `/plain/prices`). The enquiry form's no-script fallback page `/enquiry-simulated` and the 404 page are shared.

## What is shared, so the facts stay in one place

- **All facts and data**: `facts/business.yaml`, `src/data/*.json`, every `CassFact` path. No version has its own copy of a fact.
- **Logic**: `src/lib/cass.ts` (facts, offers, staff badges), `src/lib/services.ts` (what each service shows), `src/lib/versions.ts` (the versions and link prefixing).
- **Components used by two or three versions**: `CassFact`, `FamlyLink`, `Photo`, `Trust`, `LifeAtCass`, `CareInspectorate`, `GrowFamily`, `ContactSection`, `Managers`, the enquiry form and the lanyard.
- **Pages**: `src/pages/[version]/*.astro` render a view from `src/views/`. Holiday club, prices, contact us and our services are one view each, shared by all three versions: it picks the designed layout (`layouts/Base.astro`) or the simple layout (`layouts/Simple.astro`). The home page has a designed view and a simple view (shared by plain and mix).
- **Styles are separate on purpose.** `styles/site.css` (designed) and `styles/simple.css` (plain and mix) are linked by their layouts only, so neither leaks into the other.

A middleware (`src/middleware.ts`) works out the version from the page address, and `vlink()` keeps every internal link inside its version.

## One design in the preview (8 Dec 2026)

Rhys chose the designed version to send Lesley. The site address opens straight onto it, and the bar has no Plain, Designed or Mix links and no "About these versions" link (`SHOW_VERSION_LINKS = false` in `src/lib/versions.ts`; set it to `true` to bring them back). The Markers switch stays. `/plain` and `/mix` are still built, unlisted and unlinked, and their code is untouched. The sitemap lists the designed pages only. On Vercel every `/plain` and `/mix` URL (including `.html` addresses) is a permanent redirect (308) to its `/designed` equivalent, set in `vercel.json` and checked by `test/redirects.test.mjs`. The pages are still built so the code and tests stay intact; to remove the redirects, delete the `redirects` block.

## The switcher is preview only and easy to remove

- It is one component, `src/components/VersionBar.astro`, included from the two layouts. It renders nothing when `VERSION_SWITCHER` in `src/lib/versions.ts` is `false`, and **nothing in a production build** (`SITE_ENV=production`).
- The bar also holds the **Markers** switch (Annotated, Clean, Notes) for the unconfirmed marks. It is preview only too, so a client can see the pages with no markers at all. The same pill, button and press rules (`src/styles/system.css`) apply to all three versions, so launching one does not change how it looks.
- Titles and descriptions of plain and mix pages carry a tag (`[Plain]`, `[Mix]`) so they stay unique in the preview.

### At launch

1. Decide the version (Plain, Designed or Mix).
2. Set `VERSION_SWITCHER` to `false` (or build with `SITE_ENV=production`, which does it for you).
3. Move the chosen version's pages to the site root: copy its views to `src/pages/*.astro`, delete `src/pages/[version]/`, the other version's views, the unused layout and stylesheet, `src/pages/index.astro` (the choose page), `VersionBar.astro`, `src/middleware.ts`, and set `INDEXABLE_PAGES` in `src/site.mjs` back to the five root pages. Replace `vlink(...)` with plain paths (or keep `vlink` with the version fixed to `root`).
4. Remove the tag from titles and descriptions (the `tag` lines in the layout).
5. Run the gates. A production build still stops until every fact is verified.

## Rules that did not change

Public repo only. No prices, no photographs of children, no private briefs or credentials. Every unconfirmed fact is marked in every version. Enquiries are simulated. Famly is a plain link. Preview protection stays on.
