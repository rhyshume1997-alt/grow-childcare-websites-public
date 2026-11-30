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

## The switcher is preview-only and easy to remove
A small bar at the top of every page (Version: Plain | Designed | Mix) switches to the same page in another version. It is one component, `src/components/VersionBar.astro`, with one stylesheet, `src/styles/switcher.css`.

To remove it at launch, choose one:
1. **Build with `GROW_SWITCHER=off`.** The bar disappears from every page. Then publish only the chosen version at the site root (see below).
2. Or delete `VersionBar.astro`, `switcher.css` and the single `<VersionBar />` line in `layouts/DesignedLayout.astro` and `layouts/SimpleShell.astro`.

To launch one version at the root: move its folder under `src/pages/` to the top level (for example `src/pages/designed/*` becomes `src/pages/*`), delete the other two folders, `src/pages/index.astro` (the choose page) and the version prefix helper's use (`linker` in `lib/versions.mjs` then returns links unchanged when there is no version in the path), update `INDEXABLE_PAGES` in `src/site.mjs`, and build with `GROW_LINKS=production`. Nothing about the facts or words changes.

## Rules that apply to all three
No prices, no photographs of children or identifiable people (photograph slots are labelled placeholders), no private briefs or credentials. Unconfirmed facts stay flagged (Draft, Unverified, Unconfirmed, To be supplied). The values wording is marked "Proposed wording" in every version, with the note that safety, professionalism and experience need checking before anything is published. Links to the two businesses go to the approved protected preview addresses while the site is in development; the Wedding link is marked "Address unconfirmed".
