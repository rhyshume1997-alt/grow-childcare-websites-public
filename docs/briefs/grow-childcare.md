> **SEO research (received):** Grow ranks first for its own name. The proposed pages are Home, About, Our services and Contact, with H1 "Growing with families". No redirect of the home page (X4, D-024).

> **Source pack brief (Rev 1) takes precedence on creative direction and content:** `docs/source-pack/original/Grow builder.md`. In short: "Room to Grow", minimal cream and muted botanical green, clean sans, one growth or branch illustration, links visible without animation, data-driven services, "Growing with families". Redirect only specific URLs after approval, never the whole domain.

> **Updated 2026-11-28 for the private repo.** Branch and worktree steps: `docs/builders/branch-and-worktree-instructions.md`. Standards: `docs/standards/technical-standards.md`. The source pack (START HERE.md) hasn't reached this repo yet. When it does, the lead reconciles this brief with it. Domain ownership for growchildcare.co.uk still needs confirming.

# Builder brief: Grow Childcare

You're the builder for **Grow Childcare**, an **update of an existing website** and the **parent brand** that connects CASS and Wedding Crèche Scotland. You're one of three builder sessions, and a technical lead owns the shared code, the facts register and the URL baselines. Read this whole brief, `docs/scope.md`, `facts/business.yaml`, `facts/url-baselines/grow/` and `docs/standards/technical-standards.md` before writing code.

## Authority

- **You may:** build a private prototype in `apps/grow/**` on branches named `grow/<topic>`, open PRs to `main`, and run tests.
- **You may not:** touch the live Grow website, hosting or DNS. You may not deploy to production, configure live email, edit outside `apps/grow/**`, merge your own PRs, invent facts, or remove or redirect any existing URL without a recorded decision.
- Client approval, requirements, contract and deposit are outstanding. The parent-brand relationship itself is **unverified**.

## Creative direction

- **Simple parent brand.** Short pages, a calm layout, and one clear job: explain who Grow is and send people to the right service quickly.
- **A restrained growth illustration.** One illustrative motif (for example a single line that grows into a leaf), used sparingly. It's SVG, with a static final state under reduced motion. No illustration clutter.
- **Clear connections to both service sites.** Two prominent, equal routes ("After school care in Clarkston" and "Childcare at weddings and events", wording to be confirmed). Cross-site URLs come from `@grow/config`. Never hard-code them.
- It must feel related to, but distinct from, both children. Don't reuse their fonts, colours or components.

## The wedding content overlap (the main technical risk on this site)

**Captured 2026-11-28:** the live Grow site is a single page (`https://growchildcare.co.uk/`, GoDaddy Website Builder) whose title and H1 are "Bespoke childcare services for weddings and events". So the overlap is the whole current Grow home page. See `docs/discovery/grow/wedding-overlap.md`. Grow currently has wedding-related content that may rank. The goal is to move wedding search intent to Wedding Crèche Scotland **without losing visibility unnecessarily**.

Process. Don't skip steps:

1. The lead captures Grow's URL inventory and 16 months of Search Console data (queries, pages, clicks, impressions, positions) into `facts/url-baselines/grow/` **before** any change.
2. You produce `apps/grow/WEDDING-OVERLAP.md` listing each wedding-related URL, its queries, clicks and impressions, and inbound links if known. Then propose one of:
   - **(a) 301** to the equivalent Wedding Crèche page. This is the default for pages with a clear equivalent.
   - **(b) Keep** a short summary on Grow that links prominently to Wedding Crèche, if that page has meaningful traffic for broader "childcare" queries.
   - **(c) Remove** with a 301 to the closest page. Only for thin pages with no traffic.
3. The lead and owner approve the mapping. It's recorded as a decision.
4. Redirects only go live **at the same time** as the Wedding Crèche target pages launch. Never before.
5. Don't use cross-domain canonicals to merge different content.

## Proposed page plan (confirm against baseline)

1. Home: who Grow is, the two routes.
2. About: verified history and values only.
3. Our services: two summaries linking out.
4. Contact: general enquiry with a route chooser (after school, weddings and events, other).
5. Privacy notice.
6. Kept pages from the baseline where they're still useful.

## Facts, copy, SEO and enquiry

- All facts come from `@grow/facts`. Copy rules: British English, contractions, short sentences, no em dashes, no filler, no invented claims.
- JSON-LD: `Organization` with `subOrganization` for CASS and Wedding Crèche (**only once verified**), plus `WebSite` and `BreadcrumbList`.
- `@grow/enquiry` route chooser sends `cass` to the CASS central inbox, `wedding` to the wedding inbox, and `general` to the Grow inbox. Simulated routing only in the prototype (`facts/routing.yaml`). No automatic follow-ups.

## Done means

All gates in `docs/standards/technical-standards.md` pass at 360, 390, 768, 1440 and 1920 pixels wide. Every baseline URL is accounted for in `WEDDING-OVERLAP.md` or the redirect tests. The cross-site links work and are tracked. Every unverified item is marked.
