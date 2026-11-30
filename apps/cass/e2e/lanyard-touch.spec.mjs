// The staff lanyard on a phone, driven with real touch input: Chrome DevTools Protocol touch events (Input.dispatchTouchEvent), which go through
// the browser's own input pipeline, scroll handling and touch-action rules. This is EMULATED touch in desktop Chromium. It is not a handset.
// iOS Safari and Android Chrome on a real device were not available to the builder, so nothing here proves how a real thumb feels.
// These tests set their own viewports, so they run once (in the 390 project).
import { test, expect } from '@playwright/test';

const WIDTHS = [320, 360, 390, 430];
const only390 = (info) => test.skip(!info.project.name.endsWith('@390'), 'sets its own viewports');

async function session(browser, info, w, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, baseURL: info.project.use.baseURL, hasTouch: true, isMobile: true, deviceScaleFactor: 2, ...extra });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.addInitScript(() => { window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => { window.__raf += 1; return o(cb); }; });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
  await page.waitForTimeout(900);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
  const swipe = async (from, to, { ms = 260, steps = 13, end = 'touchEnd' } = {}) => {
    await touch('touchStart', from.x, from.y);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps); await page.waitForTimeout(ms / steps); }
    await touch(end);
  };
  const state = () => page.evaluate(() => {
    const rail = document.querySelector('[data-slot="team-lanyard-rail"]');
    const sc = document.querySelector('[data-scroller]');
    const slots = [...document.querySelectorAll('[data-lanyard]')].map((s) => s.getBoundingClientRect());
    const pitch = slots[1] ? slots[1].left - slots[0].left : 0;
    return { active: rail.getAttribute('data-active'), flipped: rail.getAttribute('data-flipped'), left: sc.scrollLeft, pitch, index: pitch ? Math.round(sc.scrollLeft / pitch) : 0, off: pitch ? Math.abs(sc.scrollLeft - Math.round(sc.scrollLeft / pitch) * pitch) : 0, y: Math.round(scrollY) };
  });
  const box = await page.locator('[data-scroller]').boundingBox();
  const badge = async (i) => page.locator(`[data-badge="${i}"]`).boundingBox();
  return { ctx, page, touch, swipe, state, box, badge };
}

for (const w of WIDTHS) {
  test.describe(`lanyard touch at ${w}px (emulated touch)`, () => {
    test(`repeated horizontal swipes in both directions: one badge at a time, always landing exactly on a badge`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      const leftSwipe = () => swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y });
      const rightSwipe = () => swipe({ x: box.x + box.width * 0.3, y }, { x: box.x + box.width * 0.7, y });
      for (let k = 1; k <= 5; k++) { await leftSwipe(); await page.waitForTimeout(700); const s = await state(); expect(s.index, `swipe left #${k}`).toBe(k); expect(s.off, 'lands on a badge').toBeLessThan(1.5); expect(s.active).toBe(String(k)); expect(s.flipped, 'a swipe never flips a badge').toBe(''); }
      await leftSwipe(); await page.waitForTimeout(700);
      expect((await state()).index, 'at the end it stays on the last badge').toBe(5);
      for (let k = 4; k >= 0; k--) { await rightSwipe(); await page.waitForTimeout(700); const s = await state(); expect(s.index, `swipe right to ${k}`).toBe(k); expect(s.off).toBeLessThan(1.5); expect(s.flipped).toBe(''); }
      await ctx.close();
    });

    test(`vertical scrolling stays natural: a gesture that starts on a badge, on the strap or on empty rail scrolls the page and leaves the lanyard alone`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box, badge } = await session(browser, info, w);
      const b = await badge(0);
      const starts = [{ name: 'on the badge', x: b.x + b.width / 2, y: b.y + b.height * 0.6 }, { name: 'on the strap', x: b.x + b.width / 2, y: box.y + box.height * 0.12 }, { name: 'on empty rail', x: box.x + 6, y: box.y + box.height * 0.5 }];
      for (const s of starts) {
        const before = await state();
        await swipe({ x: s.x, y: s.y }, { x: s.x, y: s.y - 260 }, { ms: 300, steps: 15 }); // finger up: the page moves down
        await page.waitForTimeout(600);
        const down = await state();
        expect(down.y - before.y, `${s.name}: finger up scrolls the page`).toBeGreaterThan(100);
        await swipe({ x: s.x, y: Math.min(780, s.y) }, { x: s.x, y: Math.min(780, s.y) + 240 }, { ms: 300, steps: 15 }); // finger down: the page moves up
        await page.waitForTimeout(600);
        const up = await state();
        expect(down.y - up.y, `${s.name}: finger down scrolls it back`).toBeGreaterThan(100);
        expect(up.left, `${s.name}: the lanyard did not move sideways`).toBe(before.left);
        expect(up.flipped, 'and nothing flipped').toBe('');
        await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(300);
      }
      await ctx.close();
    });

    test(`a mostly vertical gesture with sideways drift scrolls the page and does not jump the lanyard; a mostly horizontal one with vertical drift still swipes`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      const s0 = await state();
      await swipe({ x: box.x + box.width * 0.5, y }, { x: box.x + box.width * 0.5 - 40, y: y - 240 }, { ms: 300, steps: 15 });
      await page.waitForTimeout(700);
      const a = await state();
      expect(a.y - s0.y, 'the page scrolled').toBeGreaterThan(100);
      expect(a.index, 'the lanyard stayed on the same badge').toBe(0);
      await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(300);
      for (let k = 1; k <= 3; k++) {
        await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y: y + (k % 2 ? 18 : -18) }, { ms: 260, steps: 13 });
        await page.waitForTimeout(700);
        expect((await state()).index, `drifting swipe #${k}`).toBe(k);
      }
      await ctx.close();
    });

    test(`tapping flips the middle badge and nothing else does: no flip after a swipe, a neighbour is brought to the middle, not turned`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box, badge } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      // a swipe that starts on the middle badge does not flip it
      const b0 = await badge(0);
      await swipe({ x: b0.x + b0.width * 0.8, y }, { x: b0.x + b0.width * 0.8 - 150, y });
      await page.waitForTimeout(800);
      let s = await state();
      expect(s.index).toBe(1);
      expect(s.flipped, 'no flip after a swipe').toBe('');
      // a tap straight after the swipe has settled turns the middle badge over
      const b1 = await badge(1);
      await page.touchscreen.tap(b1.x + b1.width / 2, b1.y + b1.height * 0.6);
      await page.waitForTimeout(700);
      s = await state();
      expect(s.flipped).toBe('1');
      await expect(page.locator('[data-badge="1"]')).toHaveAttribute('aria-pressed', 'true');
      // tapping the back does not turn it back (a slip near a link must not flip it). The Turn back control does.
      await page.touchscreen.tap(b1.x + b1.width / 2, b1.y + b1.height * 0.35);
      await page.waitForTimeout(500);
      expect((await state()).flipped, 'a tap on the back leaves it turned over').toBe('1');
      // tap where the control is now (the badge may still be settling after the swipe, which is a moving target for a locator's stability check, not for a finger)
      const back = await page.locator('[data-lanyard="1"] [data-turn-back]').boundingBox();
      await page.touchscreen.tap(back.x + back.width / 2, back.y + back.height / 2);
      await page.waitForTimeout(700);
      expect((await state()).flipped).toBe('');
      // tapping a neighbour brings it to the middle and does not turn it
      const b2 = await badge(2);
      await page.touchscreen.tap(Math.min(box.x + box.width - 8, b2.x + b2.width * 0.5), b2.y + b2.height * 0.6);
      await page.waitForTimeout(900);
      s = await state();
      expect(s.index, 'the neighbour is now in the middle').toBe(2);
      expect(s.flipped, 'and it was not turned over').toBe('');
      // a badge that is turned over turns back when the lanyard moves on
      const c = await badge(2);
      await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height * 0.6);
      await page.waitForTimeout(700);
      expect((await state()).flipped).toBe('2');
      await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y });
      await page.waitForTimeout(900);
      s = await state();
      expect(s.index).toBe(3);
      expect(s.flipped, 'a turned badge turns back when the rail moves on').toBe('');
      await ctx.close();
    });

    test(`an interrupted gesture (the browser cancels the touch) leaves the lanyard on a badge, flips nothing, and the next swipe works`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      for (const dist of [40, 90, 150]) {
        const before = await state();
        await swipe({ x: box.x + box.width * 0.85, y }, { x: box.x + box.width * 0.85 - dist, y }, { ms: 200, steps: 10, end: 'touchCancel' });
        await page.waitForTimeout(900);
        const after = await state();
        expect(after.off, `cancelled after ${dist}px: settled exactly on a badge`).toBeLessThan(1.5);
        expect(Math.abs(after.index - before.index), 'at most the badge the content had actually reached').toBeLessThanOrEqual(1);
        expect(after.flipped).toBe('');
        if (after.index !== before.index) { await swipe({ x: box.x + box.width * 0.3, y }, { x: box.x + box.width * 0.7, y }); await page.waitForTimeout(700); }
      }
      const base = await state();
      await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y });
      await page.waitForTimeout(800);
      expect((await state()).index, 'a normal swipe still works afterwards').toBe(Math.min(5, base.index + 1));
      await ctx.close();
    });

    test(`rapid consecutive swipes, and swipes started while the last is still settling, never leave it between badges or flipped`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      for (let k = 0; k < 14; k++) {
        const left = k % 4 < 2;
        await swipe(left ? { x: box.x + box.width * 0.7, y } : { x: box.x + box.width * 0.3, y }, left ? { x: box.x + box.width * 0.3, y } : { x: box.x + box.width * 0.7, y }, { ms: 140, steps: 7 });
        await page.waitForTimeout(k % 3 === 0 ? 20 : 90);
      }
      await page.waitForTimeout(1200);
      const s = await state();
      expect(s.off, 'ends exactly on a badge').toBeLessThan(1.5);
      expect(s.active, 'and the page agrees which one').toBe(String(s.index));
      expect(s.flipped).toBe('');
      await ctx.close();
    });

    test(`at the end of the rail the visitor is never trapped: a vertical gesture from the last badge still scrolls the page`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box, badge } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      for (let k = 0; k < 6; k++) { await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y }, { ms: 160, steps: 8 }); await page.waitForTimeout(500); }
      expect((await state()).index).toBe(5);
      const b = await badge(5);
      const before = await state();
      await swipe({ x: b.x + b.width / 2, y: b.y + b.height * 0.6 }, { x: b.x + b.width / 2, y: b.y + b.height * 0.6 - 250 }, { ms: 300, steps: 15 });
      await page.waitForTimeout(600);
      expect((await state()).y - before.y, 'the page scrolled').toBeGreaterThan(100);
      // a sideways push past the end does not drag the page sideways either
      await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y }, { ms: 200, steps: 10 });
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => scrollX), 'the page does not slide sideways').toBe(0);
      await ctx.close();
    });

    test(`there is no pull physics on touch: dragging down on a badge never stretches its cord, and it never fights the page scroll`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, touch, state, box, badge } = await session(browser, info, w);
      const b = await badge(0);
      let worst = 1;
      await touch('touchStart', b.x + b.width / 2, b.y + b.height * 0.5);
      for (let i = 1; i <= 12; i++) {
        await touch('touchMove', b.x + b.width / 2, b.y + b.height * 0.5 + i * 16);
        await page.waitForTimeout(24);
        const sy = await page.evaluate(() => { const c = document.querySelector('[data-lanyard="0"] .lr-cord'); return c ? new DOMMatrixReadOnly(getComputedStyle(c).transform).d : 1; });
        worst = Math.max(worst, sy);
      }
      await touch('touchEnd');
      await page.waitForTimeout(500);
      expect(worst, 'the cord was never stretched by a drag').toBeLessThan(1.05);
      expect((await state()).flipped).toBe('');
      await ctx.close();
    });

    test(`reduced motion: swiping still works, the badges do not swing, nothing animates, a flip is instant`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, state, box, badge } = await session(browser, info, w, { reducedMotion: 'reduce' });
      const y = box.y + box.height * 0.55;
      let maxAnims = 0;
      await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y }, { ms: 260, steps: 13 });
      for (let i = 0; i < 8; i++) { maxAnims = Math.max(maxAnims, await page.evaluate(() => document.getAnimations().length)); await page.waitForTimeout(80); }
      await page.waitForTimeout(500);
      expect((await state()).index).toBe(1);
      expect(maxAnims, 'no animation ran at any time').toBe(0);
      const b = await badge(1);
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height * 0.6);
      await page.waitForTimeout(150);
      expect((await state()).flipped).toBe('1');
      const turn = await page.locator('[data-lanyard="1"] .lr-turn').evaluate((el) => ({ transform: el.style.transform, transition: getComputedStyle(el).transitionDuration }));
      expect(turn.transform).toMatch(/rotateY\(180deg\)/);
      expect(turn.transition, 'no transition on the turn').toBe('0s');
      await ctx.close();
    });

    test(`a swipe needs no per-frame script: no animation frame loop and no scroll listener (the cost that made the old carousel lag)`, async ({ browser }, info) => {
      only390(info);
      const { ctx, page, swipe, box } = await session(browser, info, w);
      const y = box.y + box.height * 0.55;
      const raf0 = await page.evaluate(() => window.__raf);
      for (let k = 0; k < 4; k++) { await swipe({ x: box.x + box.width * 0.7, y }, { x: box.x + box.width * 0.3, y }, { ms: 260, steps: 13 }); await page.waitForTimeout(500); }
      const raf1 = await page.evaluate(() => window.__raf);
      expect(raf1 - raf0, 'animation frame callbacks requested by four swipes (the old carousel requested one every frame, hundreds)').toBeLessThanOrEqual(12);
      await ctx.close();
    });
  });
}
