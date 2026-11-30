# CASS content keep list

Required by the lead's brief (`docs/briefs/cass.md`): each existing URL, its useful content, and where it lives now.
Evidence: `docs/discovery/cass/evidence/live-snapshot-2026-11-28/` and `facts/url-baselines/cass/url-inventory.csv`.
Search Console data is still missing, so nothing here is based on traffic or rankings.

**Result: all five live URLs are kept exactly. No URL changes, so no redirect is needed and `apps/cass/redirects.config` is not created.** Nothing is removed. New pages are not added (conflict X3 in `docs/plan/RECONCILIATION.md`: breakfast club and schools hub stay as sections).

| Live URL | Useful content on the live page | Where it lives in the prototype | Kept, changed or held back |
|---|---|---|---|
| `/` | Tagline "Providing out of school care for families across East Renfrewshire". Services, school count and history paragraph. Mission paragraph. "Photo Gallery" and "Testimonials" headings with nothing under them. "We're Hiring" form with CV upload | `/`: headline, school finder, what we offer, service directory, managers, parent information and questions, recruitment (a message, no CV upload), enquiry form | Kept URL. Tagline idea kept as the coverage fact. Gallery and testimonials headings dropped, because they are empty on the live site. History and mission paragraphs held back (conflicts C2 and C7). "We're Hiring" kept as a recruitment route. CV upload dropped on purpose |
| `/our-services` | All ten schools. Six services with schools, address, email, phone. Hours. Activities text. Famly enquiry link. Registration numbers and regulatory statement | `/our-services`: school finder (all ten), directory (six services plus holiday club), opening times, a typical afternoon | Kept URL and every contact detail, shown flagged as unconfirmed. Care Inspectorate numbers and the PVG, SSSC and "secular and inclusive" statements held back until CASS confirms them |
| `/holiday-club` | Year round care, flexible booking, themed weeks, outings, minibus "Cassie", Riverside base, hello@ to book | `/holiday-club`: dates and closures, a day at holiday club, prices, how to book | Kept URL, expanded as the SEO research suggests. Dates, a sample day and the booking process are gaps shown as "to be supplied". Closures are a conflict (C3) |
| `/prices` | Five prices, "from 1 January 2027", payment terms, vouchers, extra fees, handbook on request | `/prices`: table with every row and no amounts, payment questions | Kept URL and structure. **No amount is shown.** Pricing is conflict C5 and C6. Scheme references (Edenred, Sodexo, Tax-Free Childcare) held back |
| `/contact-us` | Enquiry form, Famly link, hours | `/contact-us`: enquiry form (simulated), Famly link kept at its exact address, contact details for each service, opening times | Kept URL. Breakfast club start is conflict C1, so no time is shown |

## Useful features kept

- **Famly enquiry form:** the exact live address is linked from `/contact-us` and the home page, and is checked in a test.
- **Per-service email and phone:** shown for each service. They come from `facts/routing.yaml` and the app facts. Nothing is hard coded in source (tested).
- **Hours, addresses, schools served:** all present, all flagged until confirmed.
- **Recruitment:** a "working with us" route in the enquiry form. No CV upload (CVs hold personal data, which needs CASS's decision).

## Not carried over, and why

| Live item | Why not |
|---|---|
| CV file upload on the home page | Personal data. Needs a CASS decision before any prototype handles it |
| Empty Photo Gallery and Testimonials sections | Nothing to show. No invented testimonials. Photos wait for approval |
| Care Inspectorate numbers, scheme references | Held back in the register until confirmed |
| `119 A Busby Rd` business address in the live structured data | Matches none of the six venues (conflict C8). No structured data about places is output until confirmed |
| GoDaddy cookie banner and tracking | Not part of the prototype. Analytics are events only, no provider |

## What must happen before any migration

1. Search Console export (up to 12 months) for the five URLs and their queries.
2. A before and after crawl of the five URLs (status, title, description, canonical, H1).
3. Confirmed DNS and email records. Mailboxes (hello@, riverside@ and so on) are cited by school websites, so they must not change.
4. CASS decisions on conflicts C1 to C8.

**Update (30 Nov 2026, client email):** the live site's "We're Hiring" form is not carried over. This site is for customers only, so it has no recruitment or training content.
