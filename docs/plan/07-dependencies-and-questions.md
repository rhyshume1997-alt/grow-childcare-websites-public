# 07. Dependencies and unresolved questions

## A. Dependencies

### Blocking prototypes (needed now or very soon)

| ID | Dependency | Owner | Blocks |
|---|---|---|---|
| DEP-1 | Your approval of this architecture | Project owner | Repo scaffold |
| DEP-2 | New private repo created (suggested `lm-childcare-sites`) and attached to the sessions | Project owner | All builder work |
| DEP-3 | SEO research file (M-001) | Project owner | Final page plans and metadata |
| DEP-4 | Lanyard React component, with origin and licence (M-002) | Project owner | CASS lanyard |
| DEP-5 | CASS and Grow live domains, and network access to them from this environment (or a crawl run elsewhere) | Project owner | URL baselines, content keep lists |

### Blocking production (needs client approval, contract and deposit first)

| ID | Dependency | Owner |
|---|---|---|
| DEP-6 | Signed contract, deposit and formal requirements | Client and project owner |
| DEP-7 | Search Console access for CASS and Grow (read-only is enough) | Client |
| DEP-8 | Business facts pack, verified (M-006) | Client |
| DEP-9 | Staff list, photos and written consent (M-007) | Client |
| DEP-10 | Genuine photography, with rights (M-008) | Client |
| DEP-11 | Brand assets and font licences (M-009) | Client |
| DEP-12 | Wedding evidence and testimonials, with permission (M-010) | Client |
| DEP-13 | Offer definitions: Little Guest Experience and the complimentary plan (M-011) | Client |
| DEP-14 | Domain for Wedding Crèche Scotland (registration and ownership) | Client |
| DEP-15 | DNS access for all three domains, at launch only | Client |
| DEP-16 | Hosting account with a commercial-use plan | Project owner and client |
| DEP-17 | Email sending provider, plus SPF, DKIM and DMARC on each sending domain | Project owner and client |
| DEP-18 | Cloudflare Turnstile site keys per domain | Project owner |
| DEP-19 | Destination inboxes for every enquiry route | Client |
| DEP-20 | Privacy notice content (controller details, retention, lawful basis) | Client, with professional advice if needed |

### Software (to be pinned at scaffold)

- Node 22, pnpm 10, Astro 7.x, `@astrojs/react`, React 19
- `motion` 14.x (MIT)
- Playwright 1.63, `@axe-core/playwright` 4.14
- `@lhci/cli`, `impeccable` 4.12.0 (Apache-2.0)
- Plus whatever the lanyard component needs (unknown until supplied)

Every dependency's licence gets recorded before use.

## B. Unresolved questions

### For the project owner

- **O-1.** Do you approve the monorepo, Astro and three-hosting-projects architecture? Or do you prefer three separate repositories?
- **O-2.** Will you create the private repo, and what should it be called?
- **O-3.** Which hosting account? Is the `rhsys-projects` Vercel team on Pro? If not, should we use Pro, a client-owned account, or Cloudflare Pages?
- **O-4.** Where's the SEO research, and in what format (export from which tool, which date, which location setting)?
- **O-5.** Where's the lanyard component? Is it from a library (if so, which one and under what licence) or custom?
- **O-6.** Do ChatGPT's creative direction or positioning notes exist as documents beyond your summary? If so, please supply them so builders work from the same text.
- **O-7.** Who reviews the prototypes before the client sees them: you, ChatGPT, or both? In what order?
- **O-8.** Does the the agreed fixed price cover hosting, email and analytics running costs, content writing, photography and post-launch monitoring? Or are those billed separately?
- **O-9.** Can you allow this environment to reach the existing CASS and Grow domains once they're known?

### For the client (via you)

- **C-1.** What's the legal entity, and how do Grow, CASS and Wedding Crèche relate (one company, trading names, separate companies)?
- **C-2.** What are the CASS and Grow domains? Who controls their DNS and hosting today? What platform are they on?
- **C-3.** Does Wedding Crèche Scotland have a domain? Who should own it?
- **C-4.** Can you confirm the CASS facts from public sources: founded 2014, 5 services, 7 schools, settings, 7.45am to 6pm? Which schools? Which settings, at what addresses?
- **C-5.** What are the names and contents of the six CASS service sections? What are the holiday club details?
- **C-6.** Is any automatic follow-up wanted at all? If so, what exactly, when, and who can cancel it? (It isn't in the first build.)
- **C-7.** Which service manager handles which setting, and which inbox should each route use?
- **C-8.** Do staff consent in writing to names and photos on the site?
- **C-9.** What registrations, inspections and staff checks can be stated? Please provide numbers and dates. Does Care Inspectorate registration apply to the wedding crèche service?
- **C-10.** Do you approve the name "The Little Guest Experience"? What does it include? What's the complimentary childcare plan, and are there any conditions?
- **C-11.** Should prices be shown, or "on request"?
- **C-12.** What's the Wedding Crèche service area?
- **C-13.** What verified evidence of experience exists (number of events, venues, testimonials you have permission to use)?
- **C-14.** Analytics: is cookieless OK, or do you need GA4 (which brings a consent banner)?
- **C-15.** Should AI crawlers be allowed or blocked in robots.txt? (A policy choice. There's no ranking promise either way.)
- **C-16.** Do you have genuine photographs, and who holds the rights? Do you have parental consent for any identifiable children?

## C. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Migration loses existing CASS or Grow rankings | High | Baseline first, URL-for-URL redirects, launch Wedding Crèche targets before Grow redirects, 8 weeks of monitoring |
| Scope creep against a fixed the agreed fixed price | High | Written scope (`scope.md`). Follow-up automation and 3D lanyard costs agreed separately |
| Unverified facts reach production | High | Facts guard fails the build |
| Lanyard component is heavy (WebGL or physics) or has an unsuitable licence | Medium | Static staff list is the default, island lazy-loaded, licence checked before use |
| Staff or child images published without consent | High | Consent recorded in facts before use. Placeholders until then |
| Vercel Hobby used for commercial sites | Medium | Confirm plan tier (O-3) |
| Impeccable live-mode Apply runs an agent with permissions bypassed | Medium | `IMPECCABLE_LIVE_COPY_AGENT=chat` or `off` in all sessions |
