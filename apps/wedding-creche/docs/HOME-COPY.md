# The home page copy (Rhys, 2 December 2026)

The Plain, Designed and Mix home pages show Rhys's copy **word for word**, followed by the enquiry form. The words live in one file: `src/copy/home.md`.
- Nothing rewrites, tidies or reorders them.
- To change a word, edit that file.
- On Designed, the form is the invitation envelope. "Tell us about your day" opens it.
- On Plain and Mix, the button goes to the form under the copy.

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
- **Committed test:** `tests/home-copy.spec.mjs` checks every line of `src/copy/home.md` on the built pages.
