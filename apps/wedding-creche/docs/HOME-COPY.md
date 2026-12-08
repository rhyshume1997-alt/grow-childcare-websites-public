# The home page copy (Rhys, 2 December 2026)

The Plain, Designed and Mix home pages show Rhys's copy **word for word**, in the existing design. Only the words changed:
- His headings are the section headings, and his button label is the button label.
- The layout, sections, buttons and enquiry form are as they were.
- The words live in one file, `src/copy/home.md`. Nothing rewrites, tidies or reorders them. To change a word, edit that file.

## Where each part of his copy goes
| His section | Designed | Plain and Mix |
|---|---|---|
| "Childcare for your little guests on your big day", and the welcome under it | The opening (hero): the heading and the paragraphs under it. The place card and the invitation envelope stay beside it | The opening: the heading and the paragraphs. The buttons, contact line and At a glance stay |
| Every wedding is a bit different | The first section, in place of the old heading and paragraphs. The "On the day" card and the link stay | The same |
| So, what do we get up to? | A section in the same style, after it (the old page had no section for this) | The same |
| A little something for your younger guests | The keepsakes section: its heading and line. The keepsake prints stay | A section in the same style (there's no keepsakes section on Plain or Mix) |
| Our childcare packages and prices | A section in the same style, after the keepsakes | A section in the same style |
| Let's have a chat about your plans | A section in the same style, after the prices | A section in the same style |
| Meet the people looking after your little guests | The team section: the heading and paragraphs. The "Experience" note and the guestbook stay. The two old team notes his text now covers (staff checks, every event) are replaced by his lines | The same, with the photo frame and Lesley's welcome kept |
| We'd love to be part of your special day! | A closing section in the same style, at the end. "Tell us about your day" opens the invitation | The "Ready to ask?" section: his heading, words and button label, which goes to the form on the page |
| Booking your date | A section after it, with the note to Lesley | The same |

The enquiry form stays on the page: the invitation envelope on Designed, and the form at the end of Plain and Mix.

## Sections his copy has no text for (unchanged)
- **Designed:**
  - the place card ("Reserved for little guests") and the "See how the day works" link in the opening;
  - the "On the day" card;
  - "Whoever you are at the wedding";
  - "Find their place", the seating board and its detail cards;
  - the keepsake prints;
  - the "Experience" note;
  - the guestbook ("A welcome from Lesley");
  - "Part of the Grow family";
  - "From first hello to the last dance", the three steps;
  - "Questions people ask";
  - the Order of the Day.
- **Plain and Mix:**
  - the opening buttons ("Make an enquiry", "Our childcare and costs");
  - the contact line;
  - "At a glance";
  - the "On the day" card;
  - the Mix place card;
  - "Who we help";
  - "How it works";
  - "Which parts of the day?";
  - the "Experience" note;
  - the photo frame and Lesley's welcome;
  - "Questions";
  - "Part of the Grow family".
- **Removed with the old wording:** the line under the old heading ("Every little guest deserves a place."), which Rhys's opening replaces.

## What isn't written in the file (this repository is public)
The five prices and Lesley's email address are never written in this repository. In the file they're named slots:

| Slot | Where it appears |
|---|---|
| `{{price:starter}}` | "Starter package \| …" |
| `{{price:teepee}}` | "Teepee hire \| …" |
| `{{price:practitioners-day}}` | the day rate line under "Additional childcare practitioners" |
| `{{price:practitioners-evening}}` | the evening rate line |
| `{{price:party-bags}}` | "Party bags \| …" |
| `{{email}}` | the email line, as text and as the mailto link |

Until a slot is filled, it shows a visible marker ("Price to follow", "Email address to follow").

To fill them, set these private build settings in Vercel. Enter the values exactly as Rhys wrote them, then redeploy:
- `WCS_PRICES_PUBLISHED` = `true`
- `WCS_PRICE_LIST` = one line of JSON with the five keys above. Each value is the exact text from Rhys's copy: the amount, plus "per teepee" or "per hour up until 7pm." where he wrote it. The service menu uses the same setting, so its "Price to follow" lines show the same figures.
- `WCS_CONTACT_EMAIL` = Lesley's address.

## Notes to Lesley
A line wholly in [square brackets] is a note to Lesley, not copy.
- It shows as a boxed "To confirm with Lesley" marker in every review view, including Clean.
- A production build refuses to run while one is in the file.
- Today there's one: "Booking your date".

## Facts in the copy
Rhys asked for his text to show clean, so the facts in it don't carry "(Unverified)" pills on the home page. These facts are:
- SSSC registration and checks;
- a first aider and senior manager at every event;
- the Care Inspectorate registration CS2026000473, for up to 32 children aged 3 months to 12 years;
- the free consultation, set-up time, mileage and accommodation.

They're still unverified in the site's records, and are flagged on the Our childcare page. Production stays blocked until they're verified and the note to Lesley is resolved.

## Checked
- **Line-for-line check:** a local build with the values filled matched every one of the 60 lines of Rhys's original exactly, on all three versions, with nothing extra in his sections.
- **Export artifacts removed:** two. One was a `&#x20;` code after "what you're after.". The other was a backslash in `mailto\:`.
- **Committed test:** `tests/home-copy.spec.mjs` checks every line of `src/copy/home.md` on the built pages, in his order. It also checks that the existing sections and buttons are all still there.

## The one design (Rhys, 8 December 2026)
The site address now opens one design: Mix's layout, with Designed's interactive seating board and moment cards. The other pages are under `/mix`.
- There's no version switcher, chooser or link to Plain or Designed anywhere a visitor can see. Page titles carry no version label.
- Plain and Designed are still built under `/plain` and `/designed`, unlinked, not indexable, and out of the sitemap. `SHOW_VERSION_LINKS` in `src/lib/versions.ts` brings the links back.
- The home page is `src/views/OneHome.astro`. Rhys's 8 Dec words are in `src/content/one.ts`. The moment cards and the tables are in `src/data/moments.ts`, shared with the old Designed table plan. The board itself is `src/components/SeatingBoard.astro`.

### What changed on the home page
- **B. The card on the right** is an invitation card, in place of "At a glance". Title, top line, then "A registered crèche" and "Babysitting service", in Rhys's words.
  - The registration number is plain text. There's no link: the Care Inspectorate register's search address couldn't be confirmed, and none was invented.
- **C. "Every wedding is a *little* bit different",** with "little" in italics. `*word*` in `home.md` sets italics.
- **D. "On the day" is now "Our order of service":**
  - a cream card with a script title and a small-caps "ORDER OF SERVICE" with a thin rule;
  - a thin line down the centre, with the four items alternating either side of it (stacked on phones), each with a fine-line icon;
  - no times.
- **E. "So, what do we get up to?"** has a Polaroid placeholder: a drawn teepee and bunting on a neutral ground, marked "Photo to follow". No photograph, no children.
- **F. "Couples aren't the only ones who get in touch"** replaces "Who we help". It has his line under it, then "Getting married" and "Going as a guest".
- **G. The seating board:**
  - a light natural-wood frame around a cream board;
  - a "Find your seat" card pegged at the top;
  - eight table cards hanging from twine on wooden pegs, in two rows, with The Little Guests hanging between them;
  - our palette throughout.

  The moments are clickable as before, and the card sits beside the board on wide screens and below it otherwise, straight and never over it.
- **H. The package names in "Our childcare packages and prices"** are bigger and bold. The price markers are unchanged.
- **I. "Let's have a chat about your plans" is now a question in the FAQ,** with his paragraphs unchanged.
- **J. (Our childcare) The menu headings are bigger,** each with a clear divider line above it, between every section.

### Wording changes (Rhys's copy rule: spelling, capitals and punctuation only)
1. **Apostrophes:** straight ones became curly, in line with the rest of the site, in "That’s", "family’s", "it’s", "children’s" and "aren’t".
2. **Capitals:** "check us here at Registration number" became "check us here at registration number" (a capital mid-sentence).
3. **The heading in `home.md`:** "Every wedding is a bit different" became "Every wedding is a *little* bit different". These are Rhys's new words; only the italics are formatting.
4. **New question (our words):** "What’s included in the price, and are there any extra costs?" introduces the moved "Let's have a chat" content, because his heading isn't a question. The answer is his, unchanged.
5. **The moment cards on the seating board, reworded in his conversational style with fewer full stops.** The facts are the same; the earlier wording is in git at 8dcec99. Each card's opening line, before then after:
   - **The ceremony:** "Some couples want the children in the room for the vows. Others would love a hush. Both are fine, and we’ll plan whichever suits the day." became "Some couples love having the children in the room for the vows and others would rather a hush, both are lovely and we’ll plan whichever suits your day."
   - **Drinks and photos:** "Photos take a while and little legs get restless. We keep the children busy…" became "Photos can take a while and little legs get restless, so we keep the children busy…"
   - **The wedding breakfast:** "…a four-year-old. The children can eat with us…" became "…a four-year-old, so the children can eat with us…"
   - **The speeches:** "…for weeks. We’ll make sure…" became "…for weeks and we’ll make sure…"
   - **The evening:** "…the first dance. After that, a cosy space…" became "…the first dance, and after that there’s a cosy space…"

   Some detail rows were joined the same way. For example, "A quieter room and a familiar face. Little ones can rest…" became "…a familiar face, so little ones can rest…".
6. **Our childcare:** the crèche and babysitting cards now use Rhys's two paragraphs from the invitation card (the same topic). The flagged fact rows under them are unchanged.

### Cut as repetition (K)
- **"Which parts of the day?"** (the tick boxes on the home page). The seating board covers the moments, and the enquiry form on the same page has the same tick boxes. A link with `?moments=` still fills them in.
- **"Part of the Grow family".** The footer already carries the Grow family links and the "proposed relationship" note.
- **"At a glance"**, including "An enquiry is free". The invitation card (B) replaces it.

### The Lead's follow-ups (8 December)
- **No payment wording.** "Xero", invoicing and how to pay are gone from every page:
  - from "An enquiry is free" (now "It doesn’t book anything.");
  - from the end of the service menu (now ends "Your plan sets out the price.");
  - the question "Can I pay online?" is deleted.

  The form's thank-you line now ends "Nothing is booked yet." in place of "Nothing is booked and there is nothing to pay." `tests/booking.spec.mjs` checks the built pages and scripts. The acknowledgement email in `api/enquiry.mjs` still says "There is nothing to pay": the handler wasn't to be touched, so that's for the Lead.
- **"Book your date below and we will be in touch"**: a section on the home page, just before the enquiry form.
  - The opening button is now "Book your date", and it goes to this section, as does "Tell us about your day".
  - A month calendar, Monday first. Past days can't be chosen, and you can't go back before this month. Arrows, Page Up/Down, Home/End and Enter work; each day is announced by its full date.
  - It's a date request only: no availability, no states, no key, nothing booked or paid. The one design's form no longer shows the availability calendar or the availability line either (Plain and Designed keep theirs).
  - Choosing a date puts it in the form's date field, brings the form into view and moves to the next question (the venue). It's sent by the existing enquiry handler, unchanged.
  - After sending, the card says "We’ll be in touch to confirm your date."
- **"Registration number CS2026000473"** once in the footer of every page, as plain text with no link.

## As is (Rhys, 8 December): one private switch for the review markers
Lesley sees the site as a visitor would. Every build is the Clean view for everyone unless the private build setting `WCS_REVIEW_MARKERS=1` is set (`src/lib/markers.ts`). With it off (the default):
- **No prototype bar or review-view switch**, and no "Private prototype. Not for publication." line in the footer. A `?view=` link changes nothing.
- **No fact flags or pills.** The facts are still in the register and in the page's `data-fact` attributes, so the production guard still applies.
- **No "to follow" text:**
  - **Prices:** where a price isn't published, the price is left out, not reworded.
    - Package headings read "Starter package", "Teepee hire" and "Party bags", without the " | " and the marker.
    - The two practitioner rate lines, which held only a price, aren't shown.
    - On Our childcare, the menu's price lines aren't shown, and neither is the "Proposed name" note.
    - Once `WCS_PRICES_PUBLISHED` and `WCS_PRICE_LIST` are set, the prices show as before.
  - **Email:** the "Email:" line isn't shown until `WCS_CONTACT_EMAIL` is set.
  - **Note to Lesley:** the note isn't shown. Rhys's "Booking your date" section held only that note, so the section isn't shown; "Book your date below and we will be in touch" follows it on the page.
  - **Company details:** the footer's "Company details" line isn't shown until they're supplied.
- **Placeholder photographs** are plain neutral boxes, with nothing drawn or written in them:
  - the Polaroid by "So, what do we get up to?";
  - the team photograph, with Lesley's welcome placeholder.
- **Still noindex:** `robots.txt`, the robots meta tag and the `X-Robots-Tag` header.

With `WCS_REVIEW_MARKERS=1`, everything above comes back exactly as before: the bar, the Annotated/Clean/Notes switch, the flags, the "to follow" markers and the drawn Polaroid.

**Still showing, because they're the text of a missing fact rather than a marker:**
- "to be confirmed" and "to be supplied" in some answers and moment cards, such as "Experience: To be supplied" and "Deposit: to be confirmed";
- "To be verified against the Care Inspectorate register before publishing.";
- "a proposed relationship, still to be confirmed".

**Tests:** the suite reads which build it's given (`tests/markers.mjs`).
- `tests/as-is.spec.mjs` checks the default build.
- The marker tests run when the build has `WCS_REVIEW_MARKERS=1`.
- Run the suite on both builds.

## One set of fonts (Rhys, 8 December)
Every card on the one design uses the site's heading and body fonts. The invitation feel comes from layout only: the card, the border, the centring and the dividers. Card titles share one style (`--s-card-title` in `theme-mix.css`): the heading font, weight 600, the size of the package names. Smaller titles use the site's h3 size.

| Where | Before | Now |
|---|---|---|
| Invitation card: "We invite you to look at what we do in a glance" | italic | card title |
| Invitation card: the line under it | italic | body text |
| Invitation card: "A registered crèche" and "Babysitting service" | script | heading font, h3 size |
| Order of service: "Our order of service" | script | card title |
| Order of service: "Order of service" under the title | small capitals, letter-spaced | body text, the thin rule kept |
| Order of service: the four item titles | italic | heading font, h3 size |
| Seating board: "Find your seat", "The Little Guests" and the moment card titles | script | card title |
| Seating board: the table names | script | heading font, h3 size |
| Seating board: "Isla & Callum", "Table one" and the other small lines | italic | body text |
| Seating board: the labels in a moment card ("The little guests" and so on) | italic | body text, weight 600 |
| Place card: "Reserved for little guests" | spaced capitals | body text |
| Place card: "The Little Guest Experience" | script | card title |
| Booking calendar: the month title | script | card title |
| "A date to remember" card after sending | script | card title |
| Form note: "This form is a simulation…" | italic | body text, muted |

**Kept:**
- the logo;
- Rhys's italic *little*;
- ~~the site-wide rule that section headings of four words or fewer are in the script~~: the design review (below) moved every script or italic display heading to the serif. The script is now the logo only.

`tests/ui-system.spec.mjs` checks the computed fonts on every page of the one design.

## The Lead's design review (8 December)
The 24 points, on the one design only (`/` and `/mix/*`). Same words, same stationery (the invitation card, the order of service and the seating board stay, refined), no new fonts or colours, no photographs, prices still private, review markers still off by default. The shared styles are in `src/styles/one.css`, loaded last; `tests/design-review.spec.mjs` checks each point.

### Home page order now
1. The hero: the heading, the first line of the opening, the two buttons and the invitation card.
2. A welcome band with the rest of the opening (moved out of the hero so the hero has one paragraph).
3. Meet the people: Lesley's two lines, then her credentials as a ticked list (no empty photo frame).
4. "Every wedding is a little bit different", beside the Polaroid placeholder.
5. How it works, as numbered steps in a row.
6. The order of service (the repeated "Order of service" line under the title removed).
7. Find their place: the seating board, about 23% shorter.
8. So, what do we get up to? "A little something for your younger guests" is folded in here and its heading dropped as a repeat; the bullet list is a grid of cards (a card shows the words after the bullet).
9. The packages: the starter package is the large card, the extras smaller cards.
10. The Little Guest Experience, as a bordered card.
11. Who we help: Rhys's two cards, then "Planners and organisers" and "Venues" in the site's existing wording (`AUDIENCES` in `src/content/site.ts`).
12. Questions, with "Let's have a chat about your plans" as a question.
13. The closing, short, on the dark band with one button.
14. Book your date: a bigger calendar and one line, "Your date isn't reserved until we've confirmed it with you."
15. The enquiry form.

### Cut from the closing for a short statement
- "You might already have most of your wedding planned out, or you might just be getting started and wondering how childcare could fit into your day."
- "If you'd like to find out whether we're available for your date or have a chat about what we could arrange for your younger guests, please complete our enquiry form and we will be in touch."
- "We look forward to hearing all about your plans and hopefully being part of your special day!"

### No draft wording (`src/lib/drafts.ts`)
With the review markers off, nothing reads "to be confirmed" or "to be supplied": a question whose answer needs a fact we don't have yet is answered "Just ask us and we'll talk it through.", and a list row that needs one is left out. With `WCS_REVIEW_MARKERS=1` everything shows, flagged, as before. Nothing is invented.

### Not done
- An accordion for the questions: the wedding site has no accordions (Rhys's earlier decision).
- New colours, a new body font, a multi-step form, a map and stock photography (the Lead's own skips).

## The polish round (8 December)
Rhys's condition: a change is made only if it follows Emil Kowalski's design-engineering rules and keeps Impeccable at 25/25. No words changed.
- Cards in a row are the same height (enquiry options, packages, extras, costs). Grid items stretch to the row.
- More room between the enquiry form and "What happens next" (a 96px gap).
- Seating board: more padding inside the table cards and more space between them. The guest names went back up to 16px and the moment hints to 15.2px, so nothing on the board is below a comfortable reading size.
- One outlined button: the system button with the fill taken away (same padding, 1px border, 6px radius, 48px height).
- Press feedback on the one design: 97% while held, over 160ms on cubic-bezier(0.23, 1, 0.32, 1), listing only transform, background colour and shadow. With reduced motion there is no movement or animation.
- Hover effects only apply with a mouse (`@media (hover: hover) and (pointer: fine)`), so a tap on a phone leaves no hover state behind.
- Every section ends on the standard rhythm (80px desktop, 48px phone). The last element in a section no longer adds its own margin; the seating board was already on it.
- Our childcare: the empty photo box is gone and the intro sits on its own at a reading width. The home page Polaroid stays.
