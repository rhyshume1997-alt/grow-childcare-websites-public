# W-02: placeholder domain and metadata (outstanding launch dependency)

**Status:** held back pending approval. Nothing here has been changed. The domain is not confirmed, and the final version (Plain, Designed or Mix) is not chosen. No domain has been invented, and no placeholder business information is published.

## Where the placeholder is today
| Source | What it holds | Owner |
|---|---|---|
| `packages/config/index.mjs` (`SITES['wedding-creche']`) | `origin: 'https://wedding-creche-scotland.invalid'` and `originStatus: 'missing'`. `.invalid` is a reserved name that can never resolve | Lead (shared) |
| `apps/wedding-creche/astro.config.mjs` | `site: getSite('wedding-creche').origin`. Astro's own absolute URLs follow it | Wedding |
| `packages/seo/SeoHead.astro` and `seoMeta()` | `<link rel="canonical">` and `og:url`, built as `absoluteUrl(siteKey, path)` | Lead (shared) |
| `apps/wedding-creche/src/pages/sitemap.xml.ts` with `src/site.mjs` `INDEXABLE_PAGES` | Every URL in `sitemap.xml`. It lists `/` (the choose-a-version page) and all three versions' pages | Wedding |
| `packages/seo` `robotsTxt()` (`src/pages/robots.txt.ts`) | The production `Sitemap:` line. Previews say `Disallow: /` | Lead (shared) |
| `packages/seo` `jsonld.webSite`, `jsonld.organization`, `jsonld.service`, `jsonld.breadcrumbs` | `url` and `@id` values in the JSON-LD on the home and Our childcare pages | Lead (shared) |
| `apps/wedding-creche/src/lib/versions.ts` `versionMeta()` | The "(Plain version)" and "(Mix version)" in titles and descriptions. Kept: it's useful for picking a version in previews | Wedding |
| `apps/wedding-creche/src/lib/family.ts` | Links to Grow and CASS. Previews use the protected preview addresses; a production build refuses to run while either origin is unverified | Wedding |

## What protects the preview today (unchanged by this pass)
- `<meta name="robots" content="noindex, nofollow">` on every page (`seoMeta()` gives `noindex` unless `SITE_ENV=production`).
- `robots.txt`: `Disallow: /`.
- `apps/wedding-creche/vercel.json`: `X-Robots-Tag: noindex, nofollow, noarchive` on every response. Two more rules send the same header only when the host is `gcw-wedding-options.vercel.app` or `gcw-wedding-preview.vercel.app` (the Lead, 9 Dec; `test/headers.test.mjs`), so those previews stay noindex after launch.
- Vercel Authentication on the preview project.
- The facts register: a production build stops on any unverified fact.

## Exact replacement steps, once the domain and the version are confirmed
1. **Domain:** the Lead sets `origin` to the confirmed `https://…` and `originStatus: 'verified'` in `packages/config/index.mjs`. Canonical URLs, `og:url`, the sitemap, `robots.txt`'s `Sitemap:` line and every JSON-LD `url` and `@id` then follow automatically, with no per-page edits.
2. **Version:** follow "Removing the switcher at launch" in `docs/VERSIONS.md`.
   - Move the chosen version's pages to the top level and delete the other two versions.
   - Delete the choose-a-version page and `VersionBar.astro`.
   - Remove `versionMeta()` so titles lose the version name.
   - Set `INDEXABLE_PAGES` back to `['/', '/our-childcare', '/enquire']`.
3. **Indexing:** only at launch, with the owner's approval. A production build (`SITE_ENV=production`) gives `index, follow` and a robots file that allows crawling. Remove the `X-Robots-Tag noindex` header rule that has no host condition from `vercel.json` in the same change, and keep the two host-scoped preview rules. Until then all three protections stay.
4. **Check:** run `pnpm check:seo`. It confirms one canonical per page matching the origin, that the sitemap matches the indexable pages, and that titles and descriptions are unique.

## Still needed from the client before launch
- The confirmed domain.
- The chosen version.
- Verified facts: a production build refuses anything unverified.
