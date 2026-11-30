# Shared package change requests: Grow

Don't edit `packages/**`. Describe the change here and tell the lead. Work around it inside this app with a `TODO(shared-request)` comment.

| Package | What and why | Proposed API | Date | Status |
|---|---|---|---|---|
| docs (`docs/exceptions.md`) | Record the proposed `cream-palette` exception from `apps/grow/EXCEPTIONS.md`. The brief mandates cream. It's counted, not suppressed | One table row, owner approval | 2026-11-29 | Open |
| `@grow/facts` `<Fact>` | A fact inside an `<h1>` puts the flag text in the heading's accessible name. I styled it as a small block, but a `flagLabel` prop or `aria-describedby` flag would be cleaner | `flag="description"` option | 2026-11-29 | Open. Low priority |
| `@grow/testing` | Shared e2e only reaches `/` for interaction tests. Fine for Grow, which has the form on Home, but pages with forms elsewhere can't be covered | Optional `formPath` in site metadata | 2026-11-29 | Open. FYI |
| `packages/testing` | Grow-specific tests live in `apps/grow/tests` with `apps/grow/playwright.config.mjs`, because the shared config only reads `packages/testing/e2e`. Lead may want CI to run them | Add a CI step: `pnpm exec playwright test -c apps/grow/playwright.config.mjs` | 2026-11-29 | Open |
| `@grow/testing` copy lint | `check:copy` reads every string in `apps/<site>/src/**/*.mjs` as visible copy, so SVG path data in a generator raised four "long sentence" warnings. Worked around by keeping the illustration generator in `apps/grow/lib/` (outside `src/`). | Skip strings that contain no letters outside path commands, or lint only `.astro` and `.md` for text | 2026-11-29 | Open. FYI, low priority |

## Enquiry routes for the recruitment and professional revision (for the lead)
Grow now keeps its own routing table in `apps/grow/src/data/enquiry.mjs` (simulated, recipients configurable). Please mirror these into `facts/routing.yaml` under `grow` when convenient, so the shared register stays the single source:
`general` and `professional` -> office administration; `recruitment` and `training` -> HR. All inboxes are missing until the client supplies them. The professional route's recipient is proposed. No shared code was changed.
