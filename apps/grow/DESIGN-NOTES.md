# Grow: design notes

## Concept: Room to Grow

Warm cream, muted botanical green, deep forest type, generous space, no photography clichés. One idea carries the page: a single stem that divides into one branch per service.

| Token | Value | Use |
|---|---|---|
| Cream / paper / band | `#f6f0e2` / `#fbf8f0` / `#ece4d0` | Backgrounds |
| Deep forest | `#1e3b2e` | Text, primary button, footer |
| Forest 2 | `#2f5441` | Hover, secondary text (contrast above 7:1 on cream) |
| Moss | `#4f7a5c` | Illustration and ornament only, never small text |
| Flag | `#f3e3a7` on `#4a3500` | Anything not confirmed |

Type: **Quicksand** (variable, weight 500 body, 600 headings) and **Italiana** for the wordmark only. Both are the current Grow site's own faces, self-hosted from `@fontsource`, SIL OFL 1.1. See `COPY-REVIEW.md` item 6: Lesley's preference needs confirming.

## The growth mechanism

- `src/data/services.mjs` is the only place a service is defined. The hero routes, service cards, footer, enquiry chooser, route nudge and the illustration all read it.
- **To add a service:** add one object to `RAW` and its site to `@grow/config`. The stem gets another branch, spaced evenly, and a card appears. Nothing else changes. (A test asserts one branch per service.)
- Wide screens: an SVG stem whose branch tips sit over each card column. Narrow screens: a CSS stem down the left of the stacked cards with a branch to each. Both are decorative and `aria-hidden`.
- **Links never depend on it.** The hero routes are real links in the first HTML. The illustration draws once, when it first scrolls into view (about 1.5 seconds), and doesn't replay. With reduced motion, or no JavaScript, it simply shows complete. There is no animation before any call to action.

## Motion

Restrained: one drawing, a 160ms colour change on buttons, a 97% press scale, and a 220ms nav underline. Easing is a strong ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`). Only transform, opacity and clip-path are animated. Reduced motion removes all of it (tested).

I tried dash-drawing the SVG paths first. Frame captures showed broken dashes, because `pathLength` dashes don't work with `non-scaling-stroke`, which this stretched SVG needs. I replaced it with a top-down reveal. Frames: `evidence/screenshots/growth/`.

## Inspiration and licences (honest account)

- **Consulted:** the Emil Kowalski design-engineering skill in this workspace (a local write-up of his approach). I reviewed my motion against it and made three fixes (see `TEST-EVIDENCE.md`). It is reference only. No text or code was copied.
- **Not consulted: Motion (motion.dev), 21st.dev and Tobias Donadon.** Those hosts return 403 from this sandbox's proxy allowlist, and I didn't try to get around it. Nothing from them is used. **That review is still open** and needs someone with access, or the hosts added to the allowlist.
- No animation library is installed. The drawing is plain CSS plus a small IntersectionObserver. If Motion is ever added, it stays optional: links and static states must work without it, reduced motion must be respected, and its licence goes in `ASSET-LICENCES.md` first.
- Review against the skill, in short:

| Before | After | Why |
| --- | --- | --- |
| Hover styles applied on every pointer | Inside `@media (hover: hover) and (pointer: fine)` | Touch devices fire hover on tap and leave it stuck |
| Leaf stagger 120 ms, mobile 250 ms | 80 ms, mobile 150 ms | Long staggers feel slow |
| Leaves grew from `scale(0.2)` | `scale(0.5)` with opacity | Nothing grows from almost nothing |
| Kept as is | Strong ease-out, no `transition: all`, 160 ms button press at `scale(0.97)`, drawing once on first view | Matches the guidance. The 1.5 s drawing is a rare, explanatory, first-view motion, which the guidance allows to run longer |
| Kept as is | Reduced motion removes all motion and shows the finished state | The guidance allows gentle fades under reduced motion. I chose zero because the drawing has no meaning to preserve |
- Dependencies added: `@fontsource-variable/quicksand`, `@fontsource/italiana` (OFL 1.1). Recorded in `ASSET-LICENCES.md`.
- The leaf and sprout shapes are drawn by hand for this project.

## Known limits

- No photography, so the photo slots are marked placeholders. The page will need real images to feel finished.
- The wedding link is absent until its domain exists, which leaves that card with an explanatory note.
- Amber flags make the prototype noisier than the real site will be. They disappear as facts are verified.
