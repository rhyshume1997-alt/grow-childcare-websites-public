# 02. Repository and deployment architecture

Status: **recommendation for your review**. Nothing has been created yet.

## Summary

- **One new private monorepo** holding three site apps plus a small set of shared, non-visual packages.
- **Three separate hosting projects**, one per site, each with its own domain, environment variables and deploy history.
- **Astro static output**, with React islands only where interaction needs them (the CASS lanyard, the wedding RSVP enquiry).
- **Shared standards live in code, not in the visual layer.** SEO, facts, enquiry handling, analytics and test gates are shared. Design tokens, layouts and components are never shared, so each site keeps its own identity.

## 1. Repository: one private monorepo

Suggested name: `lm-childcare-sites` (private). I can't create repositories from this session, so you'd need to create it and then I'd attach it.

```
lm-childcare-sites/
  apps/
    wedding-creche/        Wedding Crèche Scotland (new site)
    cass/                  Clarkston After School Service (rebuild of existing)
    grow/                  Grow Childcare (rebuild of existing)
  packages/
    facts/                 typed loader for the facts register, <Unverified> marker, production guard
    seo/                   <SeoHead>, canonical, JSON-LD builders, sitemap and robots helpers
    enquiry/               server handler: validation, honeypot, Turnstile, rate limit, routing, acknowledgement
    analytics/             one event API, no-op outside production, no personal data
    testing/               Playwright config, axe helpers, Impeccable gate, copy lint, SEO checks
    config/                site registry: canonical origins, cross-site links, shared constants
  facts/                   THE SOURCE OF TRUTH (see 03-source-of-truth)
    business.yaml
    seo-research/          supplied research, stored unaltered, plus a normalised CSV keeping the ranges
    url-baselines/         captured URL inventories and Search Console exports for CASS and Grow
  docs/
    scope.md  decisions.md  open-questions.md  sources-register.md  exceptions.md
    briefs/                the three builder briefs
  .github/workflows/       CI: lint, unit, build, e2e, a11y, Impeccable, SEO checks per app
  pnpm-workspace.yaml
```

### Why a monorepo and not three repositories

| Concern | Monorepo | Three repos |
|---|---|---|
| Consistent SEO, forms, a11y and test standards | One copy, enforced in one CI | Copies drift, or a fourth "shared" repo plus versioning |
| Three parallel builder sessions | Path ownership keeps them apart (see 05) | Natural separation, but shared fixes need three PRs |
| Cross-site links (Grow to both children) | One registry in `packages/config` | Hand-maintained in three places |
| Cost to run for a the agreed fixed price package | One CI and one dependency tree | Triple the maintenance |
| Handing a single site to someone else later | Harder, but the app folder can be split out | Easy |

The handover point is the one real cost. It's mitigated by keeping each `apps/*` self-contained: its own `package.json`, its own deploy config, and shared packages consumed as workspace dependencies that can be vendored if a site is ever split out.

### Why not reuse the `Rhyshume` repository

It's public, it's Rhys's own business site, and its tooling (preview generator, client workbook) has nothing to do with this project. Client commercial details and unverified business facts mustn't sit in a public repository.

## 2. Framework: Astro, static first

- **Static HTML by default.** Every page is fully crawlable with no JavaScript, which is best for SEO and AEO and for older phones.
- **React islands** for the supplied lanyard component (it's React) and any interactive enquiry flow. Motion's React API works inside islands, and the CSS or `motion` vanilla API works elsewhere.
- **Zero shared UI.** Each app owns its fonts, tokens, layouts and components.
- **Alternatives I rejected:**
  - Plain HTML, as in the Rhyshume repo: there's no clean way to share SEO and fact components, or to host a React component.
  - Next.js: heavier than three brochure sites need, and it encourages client JavaScript.

The Astro version is 7.4.13 per npm today. Pin it at scaffold time.

## 3. Hosting and deployment

**Recommendation:** three separate hosting projects, one per app, each pointing at its `apps/*` root directory.

- Vercel fits the existing workflow (team `rhsys-projects`). **Check before committing to it:** the Hobby plan is for non-commercial use, so client sites need a Pro team or a client-owned account. Cloudflare Pages or Netlify are workable alternatives, and the architecture doesn't depend on Vercel.
- **Account ownership is a client decision.** I'd recommend the client owns the domains and DNS, and hosting sits under an account the client can be given access to.
- **Until launch approval:**
  - Preview deployments only, behind deployment protection (password or Vercel authentication).
  - `X-Robots-Tag: noindex, nofollow` on every non-production response.
  - `robots.txt` set to `Disallow: /` outside production.
  - No custom domains attached, no production branch promoted.
  - Enquiry handler running in **mock mode**: validates and logs a redacted summary, sends no email.
- **Production behaviour switches on one variable**, `SITE_ENV=production`, set only at launch. The build refuses to run in production mode while any `unverified` fact is rendered (see 03).

## 4. Enquiry, spam and email architecture

The shared `packages/enquiry` runs as one serverless function per site.

1. Honeypot field, then a per-IP rate limit, then Cloudflare Turnstile (fails closed). Then field validation, then a spam score with quarantine. This is the pattern already proven in the Rhyshume `api/contact.js`.
2. **Routing table** per site, in `facts/business.yaml`. For example, CASS routes by setting to that setting's service manager. Unknown or empty route falls back to the central inbox.
3. **One transactional acknowledgement** to the enquirer. It says plainly that it isn't a booking confirmation and that a person will reply. No marketing content.
4. **No automatic follow-up in the first build.** If the client later approves one, it needs a stored job with:
   - a cancel link
   - automatic cancellation when staff reply or mark it handled
   - a global kill switch
   - idempotent sending and an audit log

   That needs a small datastore, so it's a separate scoped decision (see 07, question C-6).
5. **Email provider** (Resend or similar) and the sending domain's SPF, DKIM and DMARC records are launch dependencies. None get configured now.
6. **Data minimisation.** Forms ask for the parent's contact details, dates, number and ages of children, and setting or venue. They never ask for medical, additional support or safeguarding information. A plain note on each form says that's discussed directly.

## 5. Analytics

- Default proposal: **cookieless analytics** (Vercel Web Analytics or Plausible), so no consent banner is needed under UK PECR.
- If the client wants GA4, a consent banner becomes mandatory and it's a separate decision.
- Shared event names: `enquiry_submitted`, `enquiry_failed`, `phone_clicked`, `email_clicked`, `cross_site_link_clicked`. No form contents or personal data in events.
- Search Console: one property per domain, verified by DNS at launch. Baselines for CASS and Grow get exported **before** any migration (see 06).

## 6. SEO and AEO foundations (shared package, per-site content)

- `<SeoHead>` requires a title, description and absolute self-referencing canonical, with Open Graph and Twitter tags. The build fails on missing or duplicate values.
- Generated `sitemap.xml`, listing indexable pages only, and `robots.txt` per environment.
- JSON-LD builders: `Organization`, `ChildCare` (a schema.org LocalBusiness subtype), `Service`, `BreadcrumbList`, `FAQPage` (valid markup, with no promise of rich results), `WebSite`.
  - Relationships use `parentOrganization` / `subOrganization` between Grow and the two services, **only once the legal relationship is confirmed**.
  - No `Review` or `AggregateRating` markup unless genuine reviews are shown on the page and the client approves.
- AEO means clear question-led headings, short factual answers in the HTML, and consistent facts across all three sites, all drawn from the same register. `llms.txt` is optional and carries no promises.
- **Redirect maps** for CASS and Grow live in each app's config, built from the captured URL baseline, and tested in CI (see 06).
