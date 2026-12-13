// The 60/30/10 palette (Neon, approved by Rhys 13 Dec): every readable colour is AA (4.5:1) on every surface it sits on,
// at rest, on hover, on focus and when pressed. Gold #c8a96e is decoration only and never text. Plain keeps its own palette.
// Three parts: the palette's own pairs (pure arithmetic), the tokens as the browser applies them, and a sweep of every
// piece of visible text on the key pages against the surface behind it.
import { test, expect } from '@playwright/test';

const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255]
    .map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

const P = {
  page: '#faf5ed', card: '#fffcf8', quiet: '#f2e8dc', ledge: '#efe3d5', warm: '#f5e6dc', trust: '#e9eee8',
  ink: '#3e312b', inkSoft: '#63534b', link: '#8f513d', sage: '#354b43', sageHover: '#293b34', ivory: '#faf5ed',
  gold: '#c8a96e', goldInk: '#7d5e2a',
};
const LIGHT = ['page', 'card', 'quiet', 'ledge', 'warm', 'trust'];

// Every text and surface pair in the spec, including hover, focus and pressed states. [text, surface, where]
const PAIRS = [
  ...['ink', 'inkSoft', 'link', 'goldInk'].flatMap((t) => LIGHT.map((s) => [t, s, `${t} text on the ${s} surface`])),
  ...LIGHT.map((s) => ['sage', s, `secondary button text and focus ring on ${s}`]),
  ['ivory', 'sage', 'primary button text, and the banner text, at rest'],
  ['ivory', 'sageHover', 'primary button text on hover and when pressed'],
  ['sage', 'trust', 'secondary button text on its hover tint, and the banner button on hover and pressed'],
  ['sage', 'ivory', 'the banner button at rest'],
  ['ivory', 'ink', 'footer text and links on the ink board'],
  ['ink', 'gold', 'the W inside the gold seal'],
];

test.describe('palette pairs', () => {
  for (const [t, s, where] of PAIRS) {
    test(`AA: ${where} (${P[t]} on ${P[s]})`, ({}, info) => {
      test.skip(info.project.name !== 'desktop', 'arithmetic: once is enough');
      const r = ratio(P[t], P[s]);
      console.log(`contrast ${P[t]} on ${P[s]}: ${r.toFixed(2)}:1  ${where}`);
      expect(r).toBeGreaterThanOrEqual(4.5);
    });
  }
  test('gold is decoration only: it would fail as text, so the tests below make sure no text uses it', ({}, info) => {
    test.skip(info.project.name !== 'desktop', 'arithmetic: once is enough');
    expect(ratio(P.gold, P.sage)).toBeLessThan(4.5);   // 4.18:1
    expect(ratio(P.gold, P.page)).toBeLessThan(4.5);   // 2.07:1
  });
});

test.describe('tokens as applied', () => {
  test('the home page: ivory paper, ink text, sage actions, terracotta links, the three kinds of band', async ({ page }) => {
    await page.goto('/');
    const css = (sel, prop, pseudo) => page.locator(sel).first().evaluate((e, [p, ps]) => getComputedStyle(e, ps || null)[p], [prop, pseudo]);
    expect(await css('body', 'backgroundColor')).toBe(rgb(P.page));
    expect(await css('#home-title', 'color')).toBe(rgb(P.ink));
    expect(await css('.s-hero .s-btn:not(.s-btn-quiet)', 'backgroundColor')).toBe(rgb(P.sage));
    expect(await css('.s-hero .s-btn:not(.s-btn-quiet)', 'color')).toBe(rgb(P.ivory));
    expect(await css('.xp-eyebrow', 'color')).toBe(rgb(P.link));
    expect(await css('.xp-suite', 'backgroundColor')).toBe(rgb(P.ledge));
    expect(await css('.xp-promises', 'backgroundColor')).toBe(rgb(P.warm));
    expect(await css('.xp-promise-card', 'backgroundColor')).toBe(rgb(P.card));
    expect(await css('.xp-promise', 'color', '::before')).toBe(rgb(P.link));
    expect(await css('.xp-people', 'backgroundColor')).toBe(rgb(P.trust));
    expect(await css('.xp-register > p', 'color', '::before')).toBe(rgb(P.link));
    expect(await css('.xp-envelope-back', 'backgroundColor')).toBe(rgb(P.sage));
    expect(await css('.xp-seal', 'backgroundColor')).toBe(rgb(P.gold));
    expect(await css('.xp-seal', 'color')).toBe(rgb(P.ink));
    expect(await css('.s-footer', 'backgroundColor')).toBe(rgb(P.ink));
  });

  test('focus rings: deep sage on the paper, ivory on the dark banner and the footer', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard focus');
    await page.goto('/');
    const ring = (sel) => page.locator(sel).first().evaluate((e) => { e.focus(); return getComputedStyle(e).outlineColor; });
    await page.keyboard.press('Tab'); // so focus-visible applies to programmatic focus too
    expect(await ring('.s-hero .s-btn')).toBe(rgb(P.sage));
    expect(await ring('.xp-envelope-back .s-btn')).toBe(rgb(P.ivory));
  });

  test('hover: the primary button darkens to the hover sage, the secondary takes the pale sage tint, both stay AA', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'fine pointer hover');
    await page.goto('/');
    const check = async (sel, bg, fg) => {
      const b = page.locator(sel).first();
      await b.hover();
      await expect.poll(() => b.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(rgb(bg));
      expect(await b.evaluate((e) => getComputedStyle(e).color)).toBe(rgb(fg));
    };
    await check('.s-hero .s-btn:not(.s-btn-quiet)', P.sageHover, P.ivory);
    await check('.s-hero .s-btn-quiet', P.trust, P.sage);
    await check('.xp-envelope-back .s-btn', P.trust, P.sage);
  });

  test('Plain keeps its own palette', async ({ page }) => {
    await page.goto('/plain');
    expect(await page.locator('.s-btn').first().evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(18, 53, 91)');
  });
});

// Every visible piece of text against the first solid surface behind it. Large text (24px, or 18.66px bold) needs 3:1.
for (const path of ['/', '/mix/wedding-nannies', '/mix/wedding-creche', '/mix/evening-babysitting', '/mix/our-childcare', '/mix/enquire']) {
  test(`every readable text is AA on its surface, and none is gold: ${path}`, async ({ page }) => {
    await page.goto(path);
    const failures = await page.evaluate(() => {
      const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : null; };
      const L = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const surface = (el) => {
        for (let n = el; n; n = n.parentElement) {
          const c = parse(getComputedStyle(n).backgroundColor);
          if (c && (c[3] === undefined || c[3] === 1)) return c;
        }
        return [255, 255, 255];
      };
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (!t.textContent.trim()) continue;
        const el = t.parentElement, cs = getComputedStyle(el);
        // disabled controls are exempt from contrast (WCAG 1.4.3), and the review tool bar is not part of the design
        if (el.closest('.vb, [aria-hidden="true"], .visually-hidden, .sr-only, script, style, noscript, :disabled, [aria-disabled="true"]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        let hidden = false;
        for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || Number(s.opacity) === 0 || (s.clip === 'rect(0px, 0px, 0px, 0px)') || s.clipPath === 'inset(50%)') { hidden = true; break; } }
        if (hidden) continue;
        const fg = parse(cs.color), bg = surface(el);
        const [a, b] = [L(fg), L(bg)].sort((p, q) => q - p);
        const cr = (a + 0.05) / (b + 0.05);
        const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        const gold = fg.slice(0, 3).join() === '200,169,110';
        if (cr < need || gold) out.push(`${cr.toFixed(2)}:1 (needs ${need}) ${cs.color} on rgb(${bg.slice(0, 3).join(', ')}): "${t.textContent.trim().slice(0, 40)}"`);
      }
      return [...new Set(out)];
    });
    expect(failures).toEqual([]);
  });
}
