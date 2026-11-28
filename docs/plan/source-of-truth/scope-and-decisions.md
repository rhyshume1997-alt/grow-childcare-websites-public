# Scope, authorisation and decision log

This is the shared source of truth for **what's agreed**. Business facts live in `business.yaml`. Anything not written here or there isn't agreed.

## Authorisation status (2026-11-28)

| Item | Status |
|---|---|
| Client approval | Outstanding |
| Formal requirements | Outstanding |
| Contract | Outstanding |
| Deposit | Outstanding |
| Private design prototypes | **Permitted** |
| Production changes, live integrations, payments, launches, DNS, live email | **Not authorised** |

## In scope (proposed, the agreed fixed price across all three)

1. **Wedding Crèche Scotland:** new website.
2. **CASS:** update of the existing website, preserving useful content and search visibility.
3. **Grow Childcare:** update of the existing website, a simple parent brand, resolving the wedding content overlap.
4. **Shared across all three:** SEO, AEO, accessibility, analytics, enquiry routing, spam protection, and email acknowledgements.

## Out of scope (fixed)

- Online payments
- Automatic booking confirmations
- Customer accounts
- AI chatbots
- Marketing sequences
- Any automatic follow-up without client approval and reliable cancellation controls

## Not yet scoped (needs a decision before build, see 07)

- Automatic follow-up (needs a datastore, so it's extra build and running cost)
- Number of pages per site
- Content writing volume
- Photography commissioning
- Hosting, email-sending and analytics running costs, and who pays them
- Post-launch monitoring period

## Copy rules (every site, every session)

- British English. Natural contractions.
- Short, clear sentences. Conversational, realistic, professional.
- No em dashes. No jargon. No generic marketing filler. No invented credentials, numbers, testimonials or awards.
- Show experience through verified evidence only.
- Never imply that other childcare providers are unqualified or unsafe.
- Never promise rankings, AI recommendations or availability.
- Unverified facts are visibly marked in previews and blocked in production builds.

## Decision log

| ID | Date | Decision | Status | Decided by |
|---|---|---|---|---|
| D-001 | 2026-11-28 | One private monorepo, three apps, shared non-visual packages | Proposed | Awaiting owner |
| D-002 | 2026-11-28 | Astro static output with React islands | Proposed | Awaiting owner |
| D-003 | 2026-11-28 | Three separate hosting projects; host to be confirmed (Vercel plan tier check) | Proposed | Awaiting owner |
| D-004 | 2026-11-28 | Prototypes on protected, noindexed previews only, enquiry in mock mode | Proposed | Awaiting owner |
| D-005 | 2026-11-28 | No automatic follow-up in the first build | Proposed | Awaiting owner and client |
| D-006 | 2026-11-28 | Cookieless analytics by default | Proposed | Awaiting client |
| D-007 | 2026-11-28 | Planning files kept out of the public Rhyshume repo | Done | Technical lead |
| D-008 | 2026-11-28 | Impeccable 4.12.0 pinned. Telemetry off. Live-mode Apply set to `chat` or `off` | Proposed | Awaiting owner |

New decisions get the next ID. Never edit a past row. Add a superseding row instead.
