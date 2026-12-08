# Facts needed: Grow

Builder adds a row for every fact the design needs that isn't in `facts/business.yaml`. The lead adds it to the register with a source.

| Fact path wanted | Why | Page | Date asked |
|---|---|---|---|
| `grow.services.cass.summary` (approved one-line description) | The CASS card currently uses draft copy | Home, Our services | 2026-11-29 |
| `grow.services.wedding.summary` (approved one-line description) | Same, for the wedding card | Home, Our services | 2026-11-29 |
| `wedding_creche.domain` (already `missing`) | Needed for the outbound link, canonical cross-links and JSON-LD | Home, Our services, footer | 2026-11-29 |
| `grow.relationship_to_services` (separate companies, branches, or trading names) | Needed before any parent/child wording or `subOrganization` markup | About, JSON-LD | 2026-11-29 |
| `grow.legal_entity` and registered address | Footer, privacy notice and `Organization` markup | Footer, Privacy | 2026-11-29 |
| `grow.privacy_notice` (approved text and controller) | The privacy page is a placeholder | Privacy | 2026-11-29 |
| `grow.photography` (approved images, alt text, consent) | Every photo slot is a placeholder. No `og:image` yet | Home, Our services | 2026-11-29 |
| `grow.typography_preference` (confirm the headings, wordmark and text faces, and the palette) | Revision 3 uses Baskervville headings, **Libre Baskerville for the wordmark only** (the face the live site uses for its own name) and Spectral text, after a private comparison (`evidence/type-comparison/`). Fonts and palette are proposals, not client approved. The lead's register has `grow.typography_on_current_site` | Whole site | 2026-11-29 |
| `grow.history_approved` (wording, year, evidence) | History is shown flagged as unverified | About | 2026-11-29 |
| `grow.credentials_evidence` (insurer, disclosure process, SSSC) | Held back. Nothing shown | About | 2026-11-29 |
| `grow.general_enquiry_owner` (who replies, and how quickly) | Contact copy makes no reply-time promise | Contact | 2026-11-29 |

## Added with the hero plant
- Confirm each value word on the hero plant (especially safety, professionalism, experience) and whether Grow may claim them for both businesses, with evidence for any registration, qualification or insurance claim.
- Wedding Crèche Scotland's domain (still missing): the hero name and the branch label point at the enquiry until it exists.
- For launch: confirm and mark `verified` the production domains of Clarkston After School Service and Wedding Crèche Scotland, then build with `GROW_LINKS=production`. Until then Grow links to the approved protected preview websites.

## Added with the recruitment and professional revision
- Client's own wording for: working within childcare, career development, the working environment and staff training; any approved vacancies (title, service, location, hours, pay only if it may be published), with who approved each and when.
- Who answers: office administration inbox, HR inbox (set `GROW_INBOX_OFFICE` / `GROW_INBOX_HR` or edit `src/data/enquiry.mjs`), and who answers professional and partner enquiries (proposed: office administration).
- Management team: names, approved biographies and approved photographs (with consent and alt text) for the director, HR and training, office administration and finance.
- The relationship between Grow Childcare, Clarkston After School Service and Wedding Crèche Scotland (separate companies, branches or trading names), the legal entity and registered details, to verify before publication.
- Approved existing staff resources to signpost (and their addresses).
- Confirmation of the 2014 start year and the history wording.
