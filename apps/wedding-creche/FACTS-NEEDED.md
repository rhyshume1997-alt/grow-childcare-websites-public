# Facts needed: Wedding Crèche

Builder adds a row for every fact the design needs that isn't in `facts/business.yaml`. The lead adds it to the register with a source.

| Fact path wanted | Why | Page | Date asked |
|---|---|---|---|
| `wedding_creche.age_range` | FAQ "What ages do you look after?" and the enquiry age bands (currently 0 to 12) | /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.staffing_approach` | How staff numbers are worked out (ratios or method). Referenced on the "On the day" card, the plan sheet and an FAQ | /, /our-childcare | 2026-11-29 |
| `wedding_creche.insurance` | Public liability cover. Grouped under the registration placeholder for now | /, /our-childcare | 2026-11-29 |
| `wedding_creche.meals_and_dietary` | How children's meals and dietary needs are arranged with venues | / (Wedding Breakfast card), /our-childcare FAQ | 2026-11-29 |
| `wedding_creche.evening_care` | Latest finish time, sleep provision, nappy changing, late-evening pricing | / (The Evening card) | 2026-11-29 |
| `wedding_creche.little_guests_table` | Whether a little guests' table is offered and what it includes | / (seating card), /our-childcare | 2026-11-29 |
| `wedding_creche.reply_time` | Usual reply time to enquiries. Not stated anywhere yet | /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.parent_visits` | Whether parents can check in during the day | /our-childcare FAQ | 2026-11-29 |
| `wedding_creche.booking_terms` | When a date counts as booked (the copy says: once a plan is agreed and confirmed in writing), lead times, deposits | /, /our-childcare, /enquire | 2026-11-29 |
| `wedding_creche.team_photo` and consent | Approved panoramic team photo, names and roles, with consent recorded | / | 2026-11-29 |
| `wedding_creche.event_photos` and consent | Approved photos to replace the six Polaroid illustrations. No identifiable children without recorded consent | / | 2026-11-29 |
| `wedding_creche.privacy_notice` | Approved notice text or the lead's template | /privacy | 2026-11-29 |
| Routing `wedding-creche.wedding-general.inbox` | Already marked missing in `facts/routing.yaml`. Footer falls back to the Grow contact (unverified) until it's supplied | all pages | 2026-11-29 |

**2026-11-29:** the lead added every row above to `facts/business.yaml` as `missing`, plus `wedding_creche.booking_terms` (proposed). The pages now render them through `<Fact>`, which shows a placeholder and a flag. `docs/QA.md` lists where each one appears.
