// One design system on all three versions (plain, designed, mix): buttons, boxes, markers, the timeline, tap targets, the Clean view,
// press feedback and the short vibration. The same rules are checked on every page of every version at 1440 and 390 wide.
import { test, expect, VERSIONS, PAGE_PATHS } from './fixtures.mjs';

const at = (v, p = '') => `/${v}${p}`;
const onlyTwoWidths = (info) => test.skip(!/@(1440|390)$/.test(info.project.name), 'checked at 1440 and 390');

async function buttonFacts(page) {
  return page.evaluate(() => [...document.querySelectorAll('.btn')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => {
    const c = getComputedStyle(b); const a = getComputedStyle(b, '::after'); const r = b.getBoundingClientRect(); const p = b.parentElement && getComputedStyle(b.parentElement);
    return { text: b.textContent.trim().slice(0, 30), cls: [...b.classList].filter((x) => x.startsWith('btn')).join(' '), h: r.height, radius: c.borderRadius, padX: c.paddingLeft + '/' + c.paddingRight, padY: c.paddingTop + '/' + c.paddingBottom, weight: c.fontWeight, size: c.fontSize, border: c.borderTopWidth, arrow: a.content, parentBorder: p ? p.borderTopWidth : '0px', top: Math.round(r.top + scrollY) };
  }));
}

for (const v of VERSIONS) {
  test.describe(`${v}: buttons, boxes, markers, timeline`, () => {
    test('buttons: only primary and secondary, every one at least 48px tall with the same radius, padding, weight, size and arrow, and none inside a second ring', async ({ page }, info) => {
      onlyTwoWidths(info);
      let total = 0;
      for (const p of PAGE_PATHS) {
        await page.goto(at(v, p));
        const bs = await buttonFacts(page);
        total += bs.length;
        for (const b of bs) {
          expect(['btn btn--primary', 'btn btn--secondary'], `${v}${p}: "${b.text}" is ${b.cls}`).toContain(b.cls);
          expect(b.h, `${v}${p}: "${b.text}" height`).toBeGreaterThanOrEqual(47.5);
          expect(b.radius).toBe('6px');
          expect(b.padX).toBe('24px/24px');
          expect(b.padY).toBe('11.2px/11.2px');
          expect(b.weight).toBe('700');
          expect(b.size).toBe('17px');
          expect(b.border).toBe('2px');
          expect(b.arrow, 'a trailing arrow').toContain('→');
          expect(b.parentBorder, `${v}${p}: "${b.text}" sits inside a bordered wrapper`).toBe('0px');
        }
        // buttons side by side (same row) are the same height
        const rows = {};
        for (const b of bs) (rows[b.top] ||= []).push(b.h);
        for (const [top, hs] of Object.entries(rows)) if (hs.length > 1) expect(Math.max(...hs) - Math.min(...hs), `${v}${p}: buttons in the row at ${top}`).toBeLessThanOrEqual(1);
      }
      expect(total).toBeGreaterThan(10);
      await page.goto(at(v, '/our-services'));
      expect(await page.locator('.btn--lg, .btn--light').count()).toBe(0);
    });

    test('boxes: one border weight, radius, padding and no shadow, whatever the page', async ({ page }, info) => {
      onlyTwoWidths(info);
      const seen = [];
      for (const p of PAGE_PATHS) {
        await page.goto(at(v, p));
        seen.push(...await page.evaluate(() => [...document.querySelectorAll('.keybox, .choose li, .sim-note, .photo-frame')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const c = getComputedStyle(e); return { cls: e.className, bw: c.borderTopWidth, bs: c.borderTopStyle, r: c.borderTopLeftRadius, pad: c.paddingTop, shadow: c.boxShadow }; })));
      }
      expect(seen.length).toBeGreaterThan(5);
      for (const b of seen) {
        expect(b.bw, b.cls).toBe('1px');
        expect(b.bs).toBe('solid');
        expect(b.r).toBe('6px');
        expect(b.shadow).toBe('none');
        expect(b.pad, b.cls).toBe(/photo-frame/.test(b.cls) ? '9.6px' : '20px');
      }
    });

    test('markers: one small pill, the same three status colours on every site, and no dotted underline in the text', async ({ page }, info) => {
      onlyTwoWidths(info);
      for (const p of PAGE_PATHS) {
        await page.goto(at(v, p));
        const r = await page.evaluate(() => {
          const flags = [...document.querySelectorAll('.fact-flag')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const c = getComputedStyle(e); return { text: e.textContent.trim(), size: c.fontSize, weight: c.fontWeight, pad: c.paddingLeft, radius: c.borderTopLeftRadius, bg: c.backgroundColor, ink: c.color, line: c.borderTopColor, cls: e.className }; });
          const dotted = [...document.querySelectorAll('main *')].filter((e) => { const c = getComputedStyle(e); return c.textDecorationLine.includes('underline') && c.textDecorationStyle === 'dotted'; }).length;
          return { flags, dotted };
        });
        expect(r.dotted, `${v}${p}: no dotted underline through body text`).toBe(0);
        for (const f of r.flags) { expect(f.size).toBe('13px'); expect(f.weight).toBe('700'); expect(f.pad).toBe('9.6px'); expect(parseFloat(f.radius)).toBeGreaterThan(10); }
      }
    });

    test('the timeline: all six headings are the same size and weight', async ({ page }, info) => {
      onlyTwoWidths(info);
      await page.goto(at(v));
      const hs = await page.locator(v === 'designed' ? '.journey-steps .step h3' : '.steps > li h3').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight}`; }));
      expect(hs).toHaveLength(6);
      expect(new Set(hs).size, hs.join(', ')).toBe(1);
    });
  });
}

test('markers: the same colours for each status on all three versions', async ({ page }, info) => {
  onlyTwoWidths(info);
  const by = {};
  for (const v of VERSIONS) {
    await page.goto(at(v));
    const got = await page.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('.fact-flag')) { const k = [...e.classList].find((c) => c.startsWith('fact-flag--')) || 'plain'; const c = getComputedStyle(e); o[k] ||= `${c.backgroundColor} ${c.color} ${c.borderTopColor}`; } return o; });
    by[v] = got;
  }
  for (const k of Object.keys(by.designed)) { expect(by.plain[k], k).toBe(by.designed[k]); expect(by.mix[k], k).toBe(by.designed[k]); }
  expect(Object.keys(by.designed)).toEqual(expect.arrayContaining(['fact-flag--unverified', 'fact-flag--missing']));
});

for (const v of VERSIONS) {
  test(`${v}: the Markers switch (Annotated, Clean, Notes) works, is remembered, and Clean hides every marker`, async ({ page }, info) => {
    onlyTwoWidths(info);
    await page.goto(at(v));
    const group = page.locator('[data-markers]').first();
    await expect(group).toBeVisible();
    await expect(group.locator('button[data-markers-set="annotated"]')).toHaveAttribute('aria-pressed', 'true');
    const visibleFlags = () => page.locator('.fact-flag').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0).length);
    expect(await visibleFlags()).toBeGreaterThan(10);
    await group.locator('button[data-markers-set="notes"]').click();
    expect(await page.locator('.fact-flag').first().evaluate((e) => getComputedStyle(e, '::after').content)).toMatch(/confirm|supplied|provide|approval/i);
    await group.locator('button[data-markers-set="clean"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-markers', 'clean');
    await expect(group.locator('button[data-markers-set="clean"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await visibleFlags(), 'no marker shows in the Clean view').toBe(0);
    await expect(page.locator('.review-strip')).toBeHidden();
    // remembered on another page and after a reload
    await page.goto(at(v, '/prices'));
    await expect(page.locator('html')).toHaveAttribute('data-markers', 'clean');
    expect(await visibleFlags()).toBe(0);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-markers', 'clean');
    await page.locator('[data-markers-set="annotated"]').first().click();
    expect(await visibleFlags()).toBeGreaterThan(3);
  });
}

test('the Markers switch needs scripting and stays out of the way without it', async ({ browser }, info) => {
  onlyTwoWidths(info);
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto(at('plain'));
  await expect(page.locator('[data-markers]').first()).toBeHidden();
  expect(await page.locator('.fact-flag').count()).toBeGreaterThan(10); // annotated by default
  await ctx.close();
});

test('the choose-a-version page has the Markers switch too', async ({ page }, info) => {
  onlyTwoWidths(info);
  await page.goto(`${info.project.use.baseURL}/`);
  await expect(page.locator('[data-markers-bar] [data-markers]')).toBeVisible();
  await expect(page.locator('[data-version-bar]')).toHaveCount(0);
});

const noNavigate = () => { document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a.btn, a[data-version], header.site a')) e.preventDefault(); }, true); };

async function press(page, locator) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const rest = await locator.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, shadow: c.boxShadow, transform: c.transform, dur: c.transitionDuration }; });
  await page.mouse.down();
  await page.waitForTimeout(220);
  const down = await locator.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, shadow: c.boxShadow, transform: c.transform }; });
  await page.mouse.up();
  return { rest, down };
}
const ty = (t) => (t === 'none' ? 0 : Number(t.match(/matrix\(([^)]+)\)/)[1].split(',')[5]));
const shadowY = (s) => (s === 'none' ? 0 : Number((s.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/) || [0, 0, 0])[2]));

for (const v of VERSIONS) {
  test.describe(`${v}: press feedback`, () => {
    test('a button moves down about 2px, its shadow gets shorter and its fill darker, in about 100ms, with a keyboard focus ring', async ({ page }, info) => {
      onlyTwoWidths(info);
      await page.addInitScript(noNavigate);
      await page.goto(at(v));
      const btn = page.locator('.btn--primary').first();
      await btn.scrollIntoViewIfNeeded();
      await page.mouse.move(2, 2);
      const idle = await btn.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, dur: getComputedStyle(e).transitionDuration, props: getComputedStyle(e).transitionProperty }));
      expect(idle.dur.split(',').every((d) => parseFloat(d) >= 0.08 && parseFloat(d) <= 0.12), idle.dur).toBe(true);
      const { rest, down } = await press(page, btn);
      expect(ty(down.transform) - ty(rest.transform), 'pressed moves down').toBeGreaterThanOrEqual(1.5);
      expect(ty(down.transform) - ty(rest.transform)).toBeLessThanOrEqual(3.5);
      expect(shadowY(down.shadow), 'shorter shadow').toBeLessThan(shadowY(rest.shadow) + 0.01);
      expect(down.bg, 'slightly darker fill').not.toBe(idle.bg);
      // hover is clear on its own
      await page.mouse.move(2, 2);
      await page.waitForTimeout(150);
      const box = await btn.boundingBox();
      await page.mouse.move(box.x + 8, box.y + 8);
      await page.waitForTimeout(200);
      expect(await btn.evaluate((e) => getComputedStyle(e).backgroundColor), 'hover changes the fill').not.toBe(idle.bg);
      // keyboard focus ring
      await page.mouse.move(2, 2);
      await btn.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { w: parseFloat(c.outlineWidth), s: c.outlineStyle }; });
      expect(ring.s).not.toBe('none');
      expect(ring.w).toBeGreaterThanOrEqual(3);
    });

    test('a secondary button is pressed the same way', async ({ page }, info) => {
      onlyTwoWidths(info);
      await page.addInitScript(noNavigate);
      await page.goto(at(v, '/our-services'));
      const btn = page.locator('.btn--secondary').first();
      await btn.scrollIntoViewIfNeeded();
      const { rest, down } = await press(page, btn);
      expect(ty(down.transform) - ty(rest.transform)).toBeGreaterThanOrEqual(1.5);
      expect(shadowY(down.shadow)).toBeLessThan(shadowY(rest.shadow) + 0.01);
    });

    test('reduced motion: the colour still changes, nothing moves and nothing is timed', async ({ browser }, info) => {
      onlyTwoWidths(info);
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
      const page = await ctx.newPage();
      await page.addInitScript(noNavigate);
      await page.goto(at(v));
      const btn = page.locator('.btn--primary').first();
      await btn.scrollIntoViewIfNeeded();
      const idle = await btn.evaluate((e) => getComputedStyle(e).backgroundColor);
      const { rest, down } = await press(page, btn);
      expect(ty(down.transform)).toBe(ty(rest.transform));
      expect(down.bg).not.toBe(idle);
      expect(await btn.evaluate((e) => getComputedStyle(e).transitionDuration)).toMatch(/^0s/);
      await ctx.close();
    });
  });
}

test('Show details and Hide details are pressed like every other button', async ({ page }, info) => {
  onlyTwoWidths(info);
  await page.goto(at('designed', '/our-services'));
  const sum = page.locator('details.service summary').first();
  const tog = sum.locator('.s-toggle');
  await sum.scrollIntoViewIfNeeded();
  const h = await tog.evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(43.5);
  const box = await sum.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  const rest = await tog.evaluate((e) => ({ t: getComputedStyle(e).transform, s: getComputedStyle(e).boxShadow, dur: getComputedStyle(e).transitionDuration }));
  expect(parseFloat(rest.dur)).toBeGreaterThanOrEqual(0.08);
  await page.mouse.down();
  await page.waitForTimeout(220);
  const down = await tog.evaluate((e) => ({ t: getComputedStyle(e).transform, s: getComputedStyle(e).boxShadow }));
  await page.mouse.up();
  expect(ty(down.t) - ty(rest.t)).toBeGreaterThanOrEqual(1.5);
  expect(shadowY(down.s)).toBeLessThan(shadowY(rest.s) + 0.01);
  await expect(page.locator('details.service').first()).not.toHaveAttribute('open', ''); // and the press still toggles it
  await page.locator('details.service summary').first().focus();
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineWidth);
  expect(parseFloat(ring)).toBeGreaterThanOrEqual(2);
});

test.describe('haptics: a very short vibration where the device supports it', () => {
  const stub = () => { document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a')) e.preventDefault(); }, true); window.__vib = []; Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: (p) => { window.__vib.push(p); return true; } }); };

  for (const v of VERSIONS) {
    test(`${v}: pressing a button or Show details vibrates once for 10ms, and a plain link or a disabled button does not`, async ({ page }, info) => {
      onlyTwoWidths(info);
      await page.addInitScript(stub);
      await page.goto(at(v, '/our-services'));
      const btn = page.locator('.btn--primary').first();
      await btn.scrollIntoViewIfNeeded();
      const box = await btn.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down(); await page.mouse.up();
      expect(await page.evaluate(() => window.__vib)).toEqual([10]);
      // a disabled button and an aria-disabled button are silent
      await page.evaluate(() => { const make = (attrs) => { const b = document.createElement('button'); b.className = 'btn btn--primary'; b.textContent = 'x'; for (const [k, val] of Object.entries(attrs)) b.setAttribute(k, val); b.style.cssText = 'position:fixed;left:10px;top:200px;z-index:9999'; document.body.append(b); return b; }; make({ disabled: '' }).id = 'd1'; const a = make({ 'aria-disabled': 'true' }); a.id = 'd2'; a.style.top = '300px'; window.__vib = []; });
      for (const sel of ['#d1', '#d2']) { await page.mouse.move(40, sel === '#d1' ? 220 : 320); await page.mouse.down(); await page.mouse.up(); }
      expect(await page.evaluate(() => window.__vib), 'disabled controls are silent').toEqual([]);
      // an ordinary link is silent
      const link = page.locator('header.site nav a').first();
      const lb = await link.boundingBox();
      await page.mouse.move(lb.x + 4, lb.y + 4);
      await page.mouse.down(); await page.mouse.up();
      expect(await page.evaluate(() => window.__vib)).toEqual([]);
    });
  }

  test('designed: the Show details control vibrates too', async ({ page }, info) => {
    onlyTwoWidths(info);
    await page.addInitScript(stub);
    await page.goto(at('designed', '/our-services'));
    const sum = page.locator('details.service summary').first();
    await sum.scrollIntoViewIfNeeded();
    const b = await sum.boundingBox();
    await page.mouse.move(b.x + 20, b.y + 10);
    await page.mouse.down(); await page.mouse.up();
    expect(await page.evaluate(() => window.__vib)).toEqual([10]);
  });

  test('where vibration is not supported (iPhone Safari) nothing breaks and the page still works', async ({ page }, info) => {
    onlyTwoWidths(info);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => { document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a')) e.preventDefault(); }, true); Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: undefined }); });
    await page.goto(at('mix', '/our-services'));
    expect(await page.evaluate(() => typeof navigator.vibrate)).toBe('undefined');
    const btn = page.locator('.btn--primary').first();
    await btn.scrollIntoViewIfNeeded();
    const b = await btn.boundingBox();
    await page.mouse.move(b.x + 10, b.y + 10);
    await page.mouse.down(); await page.mouse.up();
    expect(errors).toEqual([]);
  });

  test('reduced motion: no vibration', async ({ browser }, info) => {
    onlyTwoWidths(info);
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.addInitScript(stub);
    await page.goto(at('plain', '/our-services'));
    const btn = page.locator('.btn--primary').first();
    await btn.scrollIntoViewIfNeeded();
    const b = await btn.boundingBox();
    await page.mouse.move(b.x + 10, b.y + 10);
    await page.mouse.down(); await page.mouse.up();
    expect(await page.evaluate(() => window.__vib)).toEqual([]);
    await ctx.close();
  });

  test('a throwing vibrate is swallowed', async ({ page }, info) => {
    onlyTwoWidths(info);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => { document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('a')) e.preventDefault(); }, true); Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: () => { throw new Error('refused'); } }); });
    await page.goto(at('designed'));
    const btn = page.locator('.btn--primary').first();
    const b = await btn.boundingBox();
    await page.mouse.move(b.x + 10, b.y + 10);
    await page.mouse.down(); await page.mouse.up();
    expect(errors).toEqual([]);
  });
});
