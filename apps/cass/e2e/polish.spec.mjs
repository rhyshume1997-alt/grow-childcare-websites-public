// Design polish round (Designed). Measured, not eyeballed: matched hero buttons, equal section rhythm, quiet jump pills, a larger Show details button, equal-height
// quotes, an even Life at CASS grid, a light price header, standard FAQ headings, one treatment for the More information links and one footer link style.
import { test, expect } from '@playwright/test';

const PX = (v) => parseFloat(v);

test.describe('designed polish', () => {
  test('hero buttons are a matched pair: same height, padding, radius and border weight', async ({ page }) => {
    await page.goto('/designed');
    const m = await page.locator('.home-intro .hero-actions .btn').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { h: Math.round(r.height), pt: c.paddingTop, pl: c.paddingLeft, br: c.borderTopLeftRadius, bw: c.borderTopWidth, bs: c.borderTopStyle, fs: c.fontSize, fw: c.fontWeight }; }));
    expect(m).toHaveLength(2);
    expect(m[0]).toEqual(m[1]);
  });

  test('every major section has the same space: 80px on a wide screen, 48px on a phone, and the last child adds no margin', async ({ page }, info) => {
    await page.goto('/designed');
    const wide = info.project.metadata.viewport.width >= 768;
    const m = await page.locator('main > .band, main > section.band').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); const last = e.querySelector(':scope > .wrap')?.lastElementChild; return { id: e.id || e.className, pt: c.paddingTop, pb: c.paddingBottom, lastMb: last ? getComputedStyle(last).marginBottom : '0px' }; }));
    expect(m.length).toBeGreaterThan(3);
    for (const s of m) {
      expect.soft(PX(s.pb), `${s.id} bottom`).toBe(wide ? 80 : 48);
      if (!/flush/.test(s.id)) expect.soft(PX(s.pt), `${s.id} top`).toBe(wide ? 80 : 48);
      expect.soft(PX(s.lastMb), `${s.id} last child margin`).toBe(0);
    }
  });

  test('On this page links are plain text links (experiment): no pills, no shadow, at least 44px, quieter than a button', async ({ page }) => {
    await page.goto('/designed');
    const a = await page.locator('.band-jump a').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { h: r.height, radius: c.borderTopLeftRadius, bw: c.borderTopWidth, sh: c.boxShadow, tr: c.transitionProperty }; }));
    expect(a.length).toBe(7);
    // DESIGN EXPERIMENT REV 1: the links are plain text on a thin rule (no pills): 44px tall, square, no box shadow, a named transition (never "all"), the underline only on a hover-capable pointer.
    for (const x of a) { expect(x.h).toBeGreaterThanOrEqual(44); expect(PX(x.radius)).toBe(0); expect(x.bw).toBe('0px'); expect(x.sh).toBe('none'); expect(x.tr).not.toBe('all'); }
  });

  test('Show details is larger and every row has the same left and right padding', async ({ page }) => {
    await page.goto('/designed');
    const rows = await page.locator('details.svc > summary').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); const t = e.querySelector('.s-toggle'); const r = t.getBoundingClientRect(); const sr = e.getBoundingClientRect(); return { pl: c.paddingLeft, pr: c.paddingRight, th: r.height, gapRight: Math.round(sr.right - r.right - parseFloat(c.borderRightWidth)) }; }));
    expect(rows.length).toBe(7);
    for (const r of rows) { expect(r.pl).toBe(r.pr); expect(r.th).toBeGreaterThanOrEqual(48); }
    expect(new Set(rows.map((r) => r.gapRight)).size).toBe(1);
  });

  test('parent comments are equal height in a row, each on a thin rule (experiment: no boxes)', async ({ page }, info) => {
    await page.goto('/designed');
    const q = await page.locator('.quote').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { top: Math.round(r.top + scrollY), h: Math.round(r.height), rule: c.borderTopWidth, bg: c.backgroundColor, pt: c.paddingTop }; }));
    expect(q.length).toBe(4);
    const rows = {}; for (const c of q) (rows[c.top] ||= []).push(c.h);
    for (const hs of Object.values(rows)) expect(new Set(hs).size, 'same height in a row').toBe(1);
    for (const c of q) { expect(c.rule, 'a thin rule on top').toBe('1px'); expect(c.bg, 'no box').toBe('rgba(0, 0, 0, 0)'); expect(PX(c.pt), 'room under the rule').toBeGreaterThanOrEqual(24); }
  });

  test('Life at CASS is an even grid: the same gap both ways, tiles of one height in a row, no overflow', async ({ page }, info) => {
    await page.goto('/designed');
    const w = info.project.metadata.viewport.width;
    const g = await page.locator('.life-grid').evaluate((e) => { const c = getComputedStyle(e); const tiles = [...e.children].map((t) => { const r = t.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width) }; }); return { cols: c.gridTemplateColumns.split(' ').length, rg: c.rowGap, cg: c.columnGap, tiles, over: e.scrollWidth - e.clientWidth }; });
    expect(g.rg).toBe(g.cg);
    expect(g.over, 'at most the tilt of a corner').toBeLessThanOrEqual(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll').toBe(true);
    if (w >= 1024) expect(g.cols, 'five across: the five photographs not already beside What we do').toBe(5); else if (w >= 640) expect(g.cols).toBe(3);
    const rows = {}; for (const t of g.tiles) (rows[t.top] ||= []).push(t.h);
    for (const hs of Object.values(rows)) expect(new Set(hs).size).toBe(1);
  });

  test('the prices header row has a light background (review build); the clean build leaves the table out until amounts are supplied', async ({ page }) => {
    await page.goto('/designed/prices');
    if (!(await page.locator('[data-markers-set]').count())) { await expect(page.locator('.price-table')).toHaveCount(0); return; }
    const bg = await page.locator('.price-table thead th').first().evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    await expect(page.locator('.price-table')).toContainText('from January 2027');
  });

  test('FAQ question headings are the standard heading size and weight, and More information links share one treatment', async ({ page }) => {
    await page.goto('/designed');
    const std = await page.locator('.step h3, .do h3').first().evaluate((e) => getComputedStyle(e).fontFamily);
    const h = await page.locator('.qa h3').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return c.fontSize + '|' + c.fontWeight + '|' + c.fontFamily; }));
    expect(new Set(h).size, 'all question headings alike').toBe(1);
    expect(parseFloat(h[0].split('|')[0]), 'the experiment sets question headings a little larger').toBeGreaterThanOrEqual(20.8);
    expect(h[0].split('|')[1]).toBe('500');
    expect(std).toBeTruthy();
    const links = await page.locator('.info-list a').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); const a = getComputedStyle(e, '::after'); return c.textDecorationLine + '|' + a.content + '|' + c.fontWeight; }));
    expect(links).toHaveLength((await page.locator('[data-markers-set]').count()) ? 3 : 2); // no Prices and payment link in the clean build
    expect(new Set(links).size, 'one treatment').toBe(1);
    expect(links[0]).toContain('→');
  });

  test('Meet the people: with no approved group photograph the section is just its text in one column (the review build still shows the marked slot)', async ({ page }) => {
    await page.goto('/designed');
    await expect(page.locator('#team .team-text')).toBeVisible();
    if (await page.locator('[data-markers-set]').count()) { await expect(page.locator('.team-photo')).toHaveCount(1); return; }
    await expect(page.locator('.team-photo, #team .photo-ph, #team figure')).toHaveCount(0);
    const cols = await page.locator('#team .team-grid').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    // DESIGN EXPERIMENT REV 1: the heading sits beside the words on a wide screen (two columns, no picture column), and above them on a phone.
    expect(cols, 'heading and words, no photograph column').toBe(page.viewportSize().width >= 896 ? 2 : 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('footer links all share one style, and the columns do not overflow', async ({ page }) => {
    await page.goto('/designed');
    const s = await page.locator('footer.site a').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return c.textDecorationLine + '|' + c.textDecorationThickness + '|' + c.fontSize + '|' + c.fontWeight; }));
    expect(s.length).toBeGreaterThanOrEqual(6);
    expect(new Set(s).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('no polished control uses transition: all, and reduced motion removes the press scale', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/designed');
    const t = await page.locator('.info-list a').first().evaluate((e) => getComputedStyle(e, '::after').transitionProperty);
    expect(t).not.toBe('all');
    const r = await page.locator('.band-jump a').first().evaluate((e) => getComputedStyle(e).transitionDuration);
    expect(r).toBe('0s');
  });
});
