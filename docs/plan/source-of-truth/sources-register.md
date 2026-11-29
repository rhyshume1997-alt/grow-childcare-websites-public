# Sources register

Every claim on any site must trace back to a row here, through `business.yaml`.

## Received

| ID | Source | Received | Used for |
|---|---|---|---|
| S-001 | Project owner brief (chat message, 2026-11-28) | Yes | Scope, creative direction, rules |
| S-002 | Web search result summaries, 2026-11-28 (pages not opened) | Yes, weak | CASS leads only. All marked unverified |

## Expected but missing

| ID | Source | Needed by | Blocks |
|---|---|---|---|
| M-001 | SEO research with original search volume ranges and their limitations | All three builders | Page plan, headings, metadata |
| M-002 | Lanyard React component and its licence and origin | CASS builder | Lanyard interaction |
| M-003 | Existing CASS domain, plus access or a crawl of the current site | CASS builder, lead | URL baseline, redirects, content keep list |
| M-004 | Existing Grow domain, plus access or a crawl | Grow builder, lead | URL baseline, wedding overlap decision |
| M-005 | Search Console access or exports (CASS, Grow) | Lead | Baselines before migration |
| M-006 | Business facts pack (entity, registrations, settings, hours, services, holiday club, prices policy) | All | Any factual copy |
| M-007 | Approved staff list, photos and written consent (CASS) | CASS builder | Lanyard, team content |
| M-008 | Genuine photography and usage rights (all three) | All | Imagery |
| M-009 | Brand assets: logos, existing colours, fonts and their licences | All | Identity |
| M-010 | Wedding Crèche evidence: events, venues, permissioned testimonials | Wedding builder | Trust content |
| M-011 | Definition of The Little Guest Experience and the complimentary plan | Wedding builder | Offer content |
| M-012 | Formal requirements, contract and deposit | Everyone | Production work |
| M-013 | ChatGPT creative and commercial documents, if any exist beyond the brief | Builders | Creative alignment |

## Handling rules

- **SEO research (M-001)** is stored unaltered in `facts/seo-research/original/`. A normalised CSV keeps the columns `keyword, volume_range_as_supplied, source_tool, date, location, limitations_as_supplied, target_site, target_page`. Ranges are never converted to single numbers, averaged or rounded. Limitations are copied verbatim.
- **Third-party assets** (21st.dev components, fonts, icons, the lanyard) each get a row in `docs/asset-licences.md` before use: name, origin URL, licence, attribution required, and whether commercial use is allowed.
