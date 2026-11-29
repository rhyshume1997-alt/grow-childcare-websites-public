# Evidence

All screenshots are real renders of the built site in Chromium, taken by `capture.mjs`. None are mock-ups.

| Folder or file | What |
|---|---|
| `screenshots/<page>-<width>.jpg` | Full page, five existing URLs, at 360, 390, 768, 1440 and 1920 wide (JPEG, quality 86) |
| `screenshots/state-directory-riverside-open-*.png` | A deep link (`/our-services#riverside`) opening a service |
| `screenshots/state-directory-keyboard-focus-*.png` | Keyboard focus on a service row |
| `screenshots/state-enquiry-error-*.png`, `state-enquiry-simulated-success-*.png` | The enquiry form's error and simulated acknowledgement |
| `screenshots/state-no-javascript-directory-*.png` | The directory with JavaScript off |
| `screenshots/preview-noticeboard-demo-*.png` | The noticeboard treatment with blank, labelled frames (preview build only) |
| `results/gates-summary.txt` | Output of every gate in the final run |
| `results/e2e-cass.json` | Playwright results for the CASS tests (copied by hand from `reports/cass-e2e/results.json`) |
| `results/impeccable-gate.json` | Impeccable detector results per page and viewport |
| `results/performance-<width>.json` | Lab layout shift, paint time and transfer size |
| `results/directory-aria-snapshot-390.txt` | The directory's accessibility tree |
| `font-comparison/` | Manrope against DM Sans on the real hero copy |
| `copy-as-built.md` | The exact text of every page, with marks |

Test runs write to the ignored `reports/cass-e2e/`, so a run never changes a tracked file. When refreshing the evidence, copy `results.json` to `results/e2e-cass.json`, and `performance-*.json` and `directory-aria-snapshot-390.txt` into `results/`.

Regenerate: `pnpm build:cass && node apps/cass/evidence/capture.mjs --states && node apps/cass/evidence/extract-copy.mjs`.
