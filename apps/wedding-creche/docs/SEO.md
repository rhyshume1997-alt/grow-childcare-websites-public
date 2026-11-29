# Wedding Crèche Scotland: SEO in the prototype

Source: `facts/seo-research/` (the original research, unaltered, and `keywords.csv`), plus the SEO/AEO rules in `docs/source-pack/original/sources/` and `docs/standards/technical-standards.md`. Keyword Planner gives **bands, not counts**. The bands below are copied from `keywords.csv` exactly as supplied. The research notes that the Google Ads account is paused, so no exact volumes or difficulty scores exist. None are implied here.

## Pages and sections (conflict X2, owner to confirm)

The brief has three pages, and the research proposes five. Following the lead's interim recommendation in `docs/plan/RECONCILIATION.md`, the prototype keeps the brief's pages and carries the research's topics as anchored sections. They can be split into pages later if Search Console shows the need.

| Research page | In the prototype | Heading (answer-first) |
|---|---|---|
| Home | `/` | H1 is the brief's core message, which is the creative signature and a proposed fact. The research suggests "Wedding childcare across Scotland" as the H1. That's a choice for the owner |
| Wedding nanny or crèche | `/our-childcare#nanny-or-creche` | "Wedding nanny or wedding crèche: which do you need?" The first sentence answers it |
| Costs | `/our-childcare#costs` | "How much does wedding childcare cost?" It's answered with what changes the price. No prices are shown: that's a client decision |
| Where we cover | `/our-childcare#where-we-cover` | Service area is a missing fact, so it shows a placeholder. No city pages |
| Event childcare | Not built | Only if the client wants non-wedding work (research). One line invites other occasions to enquire |

## Titles and descriptions (research drafts, proposed)

| Page | Title (chars) | Description |
|---|---|---|
| `/` | Wedding Crèche Scotland \| Wedding Childcare for Your Guests (57) | The research's draft, unchanged |
| `/our-childcare` | Wedding Nanny or Crèche and Costs \| Wedding Crèche Scotland (59) | Adapted from the research's nanny and cost drafts, because both topics are sections of this page |
| `/enquire` | Tell Us About Your Day \| Wedding Crèche Scotland (48) | "Tell us about your day" is the research's closing line on every page |

Every title is 60 characters or fewer, which is the research's trimming point. URLs carry no accent (`/our-childcare`, `/enquire`). Visible copy keeps "crèche".

## Rules applied from the research and file 07

- **"Professional" (conflict X1).** It's not used as a bare adjective anywhere in this app's own copy. The hero support line in the facts register (`wedding_creche.supporting_lines[0]`) still contains it, flagged "Proposed". The lead and the owner decide that line.
- **No regulatory wording.** Registration and checks show only as a missing-fact placeholder until the client confirms them.
- **Competitors.** Nothing suggests other providers are unqualified. The nanny and crèche guide says both can be excellent.
- **Structured data matches the visible page.**
  - `WebSite` and `Organization` (name and URL only) on `/`.
  - `Service` and `BreadcrumbList` on `/our-childcare`, which has a visible breadcrumb.
  - No breadcrumb markup on `/enquire`, because it has no visible breadcrumb.
  - No FAQPage markup, because the answers aren't verified.
  - No `LocalBusiness` or `ChildCare`, because there's no confirmed address or classification.
- **FAQs.** These are genuine questions from the research topics (cost, coverage, nanny or crèche, booking ahead). Each question is answered in its first sentence.
- **Name similarity (X6).** "Scottish Wedding Crèchers" and the "Wedding Crèchers Scotland" Facebook page exist. That's a client decision (`wedding_creche.name_similarity_risk`). The script wordmark and the full name "Wedding Crèche Scotland" are used consistently.
- **Coordination with Grow.** Wedding terms live here. The Grow page's change is the lead's plan (`docs/discovery/grow/wedding-overlap.md`, X4).

## Keyword bands (wedding-related rows of `keywords.csv`, as supplied)

| Keyword | Location | Band as supplied | Ad competition as supplied | Prototype target |
|---|---|---|---|---|
| wedding childcare | UK | 10 to 100 | Low | / (home) and /our-childcare |
| wedding childcare | Scotland | 10 to 100 | Low (UK figure) | / (home) and /our-childcare |
| wedding creche | UK | 10 to 100 | Low | / (home) and /our-childcare |
| wedding creche | Scotland | 10 to 100 | Low (UK figure) | / (home) and /our-childcare |
| wedding nanny | UK | 100 to 1K | Low | /our-childcare#nanny-or-creche |
| wedding nanny | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#nanny-or-creche |
| mobile creche | UK | 10 to 100 | Low | / (home) and /our-childcare |
| mobile creche | Scotland | 10 to 100 | Low (UK figure) | / (home) and /our-childcare |
| event childcare | UK | 10 to 100 | Low | Not targeted (event childcare page only if the client wants non-wedding work) |
| event childcare | Scotland | 10 to 100 | Low (UK figure) | Not targeted (event childcare page only if the client wants non-wedding work) |
| wedding babysitter | UK | 100 to 1K | Medium | /our-childcare#nanny-or-creche |
| wedding babysitter | Scotland | 10 to 100 | Medium (UK figure) | /our-childcare#nanny-or-creche |
| wedding babysitting service | UK | 10 to 100 | Medium | /our-childcare#nanny-or-creche |
| wedding babysitting service | Scotland | 10 to 100 | Medium (UK figure) | /our-childcare#nanny-or-creche |
| wedding childcare services | UK | 10 to 100 | Medium | / (home) and /our-childcare |
| wedding childcare services | Scotland | 10 to 100 | Medium (UK figure) | / (home) and /our-childcare |
| wedding nanny service | UK | 10 to 100 | Medium | /our-childcare#nanny-or-creche |
| wedding nanny service | Scotland | 10 to 100 | Medium (UK figure) | /our-childcare#nanny-or-creche |
| event childcare services | UK | 10 to 100 | High | Not targeted (event childcare page only if the client wants non-wedding work) |
| event childcare services | Scotland | 10 to 100 | High (UK figure) | Not targeted (event childcare page only if the client wants non-wedding work) |
| event childcare near me | UK | 10 to 100 | Medium | /our-childcare#where-we-cover |
| event childcare near me | Scotland | 10 to 100 | Medium (UK figure) | /our-childcare#where-we-cover |
| event nanny | UK | 100 to 1K | Low | /our-childcare#nanny-or-creche |
| event nanny | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#nanny-or-creche |
| wedding nanny prices | UK | 10 to 100 | Low | /our-childcare#costs |
| wedding nanny prices | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#costs |
| childcare for weddings prices | UK | 10 to 100 | Unavailable | /our-childcare#costs |
| childcare for weddings prices | Scotland | 10 to 100 | Unavailable (UK figure) | /our-childcare#costs |
| childminders for weddings | UK | 10 to 100 | Medium | /our-childcare#nanny-or-creche |
| childminders for weddings | Scotland | 10 to 100 | Medium (UK figure) | /our-childcare#nanny-or-creche |
| hire babysitter for wedding | UK | 10 to 100 | Low | /our-childcare#nanny-or-creche |
| hire babysitter for wedding | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#nanny-or-creche |
| babysitting at weddings | UK | 10 to 100 | Low | /our-childcare#nanny-or-creche |
| babysitting at weddings | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#nanny-or-creche |
| babysitting for weddings | UK | 10 to 100 | Low | /our-childcare#nanny-or-creche |
| babysitting for weddings | Scotland | 10 to 100 | Low (UK figure) | /our-childcare#nanny-or-creche |
| nanny events | UK | 100 to 1K | Low | /our-childcare#nanny-or-creche |
| wedding childcare near me | UK | 10 to 100 | Medium | /our-childcare#where-we-cover |
| wedding nanny cost | UK | 10 to 100 | Low | /our-childcare#costs |
| wedding creche service | UK | 10 to 100 | Low | / (home) and /our-childcare |
| event nanny services | UK | 10 to 100 | High | /our-childcare#nanny-or-creche |
| event babysitter | UK | 10 to 100 | Medium | /our-childcare#nanny-or-creche |
| wedding creche prices | UK | 10 to 100 | Low | /our-childcare#costs |
| wedding childcare costs | UK | 10 to 100 | Unavailable | /our-childcare#costs |
| mobile creche for weddings | UK | 10 to 100 | Low | / (home) and /our-childcare |
| wedding nanny edinburgh | UK | 10 to 100 | Low | /our-childcare#where-we-cover |
| corporate event childcare | UK | 10 to 100 | Unavailable | Not targeted (event childcare page only if the client wants non-wedding work) |
| wedding creche glasgow | UK | 0 to 10 | Unavailable | /our-childcare#where-we-cover |
| wedding creche edinburgh | UK | 0 to 10 | Unavailable | /our-childcare#where-we-cover |
| wedding creche hire | UK | 0 to 10 | Unavailable | / (home) and /our-childcare |
| destination wedding childcare | UK | 0 to 10 | Unavailable | /our-childcare#where-we-cover |

Informational searches such as "how to include children at a wedding" were dropped by Keyword Planner, so no volume is available for them (research). They are answered in FAQs and should be checked in Search Console after launch.
