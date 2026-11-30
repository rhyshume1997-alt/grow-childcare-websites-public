# Facts needed: CASS

Builder adds a row for every fact the design needs that isn't in `facts/business.yaml`. The lead adds it to the register with a source.

**One register.** The per-service facts the design uses are in `facts/business.yaml` under `cass.directory` (`svc.*`, `hc.*`, `services.<id>.*`), promoted by the lead on 2026-11-29. This app has no copy of them. Every value there is copied from the live site and unverified. Rows 1 and 2 are done. New facts the design needs go in the table below.

| # | Fact path wanted | Why | Page | Date asked |
|---|---|---|---|---|
| 1 | **Done:** `cass.directory.services.<id>.name`, `.schools`, `.venue`, `.address`, `.phone` for all six services | Directory, school finder, contacts, structured data later | `/`, `/our-services`, `/contact-us` | 2026-11-29 |
| 2 | **Done:** `cass.directory.hc.*`, `cass.directory.svc.*` (holiday club venue and hours, coverage area, age group, payment, vouchers, extra fees) | Holiday club, prices and contact pages | `/holiday-club`, `/prices`, `/` | 2026-11-29 |
| 3 | `cass.directory.services.<id>.manager` (the fact exists as missing. Real values needed): name, role, a short introduction for the badge back, a portrait with alt text, and written consent to publish all of it, for six services plus holiday club. The lanyard badges and the contact list use them. The badge back also needs which contact details CASS wants on it | Directory, contact list, lanyard badges | `/`, `/our-services` | 2026-11-29 |
| 4 | `cass.directory.services.<id>.opening_times` and which of breakfast club, after school care and holiday club each service offers | The live site gives hours site wide only. After the C1 decision, per-service times are still needed | `/our-services` | 2026-11-29 |
| 5 | Carlibar street address and postcode | Live site says only "in Carlibar Primary School" | `/our-services` | 2026-11-29 |
| 6 | Decision on conflicts C1 to C6 (breakfast start 7.30 or 7.45, five or six settings, holiday closures, holiday scope, price date, term time meaning) | Cannot be chosen by the builder | all | 2026-11-29 |
| 7 | Prices, price effective date, definition of "term time" and "non term time" families, late payment and late collection amounts | Prices page shows rows with no amounts | `/prices`, `/holiday-club` | 2026-11-29 |
| 8 | Holiday club dates and closures, an example day, ages, how to book (and whether Famly is used), a holiday club phone or inbox | Clearest search opportunity per the SEO research. Page has gaps for these | `/holiday-club` | 2026-11-29 |
| 9 | Regulatory wording CASS can evidence: Care Inspectorate registration (per service), PVG and SSSC statements | Held back. Nothing is rendered until confirmed | `/` (parent information) | 2026-11-29 |
| 10 | Recruitment: the inbox that receives enquiries, open roles, how applications are handled (no CV upload in the prototype) | `recruitment` route has no inbox in `facts/routing.yaml` | `/`, `/contact-us` | 2026-11-29 |
| 11 | Approved photographs for the nine Life at CASS frames and four service frames (breakfast, after school, holiday club): file, alt text, short caption, who approved it. Each placeholder says what to photograph. No children | Frames show a marked placeholder until supplied | `/` | 2026-11-29 |
| 12 | Whether "since 2014", "secular and inclusive" and the mission wording may be shown, and the true service count | Conflict C2 and C7. Held back | `/` | 2026-11-29 |
| 13 | The Family Handbook (a copy), so the FAQ can answer from it | Live site says it is given on request | `/prices` | 2026-11-29 |
| 14 | A Google Business Profile check for each service (SEO research) | One listing named "Riverside Unit" has 4 reviews. Never rendered, never in markup | none | 2026-11-29 |
| 15 | **Wording question for the owner:** Lesley's own voice. The copy keeps the live site's wording and adds no new claims, because no sample of her voice is available to the builder (the source pack's discovery files are never quoted in code). If the owner wants her voice, he can supply sanitised lines for the register. Any new wording the builder adds is draft until CASS approves it | Warm, personal, down to earth copy on every page | all | 2026-11-29 |
| 16 | **Confirm or correct the app level claims in `src/data/local-facts.json`:** how children get to and from school (drop off, to school, from school), the Life at CASS and Grow family wording. All are builder drafts marked unconfirmed | The school day journey and Parent information | `/` | 2026-11-30 |
| 17 | What snacks are provided, and how a family registers (the steps, and where Famly fits) | Parent information shows these two answers as "to be supplied" | `/` | 2026-11-30 |
| 18 | The protected preview addresses (or final domains) of Grow Childcare and Wedding Crèche Scotland | The Part of the Grow family section and every footer show "address to be confirmed" until they exist | all | 2026-11-30 |
| 19 | Per service: which schools each unit actually collects from and walks to, with times. The directory shows the register's wording, unconfirmed | Services we cover | `/`, `/our-services` | 2026-11-30 |
