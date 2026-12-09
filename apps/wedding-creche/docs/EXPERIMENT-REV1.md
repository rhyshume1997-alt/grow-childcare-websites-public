# Design Experiment Rev 1 (Wedding)

Internal design experiment for Rhys (brief of 9 Dec 2026, with the Lead's notes: private repo, branch `claude/pensive-planck-lo93y0`,
`docs/lesley-experiment-rev1/BRIEF.md` and `Local_Business_Site_Design_Playbook_v4.md`). Not for Lesley, not for launch.

- Branch `wedding/experiment-rev1`, from `wedding/options` @ `e7f83f2`. Pushed only to the public repo's explicit URL. Never merged.
- Only `apps/wedding-creche/` changes. No package or lockfile changes.
- Concept: "Little guests, big memories".

## Hard rules for this branch

| Rule | How it's met |
| --- | --- |
| "Design Experiment Rev 1" on every page | `src/components/ExperimentLabel.astro`, a slim strip at the very top of every layout (and `/admin`) |
| Enquiries simulated whatever the env says | `src/lib/experiment.ts` forces the form props off (no live form, no Turnstile, no live calendar). `api/_lib/experiment.mjs`: every function's Vercel entry ignores `process.env` (no Resend, no Turnstile, no store), so `/api/enquiry` answers "not live", `/api/availability` 503, `/api/admin` "not set up" |
| Booking system off | Same: no store is ever read, and the calendar never asks `/api/availability` |
| noindex on every host | Every page's robots meta is `noindex, nofollow` whatever `SITE_ENV` says; `robots.txt` always disallows `/`; `vercel.json` still sends `X-Robots-Tag` noindex for every host |
| Today's copy, nothing invented | All words come from the current content files. Missing facts stay hidden. No placeholders brought back |
| Only approved photos | There are **no approved wedding photographs** in the repo (`FACTS-NEEDED.md`: `wedding_creche.event_photos`, `wedding_creche.team_photo`). So: no photos, and no empty photo frames. The opening is built from the stationery itself. Outstanding |
| Emil and Impeccable | Press scale(0.97), 160ms, no `transition: all`; hover only on hover-capable pointers; reduced motion respected; equal heights in a row; 80px section rhythm on desktop, 48px on phones |

Tests that prove the safeguards: `test/experiment.test.mjs`.

## Creative decisions

(Filled in as the build goes. Each is a decision, made without asking, per the brief.)

## Preserved

## Changed

## Outstanding

- Approved wedding photographs (and consent) for the larger photography the brief asks for. None exist yet.
- "Website Creative Director Master", "Website Master Standards" and "Website Consistency Auditor" were not available (Lead's note 2).

## Progress log
- Safeguards done and tested (`test/experiment.test.mjs`, 2/2): label on every page, forced simulation, booking off, noindex,
  robots.txt closed. `test/enquiry-live-build.test.mjs` removed (its live builds can't happen here); the handler unit tests
  (`enquiry-live`, `bookings`, `turnstile`) still test the handlers' own logic, which only an explicit test env can reach.
- Baseline screenshots of the current version: taken (360 to 1920), outside the repo.
