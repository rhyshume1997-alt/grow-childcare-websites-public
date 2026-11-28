# Lesley Manson website project: architecture and build plan

Status: **draft for project owner review, 2026-11-28.** Planning only. Nothing has been built, deployed, merged or configured.

These files are deliberately **not committed**. `rhyshume1997-alt/Rhyshume` is a public repository, and this plan contains client commercial details. They're listed in `.git/info/exclude`, which is local only. They'll move into the new private project repo once it exists. They vanish when this cloud container is reclaimed, so download them or approve the repo soon.

| File | Deliverable |
|---|---|
| `01-inspection-report.md` | 1. What was inspected, what was found, what's missing or blocked |
| `02-architecture.md` | 2. Repository and deployment architecture, with reasons |
| `source-of-truth/business.yaml` | 3. Business facts register (seeded, almost all unverified or missing) |
| `source-of-truth/scope-and-decisions.md` | 3. Scope, authorisation status, copy rules, decision log |
| `source-of-truth/sources-register.md` | 3. Received and missing sources, and how SEO research is kept intact |
| `briefs/wedding-creche-scotland.md` | 4. Builder brief |
| `briefs/cass.md` | 4. Builder brief |
| `briefs/grow-childcare.md` | 4. Builder brief |
| `05-file-ownership.md` | 5. Ownership map, shared package boundaries and contracts |
| `06-testing-and-acceptance.md` | 6. Testing gates and acceptance criteria |
| `07-dependencies-and-questions.md` | 7. Dependencies, unresolved questions, risks |
| `08-prototype-boundaries.md` | 8. Safe to prototype now, and what isn't |

## Suggested sequence

1. **Owner review of this plan.** Answer O-1 to O-9 in 07.
2. **Owner creates the private repo.** The lead scaffolds the packages, CI gates, facts register and the three empty apps. Builders don't start until the gates are live.
3. **Lead captures URL baselines** for CASS and Grow (needs domains and network access).
4. **Three builder sessions start in parallel** on private prototypes, each from its brief.
5. **Prototype review:** you, ChatGPT and the gates. Then client review.
6. After client approval, contract and deposit: content and facts verification, then production build, migration plan and launch approvals.
