# 08. What can safely be prototyped without client approval

**The test:** the work is private, reversible, touches no live system, sends nothing to anyone, and asserts no unverified fact as true.

## Safe now (once you approve this plan and create the repo)

| Work | Conditions |
|---|---|
| Repo scaffold, shared packages, CI gates, facts schema and guard | Private repo |
| Design exploration for all three identities: type, colour, layout, motion studies | Protected, noindexed preview. Placeholder copy marked |
| Wedding Crèche seating board and place card interaction | Placeholder content. "The Little Guest Experience" shown as PROPOSED |
| RSVP-style enquiry form UI and validation | Handler in **mock mode**. No email sent, no submissions stored |
| CASS six-section disclosure pattern and holiday club layout | Placeholder section names |
| CASS staff list and lanyard **wrapper** (the static fallback, keyboard model, reduced-motion behaviour) | **Clearly fictional placeholder people.** No real staff names or photos |
| Lanyard integration itself | Only once the component is supplied and its licence is recorded |
| Grow two-route layout and growth illustration | Placeholder link targets |
| Technical SEO foundations: SeoHead, JSON-LD builders, sitemap and robots generation, redirect test harness | Placeholder origins (for example `https://wedding.example`). Preview robots disallowed |
| Copy drafts | Marked DRAFT. Every fact pulled through the facts register, so unverified items are visibly marked |
| Reading the **public** CASS and Grow websites to build URL inventories | Read-only, polite crawl rate, once the domains are known and network access is allowed |
| Impeccable, axe and Lighthouse runs on previews | Telemetry off |

## Not without client approval (and, where noted, contract and deposit)

- Anything on the live CASS or Grow sites, their hosting, CMS or DNS.
- Search Console: requesting or using access is the client's grant to give.
- Registering domains, attaching domains, or any DNS record (including SPF, DKIM and DMARC).
- Configuring a live email provider, sending any real email, or setting up Turnstile keys for client domains.
- Publishing any preview at a public, unprotected URL.
- Using real staff names, photos or roles. Using any photograph of children.
- Presenting the complimentary childcare plan or The Little Guest Experience to the public, or defining their contents.
- Any statement of registration, inspection grade, qualifications, years of experience, numbers of events, prices, or testimonials.
- Redirects, URL removals or content removals on existing sites.
- Analytics on live domains. Any automatic follow-up.
- Production deploys and launch (these also need the contract and deposit).
