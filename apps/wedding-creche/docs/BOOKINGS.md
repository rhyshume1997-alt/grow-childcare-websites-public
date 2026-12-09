# The booking system (calendar part 2)

Lesley's own diary for wedding dates. A couple (or a planner, a guest, a venue) sends an enquiry with a date; that date is held for them as
**Limited** while Lesley looks at it. She signs in at `/admin`, sees each request in full, and taps **Accept** (the date becomes **Booked**)
or **Reject** (the hold comes off; with no other holds left the date is **Available** again). She can also tap any day in her diary to mark
it booked, or available again, by hand.

It is **off** until it's switched on. With nothing set up, the site behaves exactly as it did before: the calendar shows the sample dates
from `src/data/availability.json`, the form stays a simulation (or sends email only, if that was switched on), and `/admin` says
"Not set up yet".

Cost: **£0**. It uses Upstash Redis on its free plan, added through the Vercel Marketplace on the existing project. No new Vercel project,
no paid feature, no package added.

## Rhys setup (5 steps)

1. **Add the store.** In Vercel, open the wedding project, go to **Storage** (or **Integrations → Marketplace**), choose
   **Upstash → Redis**, and pick the **Free** plan. Connect it to the wedding project for **Preview** (and Production only when you're ready).
   Leave the "prefix" box empty. If it asks for a card or a paid plan at any point, stop: that's not the right option.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`) for you; either pair works.
2. **Make a free Turnstile widget.** In Cloudflare, go to **Turnstile → Add widget**, mode **Managed**, and add the preview address as its
   hostname. Cloudflare gives you a **site key** and a **secret key**.
3. **Add five settings** in Vercel (**Settings → Environment Variables**, for the same environments as step 1). Type the values straight into
   Vercel: never into a message, a document or the repository.
   - `ADMIN_PASSWORD`: the one password Lesley will use. Long and memorable; a short phrase of four or five words is ideal.
   - `ADMIN_SESSION_SECRET`: a random string of at least 32 characters. Nobody needs to remember it. (A password manager's "generate"
     button is fine.)
   - `WCS_TURNSTILE_SITE_KEY`: the site key from step 2.
   - `WCS_TURNSTILE_SECRET_KEY`: the secret key from step 2.
   - `WCS_BOOKINGS_LIVE`: `1`. This is the on switch. Delete it (or set it to `0`) to switch everything off again.
4. **Redeploy** the preview (the switch and the site key are read when the site is built, so a new deployment is needed).
5. **Check it.** Open `/admin` on the preview and sign in. Send a test enquiry with a date from the home page: that date shows as Limited
   on the calendar and appears in `/admin`. Accept it (the date shows Booked), then mark the day available again in the diary.

If any one of those settings is missing, the booking system stays off and nothing is lost: see "When something isn't there" below.

## Settings

| Setting | What it does |
| --- | --- |
| `WCS_BOOKINGS_LIVE=1` | The switch. Read at build (the form posts live and the calendar asks for live dates) and by both functions |
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` | The Upstash store, added by the Marketplace. `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` also work |
| `ADMIN_PASSWORD` | Lesley's password. Never committed, logged or sent back; compared in constant time |
| `ADMIN_SESSION_SECRET` | Signs the sign-in cookie and the CSRF token. At least 32 characters, or `/admin` stays "Not set up yet" |
| `WCS_TURNSTILE_SITE_KEY` | Turnstile site key (public: it is in the page). Read at build |
| `WCS_TURNSTILE_SECRET_KEY` | Turnstile secret. Read by `api/enquiry.mjs` |

The older `WEDDING_TURNSTILE_SITE_KEY` / `WEDDING_TURNSTILE_SECRET_KEY` names (docs/ENQUIRY-DELIVERY.md) still work; the `WCS_` names win
when both are set. Email delivery (`WEDDING_ENQUIRY_LIVE=1` and its settings) is separate and stays off unless it's switched on too: with both
on, the enquiry is kept for Lesley **and** emailed to her.

**Turnstile is required** once the switch is on. If `WCS_BOOKINGS_LIVE=1` and either Turnstile key is missing, the enquiry handler refuses
every enquiry rather than send anything unchecked. The form then says: "Enquiries can’t be sent from the website just yet. They’re very
welcome by email or phone: the details are at the bottom of the page." (The handler's own reply adds that the spam check isn't set up.)

## What happens to an enquiry

1. The form posts to `/api/enquiry`. The handler checks, in order: the switch and Turnstile keys, the page it came from (Origin), the
   fields, the honeypot, a per-address limit, then **Turnstile with Cloudflare**. Nothing is stored before every check has passed.
2. If the date is already **Booked**, the enquiry is refused with "Sorry, that date is already booked. Please choose another date." This
   is checked on the server, so a page left open since before Lesley booked the date can't get round it.
3. Otherwise the enquiry is stored privately, and if it has a date after today, that date is held (**Limited**). An enquiry without a date
   is kept for Lesley under "Enquiries without a date".
4. Lesley accepts or rejects it in `/admin`. Accepting is idempotent: tapping twice (or on two phones) changes nothing the second time.

## Data

All keys start `wcs:` in the one Upstash database.

| Key | Holds |
| --- | --- |
| `wcs:enq:<id>` | One enquiry: status (`provisional`, `nodate`, `accepted`, `rejected`, `closed`), date, time received, and the form's details. Expires after 400 days |
| `wcs:enqs` | The ids of every kept enquiry |
| `wcs:holds:<date>` | The ids of the provisional requests holding that date |
| `wcs:held` | The dates that have at least one hold |
| `wcs:booked` | The dates Lesley has booked (by accepting, or by hand) |
| `wcs:rl:<hash>` | Sign-in tries for one address in the last 15 minutes. The address is hashed with the session secret; no IP address is stored |

## Security

- **The public endpoint** (`GET /api/availability`) returns only `{ "dates": { "yyyy-mm-dd": "limited" | "booked" } }` from today on:
  no names, emails, venues, messages or ids. Cached by Vercel for up to a minute.
- **One password**, from `ADMIN_PASSWORD`, compared in constant time. No user accounts.
- **Sign-in limit:** 5 tries per address per 15 minutes, then "Too many tries"; the right password is refused too until the time is up.
- **Session:** a cookie (`wcs_admin`) that is HttpOnly, Secure, SameSite=Strict, sent only to `/api/admin`, signed with
  `ADMIN_SESSION_SECRET`, and good for 12 hours.
- **CSRF:** every change (accept, reject, mark, sign out) needs the CSRF token from the sign-in, sent as a header, and this site's Origin.
- **Not for search engines or caches:** `/admin` and `/api/admin` send `Cache-Control: no-store` and `X-Robots-Tag: noindex`; the page has
  a robots `noindex` tag and `no-referrer`, isn't linked from anywhere, and isn't in the sitemap.
- **Input:** dates must be real `yyyy-mm-dd` dates, not in the past; states and decisions come from fixed lists; ids must be UUIDs.
- Vercel Authentication stays on for previews, so `/admin` on a preview is behind Vercel's login as well as Lesley's password.

## When something isn't there

| Situation | Calendar | Form | `/admin` |
| --- | --- | --- | --- |
| Switch off (today) | Sample dates, "Unconfirmed" key | Simulation, or email only if that's on | "Not set up yet" |
| Switch on, store unreachable | Falls back to the sample dates | Email on: still sent. Email off: "We couldn't send that just now. Enquiries are very welcome…" | "This page couldn't reach the bookings just now" |
| Switch on, a Turnstile key missing | Live | Refused: "Enquiries can’t be sent from the website just yet. They’re very welcome by email or phone…" | Works |
| Switch on, admin password or secret missing | Live | Live | "Not set up yet" |

On the live calendar the key says **Available, Limited, Booked** (Rhys's word for a held date). The sample calendar keeps **Unconfirmed**.

## What Lesley sees

- **Date requests**: one card per held date, soonest first: the date, the name, every detail from the form (email and phone are tappable),
  and two big buttons, **Accept** and **Reject**. If the date has been booked since, the card says so and only Reject is offered.
- **Enquiries without a date**: with a **Mark as dealt with** button.
- **Your diary**: a month calendar. Tap a day to mark it booked; tap a booked day to make it available again. Limited days carry a dot.

## Still to decide

- The privacy notice should name Upstash (where enquiries are kept, for up to 400 days) and Cloudflare (Turnstile) before this goes live.
  That wording is for Lesley to approve; it is not written yet.
- The form note ("We keep your enquiry privately for Lesley… Nothing is booked until she confirms it.") is draft wording.

## Tests

| Command | Covers |
| --- | --- |
| `node --test apps/wedding-creche/test/bookings.test.mjs` | The rules against an in-memory store: enquiry → Limited, accept → Booked (twice is harmless), reject → Available (or still Limited with another hold), block and unblock by hand, a booked date refusing a hold, date validation; the public endpoint leaking nothing; Turnstile required and checked before any hold; the store unreachable; sign-in limit, wrong password, tampered/expired sessions, CSRF and Origin. Dummy secrets only |
| `pnpm exec playwright test -c apps/wedding-creche/tests/playwright.config.mjs admin` | `/admin` against a mocked `/api/admin`: not set up, sign-in errors and the limit, accept/reject/dealt with, tap to block and unblock, past days locked, session expiry, noindex, and the phone layout at 320 and 390 px (no sideways scroll, big buttons, diary days ≥ 44 px tall) |
| `node --test apps/wedding-creche/test/enquiry-live-build.test.mjs` | Includes a live build with `WCS_BOOKINGS_LIVE=1`: the calendar shows Limited and Booked days from a stand-in `/api/availability` (booked days can't be chosen), keeps the sample dates when it answers 503, no private setting name in any built file, and `/admin` built noindex and left out of the sitemap |
