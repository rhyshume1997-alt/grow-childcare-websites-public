// DESIGN EXPERIMENT REV 1: no orange, rust, terracotta, peach or salmon anywhere (Rhys). Every element on every Designed page, at 390 and 1440, is read from its COMPUTED
// style: text colour, background (and gradients), the four borders, outline, text decoration, text and box shadows, SVG fill and stroke, caret and accent colour, and the
// ::before, ::after, ::marker and ::placeholder parts. Then every different link, button and summary is hovered, focused with the keyboard and pressed, and the empty
// enquiry form is sent to show its error state. ONE exception, by Rhys: the border-bottom colour of the current menu item's link (header.site nav a[aria-current="page"],
// #b87560). Its text, background, outline and every other part and state must still pass. Orange = hue 0 to 45 (or 345 up) with HSL saturation over 25% and HSV saturation over 10% (the pale creams are at 6% or less).
import { test, expect } from './fixtures.mjs';

const PAGES = ['', '/our-services', '/holiday-club', '/prices', '/contact-us', '/enquiry-simulated'];

const INSTALL = () => {
  // Read the colour a state settles on, not a half-finished transition.
  const st = document.createElement('style'); st.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.append(st);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; try { cx.fillStyle = s; } catch { return null; } cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return d[3] < 6 ? null : [d[0], d[1], d[2]]; };
  const orange = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return false; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const l = (mx + mn) / 2; return (h <= 45 || h >= 345) && d / (1 - Math.abs(2 * l - 1)) > 0.25 && d / mx > 0.10; };
  const find = (v) => !v ? [] : v.match(/(?:rgba?|color|oklab|oklch|lab|lch|hsla?|hwb)\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g) || [];
  const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'textDecorationColor', 'textShadow', 'boxShadow', 'fill', 'stroke', 'caretColor', 'accentColor', 'columnRuleColor'];
  const gate = { borderTopColor: ['borderTopWidth', 'borderTopStyle'], borderRightColor: ['borderRightWidth', 'borderRightStyle'], borderBottomColor: ['borderBottomWidth', 'borderBottomStyle'], borderLeftColor: ['borderLeftWidth', 'borderLeftStyle'], outlineColor: ['outlineWidth', 'outlineStyle'], textDecorationColor: ['textDecorationLine'] };
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`;
  const one = (e, pseudo, label, out) => {
    const cs = getComputedStyle(e, pseudo || null);
    if (pseudo && pseudo !== '::marker' && pseudo !== '::placeholder' && (cs.content === 'none' || cs.content === 'normal')) return;
    if (cs.display === 'none' && !pseudo) return;
    for (const p of PROPS) {
      const g = gate[p]; if (g) { if (p === 'textDecorationColor') { if (cs.textDecorationLine === 'none') continue; } else if (parseFloat(cs[g[0]]) === 0 || cs[g[1]] === 'none') continue; }
      if (p === 'fill' || p === 'stroke') { if (!(e instanceof SVGElement)) continue; if (cs[p] === 'none') continue; }
      if (p === 'borderBottomColor' && !pseudo && e.matches('header.site nav a[aria-current="page"]') && cs[p] === 'rgb(184, 117, 96)') continue; // the one allowed orange
      for (const c of find(cs[p])) { const v = rgba(c); if (v && orange(v)) out.push(`${label}${pseudo || ''} ${p}: ${c}`); }
    }
  };
  window.__scanOrange = (root, state) => {
    const out = []; const els = root ? [root, ...root.querySelectorAll('*')] : [...document.querySelectorAll('html, body, body *')];
    for (const e of els) {
      const label = `${state ? state + ' ' : ''}${name(e)}`;
      one(e, null, label, out); one(e, '::before', label, out); one(e, '::after', label, out);
      if (e.matches('li, summary')) one(e, '::marker', label, out);
      if (e.matches('input, textarea')) one(e, '::placeholder', label, out);
    }
    return [...new Set(out)];
  };
};

for (const p of PAGES) {
  test(`no orange on the Designed page ${p || '/'} (every element, then hover, keyboard focus, press and form errors)`, async ({ page }, info) => {
    test.skip(!/@(1440|390)$/.test(info.project.name), 'checked at 390 and 1440');
    await page.goto(p || '/');
    await page.evaluate(INSTALL);
    // 1. every element at rest, with every service panel opened so the contents are read too
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    expect(await page.evaluate(() => window.__scanOrange(null, 'rest')), 'orange at rest').toEqual([]);

    // 2. each different interactive element: hover, keyboard focus, press
    const sigs = await page.evaluate(() => {
      const seen = new Map();
      for (const e of document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]')) {
        if (!(e.getBoundingClientRect().width > 0) || getComputedStyle(e).visibility === 'hidden') continue;
        const k = `${e.tagName}|${e.className}|${e.closest('header,footer,nav,section,main,form')?.tagName}|${e.getAttribute('aria-current') || ''}|${e.type || ''}`;
        if (!seen.has(k)) { seen.set(k, [...document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]')].indexOf(e)); }
      }
      return [...seen.values()];
    });
    expect(sigs.length).toBeGreaterThan(3);
    const bad = [];
    await page.keyboard.press('Tab'); // keyboard modality, so :focus-visible applies
    for (const idx of sigs) {
      const h = await page.evaluateHandle((i) => document.querySelectorAll('a[href], button, summary, input, select, textarea, [tabindex]')[i], idx);
      const el = h.asElement(); if (!el) continue;
      await el.scrollIntoViewIfNeeded();
      await el.hover({ force: true, timeout: 3000 }).catch(() => {});
      bad.push(...await page.evaluate((e) => window.__scanOrange(e, 'hover'), el));
      await page.mouse.move(0, 0);
      await el.focus();
      bad.push(...await page.evaluate((e) => window.__scanOrange(e, 'focus'), el));
      await el.evaluate((e) => e.blur());
      const box = await el.boundingBox();
      if (box) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); bad.push(...await page.evaluate((e) => window.__scanOrange(e, 'press'), el)); await page.mouse.move(0, 0); await page.mouse.up(); }
      if (page.url().indexOf(p || '/') < 0) await page.goto(p || '/'), await page.evaluate(INSTALL), await page.keyboard.press('Tab');
    }
    expect([...new Set(bad)], 'orange in hover, focus or press').toEqual([]);

    // 3. the error state of the enquiry form
    const form = page.locator('form[data-simulated-enquiry]').first();
    if (await form.count()) {
      await form.scrollIntoViewIfNeeded();
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await form.locator('button[type="submit"]').click();
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.__scanOrange(null, 'error')), 'orange in the form error state').toEqual([]);
      expect(await page.locator('[aria-invalid="true"], .field-error').count(), 'the error state really showed').toBeGreaterThan(0);
    }
  });
}
