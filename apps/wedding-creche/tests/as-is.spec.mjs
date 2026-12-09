// Rhys, 8 Dec: Lesley sees the site "as is". With the review markers off (the default build), every page is the Clean view for
// everyone: no prototype bar or review switch, no flags or pills, no "to follow" text, unpublished prices left out, and placeholder
// photographs as plain neutral boxes. The pages stay noindex. WCS_REVIEW_MARKERS=1 builds the markers back in (src/lib/markers.ts).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MARKERS, asIsOnly } from './markers.mjs';

const APP = fileURLToPath(new URL('../', import.meta.url));
const DIST = `${APP}dist/`;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
const pages = () => walk(DIST).filter((f) => f.endsWith('.html')).map((f) => [f.slice(DIST.length), fs.readFileSync(f, 'utf8')]);
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const MARKER_TEXT = /to follow|To confirm with Lesley|\((Unverified|Proposed, awaiting approval|Missing, to be supplied|Held back until confirmed|Conflicting sources, needs a decision)\)|Private prototype|Not for publication|Review view|Flags are hidden/;

test.describe('As is: the default build', () => {
  test('every page is the Clean view, with no prototype bar, review switch, flag, pill or "to follow" text', () => {
    asIsOnly();
    for (const [file, html] of pages()) {
      expect(html, file).toMatch(/<html[^>]*\sdata-view="clean"/);
      expect(html, file).not.toMatch(/class="proto-bar|class="view-switch|data-view-option|class="fact-flag|class="to-confirm|data-photo-marker|data-to-confirm/);
      expect(html, `${file}: the review-view script isn't sent`).not.toContain("'wcs-view'");
      expect(visibleText(html), file).not.toMatch(MARKER_TEXT);
    }
  });

  test('the pages stay noindex', () => {
    asIsOnly();
    for (const [file, html] of pages()) expect(html, file).toMatch(/<meta name="robots" content="noindex/);
    expect(fs.readFileSync(`${DIST}robots.txt`, 'utf8')).toMatch(/Disallow: \/\s*$/m);
    expect(fs.readFileSync(`${APP}vercel.json`, 'utf8')).toContain('"X-Robots-Tag"');
  });

  test('the home page: package names with no price marker, no note to Lesley, and plain boxes for photographs', async ({ page }) => {
    asIsOnly();
    await page.goto('/');
    const packages = page.locator('.s-packages h3');
    await expect(packages.first()).toHaveText('Starter package');
    for (const t of await packages.allInnerTexts()) expect(t).not.toContain('|');
    await expect(page.locator('#booking-title')).toHaveCount(0); // Rhys's "Booking your date" held only the note to Lesley
    await expect(page.locator('#book-your-date')).toBeVisible();
    for (const box of await page.locator('[data-photo-placeholder]').all()) {
      await expect(box).toHaveText('');
      await expect(box).toHaveAttribute('aria-hidden', 'true');
      await expect(box.locator('svg, img')).toHaveCount(0);
    }
    expect(await page.locator('[data-photo-placeholder]').count()).toBe(0); // Design Experiment Rev 1: no empty photo frames at all (no approved photos yet)
    await expect(page.locator('main')).not.toContainText(/photograph to come|will go here/);
  });

  test('Our childcare lists the menu without price markers, and facts carry no flags', async ({ page }) => {
    asIsOnly();
    await page.goto('/mix/our-childcare');
    const menu = page.locator('#little-guest-experience');
    await expect(menu).toContainText('Starter package');
    await expect(menu.locator('.s-price')).toHaveCount(0);
    await expect(menu).not.toContainText('Proposed name');
    expect(await page.locator('[data-fact]').count()).toBeGreaterThan(0); // the register is still behind every fact
    await expect(page.locator('.fact-flag')).toHaveCount(0);
  });

  test('a ?view= link changes nothing: there is no review switch to open', async ({ page }) => {
    asIsOnly();
    await page.goto('/?view=annotated');
    await expect(page.locator('html')).toHaveAttribute('data-view', 'clean');
    await expect(page.locator('.proto-bar')).toHaveCount(0);
  });
});

test.describe('With WCS_REVIEW_MARKERS=1', () => {
  test('the prototype bar, the review switch and the markers are all back', async ({ page }) => {
    test.skip(!MARKERS, 'only in a build with the review markers on');
    await page.goto('/');
    await expect(page.locator('.proto-bar')).toBeVisible();
    await expect(page.locator('[data-private-slot]').first()).toHaveText(/to follow/);
    await expect(page.locator('[data-to-confirm]')).toHaveCount(1);
    await expect(page.locator('[data-photo-marker]')).toHaveText('Photo to follow');
  });
});
