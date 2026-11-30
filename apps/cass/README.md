# Clarkston After School Service (CASS): private prototype

Owner of this folder: the CASS builder (`cass/foundation`). Astro static output, React only for the enquiry form. **Private prototype. Nothing here is published, deployed or connected to a live service.** Preview port 4302.

## Run it

```bash
pnpm install --frozen-lockfile
pnpm --filter @grow/app-cass dev        # http://localhost:4302
pnpm build:cass                          # builds apps/cass/dist
```

## Where things are

| Path | What |
|---|---|
| `src/pages/` | The choose-a-version page (`/`), the 404 page, the no-JavaScript enquiry page, and `[version]/` which renders the five pages (home, `/our-services`, `/holiday-club`, `/prices`, `/contact-us`) once per version: `/plain`, `/designed`, `/mix`. See `OPTIONS.md` |
| `src/views/`, `src/layouts/` | The page bodies and the two layouts (designed, and simple for plain and mix) |
| `src/components/Directory.astro` | The service directory (native details and summary) |
| `src/components/Journey.astro`, `Offer.astro`, `LifeAtCass.astro`, `ParentFaq.astro`, `GrowFamily.astro` | The home page sections: the school day, What we offer, Life at CASS, Parent information, Part of the Grow family |
| `src/components/Photo.astro`, `FamlyLink.astro` | One photograph frame (placeholder until approved), and the plain Famly enquiry link |
| `src/components/lanyard/` | The staff lanyard rail: `TeamLanyardRail.tsx` (MIT, DHxWhy, ported), `lanyard.css`, and `StaffLanyard.tsx` (the island) |
| `src/components/Managers.astro` | "Contact a manager directly": the plain list outside the rail. All the staff content when scripting is off |
| `src/components/CassFact.astro`, `src/lib/cass.ts` | Facts through the shared production guard. Per-service facts are in the register: `facts/business.yaml` under `cass.directory` |
| `src/components/Trust.astro`, `CareInspectorate.astro` | Our story and how we work, and the Care Inspectorate report list |
| `src/data/photos.json`, `local-facts.json`, `family.json`, `pricing.json`, `managers.json`, `inspections.json` | Photograph slots (with the brief for each), app level claims (opening times, capacities, options), the sister site links, editable pricing, the six manager profiles and the Care Inspectorate links. See `CONTENT-GUIDE.md` |
| `src/scripts/enhance.ts` | Deep links and analytics events |
| `e2e/`, `test/` | CASS browser and unit tests |
| `evidence/` | Screenshots, results, font comparison, copy as built |

## Read these

| File | For |
|---|---|
| `TEST-EVIDENCE.md` | What was tested, results, and what was not |
| `COPY-REVIEW.md` | The separate copy review, with claims that need confirming |
| `DESIGN-NOTES.md` | Decisions: palette, type, directory, staff list, photographs |
| `CONTENT-KEEP-LIST.md` | Every live URL and what happens to its content |
| `OPTIONS.md` | The three versions on one link, what is shared, and how to remove the switcher at launch |
| `CONTENT-GUIDE.md` | How to change photographs, opening times and wording without code |
| `FACTS-NEEDED.md` | Facts the client must supply or decide |
| `SHARED-REQUESTS.md` | What the lead needs to decide or change |
| `ASSET-LICENCES.md` | Fonts, dependencies and the lanyard component |
| `THIRD-PARTY-NOTICES.md` | The lanyard's author credit and MIT notice, and the font licences |
| `evidence/README.md` | Screenshots, how to regenerate them |

## Rules this app follows

Enquiries are simulated with synthetic data. No real staff or photographs. No Impeccable live mode (only `pnpm gate:impeccable`). No deployment, domain, DNS or email change. Every unresolved business fact is marked or left out, and a production build stops while a rendered fact is unverified.
