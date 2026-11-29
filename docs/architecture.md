# Revised architecture (lead, 2026-11-28)

This reconciles the 13-file plan (`docs/plan/`) with source pack Rev 1. It doesn't repeat the plan: only the decisions in force are listed.

| Area | Decision in force | Status |
|---|---|---|
| Repository | Private `rhyshume1997-alt/grow-childcare-websites`, owner `rhyshume1997-alt`. Lead has push access through the Claude GitHub App | Confirmed |
| Layout | `apps/wedding-creche` (the documented equivalent of `apps/wedding`), `apps/cass`, `apps/grow`. `packages/*` hold behaviour only. `facts/` is the sanitised source of truth | Built |
| Framework | Astro 7.4.13 static output. React 19 islands only where needed (enquiry form now, TeamLanyardRail later) | Built |
| Deployments | Three independent Vercel projects, root directory `apps/<site>`. **Not created.** The commercial plan, client ownership and permissions are still to confirm (`get_team` doesn't show the plan tier) | Pending owner |
| Preview protection | Before any preview is deployed: Vercel Authentication (included; paid Password Protection is not used, D-029) **and** noindex. `vercel.json` already sends `X-Robots-Tag: noindex` and disables `main` deployments. Protection is a project setting, so it's applied when projects are created | Pending, gate for the first preview |
| Domains, email, DNS | Unchanged. CASS and Grow stay on GoDaddy until an authorised migration | Fixed |
| Facts | `facts/business.yaml`: 46 facts, 0 verified. The production guard only fails on facts actually **rendered** through `<Fact>`. Unused facts never block a build | Built |
| Enquiries | Simulated routing (`facts/routing.yaml`, `mode: simulated`). Synthetic data. No email, storage or follow-up. No children's personal data collected | Built |
| Follow-up (later, only if approved) | One follow-up at most, with cancellation on response, deduplication, retention limit, kill switch and audited delivery. Needs a datastore, so it's separately scoped and costed | Not in prototype |
| Analytics | Events: `service_selected`, `sister_link_clicked`, `enquiry_started`, `enquiry_submitted` (only after actual success, marked `simulated` now), plus phone, email and Famly clicks. No provider and no network call. GA4 with consent, and Search Console, are planned, never live without approval | Built (events only) |
| Impeccable | 4.12.0 reverified. Commands and severities (error, warning, advisory) confirmed. Live mode only inside the guard, with `chat`. See below | Built |
| Excluded | Payments, live availability, booking confirmations, accounts, chatbots, blogs and newsletters, marketing sequences | Fixed |

## Impeccable setting: `chat` (owner decision 2026-11-29)

START HERE says to set `IMPECCABLE_LIVE_COPY_AGENT=chat` "per lead safety finding". I tested both, plus the unset case (`tools/impeccable-guard/live-apply-check.mjs --chat --control`, 2026-11-28):

| Setting | What live-mode Apply did |
|---|---|
| unset | Launched `codex exec ... --dangerously-bypass-approvals-and-sandbox` (caught by a harmless stand-in) |
| `chat` | Launched nothing. Waited for a polling chat session, then timed out |
| `off` | Launched nothing. Refused Apply |

Both `chat` and `off` are safe from the permission bypass. The owner chose **`chat`**, as START HERE says, and asked for the guard to stay. So `run.sh` forces `chat`, the refusing `claude` and `codex` stand-ins stay first on `PATH`, and direct `impeccable live` commands, the bypass flags and the claude or codex agents are all denied in `.claude/settings.json`. Live mode runs only through `pnpm impeccable:live`. With `chat`, a copy edit is applied by the polling chat session under its own normal permissions, so a person still sees and approves each change.
