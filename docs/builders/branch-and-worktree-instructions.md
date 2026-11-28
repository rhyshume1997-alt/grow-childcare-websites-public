# Branch and worktree instructions for the three builders

These are exact. Follow them in order. If anything here conflicts with your brief, stop and ask the lead.

## Before any builder starts (lead and project owner)

1. The scaffold branch `lead/scaffold` is reviewed and merged into `main` by the project owner. **Builders branch from `main` only once it contains the scaffold.** Check:
   ```bash
   git log --oneline -1 origin/main -- packages/config/index.mjs
   ```
   If that prints nothing, the scaffold isn't on `main` yet, so don't start.
2. Each builder session has `rhyshume1997-alt/grow-childcare-websites` attached, and nothing else of this project's.
3. Never touch `rhyshume1997-alt/Rhyshume` (the public agency site) from a builder session.

## Ownership (enforced in CI by `pnpm check:ownership`)

| Builder | Branch prefix | Owned path | Local preview port |
|---|---|---|---|
| Wedding Crèche Scotland | `wedding/` | `apps/wedding-creche/**` | 4301 |
| CASS | `cass/` | `apps/cass/**` | 4302 |
| Grow Childcare | `grow/` | `apps/grow/**` | 4303 |

All three may also change `pnpm-lock.yaml`, but only as a side effect of adding a dependency to their own app's `package.json`.

## Option A: separate cloud sessions (the normal case)

Each builder session runs this once:

```bash
git clone https://github.com/rhyshume1997-alt/grow-childcare-websites
cd grow-childcare-websites
git switch -c <prefix>/<topic> origin/main      # e.g. cass/service-directory
pnpm install --frozen-lockfile
pnpm test:unit && pnpm check:impeccable-safety  # both must pass before you write anything
```

## Option B: one machine, three worktrees

Run from the main clone (the lead's, or yours):

```bash
git fetch origin
git worktree add ../gcw-wedding -b wedding/foundation origin/main
git worktree add ../gcw-cass    -b cass/foundation    origin/main
git worktree add ../gcw-grow    -b grow/foundation    origin/main
```

Then in each worktree:

```bash
pnpm install --frozen-lockfile
```

Each worktree has its own `node_modules`. Run each app's preview on its own port (table above), so the three never collide.

To remove a worktree when its branch has merged:

```bash
git worktree remove ../gcw-cass
git branch -d cass/foundation
```

## First branch names (suggested)

- Wedding: `wedding/foundation` (identity, tokens, layout), then `wedding/seating-board`, then `wedding/rsvp-enquiry`
- CASS: `cass/foundation`, then `cass/service-directory`, then `cass/lanyard` (only once the component and its licence are supplied)
- Grow: `grow/foundation`, then `grow/two-routes`, then `grow/wedding-overlap-map` (the document only. No redirects go live)

## Daily loop

```bash
git fetch origin
git rebase origin/main                         # keep your branch current; never merge main into it
pnpm --filter @grow/app-<site> dev             # wedding-creche | cass | grow
pnpm --filter @grow/app-<site> build
GROW_APP=<site> pnpm test:e2e                  # your site, all five viewports
GROW_APP=<site> pnpm gate:impeccable           # always through the guard
pnpm check
pnpm check:ownership origin/main               # must pass before you push
git push -u origin <prefix>/<topic>
```

Open a pull request into `main` and ask the lead to review. **Never merge your own pull request.** Never push to `main`. Never force-push a branch someone else has pulled.

## Hard rules in every builder session

- Edit only your owned path. Need a shared change? Use `apps/<site>/SHARED-REQUESTS.md`. Need a fact? Use `apps/<site>/FACTS-NEEDED.md`.
- **Impeccable:**
  - Only through `pnpm gate:impeccable`, or `sh tools/impeccable-guard/run.sh <command>`.
  - Never run `impeccable live` or `/impeccable live`. Never set `IMPECCABLE_LIVE_COPY_AGENT` to anything but `off`.
  - Never add an `impeccable:manual-edit-validate` script.
  - `.claude/settings.json` blocks these, so don't weaken it.
- **Enquiries stay simulated.** No email provider, no API keys, no stored submissions, no automatic follow-ups.
- **No deployments.** No `vercel --prod`. No domains, no DNS. Each app's `vercel.json` keeps `noindex` and keeps `main` deployments disabled.
- No real staff names or photos, and no photographs of children, until consent is recorded in the facts register.
- The CASS discovery branch on the public `Rhyshume` repo is evidence only. Never merge it anywhere, and never push this project's files to `Rhyshume`.
