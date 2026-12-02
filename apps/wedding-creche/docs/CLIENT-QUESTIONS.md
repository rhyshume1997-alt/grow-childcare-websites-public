# Wedding Crèche Scotland: outstanding client questions

For Lesley's review (30 November 2026). Each answer unlocks something shown on the prototype as flagged, missing or "to be confirmed". Fact requests are also tracked in `FACTS-NEEDED.md`. All wording on the site is proposed until Lesley approves it.

## Services and registration
1. **Care Inspectorate registration CS2026000473.** We'll check it against the official register before publication. What exactly does it cover (the crèche at venues, ages, numbers)?
2. **Capacity and ages.** Do "up to 32 children" and "3 months to 12 years" apply at every venue, or do they depend on the room?
3. **Babysitting.** It's shown as a separate service, not covered by the crèche registration.
   - How is it regulated, if at all?
   - What ages does it cover?
   - Is it offered at the venue, at hotels nearby, or both?
4. **Staffing.** The site says numbers depend on the children's ages and needs. Is there anything you'd like added, without ratio tables?
5. **Staff checks, training and insurance.** What can be stated, with what evidence? Nothing is claimed until it's verified.
6. **Experience.** What would you like to say about your background and experience?

## The menu, options and prices
7. **The starter.** Is "The Little Guest Experience" the right name for the core service, and is the description right?
8. **Options.**
   - Are the six additions right (extra practitioners, extended hours, teepee hire, party bags, toys and play equipment, something for your event)?
   - Is anything missing?
   - What activities do you offer?
9. **Collections.** We suggest three, named for the day rather than Bronze, Silver and Gold: The Ceremony, The Celebration and The Last Dance. Keep, rename or replace them?
10. **Prices.**
    - Should any prices appear on the site, and if so, which ones and in what form (for example "from")?
    - The fields are ready, but no figures are published or stored in the code.
11. **Complimentary childcare plan.** Is a personalised plan offered free of charge, and on what terms?

## Availability
12. **Your calendar.** Which calendar do you use (Google, Outlook or other)?
    - Would a separate "crèche bookings" calendar suit you? It's the safest way to share busy dates without any private details.
    - The calendar currently shows demonstration data only.
13. **Pencilled-in dates.** Should they show as "availability unconfirmed", or stay "available for enquiry"?
14. **How far ahead** should availability be published?
15. **Babysitting availability.** Does it need its own calendar?

## Enquiries and bookings
16. **Recipients.** Which email addresses should receive:
    - wedding and event booking enquiries (the director);
    - general enquiries (the general office)?

    Enquiries stay simulated until the email service is verified.
17. **Routing rule.** We send anything about a particular wedding or event to the director (couples, guests, family, planners, and venues with a date), and general questions to the office. Is that right?
18. **Guests.** When a guest asks about childcare for their own children, whose agreement do you need (the couple, the organiser, the venue), and do you take guest bookings directly?
19. **Planners and venues.** Do you work with planners and venues on an ongoing basis, and on what terms?
20. **Booking terms.** When is a date booked? We suggest: "Nothing is booked until a plan has been agreed and we've confirmed it in writing."
21. **Invoicing.** The site says there's no online payment and an invoice follows once the plan is agreed. Is that right?

## On the day
22. Meals and dietary needs: how they're arranged with venues.
23. Evening care: the latest finish, sleep, nappy changing.
24. A table of their own for the little guests: is it offered, and what does it include?
25. Can parents pop in during the day?
26. Service area: where do you work?

## You, the team and the family
27. **Your welcome.** A short welcome in your own words for the guestbook page, and a photograph if you'd like one.
28. **One team photograph,** if you'd like one, of staff who agree, with consent recorded. As on CASS, the site introduces everyone as one team: no individual staff names, biographies or photographs. No photographs of children are used.
29. **Grow family.** How are Grow Childcare, Clarkston After School Service and Wedding Crèche Scotland related (one company, branches or separate companies)? The site marks the relationship as proposed.
30. **Company details** for the footer and privacy notice, and the approved privacy notice itself.
31. **The wedding website's domain.**

## Wording
32. **The supporting line.** "Whether you're planning a wedding or joining the celebrations, we'll help make sure the little guests are part of the day too." Keep it?
33. **The enquiry heading:** "Tell us about the celebration."
34. **The Polaroid shots.** The captions describe photographs we'd like to take. Which would you like, and are there any you can supply? No identifiable children without consent.

## Still waiting for an answer (2 December 2026)
Each one is a marked placeholder on the site ("Missing, to be supplied"), kept in `src/lib/pendingFacts.ts`. Nothing has been guessed. To fill one in:
- replace `null` with the approved answer;
- set the status to `unverified` until it's signed off;
- record where the answer came from.

32. **Prices on the site:** public prices, starting prices ("from"), or only on enquiry? (`wedding_creche.price_display`, shown under "Are your prices on the website?") The figures themselves stay out of this repository either way (see `docs/MENU-AND-PRICES.md`).
33. **Weddings per date:** can you cover one wedding on a date, or several? (`wedding_creche.weddings_per_date`) The calendar shows demonstration data until this and question 12 are answered.
34. **Pet care:** do you offer it? (`wedding_creche.pet_care`) It was taken off the menu on 1 December because nothing supported it, so it isn't shown anywhere until you say so.
35. **The 7pm rate:** how the evening rate from 7pm works, and whether it can be published. (`wedding_creche.evening_rate`)
36. **Deposit and cancellation terms:** is there a deposit, when is it due, and what happens if a booking is cancelled? (`wedding_creche.deposit_terms` and `wedding_creche.cancellation_terms`) There's still no online payment.
