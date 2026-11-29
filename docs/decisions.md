# Decision log

Never edit a past row. Supersede it with a new one.

| ID | Date | Decision | Status | By |
|---|---|---|---|---|
| D-001 | 2026-11-28 | One private monorepo, three apps, shared non-visual packages | Approved in principle | Owner |
| D-002 | 2026-11-28 | Astro with React for interactive components | Approved | Owner |
| D-003 | 2026-11-28 | Vercel, three projects, subject to confirming the commercial account and permissions | Approved in principle, account pending | Owner |
| D-004 | 2026-11-28 | Prototypes are protected and noindexed. `main` deployments disabled in `vercel.json` | Proposed | Lead |
| D-005 | 2026-11-28 | No automatic follow-ups in the initial prototype. Simulated enquiry routing only | Approved | Owner |
| D-006 | 2026-11-28 | Cookieless analytics by default. No provider in the prototype | Proposed | Lead |
| D-007 | 2026-11-28 | Planning files never committed to the public Rhyshume repo | Done | Lead |
| D-008 | 2026-11-28 | Impeccable 4.12.0 pinned. Telemetry off. Live mode banned, with `IMPECCABLE_LIVE_COPY_AGENT=off` forced by the guard and checked by a behavioural test | Done | Lead |
| D-009 | 2026-11-28 | Viewports 360, 390, 768, 1440, 1920 | Approved | Owner |
| D-010 | 2026-11-28 | Hosting, ongoing care, photography production and additional functionality not included in the the agreed fixed price | Approved | Owner |
| D-011 | 2026-11-28 | Branch prefixes `wedding/`, `cass/`, `grow/`. Lead uses `lead/` | Proposed | Lead |
| D-012 | 2026-11-28 | Keep all five CASS URLs exactly | Proposed (from CASS discovery) | Lead |
| D-013 | 2026-11-28 | Grow overlap: option A recommended, decision after Search Console and SEO research | Proposed | Lead |
| D-014 | 2026-11-28 | Impeccable gate scans the 404 page at `/404` (HTTP 200), because the tool refuses error responses. E2E checks the real 404 status | Done (method note) | Lead |
| D-015 | 2026-11-28 | Source pack Rev 1 adopted. Its builder briefs win on creative direction and pages; lead briefs and standards win on paths, tests and safety | Done | Lead |
| D-016 | 2026-11-28 | `IMPECCABLE_LIVE_COPY_AGENT=off` (stricter than the source pack's `chat`; both tested safe) | Superseded by D-025 | Lead |
| D-017 | 2026-11-28 | Production guard limited to rendered facts. CI "must fail" step removed | Done | Lead |
| D-018 | 2026-11-28 | Preview deployments need Vercel Deployment Protection as well as noindex | Approved (source pack) | Owner |
| D-019 | 2026-11-28 | Client review doc link withheld from the repository copy of START HERE | Done | Lead |
| D-020 | 2026-11-28 | Builders may start from `lead/scaffold` before the owner merges it to `main` | Done | Lead |
| D-021 | 2026-11-28 | Source pack files 07, 08, 09 and 10 stored. 09 is byte-exact. 10 matches if CRLF plus a byte-order mark is assumed | Done | Lead |
| D-022 | 2026-11-28 | TeamLanyardRail not copied into apps/cass until its licence and author are verified | Superseded by D-028 | Lead |
| D-023 | 2026-11-28 | SEO title hard limit raised to 70 (target 60), so researched titles fit | Done | Lead |
| D-024 | 2026-11-28 | Grow keeps its single URL. The home content changes, with no redirect of "/" (it's the whole domain, which the Grow brief forbids) | Proposed | Lead |
| D-025 | 2026-11-29 | `IMPECCABLE_LIVE_COPY_AGENT=chat`, as START HERE says, with the safety guard kept (forced setting, refusing stand-ins, deny list, behavioural check). Live mode only through `pnpm impeccable:live` | Approved | Owner |
| D-026 | 2026-11-29 | PR from lead/scaffold into main opened for owner review. Not merged | Done | Owner, lead |
| D-027 | 2026-11-29 | CASS per-service facts promoted from apps/cass/src/data/cass-facts.json into facts/business.yaml under `cass.directory` | Done | Lead |
| D-028 | 2026-11-29 | TeamLanyardRail may be used in apps/cass: MIT, author DHxWhy, licence checked by the owner on its 21st.dev page (owner-reported via the CASS session, not independently verified by the lead). Demo photos and names never used. Copyright year to confirm | Approved (owner-reported) | Owner |
| D-029 | 2026-11-29 | Permanent owner rule: no paid feature, subscription, infrastructure upgrade or extra service without the owner's explicit approval, however small the cost. Check included alternatives first. Paid Password Protection was enabled on the three gcw preview projects by mistake (lead) and has been removed by the owner. Previews stay behind Vercel Authentication. Passwords must not be re-enabled. No other Vercel project (including Tolra) is to be changed | Approved | Owner |
