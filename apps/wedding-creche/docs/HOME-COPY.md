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
