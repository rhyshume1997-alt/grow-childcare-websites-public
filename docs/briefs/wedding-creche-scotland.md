> **SEO research (received):** `facts/seo-research/` has the keyword map, proposed titles and descriptions, and FAQ topics for this site (Home, nanny or crèche, costs, where we cover, and event childcare if wanted). Page count conflict X2 and the "professional" conflict X1 are in `docs/plan/RECONCILIATION.md`. URLs use "creche" without the accent.

> **Source pack brief (Rev 1) takes precedence on creative direction, content and pages:** `docs/source-pack/original/Wedding builder.md`. In short: Home, Our childcare, Enquire, approved policies. Invitation or welcome-sign hero with an immediately visible CTA. Seating board cards for ceremony, reception, wedding breakfast, speeches and evening. Polaroids. RSVP and save-the-date card. Pinyon Script or Allura with DM Sans (licences to verify). Ivory, cream, blush, peach, restrained sage. Fair nanny-versus-crèche content. The page plan below is superseded where it differs.

> **Updated 2026-11-28 for the private repo.** Branch and worktree steps: `docs/builders/branch-and-worktree-instructions.md`. Standards: `docs/standards/technical-standards.md`. The source pack (START HERE.md) hasn't reached this repo yet. When it does, the lead reconciles this brief with it. The exact domain is outstanding, so the canonical origin is a `.invalid` placeholder in `@grow/config`. The current Grow site carries the existing wedding services and price list (`facts/business.yaml`, `wedding_creche.*`): all unverified, and prices only if the client agrees.

# Builder brief: Wedding Crèche Scotland

You're the builder for **Wedding Crèche Scotland**, a **new** website. You're one of three builder sessions, and a technical lead owns the shared code and the facts register. Read this whole brief, `docs/scope.md`, `facts/business.yaml` and `docs/standards/technical-standards.md` before writing code.

## Authority

- **You may:** build a private prototype in `apps/wedding-creche/**` on branches named `wedding/<topic>`, open pull requests to `main`, and run the tests locally and in CI.
- **You may not:** deploy to production, attach a domain, configure live email, send real emails, change DNS, edit files outside `apps/wedding-creche/**`, merge your own PRs, or invent any business fact.
- Client approval, requirements, contract and deposit are outstanding. Everything you build is a prototype.

## Creative direction

- **Mood:** classic wedding stationery. Elegant script typography for display moments only. Body text in a highly readable serif or sans. Printed photographs: paper texture, white borders, slight rotation, soft shadow.
- **Signature pattern: the seating board.** Services, ages, FAQs or the day's timeline appear as individual **place cards pinned to a seating board**. No literal table illustrations. Place cards are real, focusable elements. Opening one reveals detail in place (a disclosure), not in a modal maze.
- **Enquiry as an RSVP.** An RSVP card style form: "Kindly reply by". Couple's names, date, venue, guest children's number and ages, hours needed. It must remain a normal, labelled, accessible form. The metaphor is visual, not a puzzle.
- **Proposed signature offer: The Little Guest Experience.** Use the name in prototypes with the UNVERIFIED marker. Its contents are undefined, so render a placeholder, never invented inclusions.
- **Proposed complimentary childcare plan:** subject to client approval. Show it only as a marked placeholder section. No terms or conditions invented.
- **Positioning:** professional event childcare that **includes children in the celebration**, so couples and parents can enjoy the day. Never suggest other providers are unqualified.
- **References:** Motion (motion.dev), Emil Kowalski's skills (installed `emil-design-eng`, `animate`, `review-animations`), Tobias Donadon, 21st.dev. Use them as references for craft and restraint, not as things to copy. Check the licence of any component or asset before use and record it in `apps/<site>/ASSET-LICENCES.md`.
- **Motion:** optional and quiet. Card lift on hover and focus, a gentle settle when a card opens. Everything works with `prefers-reduced-motion: reduce` (no movement, instant state changes) and without JavaScript (content readable, form submits).

## Proposed page plan (confirm against SEO research when it arrives)

1. Home: who it's for, the Little Guest Experience summary, seating board preview, RSVP enquiry call to action.
2. How it works: before, on the day and after. A timeline as place cards.
3. Little Guest Experience: placeholder until defined.
4. For venues: only if the client confirms they work with venues.
5. FAQs: real questions only, short factual answers, FAQPage JSON-LD.
6. Enquire (RSVP).
7. Privacy notice: content from the client or a template the lead supplies.

Don't add location landing pages per town until the SEO research supports them and the client confirms the service area. Thin location pages are out.

## Facts and copy

- Get every fact through `@grow/facts`. Never hard-code a phone number, price, registration, area or credential.
- Missing facts render as visible placeholders in previews. List each one you need in `apps/wedding-creche/FACTS-NEEDED.md`.
- Copy rules: British English, contractions, short sentences, no em dashes, no filler, no invented claims. Copy lint runs in CI.

## SEO

- Use `<SeoHead>` from `@grow/seo` on every page. Unique title and description, absolute canonical.
- JSON-LD:
  - `Organization` (or `ChildCare` if the client confirms that classification)
  - `Service` for the offer
  - `FAQPage` on the FAQ page
  - `BreadcrumbList`
  - `parentOrganization: Grow Childcare` only once the relationship is verified
- Wedding search terms are this site's job. Coordinate with the Grow builder through the lead, not directly. The overlap plan is in the Grow brief.

## Enquiry

- Use `@grow/enquiry`. Route `wedding` goes to the wedding inbox from facts. Routing is simulated (`facts/routing.yaml`): nothing is sent, stored or followed up.
- Fields: names, email, phone (optional), date, venue, town, number of children, ages, hours, notes. **No medical, additional support or safeguarding fields.** Add a short line saying those are discussed directly.
- Acknowledgement copy is a draft for client approval. It must say it isn't a booking confirmation.

## Done means

All gates in `docs/standards/technical-standards.md` pass for every page at 360, 390, 768, 1440 and 1920 pixels wide. The seating board and RSVP form work by keyboard alone and with reduced motion. Every unverified item is visibly marked.
