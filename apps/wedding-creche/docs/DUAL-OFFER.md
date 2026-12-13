# Dual offer: wedding nannies and the on-site crèche

Rhys, 13 Dec 2026: "this is what we want going forward". Built on branch `wedding/dual-offer-structure`, from
`wedding/experiment-rev1` (f8212a6), so it keeps the stationery design. Internal prototype: still noindex everywhere, still a
simulated enquiry form, still labelled on every page ("Design Experiment Rev 2"). For Lesley to review; nothing here is confirmed.

## What changed

| Where | What |
| --- | --- |
| Home | The headline is the facts register's proposed core message, "Every little guest deserves a place." Rhys's line sits just above it, word for word. A short proposed lead follows, then his welcome. The second button is now "Choose your care". |
| Home | Two new sections after the opening: **Choose your care** (a wedding nanny for 1 to 3 children, or the on-site crèche for 4 or more, with a link to evening babysitting) and **Five promises, on every booking**. |
| New pages | `/mix/wedding-nannies`, `/mix/wedding-creche`, `/mix/evening-babysitting`. Each has its own heading and words, the one package that fits, the promises it leads with, "Good to know" facts from Lesley's own copy, and an enquiry button that pre-selects the service. The evening page has a "Share with your wedding guests" block. Short addresses (`/wedding-nannies` and so on) redirect to them. |
| Our childcare | **Three ways we can help** (the three tiers, side by side, the same height) at the top, and **Choosing the right care** (six questions, with FAQPage data) before the questions. Today's menu (starter package and options) is unchanged below. |
| Enquiry form | A new "Which kind of care?" choice. `?service=wedding-nanny` (or `wedding-creche`, `evening-babysitting`, `wedding-both`) ticks it after the page loads; without JavaScript it starts unticked and the form still works. `service_selected` and `enquiry_submitted` carry the service key. No new field asks about a child. |
| Footer | Links to the three service pages. |
| `src/site.mjs` | The three pages are in `INDEXABLE_PAGES` (sitemap), ready for launch. This branch is still noindex. |

## The rules kept

- **Everything new is marked "Proposed"** with one quiet badge (`src/components/Proposed.astro`), on the hero, both new home sections, the tiers, the promises, the "Choosing" questions and every service page. Remove a badge only when its fact is confirmed.
- **No prices in the repository.** The repo is public, so the tier figures are not written anywhere in it. The review build shows "Price to follow"; the clean build leaves the price out (the same rule as the existing menu). Approved figures can only come in privately at build time (`docs/MENU-AND-PRICES.md`). A test checks that no built page carries a £ figure.
- **No competitors** are named or compared anywhere on the site.
- **Lesley's facts only.** The new pages reuse what her copy already says: up to 32 children, 3 months to 12 years, a registered crèche (CS2026000473), SSSC-registered practitioners with references and enhanced disclosure checks, babysitting as a separate unregistered service, children close by and available, parents always knowing where to find them. Anything else (ratios, meals, room needs, finish times) says "Just ask us" or waits in `FACTS-NEEDED.md`.
- Today's menu, the seating plan, the order of service, the calendar and the form's existing questions are unchanged.

## Waiting for Lesley

Twelve rows added to `FACTS-NEEDED.md` (13 Dec): the nanny offer, the tiers and whether to publish prices, each of the five
promises, keepsake bags, guests booking directly, venue room needs, overnight care, and the logo direction. The two logo concepts
in the spec weren't in the repository, so no logo work is done yet.

## Not built (on purpose)

- Town or venue pages: wait until the service area and venue partners are confirmed.
- A separate "Order of the Day" timeline: the seating board already shows the moments of the day.
- Anything paid (ads, listings) or live (email, bookings): this is a prototype.

## Tests

`tests/dual-offer.spec.mjs` (new): the two paths and the evening link, five promises, every new piece marked Proposed, each service
page's heading and pre-selected enquiry, a made-up `?service=` ticks nothing, the three tiers line up at the same height, the
FAQPage data, and no £ figure on any page. Existing tests changed only where this direction changes the page on purpose (the
headline, two more "On this page" links, the new form field, the section order).
