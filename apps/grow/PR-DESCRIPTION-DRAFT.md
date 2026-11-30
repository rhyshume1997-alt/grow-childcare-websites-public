# Grow Childcare: private prototype (Room to Grow)

**Private prototype. No deploys or live integrations.** Base `main`, head to be chosen when the PR is opened (from `grow/review-fixes`, rebased onto `main`). Not for merge by the author.

> Superseded in `grow/options`: three versions on one link (Plain, Designed, Mix). See OPTIONS.md.

> Updated for the botanical spine and the hero plant: see the "Creative revision 3b", "Revision 4" and "Revision 5" sections in DESIGN-NOTES.md and TEST-EVIDENCE.md. The hero-only plant described below was replaced by the branching hero plant.

## What's built (`apps/grow/**` only, plus `pnpm-lock.yaml` for the OFL font packages)

Creative revision 3, from the owner's fuller brief. **Fonts and palette are proposals, not client approved.**

- Five pages: Home, About, Our services, Contact, and a privacy **placeholder**. 404 and the no-JavaScript fallback page.
- **Typography, chosen after a private comparison** on the real copy (`evidence/type-comparison/`): Baskervville headings, Libre Baskerville for the wordmark only (the face the live site uses for its own name), Spectral text. Rounded sans removed. All OFL 1.1, self-hosted, nothing bold.
- **Palette** as proposed (chalk, pale eucalyptus, muted sage, botanical green, deep evergreen) with stronger steps between sections, a faint paper grain, no gradients, no pill buttons.
- **The growing plant** (hero, right half on desktop): a bespoke botanical engraving generated in code. A seed, a stem, organic branching, leaves that **unfold** as the stem reaches them, blossoms that open, then printed labels for Clarkston After School Service and Wedding Crèche Scotland. About 3.9 s, once, no loop, plain SVG, no dependency. Complete at once under reduced motion or without JavaScript. Hovering a service link highlights its branch.
- **Mobile**: the full animation is kept, recomposed under the headline and links. At 360 by 800 and 390 by 844 the headline, both links, the plant and its labels are all in the first screen.
- **Service sections**: two different presentations (a ledger window on chalk, an arched window on evergreen), not repeated cards, in Grow's own five colours. Each section's look is one `look` object in `src/data/services.mjs`, so restyling a section (for example if a sister site's identity changes) is a one-object edit. The sister sites set their own identities; Grow does not push its choices onto them.
- **Room for more services**: one branch and one label per service from `src/data/services.mjs`, laid out so labels never overlap. Tested for 1 to 6.
- Data-driven services, simulated enquiry with a route chooser (nothing sent or stored), analytics events only, the facts register and its flags (credential claims held back), no prices or wedding detail on Grow, JSON-LD limited to verified properties, all SEO foundations unchanged.

## Gate results (final build, run locally)

| Gate | Result |
|---|---|
| Unit tests | 31 of 31 |
| Copy lint, SEO check, Impeccable safety | 0 errors and 0 warnings, 0 failures, 17 of 17 |
| Shared e2e (five viewports, axe) | 40 of 40 |
| Grow app tests | 76 of 76 (growth order, unfolding leaves, labels, hero fold, future services, section looks, typography, form alignment) |
| Impeccable detector | 35 of 35. No page above 1 finding (limit 7). The only finding is `cream-palette` on 19 of 35, recorded in `EXCEPTIONS.md` and `docs/exceptions.md` |
| Production guard | Fails as designed while rendered facts are unverified |
| Ownership | Pass |

I ran the detector only. Impeccable's critique and audit skills and the Chrome overlay were not run.

## Lighthouse 13.6.0 (lab data, not field data)

All six pages, mobile and desktop: performance, accessibility and best practices **100** on all 12 runs. **LCP equals FCP on every run** (home mobile 1.2 s), layout shift 0, blocking time 0. SEO is 66 only because of `is-crawlable` (previews are `noindex`). INP needs field data and a production-build run is still needed. Lighthouse caught a real regression mid-build (grain as a background image delayed LCP to 2.3 s, and 3.2 s on Contact); it is fixed by using the grain as a CSS mask.

## Evidence

`apps/grow/evidence/`: screenshots at 360, 390, 768, 1440 and 1920; **recordings of the full growth** (desktop, mobile, and reduced motion), timed frames and contact sheets; the type comparison; Lighthouse; accessibility-tree snapshots (evidence only, not a screen reader pass); future-services renders. Write-ups in `apps/grow/`: `TEST-EVIDENCE.md`, `DESIGN-NOTES.md`, `COPY-REVIEW.md`, `SEO-AND-URLS.md`, `WEDDING-OVERLAP.md`, `EXCEPTIONS.md`.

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
