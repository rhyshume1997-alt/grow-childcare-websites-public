// Which build is being tested (Rhys, 8 Dec: Lesley sees the site "as is"). By default a build is the Clean view for everyone, with
// no flags, pills or "to follow" text; WCS_REVIEW_MARKERS=1 builds the review markers back in. The tests read the built home page,
// so they always match the build they're given. Run the suite on both builds (see docs/HOME-COPY.md).
import { test } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const home = fs.readFileSync(fileURLToPath(new URL('../dist/index.html', import.meta.url)), 'utf8');
export const MARKERS = !/<html[^>]*\sdata-view="clean"/.test(home);
export const markersOnly = () => test.skip(!MARKERS, 'the review markers are off in this build (WCS_REVIEW_MARKERS=1 turns them on)');
export const asIsOnly = () => test.skip(MARKERS, 'checks the default "as is" build');
