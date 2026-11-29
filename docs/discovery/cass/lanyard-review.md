# TeamLanyardRail: lead review (2026-11-28)

Source: `docs/source-pack/original/sources/TeamLanyardRail original component prompt.txt`. That's the 21st.dev-style integration prompt, with the component (`team-lanyard-rail.tsx`) and a demo (`demo.tsx`). It was reassembled from four pasted parts. The parts join without gaps (the code runs on continuously across each boundary). The size is 63,356 bytes with normal (LF) line endings, against 64,645 in the manifest. With Windows (CRLF) endings plus a 3-byte UTF-8 byte-order mark, it would be exactly 64,645. So the content looks complete and only the encoding differs (an inference, but an exact fit).

**Status update 2026-11-29: licence reported as MIT (author DHxWhy) by the owner, so it may be used (D-028). The CASS builder's port is on `cass/lanyard`, with the notice in `apps/cass/THIRD-PARTY-NOTICES.md`.** Original status: not integrated. Don't copy it into `apps/cass` until its licence is confirmed (CASS brief: "Verify licence before reuse; if unavailable, do not integrate it into deliverable production code"). The directory, the static staff list and their own accessible interaction can go ahead without it.

## Origin and licence

- The prompt's format and its demo images (`cdn.21st.dev/assets/mirror/...`) point to 21st.dev. The prompt names **no author and no licence**. 21st.dev components are published by individual authors under their own licences, so the component page and its author have to be checked.
- **To verify:** the component's 21st.dev page URL, the author, the licence text, and whether commercial client use and modification are allowed. Then record it in `apps/cass/ASSET-LICENCES.md`. I haven't fetched 21st.dev (it isn't on this environment's allowlist, and I don't have the page URL).
- The demo portraits are third-party images and **must never be used**. The prompt's instruction to fill images with Unsplash stock is overridden by START HERE and the CASS brief.

## Dependencies and fit with our stack

- **Runtime:** React only (`import * as React`). No other npm packages. Icons are inline SVG, so lucide-react isn't needed. `"use client"` has no effect in Astro and can be dropped.
- **Styling:** Tailwind utility classes plus shadcn theme tokens (`--color-chart-1` to `5`, `--color-muted-foreground`, `--color-card`, `--color-border`, `--color-ring`, `--color-background`, `--color-foreground`, `--color-muted`). It also uses `color-mix(in oklab, …)` (Safari 16.2 or later). **Our scaffold has no Tailwind.** Options for the CASS builder:
  - (a) add Tailwind v4 to `apps/cass` only (an app-local dependency, allowed by ownership rules)
  - (b) port the classes to `apps/cass` CSS

  Either way, map the tokens to the CASS palette.
- **Mounting:** as a React island (`client:visible`). The first render has a width of 0, so every badge stacks at x=0 until it measures, which causes **layout shift on hydration**. Server-render the static staff list (names, roles, service, contact) as the real content, and let the island take over inside a container with reserved height. Without JavaScript, or with reduced motion, the list stays.

## Must change before any use (from the briefs and copy rules)

| Item in the code | Why | Change |
|---|---|---|
| `qrPath`, `barcode`, the 9-digit `digits` | Fake QR codes, barcodes and IDs (CASS brief) | Remove from `BadgeFaces` |
| `autoplay` (the demo passes `true`) | Brief: autoplay off | Never pass `autoplay` |
| `LANYARD_DEMO_TEAM`, the demo heading, caption and "We're hiring" button | Demo data | Replace with approved staff from the facts register. Until approved, use clearly fictional placeholders, with no photos |
| ``line1 = `${person.name} — ${person.role}` `` | **Em dash**, which the copy rules forbid | Use a comma: `${person.name}, ${person.role}` |
| `DEFAULT_LABELS.flip` "Click or press Enter…" | Wrong word on touch devices | For example "Tap or press Enter to turn the badge over" |
| Contact links only on the badge back | Brief: direct service contact outside the interaction | Keep the contact actions in the HTML list outside the component |
| Initial sway on mount (impulses on load) | Motion nobody asked for | Keep it off, or very subtle. It's already disabled under reduced motion |

## Accessibility and behaviour to test (CASS brief list)

- **What's already there:**
  - Roving tabindex across the badges.
  - Arrow keys, Home and End move between badges. Enter or Space flips a badge (`aria-pressed`), and Esc turns it back.
  - ArrowDown "tugs" a badge.
  - An `aria-live` caption.
  - The bio is read out only when a badge is flipped (`sr-only`).
  - Reduced motion is detected and snaps every animation to its end state.
- **Risks to test:**
  - Touch "pull" uses vertical drags while the stage has `touch-pan-y`. The browser may take vertical pans for scrolling and cancel the pull. Check that page scrolling is never trapped.
  - Focus visibility on the flipped back.
  - Screen reader output of `aria-roledescription="lanyard rail"`.
  - Contrast of the muted text on the badge.
  - Frame rate on a throttled CPU. The animation loop stops once the badges settle, which is good.
- Then run the CASS gates at 360, 390, 768, 1440 and 1920.
