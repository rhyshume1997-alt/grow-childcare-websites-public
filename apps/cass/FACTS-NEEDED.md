# Facts needed: CASS

Builder adds a row for every fact the design needs that isn't in `facts/business.yaml`. The lead adds it to the register with a source.

**Workaround in place:** the register has no per-service facts, so this app keeps them in `src/data/cass-facts.json` (same shape: value, status, source) and renders them through the lead's `resolveForRender` guard. Every value there is copied from the live site and marked unverified. Rows 1 and 2 ask the lead to promote them into the register, so there is one source of truth.

| # | Fact path wanted | Why | Page | Date asked |
|---|---|---|---|---|
| 1 | `cass.services.<id>.name`, `.schools`, `.venue`, `.address`, `.phone` for all six services (values in `src/data/cass-facts.json`) | Directory, school finder, contacts, structured data later | `/`, `/our-services`, `/contact-us` | 2026-11-29 |
| 2 | `cass.hc.*`, `cass.svc.*` (holiday club venue and hours, coverage area, age group, payment, vouchers, extra fees; values in the same file) | Holiday club, prices and contact pages | `/holiday-club`, `/prices`, `/` | 2026-11-29 |
| 3 | `cass.services.<id>.manager` (name, role, introduction, portrait, written consent to publish) for six services plus holiday club | Directory, managers list, later the lanyard badges | `/`, `/our-services` | 2026-11-29 |
| 4 | `cass.services.<id>.opening_times` and which of breakfast club, after school care and holiday club each service offers | The live site gives hours site wide only. After the C1 decision, per-service times are still needed | `/our-services` | 2026-11-29 |
| 5 | Carlibar street address and postcode | Live site says only "in Carlibar Primary School" | `/our-services` | 2026-11-29 |
| 6 | Decision on conflicts C1 to C6 (breakfast start 7.30 or 7.45, five or six settings, holiday closures, holiday scope, price date, term time meaning) | Cannot be chosen by the builder | all | 2026-11-29 |
| 7 | Prices, price effective date, definition of "term time" and "non term time" families, late payment and late collection amounts | Prices page shows rows with no amounts | `/prices`, `/holiday-club` | 2026-11-29 |
| 8 | Holiday club dates and closures, an example day, ages, how to book (and whether Famly is used), a holiday club phone or inbox | Clearest search opportunity per the SEO research. Page has gaps for these | `/holiday-club` | 2026-11-29 |
| 9 | Regulatory wording CASS can evidence: Care Inspectorate registration (per service), PVG and SSSC statements | Held back. Nothing is rendered until confirmed | `/` (parent information) | 2026-11-29 |
| 10 | Recruitment: the inbox that receives enquiries, open roles, how applications are handled (no CV upload in the prototype) | `recruitment` route has no inbox in `facts/routing.yaml` | `/`, `/contact-us` | 2026-11-29 |
| 11 | Approved photographs for "Life at CASS": file, alt text, short caption, who approved it, and parent consent where a child is identifiable | The noticeboard renders nothing without these | `/` | 2026-11-29 |
| 12 | Whether "since 2014", "secular and inclusive" and the mission wording may be shown, and the true service count | Conflict C2 and C7. Held back | `/` | 2026-11-29 |
| 13 | The Family Handbook (a copy), so the FAQ can answer from it | Live site says it is given on request | `/prices` | 2026-11-29 |
| 14 | A Google Business Profile check for each service (SEO research) | One listing named "Riverside Unit" has 4 reviews. Never rendered, never in markup | none | 2026-11-29 |
