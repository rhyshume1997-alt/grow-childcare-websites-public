# Availability: how dates are managed and published

Prototype status: **fictional sample data only**. Nothing is connected to a real calendar, and no service has been installed or signed up for.

## What the public sees
The enquiry form's calendar shows each date in one of three states:

| State | Meaning on the site |
|---|---|
| Available for enquiry | Nothing is known to clash. An enquiry is welcome; it doesn't reserve the date |
| Availability unconfirmed | Something may already be pencilled in, or it's beyond the dates Lesley has published. An enquiry is still welcome |
| Unavailable | The crèche is already committed that day. The date can't be chosen on the calendar, but anyone typing it in is told they can still enquire |

Choosing a date only fills the form's date field. The form, the success card and the downloadable card all say that nothing is reserved or booked.

## The data (`src/data/availability.json`)
```json
{ "sample": true, "updated": "2026-11-30", "horizon": "2027-12-31", "default": "available",
  "dates": { "2027-06-19": "unavailable", "2027-06-26": "unconfirmed" } }
```
- **Only a date and a state.** Never a couple's name, venue, times, numbers of children or any other event detail. The file is published with the site, so it must stay this bare.
- **`default`:** the state of any date not listed, up to `horizon`.
- **`horizon`:** dates after it show as "availability unconfirmed".
- **`sample: true`:** shows the "Demonstration dates only: not real availability or bookings" notice. Set it to `false` only when the file holds real, approved availability.

## How to update the calendar (a guide for Lesley)
The calendar reads one small file, `apps/wedding-creche/src/data/availability.json`. Nothing else needs to change, and it costs nothing.

1. Keep your diary as you do now. Private details (names, venues, times) stay there and never go in this file.
2. When a date is committed, or pencilled in, add one line to the `dates` list: the date as year-month-day, then its state.
   ```json
   "dates": {
     "2027-06-19": "unavailable",
     "2027-06-26": "unconfirmed"
   }
   ```
   - `"unavailable"`: the crèche is already committed that day. Visitors can't pick it on the calendar.
   - `"unconfirmed"`: something may be pencilled in. Visitors can still pick it and enquire.
   - Any date not listed shows as available for enquiry, up to the `horizon` date.
   - To free a date again, delete its line.
3. The easiest way to edit is GitHub's web editor: open the file, click the pencil, make the change and press "Commit changes". If you'd rather not, send the date and state to whoever maintains the site and they'll add it.
4. The site rebuilds and the new dates show on all three versions of the site in a minute or two.
5. When the file holds real dates, change `"sample": true` to `"sample": false`. That removes the "Demonstration dates only" notice.

The site's tests check the file every time: a date written the wrong way, or a state that isn't one of the three, stops the update before it goes live.

Choosing a date on the calendar only fills in the enquiry form. Nothing is reserved, booked or paid for.

## Could Lesley's existing calendar be the source? (investigated, not connected)
Yes, in principle, without exposing private details. The site would only ever take *whether* a day is busy, never *what* is happening.

- **Option A: free/busy export at build time.** Google Calendar and Microsoft Outlook can both publish a calendar's free/busy information, or a private iCal address.
  - A small build step would read it, keep only the dates, map them to "unavailable" (or "unconfirmed" for tentative entries), and write `availability.json`.
  - The private iCal address would be a secret held in the hosting environment's settings, never in this repository.
- **Option B: a separate "Crèche bookings" calendar.** Lesley keeps one calendar just for crèche commitments, and only that calendar is shared as free/busy. This is the safest version of Option A, because personal and family events can never leak.
- **Option C: the calendar provider's API.** Possible, but it needs an app registration, credentials and more maintenance than A or B. Not recommended for a site this size.

Each option needs, before any work starts:
- Lesley's approval of which calendar is used;
- the owner's approval to connect it;
- a check that the provider's free tier covers it.

No live calendar has been connected, and nothing has been installed.

## Questions for Lesley
- Which calendar does she use (Google, Outlook or something else), and would a separate crèche calendar suit her?
- Should "pencilled in" dates show as "availability unconfirmed", or stay "available for enquiry"?
- How far ahead should availability be published (`horizon`)?
- Does babysitting availability need its own calendar? It's a separate service.

## "Book your date": the booking-app look (the Lead, 9 December)
The home page calendar now reads like a salon or barber booking app. It uses this same data, which is unchanged: `src/data/availability.json` and `src/lib/availability.ts`.

| State in the data | Looks like | Can be chosen | A screen reader hears |
|---|---|---|---|
| available | a bordered day, bold number | yes | "…, Available" |
| unconfirmed | a bordered day with a small dot under the number | yes | "…, Unconfirmed" |
| unavailable | a grey day, the number struck through | no (`aria-disabled`) | "…, Booked" |
| past days and today | faded, no border | no (`aria-disabled`) | "…, in the past" / "…, today, can't be chosen" |
| the chosen day | filled in the dark accent | — | "…, your chosen date" |

A small key sits under the calendar with the words Available, Unconfirmed and Booked. The data's "unconfirmed" means we don't know yet, so the key keeps the site's word "Unconfirmed" rather than "Limited". While the data is the sample, the calendar says "Demonstration dates only: not real availability or bookings."

Phones: nothing is wider than the screen from 320px to 430px, with the calendar open and a date chosen. Each day is at least 40px wide at 320px and 44px from 360px up. The form's fieldsets and date field can't stretch the page either; iPhone Safari's date field has a fixed width of its own otherwise. `tests/booking.spec.mjs` checks every width.
