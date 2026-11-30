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

## Updating it (simplest option, no services)
1. Lesley keeps her diary as she does now. Private details stay there.
2. When a date is committed, or pencilled in, the date and its state go into `availability.json`. That can be a small edit in GitHub's web editor, or a line sent to whoever maintains the site.
3. The site rebuilds and redeploys. Nothing else changes.

This costs nothing, needs no new account, and keeps every private detail out of the website.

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
