# Technical standards (all three sites)

Owner: technical lead. These replace `docs/plan/06-testing-and-acceptance.md` where they differ.

## Stack

- Node 22, pnpm 10.28 workspaces.
- Astro 7.4.13, with static output, `trailingSlash: 'never'` and `build.format: 'file'`. URLs have no trailing slash, matching the existing CASS URLs.
- React 19.3 through `@astrojs/react` 7.1.9, only for interactive islands.
- Shared packages (behaviour only, **no styling**):
  - `@grow/config`: sites, origins, viewports, cross-site links.
  - `@grow/facts`: the register loader, `<Fact>` and the production guard.
  - `@grow/seo`: `<SeoHead>`, JSON-LD, robots and sitemap.
  - `@grow/enquiry`: simulated routing and validation.
  - `@grow/analytics`: event allowlist, no provider.
  - `@grow/testing`: e2e and gate scripts.
- Each app owns its own tokens, fonts, layouts and components.

## Viewports (agreed)

360, 390, 768, 1440 and 1920 pixels wide. They're defined once in `@grow/config` (`VIEWPORTS`) and used by every test and gate. Heights are 800, 844, 1024, 900 and 1080.

## Gates (all must pass before a merge)

| Gate | Command | Pass |
|---|---|---|
| Unit tests | `pnpm test:unit` | All pass |
| Facts register | `pnpm check:facts` | Valid statuses. Every non-missing fact has a source |
| Production guard | `pnpm --filter @grow/app-<site> build:production-guard` (manual, before launch) | Fails while any **rendered** fact isn't verified. Unit-tested in `packages/facts` |
| Copy lint | `pnpm check:copy` | 0 errors: no em dashes, American spellings or filler. Long sentences are warnings |
| SEO | `pnpm check:seo` | `lang="en-GB"`, unique titles and descriptions, one h1, absolute canonicals, sitemap equals indexable pages, preview robots `Disallow: /`, valid JSON-LD, `noindex` in `vercel.json` |
| End to end | `pnpm test:e2e` | Every page at every viewport: 0 serious or critical axe violations, no horizontal overflow, one h1. Plus skip link, reduced motion, JS off, noindex, simulated enquiry and the before-hydration fallback |
| App-specific tests | `pnpm exec playwright test -c apps/<site>/playwright.config.mjs` (or `apps/<site>/tests/` or `apps/<site>/e2e/playwright.config.mjs`). Reports go to the ignored `reports/` or `test-results/` folders, never tracked files | All pass. CI runs every app config it finds |
| Impeccable | `pnpm gate:impeccable` | Per page and viewport: 7 findings or fewer, 0 at `error` severity. Raw (`--no-config`) and configured counts are both recorded |
| Impeccable safety | `pnpm check:impeccable-safety` and `node tools/impeccable-guard/live-apply-check.mjs --chat --control` | All checks pass |
| Ownership | `pnpm check:ownership origin/main` | Builder branches touch only their owned paths |

### Impeccable rules

- Version pinned at **4.12.0**. The engine binary is checked against the package's own checksum list.
- **Every run goes through `tools/impeccable-guard/run.sh`.** It forces `IMPECCABLE_LIVE_COPY_AGENT=chat` and telemetry off, and puts refusing `claude` and `codex` stand-ins first on `PATH`.
- **Live mode runs only inside the guard** (`pnpm impeccable:live`), with `chat` set (owner decision 2026-11-29, as START HERE asks). Direct `impeccable live` commands are denied in `.claude/settings.json`. Tested 2026-11-28 and 29 (`live-apply-check.mjs --control`):
  - With the setting unset, live Apply launched `codex exec ... --dangerously-bypass-approvals-and-sandbox`.
  - With `off`, it launched nothing and applied nothing.
  - With `chat` (the repo setting), it launched nothing and waited for a polling chat session.
- **Exceptions:**
  - Only with `impeccable ignores add-value <rule> <value> --file <glob> --reason "<why>"`, plus a row in `docs/exceptions.md`.
  - Never disable a rule globally. Never use `--no-advisory` or `--scope` in the gate. Unused ignores fail the gate.
- **Error pages:** Impeccable refuses to scan HTTP error responses, so the gate scans the 404 page file at `/404` (served with a 200). E2E checks that a missing URL returns a real 404. This is a method note, not an exception.
- **Overlay review:** a person runs the Impeccable Chrome extension on each preview page at 390 and 1440, in a real browser. Notes go in `docs/reviews/<site>-<date>.md`.

## Interaction rules (source pack)

- From `Website Attention and Search Opportunity Rev 1.md` (file 08): familiar navigation with one distinctive signature interaction, and genuine photography and textures. No forced animation, artificial urgency, fake scarcity or misleading guarantees. **Don't encode the "85/15" ratio or "attentional blink" timings**, because they're unverified. Test actual behaviour instead.
- Read all copy aloud before review.

- No animation gate before a call to action. The main CTA is visible and usable in the initial HTML.
- Every interaction is optional: it works by keyboard and touch, has a static alternative, and respects reduced motion.
- Use our own accessible components. Motion, 21st.dev, Emil Kowalski and Tobias Donadon are inspiration or licensed dependencies, never copied. Record licences per app.
- Font candidates (Pinyon Script, Allura, DM Sans, Manrope) need their licence and readability checked before use, and must be self-hosted.

## Analytics events

`service_selected`, `sister_link_clicked`, `enquiry_started`, `enquiry_submitted` (only after actual success, with `simulated: 'true'` in the prototype), `enquiry_failed`, `phone_clicked`, `email_clicked`, `disclosure_opened`, `famly_link_clicked`. Properties are short strings and can never hold personal details (enforced in `@grow/analytics`). No provider loads in the prototype.

## Facts

- Every visible fact goes through `<Fact path="...">`.
- `conflict`, `held_back` and `missing` facts never show a value, even in previews. They show a placeholder and a flag.
- `unverified` and `proposed` facts show the value with a visible flag.
- The production guard (`SITE_ENV=production`) throws on any non-verified fact **that a page actually renders**. Unused facts never block a build.

## Enquiries

- **Simulated only:** `facts/routing.yaml` has `mode: simulated`, and `@grow/enquiry` refuses any other mode.
- Without JavaScript, the form posts to `/enquiry-simulated`, which says nothing was sent.
- No email, no storage, no follow-ups. `followUps` is always empty, and a unit test checks that.
- Forms never ask for medical, additional support, safeguarding or CV information.

## SEO

- `<SeoHead>` is on every page: title (aim for 60 characters or fewer, because Google trims at about 60; over 70 fails), description (160 or fewer), canonical, robots, Open Graph.
- Outside production: `noindex, nofollow` meta, an `X-Robots-Tag` header in `vercel.json`, and `robots.txt` set to `Disallow: /`.
- Search Console: analyse up to 12 months, only when authorised. Never claim data we don't have. Keyword Planner figures are bands, not exact counts.
- Existing CASS URLs are kept exactly. Grow's single URL is handled through the overlap plan (`docs/discovery/grow/wedding-overlap.md`).
- No ranking or AI-answer promises anywhere.
- **From `CLIENT SEO AEO SOURCE.md` (file 07):**
  - At launch, HTTPS everywhere, with HTTP redirected.
  - The production `robots.txt` allows Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot and PerplexityBot. The scaffold's production robots allows all agents, which covers them. Verify the current crawler names before launch, and never block CSS, JS or images.
  - `Organization` or the most accurate `LocalBusiness` subtype, with approved properties only.
  - `Service` only for services actually offered.
  - `BreadcrumbList` **only where visible breadcrumbs exist**.
  - `Person` only on an About page, with approved details.
  - Structured data must match the visible page.
  - Answer-first headings: each question is answered in the first one or two sentences. FAQs only for genuine customer questions.
- **Core Web Vitals targets:** LCP under 2.5s, INP under 200ms, CLS under 0.1. Measure real pages and report actual results. Lighthouse in the lab measures LCP and CLS, plus TBT as a stand-in for INP. INP is confirmed from field data after launch.
- **Keyword use:** `facts/seo-research/keywords.csv` (bands as supplied). URLs use "creche" without the accent; visible copy uses the accent.

## Vercel (proposed, not configured)

- Three projects, one per app, with the root directory set to `apps/<site>`.
- Each `vercel.json`:
  - `git.deploymentEnabled.main = false`, so nothing deploys from `main`
  - `X-Robots-Tag: noindex` on every path
  - security headers
- **Before any preview deploy:** Deployment Protection (password or Vercel Authentication) must be on. noindex alone isn't enough.
- **Public repository (owner rule, 2026-11-29):** this repo is public. Never commit pricing or commercial terms, VAT status, contract or deposit details, personal email addresses, private discovery or meeting notes, keys or passwords. Prices the client already publishes on her own live sites may stay, with their source marked.
- Still to confirm: the commercial account (the Hobby plan isn't for commercial use), who owns it, and Deployment Protection on previews. **No projects have been created.**
