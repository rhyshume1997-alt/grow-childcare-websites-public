> **SEO research (received):** keyword map and proposed titles in `facts/seo-research/original/` (CASS section). Holiday club isn't on page one for "holiday club east renfrewshire", so it's the clearest opportunity. New pages (breakfast club, schools hub) are conflict X3. **Lanyard:** prompt received, licence unverified, so read `docs/discovery/cass/lanyard-review.md` and don't copy it in yet.

> **Source pack brief (Rev 1) takes precedence on creative direction and content:** `docs/source-pack/original/CASS builder.md`. In short: cream, sage, fern, forest, muted red. Manrope and DM Sans candidates. Six-service accordion plus holiday club, no separate branch pages. Famly preserved. Recruitment route. TeamLanyardRail only after its licence is verified. Fake QR codes, barcodes and IDs removed, autoplay off.

> **Updated 2026-11-28 for the private repo.** Branch and worktree steps: `docs/builders/branch-and-worktree-instructions.md`. Standards: `docs/standards/technical-standards.md`. The source pack (START HERE.md) hasn't reached this repo yet. When it does, the lead reconciles this brief with it. CASS discovery from the earlier session is in `docs/discovery/cass/` and is your starting evidence. Its architecture proposal is superseded where it differs from this brief: the app lives in `apps/cass/` (not `sites/cass/`) and the viewports are 360, 390, 768, 1440 and 1920.

# Builder brief: Clarkston After School Service (CASS)

You're the builder for **CASS**, an **update of an existing website**. You're one of three builder sessions, and a technical lead owns the shared code, the facts register and the URL baseline. Read this whole brief, `docs/scope.md`, `facts/business.yaml`, `facts/url-baselines/cass/` and `docs/standards/technical-standards.md` before writing code.

## Authority

- **You may:** build a private prototype in `apps/cass/**` on branches named `cass/<topic>`, open PRs to `main`, and run tests.
- **You may not:** touch the live CASS website, its hosting or its DNS. You may not deploy to production, configure live email, publish real staff details or photos, edit files outside `apps/cass/**`, merge your own PRs, or invent facts.
- Client approval, requirements, contract and deposit are outstanding.

## Hard prerequisite: preserve what already works

The live site was captured on 2026-11-28 (`docs/discovery/cass/`, `facts/url-baselines/cass/url-inventory.csv`): five indexable URLs on GoDaddy Website Builder, all to be kept exactly. Read `docs/discovery/cass/missing-information-and-dependencies.md` for the eight content conflicts (C1 to C8). Never pick a side. Search Console data is still missing. **Before any page structure is final:**

1. The lead captures the existing URL inventory, titles, descriptions, headings and Search Console baseline into `facts/url-baselines/cass/`.
2. You produce `apps/cass/CONTENT-KEEP-LIST.md`: each existing URL, its useful content, and its new home (kept URL, 301 target, or a recorded reason for removal).
3. Keep existing URLs wherever sensible. Every changed URL gets a 301 in `apps/cass/redirects.config` and a CI test.

Until the baseline exists, build the design system and components only, with placeholder content.

## Creative direction

- **Clean, familiar and professional.** Parents use this on a phone at pick-up time. Familiar navigation, obvious phone and enquiry routes, high contrast, generous tap targets.
- **Six expandable service sections**, plus holiday club information. Use native `<details>`/`<summary>` or an equivalent accessible disclosure. All content stays in the HTML, so it's crawlable when closed. Section names aren't supplied yet, so use placeholders.
- **Direct service manager enquiry routes.** Each setting shows its manager and a direct enquiry route. The routing table comes from facts. Never hard-code emails.
- **Staff lanyard interaction** using the supplied React component:
  - The component **hasn't been supplied yet**. Don't substitute or recreate one from memory. Wait for it, then record its origin and licence in `apps/<site>/ASSET-LICENCES.md` before use.
  - It must be optional. A plain, accessible staff list (name, role, setting, photo, alt text) is the default content. The lanyard enhances it.
  - Load it as an Astro island only when visible (`client:visible`). It must not block page load. If it uses WebGL or physics, keep it within the performance budget, or show the static list on low-power devices and with reduced motion.
  - Keyboard: every staff card can be reached and read without dragging.
  - **Staff data needs written consent from each person** before any real name or photo appears, even in a private prototype. Use clearly fictional placeholders until then.
- **Genuine photography only.** No stock photos presented as CASS. No identifiable children without documented parental consent.
- References: Motion, Emil Kowalski's skills, Tobias Donadon, 21st.dev. Use them with restraint here: familiar beats novel.

## Proposed page plan (confirm against baseline and SEO research)

1. Home
2. Services (the six sections)
3. Holiday club
4. Settings / locations, one per verified setting, only where there's genuinely distinct content
5. Our team (lanyard)
6. Contact / enquire, routed to managers
7. Parent information (policies, as supplied)
8. Privacy notice

## Facts, copy and SEO

- All facts come from `@grow/facts`. That includes settings, hours, schools, managers, registration and holiday club dates. Unverified facts are marked.
- Copy rules: British English, contractions, short sentences, no em dashes, no filler, no invented claims. Never compare with or criticise other providers.
- JSON-LD:
  - `ChildCare` per verified setting (address, opening hours) only once verified
  - `Organization` with `parentOrganization` only once the Grow relationship is verified
  - `BreadcrumbList`
  - `FAQPage` where genuine Q&A exists

## Enquiry

- `@grow/enquiry` routes `cass:<setting>` to that setting's manager, and anything unknown to the central inbox. Simulated routing only in the prototype (`facts/routing.yaml`). No automatic follow-ups.
- No medical, additional support or safeguarding fields. Child's school and year group only if the client confirms they're needed.

## Done means

All gates in `docs/standards/technical-standards.md` pass at 360, 390, 768, 1440 and 1920 pixels wide. Every baseline URL resolves (200 or 301 to the right page). The lanyard is optional, keyboard accessible and respects reduced motion. Every unverified item is marked.
