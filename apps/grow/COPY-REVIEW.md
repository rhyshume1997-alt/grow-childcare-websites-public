# Grow Childcare: copy review (draft, for Lesley and the lead)

Status: **all copy is draft.** Nothing here is approved. Business facts come from `facts/business.yaml` and show an amber flag in the prototype until verified. "Draft" chips in the prototype mark copy I wrote that needs approval.

Read aloud: not done by a person yet. Please read each page aloud before sign-off. Copy lint (`pnpm check:copy`) reports 0 errors and 0 warnings (no em dashes, American spellings or filler; sentences are short).

## 1. Direction taken from the brief

| Item | Text | Source | Status |
|---|---|---|---|
| Home H1 | Growing with families. | Brief and SEO research (proposed H1). Rendered from `grow.offer_direction` | Proposed, awaiting approval |
| Home supporting line | Childcare that fits around everyday life and life's special occasions. | Brief | Draft |

## 2. Copy I wrote (draft)

| Where | Text | Depends on | Question for Lesley |
|---|---|---|---|
| Home, hero routes | "After school care in Clarkston" / "Childcare for weddings and events" | Builder brief says wording is to be confirmed | Are these the names you'd use for the two routes? |
| Home and Our services, CASS card | "After school care and a holiday club for primary school children, run by the team at Clarkston After School Service." | Holiday club is on the live CASS site (unverified). Conflict C4 on its scope is open, so I haven't described it | Is this a fair one-line summary? Is "run by the team at" correct? |
| Wedding card | "Childcare for weddings and events, so everyone can enjoy the day. Wedding Crèche Scotland looks after the details." | Wedding Crèche brand name (name-similarity risk X6) and the relationship between the two | Is this the right wording, and does the business keep this name? |
| Home About | "Grow Childcare is the name behind our childcare services." | `grow.role_as_parent_brand` is **proposed**, not stated on any live site | Is Grow the parent name for both? Are they separate companies or branches? |
| About | "We look after children, and we've built our services around how families actually live." | Nothing verifiable. Reads as an opinion | Keep, change or drop? |
| About | "Why are there separate websites? Because the services are different..." | None. Explains the structure | OK? |
| Contact | "Tell us what you're looking for and we'll point you to the right team." | Routing is simulated. Real routing is not set up | Who answers general enquiries, and how fast do you reply? (No promise of a reply time is made.) |
| Route nudge, CASS | "The Clarkston After School Service team can help with places and prices..." | `places and prices` assumes CASS answers those | OK? |
| Route nudge, wedding | "Their website address is still to be confirmed, so send your message here for now." | Wedding domain missing | Removed automatically once the domain is in `@grow/config` |
| Privacy | Placeholder only. Says the prototype stores nothing | No approved privacy notice supplied | Who supplies the real notice? |

## 3. Facts shown with flags (not my copy)

About, footer and contact show these from the register, flagged: role as parent brand (proposed), history summary (unverified), "started 2014" (unverified), address (unverified, no postcode), email and phone (unverified). The credential claims on the current site ("fully insured", "staff enhanced disclosure checked and SSSC registered") are **held back**: the About page shows only "To be confirmed with evidence before we say anything".

## 4. Deliberately left out

- Years of experience, insurance, checks, registration or inspection claims.
- Prices of any kind, including the price list on the current Grow page.
- Teepee hire, party bags, pet care and the other services on the current page. Those belong to the wedding site or need a client decision (C-11).
- Testimonials, ratings, reviews, "since 2014" as a boast, guarantees and rankings.
- Detailed wedding service copy. Grow gives one sentence and a route. No duplicate of Wedding Crèche Scotland's content.

## 5. Photography

No approved photographs exist. Every photo slot says "Approved photograph to come". No images of children, no staff, no stock. Needed from the client: genuine, consented images for each service (see `FACTS-NEEDED.md`).

## 6. Changes in revision 3 (all still draft)

| Where | Was | Now | Why |
|---|---|---|---|
| About (home and page) | "Grow Childcare is the name behind our childcare services." | "Grow Childcare is the name behind our childcare services." | Plainer. Still depends on `grow.role_as_parent_brand`, which is proposed |
| About page | "Each has its own team and its own website." | "Each has its own website." | "Its own team" can't be verified |
| Our services page | "Each service has its own team and its own website." | "Each service has its own website." | Same |
| Contact | "If you know which service you need, choose it and we'll send you to the people who run it." | "Not sure which service you need? Just ask. We'd rather point you the right way than have you guess." | Warmer and more honest about what the form does. Makes no promise about replies |
| Service headings | Plain | Numbered "i." and "ii." (decorative) | Echoes the printed labels on the hero plant. Not part of the accessible name |
| Hero labels | none | "i Clarkston After School Service", "ii Wedding Crèche Scotland" | Printed labels on the plant. Names only, no claims |

**Tone.** The brief asks for Lesley's own tone: warm, personal, down to earth. **I have no source for her own voice** beyond the brief and the draft direction, so I kept the copy plain and made no personal claims (no founder story, no "since", no "we love"). If she has a few sentences in her own words, they should replace the About copy. Read all copy aloud before sign-off.

## 7. Typography and palette (revision 3)

I inspected the original Grow typography, then made a private comparison on the real copy (`evidence/type-comparison/`). On the live site **Libre Baskerville sets the "Grow Childcare" wordmark**. Revision 3 uses **Baskervville for headings** (lighter and warmer), keeps **Libre Baskerville for the wordmark only**, and uses **Spectral for text**. The rounded sans is gone. **Please confirm with Lesley** that Libre Baskerville is the face she means, and whether she would rather have it for the headings too (one CSS variable). Fonts and palette are proposals, not client approved. Details in `DESIGN-NOTES.md`.

---

## Creative revision 3b copy changes

- CASS summary (draft): "After school care and a holiday club for primary school children. Their own website has the details, and the team can tell you about a place for your little one."
- Wedding Crèche Scotland summary (draft): "Childcare for weddings and events, so the grown ups can relax and enjoy the day. Wedding Crèche Scotland looks after the little guests."
- Branch label for Wedding Crèche Scotland: "Ask about weddings and events", used until its domain is confirmed.
- Tone: short, plain and warm, matching Lesley's public wording. The private discovery notes are not in this repository, so nothing here is quoted from them; the owner should read these lines aloud against them. Both summaries carry a visible Draft flag. No prices, credentials or opening details are claimed.

---

## Revision 5: hero values (proposed wording)

- Shared (roots and stem): care, trust, safety, professionalism, experience.
- Clarkston After School Service branch: fun, friendship, confidence, play, belonging, familiar faces.
- Wedding Crèche Scotland branch: inclusion, reassurance, flexibility, celebration, personal care, peace of mind.
- These are the owner's proposed words, not client approved. **Safety, professionalism and experience read as claims**: registration, qualifications, insurance and professional standing must be verified before publication. The page says so visibly ("Proposed wording") and names none of those credentials. A screen reader gets the same words in a plain-text description marked as proposed.

Update: the words now sit inside the leaves themselves (one thing, not words on stems). The wording and the verification note are unchanged.

---

## Revision 7 copy (organisation, careers, training, team, partnerships, staff)

All new wording is DRAFT and carries a visible Draft flag. It states nothing the client has not supplied:
- **From the register (flagged unverified):** began providing childcare in 2014; the one-line history. Everything else about the history is to come.
- **Not stated anywhere:** vacancies, pay, hours, qualifications, benefits, training courses, accreditations, registrations, partnerships, names or biographies of the team, or whether the services are separate companies or branches. Where a page would normally say these things it says they are to be supplied.
- **Careers plates** say what the page will cover and invite questions. They make no claim about the work, support or progression. The client should read them aloud and replace them with her own account of working at Grow, in her own words.
- **Training** says plainly that no courses, qualifications or accreditations are listed until they are confirmed.
- **Professional enquiry recipient** (office administration) is proposed: the brief did not name one.
- Private discovery notes and original client documents are not in this repository, so nothing here is quoted from them.
