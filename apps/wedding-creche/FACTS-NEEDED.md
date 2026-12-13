# Facts needed: Wedding Crèche

Builder adds a row for every fact the design needs that isn't in `facts/business.yaml`. The lead adds it to the register with a source.

| Fact path wanted | Why | Page | Date asked |
|---|---|---|---|
| `wedding_creche.age_range` | FAQ "What ages do you look after?" and the enquiry age bands (currently 0 to 12) | /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.staffing_approach` | How staff numbers are worked out (ratios or method). Referenced on the "On the day" card, the plan sheet and an FAQ | /, /our-childcare | 2026-11-29 |
| `wedding_creche.insurance` | Lesley (30 Nov): neutral wording only, with no named insurer: "Specialist insurance is arranged for each booking." Shown unverified until she confirms it's in place | all versions: home, /our-childcare | 2026-11-29, updated 2026-11-30 |
| `wedding_creche.meals_and_dietary` | How children's meals and dietary needs are arranged with venues | / (Wedding Breakfast card), /our-childcare FAQ | 2026-11-29 |
| `wedding_creche.evening_care` | Latest finish time, sleep provision, nappy changing, late-evening pricing | / (The Evening card) | 2026-11-29 |
| `wedding_creche.little_guests_table` | Whether a little guests' table is offered and what it includes | / (seating card), /our-childcare | 2026-11-29 |
| `wedding_creche.reply_time` | Usual reply time to enquiries. Not stated anywhere yet | /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.parent_visits` | Whether parents can check in during the day | /our-childcare FAQ | 2026-11-29 |
| `wedding_creche.booking_terms` | When a date counts as booked (the copy says: once a plan is agreed and confirmed in writing) and lead times | /, /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.team_photo` and consent | One approved team photograph, of staff who agree, with consent recorded. No names, roles or biographies (single-team approach, as CASS, 2 Dec). The register note still says "names and roles": the lead to update it | / | 2026-11-29 |
| `wedding_creche.event_photos` and consent | Approved photos to replace the six Polaroid illustrations. No identifiable children without recorded consent | / | 2026-11-29 |
| `wedding_creche.privacy_notice` | Approved notice text or the lead's template | /privacy | 2026-11-29 |
| Routing `wedding-creche.wedding-general.inbox` | Already marked missing in `facts/routing.yaml`. Footer falls back to the Grow contact (unverified) until it's supplied | all pages | 2026-11-29 |

**2026-11-29:** the lead added every row above to `facts/business.yaml` as `missing`, plus `wedding_creche.booking_terms` (proposed). The pages now render them through `<Fact>`, which shows a placeholder and a flag. `docs/QA.md` lists where each one appears.
| `wedding_creche.supporting_lines` (update) | Creative revision 3 broadens the audience beyond couples. Proposed: `[0]` "Whether you're planning a wedding or joining the celebrations, we'll help make sure the little guests are part of the day too." and `[1]` "Tell us about the celebration." They're shown as page copy marked `data-verify` until Lesley approves and the register is updated | /, /enquire | 2026-11-29 |
| `wedding_creche.booking_terms` (wording) | The current proposed text says "Your date is only booked…", which reads as written to the couple. Proposed, for every audience: "Nothing is booked until a plan has been agreed and we've confirmed it in writing." Lesley to approve or replace | /, /our-childcare, thank-you message | 2026-11-29 |
| `wedding_creche.guest_enquiries` | How enquiries from wedding guests are handled: whose agreement is needed (couple, organiser or venue), and whether guests can arrange childcare directly at all. The site says we'll check with the couple or the venue first, and that no place is promised until confirmed | /, /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.planners_and_venues` | Whether Lesley works with planners and venues on an ongoing basis, and on what terms. The site only invites them to get in touch | /, /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.welcome_from_lesley` | A short personal welcome in Lesley's own words, approved from the discovery notes, for the guestbook page in the team section. Shown as a flagged placeholder until supplied; no wording has been written for her | / | 2026-11-30 |
| `wedding_creche.activities` | The activities and childcare options Lesley offers on the day, for the Little Guest Experience menu ("Through the day"). Shown as "to be confirmed" until approved | /our-childcare | 2026-11-30 |
| `wedding_creche.creche_capacity` | Client says the crèche can accommodate up to 32 children. Shown as unverified (`src/lib/pendingFacts.ts`) until checked against the Care Inspectorate register | /our-childcare | 2026-11-30 |
| `wedding_creche.creche_age_range` | Client says 3 months to 12 years. Also answers the earlier `age_range` request. Shown as unverified until checked | /our-childcare | 2026-11-30 |
| `wedding_creche.care_inspectorate_number` | Client-supplied registration number CS2026000473. Must be verified against the official Care Inspectorate register, and what it covers confirmed, before publication. Babysitting is not covered by it | /our-childcare | 2026-11-30 |
| `wedding_creche.babysitting_regulation` | Lesley (30 Nov): babysitting is not a registered service. Shown as "not a registered service", unverified until she approves the wording | all versions: home, /our-childcare | 2026-11-30 |
| `wedding_creche.menu_prices` | The client has given indicative charges, but no public pricing is approved. Every item shows the placeholder "Price to follow". Approved figures can only come in privately at build time (`WCS_PRICES_PUBLISHED`, `WCS_PRICE_LIST`; see `docs/MENU-AND-PRICES.md`). No figures are committed: the repo is public | /our-childcare | 2026-11-30 |
| `wedding_creche.invoicing` | Client invoices after the plan is agreed; no online payment. The FAQ says so, marked `data-verify` | /our-childcare | 2026-11-30 |
| `wedding_creche.babysitting_team` | Lesley (30 Nov): babysitting is staffed by the same team as the crèche. Shown unverified | all versions: /our-childcare | 2026-11-30 |
| `wedding_creche.staffing_standards` | Lesley (30 Nov): staffing follows the National Health and Social Care Standards. No ratio detail is shown. Unverified | all versions: /our-childcare | 2026-11-30 |
| `wedding_creche.invoicing_system` | Lesley (30 Nov): invoices are sent through Xero. There's no integration and no online payment | all versions: home, /our-childcare | 2026-11-30 |
| `wedding_creche.nanny_offer_confirmed` | Dual offer: confirm one-to-one and small-group wedding nanny bookings (1 to 3 children) alongside the on-site crèche. Shown as Proposed | /, /wedding-nannies | 2026-12-13 |
| `wedding_creche.proposed_tier_prices` | Approve the three all-inclusive tiers and their guide prices, and whether to publish them. No figures are committed (public repo): each tier shows "Price to follow" until approved figures come in privately (`WCS_PRICES_PUBLISHED`, `WCS_PRICE_LIST`) | /our-childcare, /wedding-nannies, /wedding-creche, /evening-babysitting | 2026-12-13 |
| `wedding_creche.pre_wedding_intro` | Confirm the "Familiar face" promise: a short video call or hello video from the nanny before the day | /, service pages | 2026-12-13 |
| `wedding_creche.rsvp_flex_policy` | Confirm "RSVP flex": book small, scale up with no rebooking fee (and any cut-off date) | /, service pages, /our-childcare FAQ | 2026-12-13 |
| `wedding_creche.dress_code` | Confirm smart neutral clothes and the photo-safe wooden and linen setup | /, /wedding-creche | 2026-12-13 |
| `wedding_creche.venue_liaison` | Confirm "Venue sorted": direct contact with the venue coordinator ahead of the day (and how far ahead) | /, /wedding-creche | 2026-12-13 |
| `wedding_creche.evening_updates` | Confirm optional text updates during the meal and the evening | /, /evening-babysitting | 2026-12-13 |
| `wedding_creche.keepsake_bags_included` | Confirm whether keepsake activity bags are included in the crèche package (today they're a priced extra, "Party bags") | /wedding-creche, /our-childcare | 2026-12-13 |
| `wedding_creche.guest_direct_booking` | Confirm whether couples can share /evening-babysitting with guests, and how a guest's enquiry is agreed with the couple | /evening-babysitting | 2026-12-13 |
| `wedding_creche.venue_space_needs` | The minimum room, tables and access the crèche needs at a venue | /wedding-creche | 2026-12-13 |
| `wedding_creche.overnight_available` | Whether overnight or 24-hour nanny care is offered | /wedding-nannies, /evening-babysitting | 2026-12-13 |
| `wedding_creche.logo_direction` | Pick a logo direction (rings and heart, or thistle seal). The concept images weren't in the repo, so nothing is built yet | header, favicon | 2026-12-13 |
