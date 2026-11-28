# grow-childcare-websites

Grow Childcare website family. **Private. Prototype stage.** Nothing here is deployed, connected to live email, or authorised for production.

| Site | App | Status of current live site |
|---|---|---|
| Wedding Crèche Scotland (new) | `apps/wedding-creche` | No site. Domain outstanding |
| Clarkston After School Service (update) | `apps/cass` | clarkstonafterschool.com, GoDaddy, 5 URLs captured |
| Grow Childcare (update) | `apps/grow` | growchildcare.co.uk, GoDaddy, 1 URL captured. Domain ownership to confirm |

## Start here

1. `docs/plan/RECONCILIATION.md`: what's decided, and what's still pending.
2. `docs/source-pack/README.md`: **the source pack (START HERE.md) hasn't arrived yet.**
3. `facts/business.yaml` and `facts/routing.yaml`: the shared source of truth.
4. `docs/standards/technical-standards.md`: stack, gates, Impeccable safety.
5. `ownership.json` and `docs/builders/branch-and-worktree-instructions.md`: who edits what, and how.
6. `docs/briefs/`: one brief per builder.

## Commands

```bash
pnpm install
pnpm build
pnpm test:unit
pnpm check
pnpm test:e2e
pnpm gate:impeccable
```

`pnpm check` runs the facts, copy, SEO and Impeccable safety checks. Run `pnpm build` before `pnpm test:e2e` and `pnpm gate:impeccable`. Run Impeccable only through `pnpm gate:impeccable` or `tools/impeccable-guard/run.sh`. Never use live mode.
