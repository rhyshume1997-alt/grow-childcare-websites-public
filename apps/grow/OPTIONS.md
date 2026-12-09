# Three versions of Grow on one link (preview only)

Lesley can look at three versions of the Grow Childcare website on one address and flip between them.

| Address | Version | What it is |
|---|---|---|
| `/` | Choose a version | A simple page with three big choices |
| `/plain` | 1. Plain | The straight-to-the-point, old school version: classic serif type, big readable text, black on white, strong blue buttons, no plant, no animation. What Grow is, the two businesses and how to get in touch come first |
| `/designed` | 2. Designed | The current design exactly as it was on `grow/pr` (dark green, the growing plant, the words inside the leaves) |
| `/mix` | 3. Mix | The Plain layout and clarity wearing some of Grow's identity: the green and chalk palette, Baskervville headings, Spectral text, a small sprig and the values words as leaf-shaped labels. Static, no animation |

Every version has the same ten pages (home, about, careers, training, management team, partnerships, existing staff, our services, contact, privacy) at `/<version>/<page>`, for example `/plain/careers`.

## One place for the facts
- **Data** (`src/data/`): businesses and their links, values, enquiry routes, careers, team and staff resources. Every version reads the same files.
- **Words**: the shared pages (`src/views/About`, `Careers`, `Training`, `Team`, `Partnerships`, `Staff`, `Contact`, `Privacy`) are written once and shown in all three versions. A test checks the text of these pages is identical in all three. Only the home page and Our services differ in structure, because each version lays them out differently.
- **Components**: `Fact`, `ContactLink`, `CrossLink`, `EnquiryForm`, `ContactSection`, `BusinessList` and `Values` are shared. Each version has its own layout (`DesignedLayout`, and `PlainLayout` and `MixLayout`, which wrap the shared `SimpleShell`) and its own stylesheet (`designed.css`, `plain.css`, `mix.css`). A version's stylesheet is only sent to that version's pages.
- **Links**: `lib/versions.mjs` prefixes every internal link with the version, so a visitor stays in the version they chose.

## One design is shown: Designed. Markers are off by default
Rhys chose **Designed** as Grow's one design. The site address (`/`) shows the Designed home page (a noindex copy of `/designed`, so there is one canonical), there is no chooser page, no Version bar and no link to Plain or Mix anywhere a visitor can see. `/plain` and `/mix` are still built, unlinked, noindex and not in the sitemap, so they can be brought back or deleted later.

Everyone sees the **Clean** page: the markers (To confirm, Unverified, To follow, fact flags), the notes to Lesley and the "Private prototype" note are taken out of the built pages. They stay in the code behind one build flag, `GROW_MARKERS=on` (see `astro.config.mjs`, `lib/versions.mjs`): with it, the markers and a View bar (Annotated | Clean | Notes) come back for the team. The bar is one component, `src/components/VersionBar.astro`, with `src/styles/switcher.css`.

To launch one version at the root: move its folder under `src/pages/` to the top level (for example `src/pages/designed/*` becomes `src/pages/*`), delete the other two folders and the version prefix helper's use (`linker` in `lib/versions.mjs` then returns links unchanged when there is no version in the path), update `INDEXABLE_PAGES` in `src/site.mjs`, and build with `GROW_LINKS=production`. Nothing about the facts or words changes.

## Rules that apply to all three
No prices, no photographs of children or identifiable people (photograph slots are labelled placeholders), no private briefs or credentials. Unconfirmed facts stay flagged (Draft, Unverified, Unconfirmed, To be supplied). The values wording is marked "Proposed wording" in every version, with the note that safety, professionalism and experience need checking before anything is published. Links to the two businesses go to the approved options alias addresses (open without a sign-in) while the site is in development; the Wedding link is marked "Address unconfirmed".

## Plain and Mix are retired from the live build

The default build contains only Designed (`/` and `/designed/*`). `vercel.json` sends every old `/plain` and `/mix` address (including sub-pages) to its `/designed` equivalent with a permanent redirect. The Plain and Mix source stays in the repo: build with `GROW_ALT_VERSIONS=on` (and run the tests with the same flag) to bring those pages back for the team.

`vercel.json` sends `X-Robots-Tag: noindex` only when the host is `gcw-grow-options.vercel.app` or `gcw-grow-preview.vercel.app`. Any other host (the real domain at launch) gets no such header from `vercel.json`. The root page's own `<meta noindex>` copy is separate (see above).
