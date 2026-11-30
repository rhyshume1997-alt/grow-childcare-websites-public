# CASS copy review (separate document, per the brief)

Status: draft for review. Not approved by CASS. The exact words on every page, as built, are in `evidence/copy-as-built.md` (generated from the build by `evidence/extract-copy.mjs`, so it can't drift from the site). This document explains the choices and lists what needs a decision.

## Voice rules and how they were checked

| Rule | Check | Result |
|---|---|---|
| British English, conversational, contractions | Copy lint (`pnpm check:copy`) plus a read by the builder | 0 errors. 1 warning: the price table's cell text reads as one 84 word "sentence" to the linter. It is a table, not a sentence |
| No em dashes, no jargon or filler | Copy lint, and a unit test for em dashes in source | Pass |
| Short, clear, practical | Reviewer judgement | Sentences are short. The longest running text is the holiday club activities line, which comes straight from the live site's wording |
| No exaggerated claims, no fake reviews, no invented activities | Reviewer judgement and the facts guard | No testimonials, no ratings, no comparisons with other providers, no regulatory claims, no history claims. Activities are only those the live site names |
| **Read aloud** (technical standards) | **Not done.** A person needs to read the copy aloud before sign-off | Open |

## Direction used

- **Headline (from the brief):** "Familiar faces, happy afternoons."
- **Offer line (source pack):** "Childcare that fits around family life."
- **Main action (from the brief):** "Find your local service." It scrolls to the school finder, which now sits under the headline and lede.
- **School finder wording (revised):** "Find your child's school", "Choose the school to see which service looks after your child.", and a search field labelled "Type a school name". It reads as a printed school list, not a tool.
- Secondary route: "Enquire about a place".

## Page by page

| Page | Job of the page | Notes for the reviewer |
|---|---|---|
| `/` | Get a parent to their service in one step. Then what is offered, who the managers are, answers to common questions, working with us, enquiry | "Life at CASS" has no section while no photograph is approved. The FAQ answers first, then adds detail. Two answers are gaps (breakfast start, price) and show a tag instead of an answer |
| `/our-services` | The reference page: all ten schools and the six services with address, times, manager and contacts | Keeps the live page's role. Title suggests the "after school club in Clarkston" search |
| `/holiday-club` | A distinct, useful page: dates and closures, a day, prices, how to book | Mostly gaps by design. Everything stated comes from the live page. Dates, a sample day and the booking steps need CASS |
| `/prices` | Prices and how to pay | Every row is present with **no amount**, because pricing is conflict C5 and C6. Payment answers come from the live page |
| `/contact-us` | Enquire, or contact a service directly | Famly link kept. The breakfast time is a gap (C1) |

## Interface wording added or changed in the creative revision

| Where | Text |
|---|---|
| Directory expansion control, each service | "Show details", then "Hide details" when open (decorative, hidden from assistive technology: the row's own name and the native open state carry the meaning) |
| Badge header, front (decoration) | "Clarkston After School Service" (the business name already on every page) |
| Badge photo window, when no photograph is set | "Sample" (decoration, hidden from assistive technology, so the badge's accessible name is unchanged) |
| Badge footnote | Removed. The "Sample" mark in the photo window says the photograph is a placeholder, and the service name is now printed under the name on the front |
| "What we offer" | Same words as before, laid out as a timetable. No new claims |

No wording was added about CASS, its staff or its history, and no sample of Lesley's own voice beyond the live site's words was found in the repository or the source pack, so the copy keeps the live wording. The lead was asked whether another source exists.

## The lanyard (new copy)

Every string a visitor can read on the badges. All of it is placeholder or a direction, none of it is a claim.

| Where | Text |
|---|---|
| Section intro | "Every service has its own manager, who is your first point of contact. Names and photographs will appear here once CASS has approved them." |
| Caption under the rail (wide screens) | "Click a badge for details. Contact links are in the list below." |
| Caption under the rail (touch sized screens) | "Swipe to see each manager. Tap a badge for details." |
| Caption when a badge is selected | "Name to be supplied, Service manager" then "Click, tap or press Enter for details" (turned over: "Press Esc or use Turn back to return") |
| Front of each badge | The business name in the header, a photograph window (marked "Sample" until a photograph is approved), "Name to be supplied", a pill that says "Click for details" where a pointer is used and "Tap for details" on a touch screen, and "Photo to be approved". The role and service are **not drawn** on the front. They are part of the badge's accessible name, so six badges that all say "Name to be supplied" can still be told apart |
| Back of each badge | A band with "Staff" and "Sample", a role bar ("Service manager"), the name ("Name to be supplied"), the service, "Introduction to be supplied by CASS.", then the contact route: "Enquire", "Email" and "Call", and "Turn back". Nothing on it is an ID number, date or credential |
| Heading of the list below | "Contact a manager directly". Each row: the service, "Name" with a "to be supplied" mark, "Service manager", and the same three links |
| Carousel dots (screen reader) | "Show Name to be supplied, Riverside" and so on |

The hint text says "tap" because most parents will be on a phone. The original said "click", and its caption used an em dash. Both are changed. Decision for the reviewer: once real names exist, should the caption read "Name, Role" (as now) or put the service first?

## Claims that need CASS to confirm

Each of these is rendered through the facts guard, so a production build stops until it is verified. Marks on the page: dotted underline in running text means unconfirmed.

| Claim as written | Where | Fact | Status |
|---|---|---|---|
| East Renfrewshire; primary school aged children; breakfast club, after school care and holiday club | Home lede, holiday club | `cass.directory.svc.coverage`, `cass.directory.svc.age_group`, `cass.directory.svc.offerings` | unconfirmed |
| Each service's name, schools, venue, address, phone, email | Directory, finder, contact | `cass.directory.services.<id>.*`, `route.<id>.inbox` (from `facts/routing.yaml`) | unconfirmed |
| Breakfast club 7:30am until 9am; after school care from school closure until 6pm; holiday club 7:45am until 6pm with a shorter 10am until 3pm session; packed lunch | Home, directory, our services, contact, holiday club, FAQ, prices | `local.hours.*`, `local.school_run.holiday_lunch` (client supplied, 30 Nov 2026) | unconfirmed. The register's conflict C1 (7:30 or 7:45) is answered by the client but not yet promoted |
| Registered capacities, per service options, bases, walking buses, the Jackton transport note | Directory, school collection, Care Inspectorate | `local.svc.<id>.*`, `local.school_run.walking_bus` | unconfirmed. **Verify against official records before publication** |
| History since August 2014, settling in, children taking part, outdoor play, partnership with families | Our story | `local.trust.*` | unconfirmed. The four themes are the client's list. The sentences are builder drafts for CASS to approve |
| Care Inspectorate introduction | Care Inspectorate section | `local.trust.ci_intro` | unconfirmed. No report links are shown yet |
| Charges and the January 2027 effective date | Prices | `pricing.*` | amounts missing, date unconfirmed |
| Holiday club: 7.45am to 6pm, 10am to 3pm, Riverside base, themed weeks, outings, minibus "Cassie", flexible booking | Home, holiday club, directory | `cass.directory.hc.*` | unconfirmed |
| Holiday dates, closures, a sample day, booking steps | Holiday club | `cass.directory.hc.dates`, `cass.directory.hc.closures`, `cass.directory.hc.sample_day`, `cass.directory.hc.booking_note` | missing or **to be decided (C3)** |
| Every price, the price date, term time meaning | Prices, holiday club, FAQ | `cass.prices`, `cass.directory.svc.price_effective`, `cass.directory.svc.term_time_definition` | **to be decided (C5, C6)** |
| Fees paid monthly in advance by the 28th; vouchers accepted; no registration fees; late fees apply; handbook on request | Prices, FAQ | `cass.directory.svc.payment_terms` and others | unconfirmed |
| "We're hiring" | Home | `cass.directory.svc.hiring` | unconfirmed |
| Service managers | Directory, managers list | `cass.directory.services.<id>.manager` | missing |

**Left out on purpose:** the number of services, Care Inspectorate registration numbers and ratings, testimonials, stars and Google reviews (the client prefers inspection reports), PVG and SSSC statements, "secular and inclusive", the Google rating, payment scheme reference numbers. All are on the live site or in the research but are conflicting, regulatory or unverified (FACTS-NEEDED rows 9, 12 and 14).

## Titles and descriptions

Titles are the SEO research's proposals ("proposed" in the register), shortened to 60 characters or fewer where needed. Descriptions are written to say only what is confirmed on the live site.

| Page | Live title | Built title | Characters | Built description |
|---|---|---|---|---|
| `/` | Clarkston After School Service | After School Care East Renfrewshire \| Clarkston After School | 60 | Breakfast club, after school care and holiday club for primary children across East Renfrewshire. Find your school and get in touch. (132) |
| `/our-services` | After School Childcare Services \| Clarkston After School Service | After School Club in Clarkston \| Clarkston After School | 55 | Find the Clarkston After School service that covers your child's school, with addresses, opening times and contact details for each. (132) |
| `/holiday-club` | Holiday Club Childcare \| Clarkston After School Service | Holiday Club in East Renfrewshire \| Clarkston After School | 58 | Full day holiday club for primary school children in East Renfrewshire, with themed weeks, games and outings. Ask about dates and booking. (138) |
| `/prices` | After School Service Pricing \| Clarkston After School | unchanged (the research says keep it) | 53 | Fees for breakfast club, after school care and holiday club, with how to pay and which childcare vouchers we accept. (116) |
| `/contact-us` | Clarkston After School Service (same as home) | Contact Clarkston After School Service \| East Renfrewshire | 58 | Contact details, opening times and an enquiry form. Choose your service and tell us how we can help. (100) |

Risk to weigh: the live site ranks first for several local searches (a one day sample, not a baseline). Titles change what Google shows, so they should be changed together with Search Console data in hand, and not before.

## Decisions for the reviewer

1. Is "Familiar faces, happy afternoons." the headline, with "Childcare that fits around family life." as the supporting line?
2. Is "Working with us" (the route label in the form) the right name for recruitment?
3. The FAQ has six questions. Which are genuine questions parents ask? (Only genuine ones are kept. FAQ markup is not output until the answers are verified.)
4. Should the managers be introduced by first name only, with a role and a short line? (Needs consent.)
5. The preview shows a legend and tags. Should the final site use any visible "last checked" wording? (Probably not. Verified facts show no mark.)
