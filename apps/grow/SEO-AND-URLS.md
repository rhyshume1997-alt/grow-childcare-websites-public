# Grow: existing URL assessment and SEO evidence

All preview facts below are from the built prototype (`apps/grow/dist`) and the lead's 28 Nov 2026 capture. No ranking or AI visibility is promised anywhere.

## Existing URLs

| URL | Status | Decision |
|---|---|---|
| `https://growchildcare.co.uk/` | Only indexable URL. GoDaddy Website Builder. Wedding-focused | **Kept.** Content changes to the parent brand when Wedding Crèche Scotland is live. Never redirected (see `WEDDING-OVERLAP.md`) |
| `sitemap.ols.xml` | HTTP 401 | Not carried over |
| `www.` and `http://` variants | Unverified | Check at launch |

New URLs added: `/about`, `/our-services`, `/contact`, `/privacy`. They have no existing equivalents, so nothing needs redirecting.

## Page metadata (character counts measured from the build)

| Path | Title (≤60 target) | Description (≤160) | Canonical |
|---|---|---|---|
| `/` | Grow Childcare \| Growing with families (38) | 129 | https://growchildcare.co.uk/ |
| `/about` | About Grow Childcare \| Our story and services (45) | 78 | …/about |
| `/our-services` | Our services \| Grow Childcare (29) | 108 | …/our-services |
| `/contact` | Contact Grow Childcare (22) | 88 | …/contact |
| `/privacy` | Privacy notice (draft placeholder) \| Grow Childcare (51) | 95 | …/privacy |

All titles and descriptions are unique (`pnpm check:seo`). The brand name stays in full because "Learn and Grow Childcare" also appears in search (research observation).

## Technical foundations in the build

- `lang="en-GB"`, one H1 per page, content in initial HTML (JavaScript-off tests pass).
- `sitemap.xml` lists exactly the five indexable pages. `robots.txt` is `Disallow: /` outside production and allows crawling with a sitemap line when `SITE_ENV=production`. `vercel.json` sends `X-Robots-Tag: noindex` and keeps `main` deployments off.
- Open Graph and Twitter summary tags on every page. **No `og:image`**: no approved image exists yet.
- JSON-LD: `Organization` (name and URL only) and `WebSite` on Home, `Organization` on About, `WebSite` elsewhere. **Deliberately omitted until verified:** `subOrganization` and `parentOrganization` (relationship unconfirmed), address, phone, email, founding date, credentials, reviews and ratings. No `BreadcrumbList`, because there are no visible breadcrumbs. No FAQ markup, because the pages hold no approved FAQ.
- Answer-first copy: each heading is followed by a one or two sentence answer.
- Cross-links: Home, Our services, footer and the enquiry chooser link to CASS (`https://clarkstonafterschool.com/`). The wedding link is **not rendered** while its domain is missing, and appears automatically once `@grow/config` has it.

## Analytics (events only, no provider, no network call)

`sister_link_clicked` (to: `cass` or `wedding-creche`), `service_selected` (route), `enquiry_started`, `enquiry_submitted` (only after success, `simulated: 'true'`), `enquiry_failed`, `email_clicked`, `phone_clicked`. Properties are short strings. A test checks no name or email reaches an event.

## Not available yet

Search Console data, keyword rankings for Grow's wedding terms, `www`/`http` behaviour, Core Web Vitals field data. Keyword Planner figures are bands in `facts/seo-research/keywords.csv` and I haven't turned them into numbers.

## Revision 7 (organisation and recruitment): added URLs
New URLs, none with an existing equivalent, so nothing needs redirecting: `/careers`, `/training`, `/team`, `/partnerships`, `/staff`. All ten pages are in the preview sitemap (which is `noindex` and disallowed in `robots.txt` in previews). Titles and descriptions are set per page. JSON-LD is unchanged and limited to verified properties: no job postings (there are no approved vacancies), no sub-organisations and no credentials. Add `JobPosting` markup only when a vacancy is approved. The home title and description now describe the organisation and its careers, training and professional routes.
