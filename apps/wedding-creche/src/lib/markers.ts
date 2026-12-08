// The review markers (Rhys, 8 Dec 2026): Lesley sees the site "as is". By default every build is the Clean state for everyone:
//  - no prototype bar or review-view switch, and no "Private prototype" line in the footer;
//  - no fact flags or pills, and no "to follow" text (unset prices and the email are left out, notes to Lesley aren't shown);
//  - placeholder photographs are plain neutral boxes.
// The markers are all still in the code and the fact register. One private build setting brings them back for review:
//   WCS_REVIEW_MARKERS=1
// Server-side only (it reads the build environment). The production guard is unaffected: unverified facts and notes to
// Lesley still block a production build whatever this says. Pages stay noindex on every preview (vercel.json, robots.txt).
type Env = Record<string, string | undefined>;
export const reviewMarkers = (env: Env = process.env): boolean => env.WCS_REVIEW_MARKERS === '1';
export const MARKERS: boolean = reviewMarkers();
