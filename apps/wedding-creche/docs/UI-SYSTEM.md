# One interface system for Plain, Designed and Mix

Rhys, 30 Nov 2026: buttons, boxes and markers looked inconsistent, so they're now set by one shared file, `src/styles/system.css`. It sits above each version's own stylesheet: `site.css` is in the `designed` cascade layer, and `simple.css` plus the themes are in `simple`. Its rules apply the same way on all three versions, and each version only supplies its colours through the `--ui-*` tokens.

| Part | The rule |
|---|---|
| Buttons | **Types:** two only. Primary is solid; secondary is outlined in the same colour.<br>**Size:** 48px minimum height, 6px radius, the same padding, weight 600, 1px border.<br>**Arrow:** a button that goes to another page ends with "→"; one that acts on the page doesn't.<br>Side-by-side buttons share a height. |
| Press feedback | **Hover:** a darker fill.<br>**Press:** moves down 1.5px, with a shorter shadow and a darker fill, over 100ms ease.<br>**Focus:** a 3px focus ring for keyboard users.<br>**Haptics:** a 10ms vibration on a touch press where `navigator.vibrate` exists (`src/components/PressFeedback.astro`, one delegated listener, about 500 bytes). Never on disabled buttons, never with reduced motion, and no sound.<br>**Reduced motion:** no movement; the darker fill still shows the press. |
| Boxes and cards | 1px border, 6px radius, one padding scale and no shadow.<br>No frame inside a frame: no inner outlines, inset shadows, double rules or stacked sheets.<br>Inside a card, a calendar or success card becomes a tinted panel.<br>Cards in a row are equal width, with their buttons or prices lined up at the foot. |
| Markers | One small pill on all three versions: Grow's amber tint and dark ink, no border, 0.78rem, weight 600. No dashed boxes and no dotted underlines.<br>The Clean view hides every marker; Notes adds the outlined notes. |
| Link rows | `.text-link` on all three versions: weight 600, a 1px underline and the same "→". |
| Tap targets | Everything that isn't a link inside a sentence is at least 44px: nav, footer, breadcrumbs, the version bar, the review-view options, checkboxes, calendar days and FAQ questions. |
| Script font | Short display words only, at most four words or 28 characters. The longer menu title, the audience labels and "Which parts of the day?" are set in the serif. |

**Illustrations** keep their own drawing: the envelope, the table-plan board, the keepsake prints, the order-of-service booklet and the guestbook photo corners.

**Plain** has no shadows apart from the 2px button ledge (which is the press feedback), no web fonts and no decoration.

**Checks:**
- `tests/ui-system.spec.mjs` checks every page of all three versions at 390 and 1440: buttons, boxes, markers, tap targets, the script font, the press, focus, reduced motion and haptics. It's part of the app test run.
- `tests/ui-audit.mjs` prints the full measurements.
- Before-and-after images are in `docs/evidence/ui-system/`.
