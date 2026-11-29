# 01. Inspection report

Date: 2026-11-28. Planning session only. Nothing was built, deployed, merged or configured.

Everything below is what was actually checked. Anything not checked is listed as not checked.

## 1. Supplied source documents

**No project source documents were found anywhere I could reach.** The brief refers to these, and none were attached to the session or present in any repository, Vercel project or inbox search:

| Expected source | Found? | Where I looked |
|---|---|---|
| SEO research (keywords, search volume ranges, limitations) | No | Session attachments, local disk, all 19 GitHub repos (code search), Gmail search |
| Lanyard React component ("the supplied React component") | No | Same, plus filename search for `*lanyard*` |
| Formal requirements | No (stated as outstanding) | n/a |
| Business facts (registration, staff, prices, locations, hours, policies) | No | As above |
| Existing CASS website URL, platform, content | No | Could not reach. See section 3 |
| Existing Grow Childcare website URL, platform, content | No | Could not reach. See section 3 |
| Search Console baselines for CASS and Grow | No | Not accessible. Needs client to grant access |
| Brand assets (logos, fonts, colours, photography) | No | As above |
| ChatGPT creative direction or commercial positioning documents | No | Only the summary in your message |

Your message itself is the only project source I have. I've treated it as the source for scope and creative direction, and nothing else.

## 2. Repositories and infrastructure inspected

### `rhyshume1997-alt/Rhyshume` (this checkout)

- **Public** repository. Rhys Hume's own agency website, static HTML/CSS, hosted on Vercel project `rhyshume`.
- No Lesley Manson, CASS, Grow or Wedding Crèche content. The childcare and wedding matches are invented portfolio concepts ("Sunny Hours Club" after school club, "Olive & Ivory" wedding photographer, an `after-school-club.html` concept). Their imagery appears to be AI-generated (`c-3e9a41b7d20f58c6/shots.html` lists image prompts). **None of it can be used as genuine photography for this client.**
- Reusable patterns, not code to share directly:
  - `api/contact.js` plus `api/_lib/antispam.js`: Vercel function, Resend email, Cloudflare Turnstile (fails closed), honeypot, per-IP rate limit, spam scoring with quarantine. `docs/anti-spam.md` says `antispam.js` is shared with the JNR site and must not be edited there. Copy the approach into the new project; don't link to this file.
  - `vercel.json` noindex headers for private paths. Same approach suits private prototypes.
  - Tests run with `node --test`, with `fetch` mocked. There's no `package.json`.
  - Self-hosted OFL fonts, including Great Vibes (a script face) with its OFL licence file.
- Installed design skills: the Emil Kowalski skill set (`.claude/skills`, MIT licence confirmed in `EMILKOWALSKI-LICENSE`, sources recorded in `skills-lock.json`).

### Other repositories (via `list_repos` and GitHub code search)

The project owner's other GitHub repositories (19 at the time) were searched for `creche`, `Clarkston`, `lanyard` and `Lesley`. Nothing project-related was found. **No existing repository for this project.** (Repository names left out of this copy for confidentiality.)

### Vercel (team `rhsys-projects`)

14 projects. None for CASS, Grow or Wedding Crèche Scotland. I didn't check the team's plan tier (Hobby or Pro). That matters, because Vercel's Hobby plan is for non-commercial use. See dependencies.

### Gmail (searched for project terms)

No relevant threads. Unrelated matches weren't opened. (Details left out of this copy for confidentiality.)

### Tooling in this container

| Tool | Status |
|---|---|
| Node 22.23.5, npm 10.9.9, pnpm 10.28.0 | Installed |
| Playwright 1.63.0 with Chromium | Installed |
| Impeccable | **Not installed in the project.** Verified separately, see below |
| axe-core, Lighthouse | Not installed. `@axe-core/playwright` 4.14.1 is on npm |
| Motion (`motion` on npm) | 14.14.0, MIT |
| Astro | 7.4.13 on npm |

### Impeccable verification

I installed it in an isolated scratch folder (`npm install impeccable@4.12.0 --ignore-scripts`). The repo wasn't touched.

- Package `impeccable` **4.12.0**, Apache-2.0, repository `github.com/pbakaus/impeccable`, binary `impeccable`.
- CLI commands confirmed from `--help`: `detect`, `ignores`, `help`, `install`, `link`, `update`, `check`, `telemetry`, `login`, `logout`, `taste`, `context`, `whoami`, `status`, `walkthrough`, `world`, `health`, `foundations`.
- `detect` options relevant to our gates: `--json`, `--sarif`, `--github`, `--viewport WxH` (default 1280x800), `--scope`, `--no-config`, `--no-inline-ignores`, `--report-unused-ignores`, `--list-rules`. Exit code 2 means findings, 1 means a target couldn't be scanned.
- Rule catalogue: 62 rules. Severities are `error` (2), `warning` (44) and `advisory` (16). The two `error` rules are `script-error` and `content-hidden-at-rest`.
- 25 agent skill commands, including `/audit`, `/critique`, `/polish`, `/harden`, `/typeset`, `/live`.
- **Overlay inspection:** the visual overlay is either the Impeccable Chrome extension or `/impeccable live` on a local dev server. The extension needs a real desktop browser, so it can't run in this headless container.
- **Safety finding:** the README says live mode's "Apply" can run `codex` or `claude` with approvals and sandboxing turned off (`--dangerously-bypass-approvals-and-sandbox` / `--permission-mode bypassPermissions`). Any session using live mode must set `IMPECCABLE_LIVE_COPY_AGENT=chat` or `off`.
- **Telemetry** is on by default (`impeccable telemetry status`). It says it sends no project names or code. For client work, set `IMPECCABLE_NO_TELEMETRY=1`.

## 3. Existing CASS and Grow websites: not inspected

**Blocked.** This environment's network policy only allows a short list of hosts. Direct requests and the fetch tool both failed for every public site, including Facebook, the Barrhead News and Google Sites. I couldn't load the existing websites, so I have no URL inventory, platform, sitemap or content capture.

I also don't know the domains. The candidates I tried (`clarkstonafterschoolservice.co.uk`, `growchildcare.co.uk` and others) were my own guesses, and I've confirmed none of them.

A web search (summary only, underlying pages not opened) returned these leads. **All unverified:**

- A Facebook page at `facebook.com/ClarkstonAfterSchool`.
- Food Standards Agency hygiene-rating entries named "Clarkston After School Service (Netherlee)" and "(Newton Mearns)". The summary also mentioned Giffnock, Eaglesham and Riverside.
- Barrhead News articles about a Newford Grove base after a planning appeal, replacing a Greenbank Church base.
- A summary claim that CASS has run since 2014, operates 5 services for 7 primary schools, with breakfast club from 7.45am and after-school care until 6pm.
- **No search result linked "Grow Childcare" to CASS.** The parent-brand relationship is only stated in your brief.

These go into the facts register as `unverified`, with the search summary as their source. They need client confirmation before any use.

### What's needed to finish the inspection

1. The live domains for CASS and Grow, and whether Wedding Crèche Scotland has a domain yet.
2. Those hosts added to this environment's allowed domains (cloud environment menu in the session title bar, then Edit, then Network access). Or run the URL capture from a machine with open internet access.
3. Search Console access for both properties (read-only is enough), granted by the client.
