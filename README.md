# grow-childcare-websites

## Built with Grok

This project was built mostly with [Grok](https://grok.com) by xAI, used for architecture, code generation and iteration, with ChatGPT and Claude used to finish and polish it.

Grow Childcare website family. **Private. Prototype stage.** Nothing here is deployed, connected to live email, or authorised for production.

| Site | App | Status of current live site |
|---|---|---|
| Wedding Crèche Scotland (new) | `apps/wedding-creche` | No site. Domain outstanding |
| Clarkston After School Service (update) | `apps/cass` | clarkstonafterschool.com, GoDaddy, 5 URLs captured |
| Grow Childcare (update) | `apps/grow` | growchildcare.co.uk, GoDaddy, 1 URL captured. Domain ownership to confirm |

## Start here

1. `docs/source-pack/original/START HERE.md`, then `docs/architecture.md` and `docs/prototype-scope.md`.
2. `docs/builders/assignments.md`: who builds what, on which branch.
3. `docs/source-pack/README.md`: which source pack files are here (5 of 14) and which are missing.
4. `docs/plan/RECONCILIATION.md`: plan versus decisions.
5. `facts/business.yaml` and `facts/routing.yaml`: the shared source of truth.
6. `docs/standards/technical-standards.md`: stack, gates, Impeccable safety.
7. `ownership.json` and `docs/builders/branch-and-worktree-instructions.md`: who edits what, and how.
8. `docs/briefs/`: one brief per builder.

## Commands

```bash
pnpm install
pnpm build
pnpm test:unit
pnpm check
pnpm test:e2e
pnpm gate:impeccable
```

`pnpm check` runs the facts, copy, SEO and Impeccable safety checks. Run `pnpm build` before `pnpm test:e2e` and `pnpm gate:impeccable`. Run Impeccable only through `pnpm gate:impeccable`, `pnpm impeccable:live` or `tools/impeccable-guard/run.sh`. Live mode uses `IMPECCABLE_LIVE_COPY_AGENT=chat` and is never run directly.
