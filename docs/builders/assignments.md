# Builder assignments

**The scaffold and ownership are confirmed by the lead as of commit `lead/scaffold` (2026-11-28).** Builders may start private prototype work in their own folder only.

| Builder | Session model (source pack) | Branch | Worktree (if on one machine) | Owns | Preview port | Brief |
|---|---|---|---|---|---|---|
| Wedding Crèche Scotland | Opus, high effort | `wedding/review-fixes` (active, rebased). `wedding/foundation` is kept unchanged as history: no force-push | `../gcw-wedding` | `apps/wedding-creche/**` | 4301 | `docs/briefs/wedding-creche-scotland.md` and `docs/source-pack/original/Wedding builder.md` |
| CASS | Sonnet, high effort | `cass/review-fixes` (active, rebased onto b24c362). `cass/foundation` is kept unchanged as history | `../gcw-cass` | `apps/cass/**` | 4302 | `docs/briefs/cass.md` and `docs/source-pack/original/CASS builder.md` |
| Grow Childcare | Sonnet, medium effort | `grow/review-fixes` (active, rebased onto b24c362). `grow/foundation` is kept unchanged as history | `../gcw-grow` | `apps/grow/**` | 4303 | `docs/briefs/grow-childcare.md` and `docs/source-pack/original/Grow builder.md` |

**Base branch:** until the owner merges `lead/scaffold` into `main`, branch from `origin/lead/scaffold`. After the merge, move onto `main` (exact commands in `branch-and-worktree-instructions.md`).

Read order for every builder:

1. `docs/source-pack/original/START HERE.md`
2. Your source pack brief
3. `docs/architecture.md`
4. `docs/prototype-scope.md`
5. `docs/standards/technical-standards.md`
6. Your brief in `docs/briefs/`
7. `facts/business.yaml`

The CASS builder also reads `docs/discovery/cass/`. The Grow builder also reads `docs/discovery/grow/`.

Where the source pack brief and the lead's brief differ: the **source pack brief wins on creative direction, content and pages**. The **lead's brief and the standards win on paths, packages, tests and safety**.

## Review log

| Date | Branch and commit | Result |
|---|---|---|
| 2026-11-29 | `wedding/foundation` c9df59b | Approved with fixes: an unflagged booking-terms claim, breadcrumb markup on /enquire, and the Service description to check |
| 2026-11-29 | `grow/foundation` 26be6fc | Approved, no fixes needed |
| 2026-11-29 | `wedding/review-fixes` 0feeaee | All fixes verified. Approved. All gates pass when rebased onto c23d4c9 |
| 2026-11-29 | `cass/foundation` 89f00a1 | Approved with one fix: e2e JSON report written to a tracked file. Per-service facts promoted into the shared register (D-027) |
| 2026-11-29 | `wedding/review-fixes` 8d2da5a, 1fee832 | Report path fix approved. Lighthouse and accessibility-tree evidence added (builder-reported, scope checked) |
| 2026-11-29 | `grow/review-fixes` d13b371 | Rebase of the approved 26be6fc onto b24c362. apps/grow tree identical. Approved |
| 2026-11-29 | `cass/review-fixes` 7cd36f0 | Fix verified: no tracked file changes after full runs. One register (cass-facts.json deleted). CassFact accepted: it uses resolveForRender, and the footer legend explains the marks. Approved |
