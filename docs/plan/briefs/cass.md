# Builder brief: Clarkston After School Service (CASS)

You're the builder for **CASS**, an **update of an existing website**. You're one of three builder sessions, and a technical lead owns the shared code, the facts register and the URL baseline. Read this whole brief, `docs/scope.md`, `facts/business.yaml`, `facts/url-baselines/cass/` and `docs/testing.md` before writing code.

## Authority

- **You may:** build a private prototype in `apps/cass/**` on branches named `cass/<topic>`, open PRs to `main`, and run tests.
- **You may not:** touch the live CASS website, its hosting or its DNS. You may not deploy to production, configure live email, publish real staff details or photos, edit files outside `apps/cass/**`, merge your own PRs, or invent facts.
- Client approval, requirements, contract and deposit are outstanding.

## Hard prerequisite: preserve what already works

The current site wasn't inspected during planning (network blocked). **Before any page structure is final:**

1. The lead captures the existing URL inventory, titles, descriptions, headings and Search Console baseline into `facts/url-baselines/cass/`.
2. You produce `apps/cass/CONTENT-KEEP-LIST.md`: each existing URL, its useful content, and its new home (kept URL, 301 target, or a recorded reason for removal).
3. Keep existing URLs wherever sensible. Every changed URL gets a 301 in `apps/cass/redirects.config` and a CI test.

Until the baseline exists, build the design system and components only, with placeholder content.

## Creative direction

- **Clean, familiar and professional.** Parents use this on a phone at pick-up time. Familiar navigation, obvious phone and enquiry routes, high contrast, generous tap targets.
- **Six expandable service sections**, plus holiday club information. Use native `<details>`/`<summary>` or an equivalent accessible disclosure. All content stays in the HTML, so it's crawlable when closed. Section names aren't supplied yet, so use placeholders.
- **Direct service manager enquiry routes.** Each setting shows its manager and a direct enquiry route. The routing table comes from facts. Never hard-code emails.
- **Staff lanyard interaction** using the supplied React component:
  - The component **hasn't been supplied yet**. Don't substitute or recreate one from memory. Wait for it, then record its origin and licence in `docs/asset-licences.md` before use.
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

- All facts come from `@lm/facts`. That includes settings, hours, schools, managers, registration and holiday club dates. Unverified facts are marked.
- Copy rules: British English, contractions, short sentences, no em dashes, no filler, no invented claims. Never compare with or criticise other providers.
- JSON-LD:
  - `ChildCare` per verified setting (address, opening hours) only once verified
  - `Organization` with `parentOrganization` only once the Grow relationship is verified
  - `BreadcrumbList`
  - `FAQPage` where genuine Q&A exists

## Enquiry

- `@lm/enquiry` routes `cass:<setting>` to that setting's manager, and anything unknown to the central inbox. Mock mode in prototypes.
- No medical, additional support or safeguarding fields. Child's school and year group only if the client confirms they're needed.

## Done means

All gates in `docs/testing.md` pass at 390x844, 768x1024 and 1280x800. Every baseline URL resolves (200 or 301 to the right page). The lanyard is optional, keyboard accessible and respects reduced motion. Every unverified item is marked.
