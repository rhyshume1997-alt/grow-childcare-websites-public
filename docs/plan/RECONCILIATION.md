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
| Impeccable live mode | Set `chat` or `off` | **`chat`** (owner, 2026-11-29), with the guard kept: refusing stand-ins, deny list, behaviour tested | Owner |
| Source pack / START HERE.md | Not supplied | START HERE and the three builder briefs received (Rev 1). Sources 05 and 07 to 10 still missing | Owner |
| App folder | `apps/wedding` suggested by the source pack | Kept as `apps/wedding-creche` (the "documented equivalent" START HERE allows) | Lead |
| Impeccable live agent | `chat` (source pack) | `chat`, as the owner confirmed on 2026-11-29 | Owner |
| Production guard | Blocks any unverified fact | Blocks only **rendered** unverified facts (as START HERE asks). It already worked this way. The CI "must fail" step was removed so it won't block launch once rendered facts are verified | Source pack |
| Search Console window | 16 months | Up to 12 months, when authorised | Source pack |
| Analytics events | `cross_site_link_clicked` and others | Source pack set added: `service_selected`, `sister_link_clicked`, `enquiry_started`, `enquiry_submitted` (only after success) | Source pack |
| Private previews | noindex, protection recommended | Access protection **required** as well as noindex | Source pack |
| Follow-up later | Cancellation controls | One follow-up at most, with cancellation on response, deduplication, retention, kill switch and audited delivery | Source pack |
| Wedding pages | Home, How it works, LGE, Venues, FAQs, Enquire, Privacy | Home, Our childcare, Enquire, approved policies (source pack wins) | Source pack |
| Grow identity | Simple parent brand | "Room to Grow", "Growing with families" (proposed) | Source pack |
| Commercial | the agreed fixed price | Plus: not VAT registered | Source pack |
| Private discovery | n/a | Never committed. Sanitised facts only | Source pack |

## Conflicts between sources (owner to decide)

| # | Topic | Source A | Source B | Lead recommendation |
|---|---|---|---|---|
| X1 | "Professional" as a word | Wedding brief copy example: "Professional wedding and event childcare across Scotland…" | SEO research: "don't use 'professional' as a bare adjective. Show the evidence for it" | Keep the line marked proposed. Use "professional" only next to evidence (for example a named check or qualification), otherwise drop it |
| X2 | Wedding page count | Brief: Home, Our childcare, Enquire, policies | Research: Home, Wedding nanny or crèche, Costs, Where we cover, Event childcare (only if wanted) | Prototype the brief's three pages with the research's topics as sections and anchors (nanny or crèche, costs, coverage). Split into pages later if Search Console shows the need. Owner to confirm |
| X3 | CASS new pages | Five URLs kept. Brief: "no unnecessary separate branch pages" | Research proposes a Breakfast club page and a "Schools we cover" hub (additive), and branch pages only where they have their own details | Keep the five URLs. Prototype breakfast club and schools as anchored sections. New pages only with approval |
| X4 | Grow overlap | Research: "decide whether it gets redirected to Wedding Crèche Scotland" | Grow brief: redirect only specific URLs, never the whole domain. Grow has one URL | No redirect. Change the home content to the parent brand once Wedding Crèche Scotland is live (D-024) |
| X5 | Grow pages | Prototype scope: Home, About, Contact | Research: Home, About, Our services, Contact | Add "Our services" (two summaries linking out) |
| X6 | Wedding brand name | "Wedding Crèche Scotland" | Research: close to "Scottish Wedding Crèchers" and "Wedding Crèchers Scotland" | Client decision. Logo and wording must make the difference obvious |
| X7 | Wedding home H1 | Brief core message: "Every little guest deserves a place." | Research: H1 "Wedding childcare across Scotland" | Keep the brief's line as the H1, since it's the creative signature. Put the research phrase in the title tag and the first sentence, so the topic is still answered first. Owner to confirm |
| X8 | CASS type and colour | Source pack CASS brief: Manrope and DM Sans, cream, sage, fern, forest and a muted red accent | Owner's revision brief (2026-11-29, drafted with ChatGPT): Newsreader and Source Serif 4; linen #F5F1E7, light fern #DDE3CB, muted olive #6C805B, soft terracotta #B87560, deep forest #263F35 | The owner's brief takes precedence, as a proposal and not client approved. Text uses darker, contrast-safe shades (4.5:1 for body, 3:1 for large text and UI); the brief's colours go on fills, rules and large type. Work is on `cass/revision`. Update 2026-11-29: after a private comparison of Fraunces, Newsreader, Crimson Pro and Source Serif 4 (`apps/cass/evidence/font-comparison`), the CASS builder chose Fraunces (weight 450 to 500) for headings, keeping Source Serif 4 for body. Both are OFL 1.1 and self-hosted (Source Serif 4 copyright line to confirm before launch). Small text uses darker shades: olive #4C5F3C and terracotta #8A4A37, because the brief's #6C805B and #B87560 fail 4.5:1. All of this is still a proposal, not client approved, on `cass/creative-revision` (aa22cc8). Full notes are in `apps/cass/DESIGN-NOTES.md` |

## Still pending from the source pack

- 05 Creative Director Master: can't be exported, according to the owner. Builders proceed from their briefs and the chat starter. The owner supplies a summary if a design decision needs it.
- Files 07, 08, 09 and 10 have now been received (see `docs/source-pack/README.md`).
- Sanitised facts from private discovery (11 to 14), if the owner wants any taken from them.
