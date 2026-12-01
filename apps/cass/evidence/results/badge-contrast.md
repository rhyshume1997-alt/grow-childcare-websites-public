# Staff badge text contrast, before and after the six green shades (1 Dec 2026)

Measured in Chromium on every text element of all six badges, front and back, on Designed and Mix, in the desktop rail (1440) and the phone carousel (390). The text colour comes from the computed style (with opacity) and the background from the real pixels with that text hidden, so gradients are included. The figure is the worst pixel. WCAG AA for normal text needs 4.5:1. Script: `evidence/measure-badge-contrast.mjs`. Raw rows: `badge-contrast-before.json`, `badge-contrast-after.json`.

Elements measured: 264 (after), 264 (before). Below 4.5:1 at the worst pixel: **16 before, 0 after**.

| Badge | Service | Before: worst | Before: element | After: worst | After: element | After: worst on the back | After: worst of the card text |
|---|---|---|---|---|---|---|---|
| 1 | Riverside | 6.33 | .lr-org (rail) | **6.33** | .lr-org (rail) | 6.68 (.lr-back-team) | 6.68 (.lr-back-team) |
| 2 | Carlibar | 3.54 | .lr-org (carousel) | **5.37** | .lr-org (carousel) | 6.68 (.lr-back-team) | 6.68 (.lr-back-team) |
| 3 | Netherlee | 3.51 | .lr-org (carousel) | **5.45** | .lr-org (carousel) | 6.68 (.lr-back-team) | 6.68 (.lr-back-team) |
| 4 | St Clare's and Calderwood Lodge | 4.07 | .lr-org (carousel) | **4.97** | .lr-org (carousel) | 6.64 (.lr-back-team) | 6.64 (.lr-back-team) |
| 5 | Eaglesham | 6.16 | .lr-org (carousel) | **4.99** | .lr-org (carousel) | 6.68 (.lr-back-team) | 6.68 (.lr-back-team) |
| 6 | Giffnock | 3.59 | .lr-org (carousel) | **4.81** | .lr-org (carousel) | 6.68 (.lr-back-team) | 6.68 (.lr-back-team) |

Before, the organisation line in the header (`.lr-org`) was under 4.5:1 on four of the six badges because the header gradient is lighter at the top. After, the six headers are darker greens and every element on every badge is at or above 4.5:1; the lowest value is 4.81.

## Colours (strap tone and header colour)

| Badge | Strap and edge | Header (deep) |
|---|---|---|
| 1 Riverside | #263f35 | #1b2d25 |
| 2 Carlibar | #355f47 | #223a2b |
| 3 Netherlee | #2f5f58 | #1d3a33 |
| 4 St Clare's and Calderwood Lodge | #5a7d47 | #274227 |
| 5 Eaglesham | #497a66 | #264135 |
| 6 Giffnock | #6b8456 | #2a4430 |
