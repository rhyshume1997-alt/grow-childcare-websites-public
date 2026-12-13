// One interface system on all three versions (Rhys, 30 Nov 2026): buttons, boxes, markers, link rows, tap targets,
// the script font, and press feedback with haptics. Every page of Plain, Designed and Mix, at the phone and desktop
// sizes of the two projects in playwright.config.mjs (390 and 1440).
import { test, expect } from '@playwright/test';
import { MARKERS as REVIEW_MARKERS, markersOnly } from './markers.mjs';

const PAGES = ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`])];
// Controls that aren't buttons in the visual sense: the envelope picture, the table plan's tabs, the calendar's
// own day and month controls (checked separately) and the calendar link.
const NOT_BUTTONS = '.cal-nav, .cal-toggle, .cal-day, [role="tab"], [data-invitation-open], [data-invitation-close]';

async function measure(page) {
  return page.evaluate((NOT_BUTTONS) => {
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
    const buttons = [...document.querySelectorAll('.btn, .s-btn, main button')].filter(vis).filter((e) => !e.matches(NOT_BUTTONS) && !e.closest('.cal-grid'))
      .map((e) => { const s = getComputedStyle(e); return { t: e.textContent.trim().slice(0, 30), h: e.getBoundingClientRect().height, radius: s.borderTopLeftRadius, weight: s.fontWeight, border: s.borderTopWidth, solid: s.backgroundColor !== 'rgba(0, 0, 0, 0)', before: getComputedStyle(e, '::before').content, arrow: getComputedStyle(e, '::after').content, link: e.tagName === 'A' }; });
    const flags = [...new Set([...document.querySelectorAll('.fact-flag')].filter(vis).map((e) => { const s = getComputedStyle(e); return [s.borderTopStyle, s.borderTopLeftRadius, s.fontSize, s.fontWeight, s.backgroundColor, s.color].join('|'); }))];
    const frameIn = (p) => p.content !== 'none' && p.position === 'absolute' && p.borderTopStyle !== 'none' && parseFloat(p.borderTopWidth) > 0;
    const nested = [...document.querySelectorAll('main *')].filter(vis).filter((e) => { const s = getComputedStyle(e); return /inset/.test(s.boxShadow) || s.borderTopStyle === 'double' || (s.outlineStyle !== 'none' && parseFloat(s.outlineOffset) < 0 && !e.matches(':focus')) || frameIn(getComputedStyle(e, '::before')) || frameIn(getComputedStyle(e, '::after')); })
      .filter((e) => !e.closest('.tp-frame, .invitation, .keepsakes, .booklet, .guestbook, .invite, .oos, .sb, .polaroid')) // illustrations (8 Dec: the invitation card, order of service, seating board and Polaroid)
      .map((e) => (e.className.baseVal ?? e.className).toString());
    const small = [...document.querySelectorAll('a, button, select, input:not([type="checkbox"]):not([type="radio"]), summary, label.check, label.s-check, .view-option')].filter(vis)
      .filter((e) => !(e.matches('a') && getComputedStyle(e).display === 'inline' && e.closest('p, li, dd, td, figcaption, span')))
      .filter((e) => !e.matches('.skip-link') && !e.closest('.honey'))
      .map((e) => { const b = e.getBoundingClientRect(); return { t: (e.textContent || e.tagName).trim().slice(0, 30), w: Math.round(b.width), h: Math.round(b.height) }; })
      .filter((x) => x.h < 44 || x.w < 44);
    const script = [...document.querySelectorAll('body *')].filter(vis).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && /Petit Formal Script/.test(getComputedStyle(e).fontFamily))
      .map((e) => e.textContent.replace(/\(.*?\)/g, '').trim()).filter((t) => t.split(/\s+/).length > 4 || t.length > 28);
    return { buttons, flags, nested, small, script };
  }, NOT_BUTTONS);
}

test('one system on every page of every version: buttons, boxes, markers, tap targets and the script font', async ({ page }) => {
  const radii = new Set(); const weights = new Set(); const flagStyles = new Set();
  for (const url of PAGES) {
    await page.goto(url); await page.evaluate(() => document.fonts.ready);
    const m = await measure(page);
    for (const b of m.buttons) {
      expect(b.h, `${url} "${b.t}" is at least 48px tall`).toBeGreaterThanOrEqual(47.5);
      expect(b.border, `${url} "${b.t}" has the one border weight`).toBe('1px');
      expect(b.before, `${url} "${b.t}" has no inner frame`).toMatch(/^(none|normal)$/);
      if (b.link) expect(b.arrow, `${url} "${b.t}" goes to a page, so it ends with the arrow`).toContain('→');
      radii.add(b.radius); weights.add(b.weight);
    }
    for (const f of m.flags) flagStyles.add(f);
    expect(m.nested, `${url}: no frame inside a frame`).toEqual([]);
    expect(m.small, `${url}: every tap target is at least 44px`).toEqual([]);
    expect(m.script, `${url}: the script font is only for short display words`).toEqual([]);
  }
  expect([...radii], 'one button radius on all three versions: the printed 2px corner (Design Experiment Rev 1)').toEqual(['2px']);
  expect([...weights], 'one button weight').toEqual(['600']);
  if (REVIEW_MARKERS) {
    expect([...flagStyles], 'one marker style on all three versions: a small pill, no dashed box').toHaveLength(1);
    expect([...flagStyles][0]).toMatch(/^none\|999px\|/);
  } else expect([...flagStyles], 'as is (8 Dec): no markers at all').toHaveLength(0);
});

test('two button types only: primary is solid, secondary is outlined, and side by side they share a height', async ({ page }) => {
  for (const v of ['plain', 'designed', 'mix']) {
    await page.goto(v === 'designed' ? '/designed/our-childcare' : `/${v}`);
    // On the darker closing band (design review, 8 Dec) the primary button is the same button with its two colours swapped
    const kinds = await page.locator('.btn, .s-btn').evaluateAll((els) => [...new Set(els.filter((e) => e.offsetParent && !e.closest('.one-closing')).map((e) => {
      const s = getComputedStyle(e); return s.backgroundColor === 'rgba(0, 0, 0, 0)' ? `outline:${s.borderTopColor}` : `solid:${s.backgroundColor}`;
    }))]);
    expect(kinds.length, `${v}: ${kinds.join(', ')}`).toBeLessThanOrEqual(2);
  }
  await page.goto('/plain');
  const [a, b] = await page.locator('.s-hero .s-actions .s-btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(a).toBe(b);
});

test('Clean view hides every marker', async ({ page }) => {
  for (const v of ['plain', 'designed', 'mix']) {
    await page.goto(`/${v}/our-childcare?view=clean`);
    expect(await page.locator('.fact-flag').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length), v).toBe(0);
  }
});

test.describe('press feedback', () => {
  test('a press moves the button down with a shorter shadow and a darker fill, within 80 to 120ms; keyboard focus shows a ring', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'pointer press checked with a mouse');
    for (const v of ['plain', 'designed', 'mix']) {
      await page.goto(`/${v}/our-childcare`);
      const btn = page.locator('main .btn, main .s-btn').first();
      await btn.scrollIntoViewIfNeeded();
      await btn.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault())); // press without leaving the page
      const rest = await btn.evaluate((e) => { const s = getComputedStyle(e); return { t: s.transitionDuration, shadow: s.boxShadow, bg: s.backgroundColor }; });
      const durations = rest.t.split(',').map((d) => parseFloat(d) * (d.includes('ms') ? 1 : 1000));
      // The one design (Mix), polish round: Emil Kowalski's press, 160ms. Plain and Designed keep 80 to 120ms.
      for (const d of durations) { expect(d, v).toBeGreaterThanOrEqual(80); expect(d, v).toBeLessThanOrEqual(v === 'mix' ? 160 : 120); }
      const box = await btn.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(260);
      const pressed = await btn.evaluate((e) => { const s = getComputedStyle(e); return { transform: s.transform, shadow: s.boxShadow, bg: s.backgroundColor }; });
      await page.mouse.up();
      const mtx = (pressed.transform.match(/matrix\(([^)]+)\)/)?.[1] ?? '1,0,0,1,0,0').split(',').map(Number);
      if (v === 'mix') expect(mtx[0], `${v}: shrinks to 97%`).toBeCloseTo(0.97, 2);
      else { expect(mtx[5], `${v}: moves down 1 to 2px`).toBeGreaterThanOrEqual(1); expect(mtx[5]).toBeLessThanOrEqual(2); }
      expect(pressed.shadow, `${v}: shorter shadow`).not.toBe(rest.shadow);
      expect(pressed.bg, `${v}: darker fill`).not.toBe(rest.bg);
    }
    await page.goto('/plain');
    for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement?.matches('.s-btn'))) break; }
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
    expect(ring.style).toBe('solid');
    expect(ring.width).toBeGreaterThanOrEqual(2);
  });

  test('reduced motion: no movement or animated change on press', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 }, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/mix');
    const btn = page.locator('.s-hero .s-btn').first();
    const box = await btn.boundingBox();
    await btn.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down();
    const s = await btn.evaluate((e) => ({ transform: getComputedStyle(e).transform, t: getComputedStyle(e).transitionDuration }));
    await page.mouse.up();
    expect(s.transform).toBe('none');
    expect(s.t).toMatch(/^0s/);
    await ctx.close();
  });

  test('haptics: a 10ms vibration on a touch press where supported, none on disabled buttons, no errors where unsupported', async ({ browser }, info) => {
    test.skip(info.project.name !== 'phone', 'touch');
    const make = async (withVibrate) => {
      const ctx = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, baseURL: info.project.use.baseURL });
      await ctx.addInitScript((withVibrate) => {
        window.__buzz = [];
        if (withVibrate) Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (ms) => { window.__buzz.push(ms); return true; } });
        else Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
      }, withVibrate);
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      return { ctx, page, errors };
    };
    for (const v of ['plain', 'designed', 'mix']) {
      const { ctx, page, errors } = await make(true);
      await page.goto(`/${v}/enquire`);
      await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
      await page.locator('form[data-simulated-enquiry] button[type="submit"]').tap();
      expect(await page.evaluate(() => window.__buzz), `${v}: one short buzz`).toEqual([10]);
      // A disabled control: nothing
      await page.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.disabled = true; b.textContent = 'Disabled'; b.id = 'off'; document.querySelector('main').prepend(b); window.__buzz = []; });
      await page.locator('#off').tap({ force: true });
      expect(await page.evaluate(() => window.__buzz), `${v}: nothing on a disabled button`).toEqual([]);
      expect(errors).toEqual([]);
      await ctx.close();
    }
    const { ctx, page, errors } = await make(false); // like iPhone Safari: no vibration API
    await page.goto('/plain');
    await page.locator('.s-hero .s-btn').first().tap({ noWaitAfter: true, trial: false }).catch(() => {});
    expect(errors).toEqual([]);
    await ctx.close();
  });
});

test.describe('W-03 (audit, 1 Dec): form controls work by pointer, by label and by keyboard, with 44px label rows', () => {
  for (const v of ['plain', 'designed', 'mix']) {
    test(`${v}: every checkbox and radio has a 44px label row, and the control, its label text and the keyboard all operate it`, async ({ page }) => {
      await page.goto(`/${v}/enquire`);
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await form.getByLabel('We’re getting married', { exact: true }).check();
      const rows = await page.locator('label:has(input[type="checkbox"]), label:has(input[type="radio"])').evaluateAll((ls) => ls.filter((l) => l.offsetParent).map((l) => ({ t: l.textContent.trim().slice(0, 30), h: l.getBoundingClientRect().height })));
      for (const r of rows) expect(r.h, `${v}: "${r.t}" label row`).toBeGreaterThanOrEqual(43.5);
      // Pointer on the control itself
      const box = form.locator('input[name="date_unknown"]');
      await box.click(); await expect(box).toBeChecked(); await box.click(); await expect(box).not.toBeChecked();
      // Pointer on the label text, away from the control
      const label = form.locator('label', { has: page.locator('input[name="date_unknown"]') });
      const lb = await label.boundingBox();
      await page.mouse.click(lb.x + lb.width - 6, lb.y + lb.height / 2); await expect(box).toBeChecked();
      // Keyboard: Space toggles a checkbox; arrow keys move between radios
      await box.focus(); await page.keyboard.press('Space'); await expect(box).not.toBeChecked();
      const guest = form.getByLabel('I’m attending as a guest', { exact: true });
      await form.getByLabel('We’re getting married', { exact: true }).focus(); await page.keyboard.press('ArrowDown');
      await expect(guest).toBeChecked();
      // The prototype-only control and the review-view options work from their labels too (nothing is sent). As is: there are none.
      if (!REVIEW_MARKERS) { await expect(page.locator('.proto-bar')).toHaveCount(0); return; }
      const proto = page.locator('[data-simulate-failure]');
      await page.locator('label.proto-control').click({ position: { x: 120, y: 20 } }); await expect(proto).toBeChecked();
      await page.locator('.proto-bar label', { hasText: 'Clean' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-view', 'clean');
      await page.locator('.proto-bar label', { hasText: 'Annotated' }).click();
    });
  }
});

test('W-01 (approved 1 Dec): the Mix place card shows it is a link before any hover, and stays one link with visible focus', async ({ page }) => {
  await page.goto('/mix');
  await page.mouse.move(0, 0);
  const card = page.locator('a.s-placecard');
  await expect(card).toHaveAttribute('href', '/mix/our-childcare#little-guest-experience');
  const cta = card.locator('.s-placecard-cta');
  await expect(cta).toHaveText('See what it includes');
  const rest = await cta.evaluate((e) => { const s = getComputedStyle(e); return { line: s.textDecorationLine, thickness: s.textDecorationThickness, weight: s.fontWeight, arrow: getComputedStyle(e, '::after').content }; });
  expect(rest.line, 'underlined at rest').toBe('underline');
  expect(rest.weight).toBe('600');
  expect(rest.arrow).toContain('→');
  expect(await card.locator('a').count(), 'one link: the whole card').toBe(0);
  // Card treatment: the system card border, with the printed 2px corner (Design Experiment Rev 1)
  const look = await card.evaluate((e) => { const s = getComputedStyle(e); return { border: s.borderTopWidth + ' ' + s.borderTopStyle, radius: s.borderTopLeftRadius }; });
  expect(look).toEqual({ border: '1px solid', radius: '2px' });
  // Keyboard focus is visible
  await page.locator('h1').click();
  for (let i = 0; i < 40 && !(await page.evaluate(() => document.activeElement?.classList.contains('s-placecard'))); i++) await page.keyboard.press('Tab');
  const ring = await card.evaluate((e) => ({ fv: e.matches(':focus-visible'), style: getComputedStyle(e).outlineStyle, width: parseFloat(getComputedStyle(e).outlineWidth) }));
  expect(ring.fv).toBe(true); expect(ring.style).toBe('solid'); expect(ring.width).toBeGreaterThanOrEqual(2);
});

test.describe('W-05 (approved 1 Dec): standalone links and the "On this page" rows are 44px targets', () => {
  for (const v of ['plain', 'mix']) {
    test(`${v}: "How our wedding childcare works" and "More questions" use the standalone link style; every contents row is 44px`, async ({ page }) => {
      await page.goto(`/${v}`);
      for (const name of ['How our wedding childcare works', 'More questions about our childcare']) {
        const a = page.getByRole('link', { name });
        await expect(a).toHaveClass(/\btext-link\b/);
        expect((await a.boundingBox()).height, name).toBeGreaterThanOrEqual(43.5);
        expect(await a.evaluate((e) => getComputedStyle(e, '::after').content)).toContain('→');
      }
      await page.goto(`/${v}/our-childcare`);
      const rows = await page.locator('.s-contents li a').evaluateAll((as) => as.map((a) => ({ h: a.getBoundingClientRect().height, x: a.getBoundingClientRect().left })));
      expect(rows).toHaveLength(v === 'mix' ? 9 : 7); // dual offer (13 Dec): the one design adds two rows
      for (const r of rows) expect(r.h).toBeGreaterThanOrEqual(43.5);
      // Plain: the text still starts at the same edge in each column. Mix (design review, 8 Dec): wrapping links, so no column check.
      if (v === 'plain') expect(new Set(rows.map((r) => Math.round(r.x))).size).toBeLessThanOrEqual(2);
    });
  }
});

// Rhys, 8 Dec: one set of fonts on the one design. Cards keep their invitation feel through layout only, so the script font is for the
// logo only (the design review, 8 Dec, moved the short section headings to the serif too), italics only for words Rhys italicised,
// and there are no small capitals or spaced capitals outside the logo.
test('the one design uses the site’s heading and body fonts everywhere: no one-off script, italic or small-caps text', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'computed fonts checked once, at desktop');
  for (const url of ['/', '/mix/our-childcare', '/mix/enquire', '/mix/privacy']) {
    await page.goto(url);
    const odd = await page.evaluate(() => [...document.querySelectorAll('body *')].flatMap((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return [];
      const cs = getComputedStyle(e), out = [];
      if (/Petit/.test(cs.fontFamily) && !e.closest('.s-brand, .s-footer-brand')) out.push('script');
      if (cs.fontStyle === 'italic' && e.tagName !== 'EM') out.push('italic');
      if (cs.fontVariantCaps !== 'normal') out.push('small caps');
      if (cs.textTransform === 'uppercase' && !e.closest('.s-brand, .s-footer-brand')) out.push('capitals');
      return out.length ? [`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${e.textContent.trim().slice(0, 30)}": ${out.join(', ')}`] : [];
    }));
    expect(odd, url).toEqual([]);
  }
});
