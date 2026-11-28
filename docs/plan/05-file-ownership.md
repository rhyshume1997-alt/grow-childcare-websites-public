# 05. File ownership and shared component boundaries

## Ownership map

| Path | Owner | Others may |
|---|---|---|
| `apps/wedding-creche/**` | Wedding builder | Read only |
| `apps/cass/**` | CASS builder | Read only |
| `apps/grow/**` | Grow builder | Read only |
| `packages/**` | Technical lead | Read, and request changes |
| `facts/**` (including SEO research and URL baselines) | Technical lead | Read, and request additions |
| `docs/**` | Technical lead | Read. Builders add to their own `apps/<site>/*.md` notes instead |
| Root config (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, lint configs, `.github/**`, `.impeccable/config.json`) | Technical lead | Request changes |
| `pnpm-lock.yaml` | Shared, but see rule 4 | |

A CI check (`scripts/check-ownership.mjs`) fails any PR from a `wcs/*`, `cass/*` or `grow/*` branch that touches a path outside that builder's folder. The exception is `pnpm-lock.yaml` changes produced by rule 4.

## Rules

1. **Shared code is behaviour, never appearance.** Shared packages export logic, data and unstyled primitives: the SEO head, JSON-LD builders, the facts loader, the unverified marker's behaviour, the enquiry handler, analytics and test helpers. They export **no** CSS, fonts, colours, spacing tokens, layouts or visual components. Each app styles the unverified marker itself, while keeping it clearly visible.
2. **Need a shared change?** Write it in `apps/<site>/SHARED-REQUESTS.md` (what, why, the proposed API) and tell the lead. Don't patch `packages/**` locally to unblock yourself. Work around it inside your app and leave a `TODO(shared-request)` comment.
3. **Need a fact?** Add it to `apps/<site>/FACTS-NEEDED.md`. Only the lead edits `facts/business.yaml`, and only with a source.
4. **Dependencies.** Builders add dependencies to their own `apps/<site>/package.json` only. Before you add one, check its licence and record it in your app's `ASSET-LICENCES.md`. If two PRs conflict on the lockfile, the lead regenerates it on `main` and builders rebase.
5. **No cross-app imports.** `apps/cass` never imports from `apps/grow`, and so on. Cross-site URLs come from `@lm/config`.
6. **Branches and merges.** Each builder works on `<prefix>/<topic>` and opens PRs to `main`. The lead reviews and merges. Keep PRs small and focused. Rebase on `main` before review.
7. **Public interfaces of shared packages are versioned in the changelog** (`packages/CHANGELOG.md`). Breaking changes get announced to all three builders before merge.

## Shared package contracts (draft)

```ts
// @lm/facts
getFact(path: string): { value: unknown; status: 'verified'|'unverified'|'proposed'|'missing'; source: string|null }
<Fact path="cass.after_school_finish" />    // renders the value, or a marked placeholder; the production build fails unless verified

// @lm/seo
<SeoHead title description path image? noindex? jsonLd?: object[] />
organization(), childCare(setting), service(), faqPage(items), breadcrumbs(trail), webSite()

// @lm/enquiry  (server)
createEnquiryHandler({ site, routes, ackTemplate, mode: 'mock'|'live' })
// @lm/enquiry  (client, optional progressive enhancement)
enhanceForm(formEl)

// @lm/analytics
track(event: 'enquiry_submitted'|'enquiry_failed'|'phone_clicked'|'email_clicked'|'cross_site_link_clicked', props?: Record<string,string>)

// @lm/config
sites: { grow: { origin }, cass: { origin }, wedding: { origin } }   // origin is a placeholder until domains are confirmed

// @lm/testing
impeccableGate({ urls, viewports, maxFindings: 7 }), axeGate(page), copyLint(dir), seoChecks(distDir)
```

## Builder session setup

Each builder session gets:

- the repo attached
- its brief from `docs/briefs/`
- `IMPECCABLE_NO_TELEMETRY=1` and `IMPECCABLE_LIVE_COPY_AGENT=chat` set before any Impeccable live mode
- an instruction to stay within its owned path
