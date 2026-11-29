# Grow Childcare: private prototype (Room to Grow)

**Private prototype. No deploys or live integrations.** Base `main`, head `grow/pr` (rebased from `grow/review-fixes` onto `d06fdef`; two commits). Not for merge by the author.

## What's built (`apps/grow/**` only, plus the `pnpm-lock.yaml` change for two OFL fonts)

- Five pages: Home, About, Our services, Contact, and a privacy **placeholder**. 404 and the no-JavaScript fallback page.
- "Room to Grow", revision 2: warm chalk, pale eucalyptus, muted sage, botanical green and deep evergreen, with Libre Baskerville headings (the face the live site uses for its wordmark) and Spectral text. Both fonts self-hosted, OFL 1.1. **Fonts and palette are proposals, not client approved.**
- A botanical engraving in the hero (generated in code): a stem that divides into one branch per service, drawn once on first view in about three seconds. Links are real HTML and never wait for it. Reduced motion and no-JavaScript show it complete. On mobile it sits under the links, inside the first screen.
- Each sister business gets its own look in the services section (ledger frame and broad leaves for CASS, arch and blossoms for Wedding Crèche Scotland). A proposal to align with their own builders.
- Data-driven services (`src/data/services.mjs`): add one object and the branch, card, hero route, footer link and enquiry option all follow (tested).
- Simulated enquiry with a route chooser (general, after school care, weddings and events). Nothing is sent, stored or followed up. No children's data, files or medical fields.
- Every fact comes from the register through `<Fact>` and shows its status. Credential claims from the current site are held back and never render. No prices or detailed wedding copy on Grow.
- SEO foundations: unique titles and descriptions, canonicals, sitemap (five pages), preview `Disallow: /` and `noindex`, Open Graph, JSON-LD limited to `Organization` (name and URL) and `WebSite`. No sub-organisation, review, rating or credential markup.
- Analytics events only (`sister_link_clicked`, `service_selected`, `enquiry_*`, `email_clicked`, `phone_clicked`). No provider, no network call, no personal data.

## Gate results (rebased branch, run locally)

| Gate | Result |
|---|---|
| `pnpm build` (all three apps) | Pass |
| `pnpm test:unit` | 31 of 31 |
| `pnpm check` (facts, copy, SEO, Impeccable safety) | Copy 0 errors, 0 warnings. SEO 0 failures. Safety 17 of 17 |
| `pnpm test:e2e` (all apps, five viewports) | 120 of 120 |
| Grow app tests | 30 pass, 2 skipped by design |
| `GROW_APP=grow pnpm gate:impeccable` | 35 of 35. At most 1 finding per page and viewport (limit 7), 0 errors |
| `pnpm check:ownership origin/main` | Pass |
| Production guard | **Fails as designed** while rendered facts are unverified (0 of 140 facts verified) |

The one Impeccable finding everywhere is `cream-palette`. The brief mandates cream, so it is counted, never suppressed, and recorded as a proposed exception for the owner (`apps/grow/EXCEPTIONS.md`, `docs/exceptions.md`).

## Lighthouse 13.6.0 (lab data, not field data)

Local build, headless Chromium, default mobile and desktop presets, all six pages. Performance, accessibility and best practices are **100** on all 12 runs. SEO is 66 on every page, caused only by `is-crawlable` (previews are `noindex` on purpose). LCP 201 to 901 ms, total blocking time at most 17 ms, layout shift at most 0.024. INP needs field data after launch. A production-build run is still needed.

## Evidence

`apps/grow/evidence/`: screenshots at 360, 390, 768, 1440 and 1920 (`screenshots/`), the drawing at four moments (`screenshots/growth/`), Lighthouse (`lighthouse/summary.json` plus two full reports), accessibility-tree snapshots (`a11y-tree/`, evidence only, **not a screen reader pass**) and gate output. Write-ups in `apps/grow/`: `TEST-EVIDENCE.md`, `COPY-REVIEW.md`, `SEO-AND-URLS.md`, `WEDDING-OVERLAP.md`, `DESIGN-NOTES.md`, `EXCEPTIONS.md`.

## Open facts (see `apps/grow/FACTS-NEEDED.md` and `COPY-REVIEW.md`)

- Is Grow the parent name of both services, and are they separate companies or branches? The About and Home copy rely on this (proposed), and sub-organisation markup waits on it.
- Wedding Crèche Scotland's domain (missing). The wedding card has no outbound link until it exists.
- Approved one-line descriptions for both services, the history wording, legal entity, approved privacy notice, who answers general enquiries.
- Approved photography with consent. Every photo slot is a labelled placeholder and there is no `og:image`.
- Which Grow typefaces Lesley likes (Quicksand and Italiana assumed from the live site).
- Credentials (insurance, checks, SSSC) stay held back until evidenced.

## Wedding overlap position

The live Grow site is one URL (`/`), and all of it is wedding content. **No redirect of the home page** (decision D-024, conflict X4). Grow's home content changes to the parent brand only once Wedding Crèche Scotland is live. There are no other Grow URLs, so there is no redirect map. No Search Console data exists yet, so what the page ranks for is unknown. Grow carries one sentence and a route for weddings, not duplicate service copy. See `apps/grow/WEDDING-OVERLAP.md`.

## Blocked and outstanding

- **Reference review blocked:** Motion, 21st.dev and Tobias Donadon return 403 from the sandbox proxy allowlist. Not worked around. Nothing from them is used, no animation library is installed. The review stays open until the owner decides on the allowlist. Motion was reviewed only against the local Emil Kowalski skill.
- **People-only checks, not done:** Impeccable Chrome overlay at 390 and 1440, VoiceOver and NVDA, a real phone, reading all copy aloud, Firefox and Safari, production-build Lighthouse and field INP.
- No Deployment Protection test, because nothing was deployed.

Private prototype. No deploys or live integrations. No DNS, email, payments or redirects changed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01KnqK3NzR9K5fQGhNmMbwNu
