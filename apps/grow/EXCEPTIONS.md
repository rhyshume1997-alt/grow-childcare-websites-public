# Grow: intentional exceptions (proposed, owner approval needed)

The lead has recorded this in `docs/exceptions.md` under "Findings counted by design (not suppressed)".

| Rule | Page | Viewport | Reason | Status |
|---|---|---|---|---|
| `cream-palette` (warning) | 19 of the 35 page and viewport checks (it was 35 of 35 before the deeper green sections) | various | The owner's brief specifies warm chalk (`#FAF7F0`) and pale eucalyptus as page tones. The detector flags a warm off-white page background as a default. It is counted inside the seven-finding budget, not hidden, and no rule is ignored or disabled. I did not change the page background to avoid it | Proposed. Owner to approve |

No `impeccable ignores` entries are used. After the creative revision, no page and viewport has more than this one finding, 16 of 35 have none, and raw and configured counts are identical.

## Revision 9: Mix uses the same chalk page colour
The Mix version keeps Grow's proposed chalk palette (#faf7f0), so the detector reports `cream-palette` on its pages, as on Designed. Same reason, same exception. The Plain version is on white and has no finding.
