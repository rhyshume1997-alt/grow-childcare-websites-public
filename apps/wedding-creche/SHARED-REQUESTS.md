# Shared package change requests: Wedding Crèche

Don't edit `packages/**`. Describe the change here and tell the lead. Work around it inside this app with a `TODO(shared-request)` comment.

| Package | What and why | Proposed API | Date | Status |
|---|---|---|---|---|
| `@grow/facts` | `<Fact>` can't render one item of a list fact. `wedding_creche.supporting_lines` holds two separate lines (the hero support line and the RSVP heading). Workaround: `src/components/FactItem.astro` calls `resolveForRender` (so the production guard still applies) and copies the `<Fact>` markup and flag labels | `<Fact path="wedding_creche.supporting_lines" index={0} />` | 2026-11-29 | Closed 2026-11-29: lead added `index` to `<Fact>` (eddcecb). `FactItem.astro` removed |
