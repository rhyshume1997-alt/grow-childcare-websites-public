# Reconciliation: plan (first session) versus decisions (2026-11-28)

The plan files in this folder are preserved as written, apart from the confidentiality redactions noted in `docs/confidentiality-review.md`. Where they differ from this table, this table wins.

| Topic | Plan said | Now | Source |
|---|---|---|---|
| Repo name | `lm-childcare-sites` (suggested) | `rhyshume1997-alt/grow-childcare-websites` (private) | Owner |
| Package scope | `@lm/*` | `@grow/*` | Lead, scaffold |
| Framework | Astro with React islands | Confirmed | Owner |
| Hosting | Vercel or alternative, plan tier to check | Vercel, subject to confirming the commercial account and permissions | Owner |
| Viewports | 390, 768, 1280 | **360, 390, 768, 1440, 1920** | Owner |
| Enquiries | Mock mode | **Simulated routing only** (`facts/routing.yaml`). No automatic follow-ups in the initial prototype | Owner |
| Costs | Questioned (O-8) | Hosting, ongoing care, photography production and additional functionality **are not included** in the the agreed fixed price | Owner |
| Branch prefixes | `wcs/`, `cass/`, `grow/` | `wedding/`, `cass/`, `grow/` | Lead, scaffold |
| CASS domain | Unknown | `clarkstonafterschool.com` (live, GoDaddy) | Owner and discovery |
| Grow domain | Unknown | `growchildcare.co.uk` (live, GoDaddy). Ownership still to confirm | Owner and capture |
| Wedding Crèche domain | Unknown | Still outstanding (`.invalid` placeholder) | Owner |
| Grow wedding overlap | "Some wedding pages" | The **whole** current Grow site is the wedding and events offer (one URL) | Capture |
| "Six expandable service sections" | Names unknown | Taken to be the six CASS services on `/our-services`, plus holiday club. **Confirm** | CASS discovery |
| Impeccable live mode | Set `chat` or `off` | **`off`, with refusing stand-ins and a deny list. Live mode banned.** Behaviour tested | Lead |
| Source pack / START HERE.md | Not supplied | START HERE and the three builder briefs received (Rev 1). Sources 05 and 07 to 10 still missing | Owner |
| App folder | `apps/wedding` suggested by the source pack | Kept as `apps/wedding-creche` (the "documented equivalent" START HERE allows) | Lead |
| Impeccable live agent | `chat` (source pack) | `off`. Both tested safe. Owner to confirm | Lead, tested |
| Production guard | Blocks any unverified fact | Blocks only **rendered** unverified facts (as START HERE asks). It already worked this way. The CI "must fail" step was removed so it won't block launch once rendered facts are verified | Source pack |
| Search Console window | 16 months | Up to 12 months, when authorised | Source pack |
| Analytics events | `cross_site_link_clicked` and others | Source pack set added: `service_selected`, `sister_link_clicked`, `enquiry_started`, `enquiry_submitted` (only after success) | Source pack |
| Private previews | noindex, protection recommended | Access protection **required** as well as noindex | Source pack |
| Follow-up later | Cancellation controls | One follow-up at most, with cancellation on response, deduplication, retention, kill switch and audited delivery | Source pack |
| Wedding pages | Home, How it works, LGE, Venues, FAQs, Enquire, Privacy | Home, Our childcare, Enquire, approved policies (source pack wins) | Source pack |
| Grow identity | Simple parent brand | "Room to Grow", "Growing with families" (proposed) | Source pack |
| Commercial | the agreed fixed price | Plus: not VAT registered | Source pack |
| Private discovery | n/a | Never committed. Sanitised facts only | Source pack |

## Still pending from the source pack

- 05 Creative Director Master: final visual direction.
- 07 SEO/AEO source, 08 attention source, 09 SEO research: page metadata and headings.
- 10 TeamLanyardRail prompt and its licence.
- Sanitised facts from private discovery (11 to 14), if the owner wants any taken from them.
