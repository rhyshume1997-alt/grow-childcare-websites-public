# The 60/30/10 palette

Neon's palette, approved by Rhys on 13 Dec 2026. Built on branch `wedding/palette-60-30-10` from the dual-offer branch
(40046ed). Only colours changed: layout, type, copy, spacing and geometry are all the same, and every page is the same height as
before. Plain keeps its own navy palette.

## The colours

| Share | Role | Colour |
| --- | --- | --- |
| 60 | Page | `#faf5ed` |
| 60 | Cards and forms | `#fffcf8` |
| 60 | Text (ink), soft text | `#3e312b`, `#63534b` |
| 30 | Quiet bands, hero ledge | `#f2e8dc`, `#efe3d5` |
| 30 | Warm bands (envelope, Five promises, What happens next); decoration | `#f5e6dc`; `#ecd2c4` |
| 30 | Trust bands (Meet the people, the credentials); decoration | `#e9eee8`; `#7e9285` |
| 10 | Buttons, focus rings, active states, the dark banner; hover | `#354b43`; `#293b34` |
| 10 | Button text on sage; secondary button hover | `#faf5ed`; `#e9eee8` |
| 10 | Links, promise numerals, eyebrows | `#8f513d` |
| 10 | Hairlines, stationery borders, the W seal (with ink inside) | `#c8a96e` |

Gold `#c8a96e` is never text: it's only 4.18:1 on the sage. Any gold-looking text uses `#7d5e2a`.

## Where they live

- `src/styles/system.css`: the shared `--ui-*` tokens for Designed and Mix, plus the press colours and the focus ring.
- `src/styles/theme-mix.css`: the `--s-*` tokens.
- `src/styles/site.css`: the Designed palette and the trust band for the team section.
- `src/styles/experiment.css`: the stationery suite, the bands, the banner and seal, and the footer.
  - The footer is the ink board with a gold hairline.
- `src/styles/one.css`: footer hairlines and the form fields.
  - Field borders use `--s-field`, so they stay above 3:1.
- Components: the experiment label (muted ink on Designed and Mix; Plain unchanged), the thistle, the seating board's
  shadows and peg, and the downloadable date card.

## Contrast

`tests/palette.spec.mjs` checks every pair above, including hover, focus and pressed states. It also checks the tokens as the
browser applies them. Finally, it sweeps every piece of visible text on the home page, the three service pages, Our childcare
and Enquire, comparing each with the surface behind it.

The lowest text pairs:

| Pair | Ratio |
| --- | --- |
| Gold-ink text on the hero ledge | 4.74:1 |
| Terracotta on the hero ledge | 4.87:1 |
| Ink inside the gold seal | 5.57:1 |
