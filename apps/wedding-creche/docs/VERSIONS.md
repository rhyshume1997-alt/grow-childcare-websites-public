# One design (8 December 2026)
Rhys chose one design to send Lesley: Mix's layout, with Designed's seating board and moment cards (see docs/HOME-COPY.md).
- The site address opens its home page, and its other pages are under `/mix`. The version switcher's links, the choose-a-version page and the version labels in page titles are gone.
- Plain and Designed are no longer served (the Lead, 9 Dec). `vercel.json` redirects every `/plain` and `/designed` URL permanently to the same page on the one design (`/plain` → `/`, `/designed/enquire` → `/mix/enquire`, anything else → `/`); `test/redirects.test.mjs` checks it. The pages are still built, unlinked, noindex and out of the sitemap, so the browser suites can keep using them locally.
- `ONE_DESIGN` and `SHOW_VERSION_LINKS` in `src/lib/versions.ts` control this.
- At launch, move the `/mix` pages to the root and delete the other two.

The original notes on the three versions follow.

# Three versions for review: Plain, Designed and Mix

Branch `wedding/options`. Preview only. The fallback stays exactly as it was: branch `wedding/pr` and its preview are unchanged.

## What the client sees
- **The site address (`/`)** opens a short "choose a version" page. It has three cards and a link to each version.
  - It also has the sample enquiry form. With JavaScript it sits behind one button, and without JavaScript it's shown.
  - The form is there because the shared site checks open the site address and use a form there.
- **Every page** has a thin bar at the top: **Version: Plain | Designed | Mix**.
  - Each link opens the same page in the other version, so the client can flip back and forth.
  - The current version is marked.
- **Each version** has the same four pages:

| Page | Plain | Designed | Mix |
|---|---|---|---|
| Home | `/plain` | `/designed` | `/mix` |
| Our childcare | `/plain/our-childcare` | `/designed/our-childcare` | `/mix/our-childcare` |
| Enquire | `/plain/enquire` | `/designed/enquire` | `/mix/enquire` |
| Privacy | `/plain/privacy` | `/designed/privacy` | `/mix/privacy` |

The simulated-enquiry page (`/enquiry-simulated`) and the 404 page are shared by all three.

## The three versions
- **Plain.** Old school and straight to the point.
  - A white page with black Georgia type at 20px or larger, blue underlined links and one navy button colour.
  - Square corners, no shadows, no animation and no web fonts to download.
  - The home page opens with the essentials, all on the first screen:
    - what it is (the heading and one line);
    - what it covers (an "At a glance" box: the crèche, babysitting, where, and that an enquiry is free);
    - how to enquire (a big button, plus the email address and phone number).
  - Our childcare is one long page with jump links at the top.
  - Questions are written out in full rather than hidden behind clicks.
- **Designed.** The current design, unchanged.
  - Its pages moved under `/designed` and its links were updated to match. Nothing else changed.
  - Checked by comparing the built pages before and after, line by line. The only differences were the addresses and the new version bar.
- **Mix.** The Plain layout and clarity, with the established identity:
  - the ivory and cocoa palette, and EB Garamond;
  - the readable script (Petit Formal Script) for short headings only;
  - the thistle;
  - the "Reserved for little guests" place card;
  - the services menu set as a printed card.
  - Still no animation and no envelope.

## One place for facts and words
- **Facts** come from the register (`facts/business.yaml`), the pending client facts (`src/lib/pendingFacts.ts`), the menu (`src/data/menu.ts`), routing (`src/data/recipients.ts`) and availability (`src/data/availability.json`). All three versions read the same files.
- **Unconfirmed facts** keep their flags in every version. A test checks that the crèche facts read the same in all three.
- **Plain and Mix share all their words** (`src/content/site.ts`, rendered by `src/components/Rich.astro`). They also share their page code (`src/views/*.astro`, with `version` switching the Mix touches) and one stylesheet (`src/styles/simple.css`). Only the theme files differ (`theme-plain.css`, `theme-mix.css`).
- **All three use the same enquiry form**, with the same routing, calendar and success card (`EnquiryForm.tsx`, `src/lib/enquiry.ts`).

## Removing the switcher at launch
The switcher is preview-only. `showVersionSwitcher()` in `src/lib/versions.ts` returns false in a production build, so the bar never renders there. To launch one version:
1. Keep the chosen version's pages and move them back to the top level. For example, move `src/pages/plain/*` to `src/pages/`, and change `at(...)` links to plain paths, or make `at()` return the path unchanged.
2. Delete the other two versions' pages, `src/pages/index.astro` (the choice page), `src/components/VersionBar.astro`, and its one line in `Base.astro` or `Simple.astro`.
3. Delete `versionMeta()` (it only adds the version name to titles), and set `INDEXABLE_PAGES` in `src/site.mjs` back to `['/', '/our-childcare', '/enquire']`.
4. Run the gates. The tests in `tests/versions.spec.mjs` go with the switcher.

## Deployment
- **Preview:** the Lead deploys this branch as its own preview on the existing `gcw-wedding-preview` project, with its own free, stable branch address.
- **Fallback:** the current preview (from `wedding/pr`) is left as it is.
- **Unchanged:** no new projects, domains or DNS changes, and preview protection stays on.
