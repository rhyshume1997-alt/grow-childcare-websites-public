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
| `src/pages/` | The five existing URLs kept exactly (`/`, `/our-services`, `/holiday-club`, `/prices`, `/contact-us`), plus 404 and the no-JavaScript enquiry page |
| `src/components/Directory.astro` | The service directory (native details and summary) |
| `src/components/Finder.astro` | School finder |
| `src/components/lanyard/` | The staff lanyard rail: `TeamLanyardRail.tsx` (MIT, DHxWhy, ported), `lanyard.css`, and `StaffLanyard.tsx` (the island) |
| `src/components/Managers.astro` | "Contact a manager directly": the plain list outside the rail. All the staff content when scripting is off |
| `src/components/Noticeboard.astro` | Life at CASS. Renders nothing until photographs are approved |
| `src/components/CassFact.astro`, `src/lib/cass.ts` | Facts through the shared production guard. Per-service facts are in the register: `facts/business.yaml` under `cass.directory` |
| `src/data/noticeboard.json` | Approved photographs for Life at CASS (empty, so nothing renders) |
| `src/scripts/enhance.ts` | Deep links, finder filter, analytics events |
| `e2e/`, `test/` | CASS browser and unit tests |
| `evidence/` | Screenshots, results, font comparison, copy as built |

## Read these

| File | For |
|---|---|
| `TEST-EVIDENCE.md` | What was tested, results, and what was not |
| `COPY-REVIEW.md` | The separate copy review, with claims that need confirming |
| `DESIGN-NOTES.md` | Decisions: palette, type, directory, staff list, noticeboard |
| `CONTENT-KEEP-LIST.md` | Every live URL and what happens to its content |
| `FACTS-NEEDED.md` | Facts the client must supply or decide |
| `SHARED-REQUESTS.md` | What the lead needs to decide or change |
| `ASSET-LICENCES.md` | Fonts, dependencies and the lanyard component |
| `THIRD-PARTY-NOTICES.md` | The lanyard's author credit and MIT notice, and the font licences |
| `evidence/README.md` | Screenshots, how to regenerate them |

## Rules this app follows

Enquiries are simulated with synthetic data. No real staff or photographs. No Impeccable live mode (only `pnpm gate:impeccable`). No deployment, domain, DNS or email change. Every unresolved business fact is marked or left out, and a production build stops while a rendered fact is unverified.
