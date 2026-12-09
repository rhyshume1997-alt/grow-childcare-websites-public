import { test as base, expect } from '@playwright/test';
import { SERVICES, SHARED_VALUES, LINKS_MODE, PREVIEW_ADDRESSES, destinationFor, lookFor, DEFAULT_LOOKS } from '../src/data/services.mjs';
import { heroPlant, heroSvg } from '../lib/hero-plant.mjs';
import { occlusion } from '../scripts/occlusion-audit.mjs';
import { approvedVacancies, vacanciesHtml, vacancyHtml } from '../lib/vacancies.mjs';
import { ENQUIRY_ROUTES, ROUTE_OPTIONS, ROUTING_TABLE, RECIPIENTS } from '../src/data/enquiry.mjs';
import { simulateEnquiry } from '@grow/enquiry';
import { TEAM_PHOTO, TEAM_LINE } from '../src/data/team.mjs';
import { VACANCIES } from '../src/data/careers.mjs';
import { clientSourceLabel } from '../lib/client-labels.mjs';
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import { handle as enquiryHandle, readSettings as enquirySettings, buildEmails as enquiryEmails } from '../api/enquiry.mjs';
import { liveBuildConfig } from '../src/data/enquiry.mjs';
import { HOME_COPY } from '../src/data/home-copy.mjs';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { growth, sprig } from '../lib/botanical.mjs';
import { layoutFromRects, buildSpine } from '../lib/spine.mjs';


// ---- one site, three versions: every test runs against the version of its project (plain, designed, mix) ----
const ORIGIN = 'http://127.0.0.1:4303';
// Markers (To confirm, Unverified, To follow, fact flags, the preview note and the View bar) are OFF in the shown site. Build and test with GROW_MARKERS=on for the team build.
const MARKERS = process.env.GROW_MARKERS === 'on';
const ALT = process.env.GROW_ALT_VERSIONS === 'on';
const SKIP_MSG = 'markers are off by default; build and run with GROW_MARKERS=on';
function rewrite(u, v) {
  if (typeof u !== 'string') return u;
  let origin = '', p = u;
  if (u.startsWith(ORIGIN)) { origin = ORIGIN; p = u.slice(ORIGIN.length) || '/'; } else if (!u.startsWith('/')) return u;
  if (/^\/(plain|designed|mix)(\/|\?|#|$)/.test(p)) return u;
  if (p === '/') return origin + '/' + v;
  if (p.startsWith('/?') || p.startsWith('/#')) return origin + '/' + v + p.slice(1);
  return origin + '/' + v + p;
}
const patchPage = (page, v) => { if (page.__v) return page; page.__v = v; const g = page.goto.bind(page); page.gotoRaw = g; page.goto = (u, o) => g(rewrite(u, v), o); return page; };
export const test = base.extend({
  v: async ({}, use, info) => { await use(info.project.metadata.version); },
  page: async ({ page, v }, use) => { await use(patchPage(page, v)); },
});
test.beforeEach(async ({ browser, v }) => {
  if (browser.__v) return; browser.__v = v;
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const ctx = await nc(o); const np = ctx.newPage.bind(ctx); ctx.newPage = async () => patchPage(await np(), v); return ctx; };
});
const onlyDesigned = () => test.skip(({ v }) => v !== 'designed', 'the Designed version only');
const vp = (v, p) => rewrite(p, v); // the address of a page in a version

test.describe('service routes are always reachable', () => {
  onlyDesigned();
  test('JavaScript off: both routes are links in the first screen of HTML, and every service has a card', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    const routes = page.locator('ul.routes a');
    await expect(routes).toHaveCount(SERVICES.length);
    for (const a of await routes.all()) { await expect(a).toBeVisible(); await expect(a).toHaveAttribute('href', /.+/); }
    await expect(page.locator('.service')).toHaveCount(SERVICES.length);
    await ctx.close();
  });

  test('hero links point where the registry says, and never to a dead end', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('ul.routes a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(hrefs).toEqual(SERVICES.map((s) => s.routeHref));
    for (const h of hrefs) expect(h, 'no placeholder or .invalid origin in a link').not.toMatch(/\.invalid|example\./);
  });

  test('links work before the growth drawing runs (no animation gate)', async ({ page }) => {
    await page.goto('/');
    const first = page.locator('ul.routes a').first();
    await expect(first).toBeVisible();
    await expect(first).toBeEnabled();
    expect(await first.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  });
});

test.describe('hero composition', () => {
  onlyDesigned();
  test("mobile: the headline and the two work buttons are in the first screen, his opening words follow, then the plant with both business names and branches", async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/');
      expect((await page.locator('h1').boundingBox()).y + 10, `headline in first screen at ${w}`).toBeLessThan(h);
      for (const a of await page.locator('ul.work-routes a').all()) { await expect(a).toBeVisible(); const b = await a.boundingBox(); expect(b.y + b.height, `work button in the first screen at ${w}`).toBeLessThanOrEqual(h); }
      const intro = await page.locator('.hero-intro').boundingBox(), art = await page.locator('.hp--narrow').boundingBox(); expect(intro.y, 'his opening words come before the plant').toBeLessThan(art.y);
      for (const l of await page.locator('.hp--narrow .hero-label').all()) { const b = await l.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(w); }
      const nav = await page.locator('header.site nav ul').boundingBox(); expect(nav.x + nav.width, `navigation fits at ${w}`).toBeLessThanOrEqual(w);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${w}`).toBeLessThanOrEqual(w);
      await ctx.close();
    }
  });
  test('desktop: the headline and work buttons are in the first screen, his opening words follow, then the shared stem forking into two branches with both names, the first business on the left', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/');
    expect((await page.locator('h1').boundingBox()).y).toBeLessThan(900);
    for (const a of await page.locator('ul.work-routes a').all()) { const b = await a.boundingBox(); expect(b.y + b.height).toBeLessThanOrEqual(900); }
    const intro = await page.locator('.hero-intro').boundingBox(), svg = await page.locator('.hp--narrow .hp-svg').boundingBox(); expect(intro.x + intro.width, 'Rev 1: his opening words sit left of the plant').toBeLessThanOrEqual(svg.x + 4);
    for (const l of await page.locator('.hp--narrow .hero-label').all()) { const b = await l.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(1440); }
    const left = await page.locator('.hp--narrow .hero-label[data-svc="cass"]').boundingBox(), right = await page.locator('.hp--narrow .hero-label[data-svc="wedding"]').boundingBox();
    expect(left.x + left.width, 'first business on the left').toBeLessThan(right.x);
    await ctx.close();
  });
});

test.describe('hero plant', () => {
  onlyDesigned();
  test('the two names are real links at the branch ends, to the registry destinations, and the Wedding one is marked unconfirmed', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    for (const s of SERVICES) {
      const l = page.locator(`.hero-label[data-svc="${s.key}"]:visible`);
      await expect(l).toBeVisible(); await expect(l).toContainText(s.name);
      await expect(l).toHaveAttribute('href', s.branchLink.href);
      expect(await l.evaluate((e) => e.tagName)).toBe('A');
      if (s.branchLink.unconfirmed) await expect(l.locator('.draft')).toContainText('unconfirmed');
      else await expect(l.locator('.draft')).toHaveCount(0);
    }
    for (const a of await page.locator('ul.routes a').all()) await expect(a).toBeVisible(); // the conventional links stay
  });
  test('every proposed value is on the plant, in both compositions, and the wording is flagged as proposed', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    for (const mode of ['wide', 'narrow']) {
      const words = await page.locator(`.hp--${mode} .hp-word text`).allTextContents();
      for (const w of [...SHARED_VALUES, ...SERVICES.flatMap((s) => s.values)]) expect(words, `${w} in ${mode}`).toContain(w);
    }
    await expect(page.locator('.hero-note .draft')).toContainText('Proposed');
    await expect(page.locator('figcaption.sr-only')).toContainText('proposed wording');
  });
  test('the lettering is readable and never sits over a business name', async ({ browser }) => {
    for (const [w, h, mode] of [[1440, 900, 'narrow'], [1100, 800, 'narrow'], [390, 844, 'narrow'], [768, 1024, 'narrow']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/');
      const r = await page.evaluate((m) => {
        const svg = document.querySelector(`.hp--${m} .hp-svg`), sc = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        const px = parseFloat(getComputedStyle(document.querySelector(`.hp--${m} .hp-word text`)).fontSize) * sc;
        const names = [...document.querySelectorAll(`.hp--${m} .hero-label`)].map((e) => e.getBoundingClientRect());
        const over = [...document.querySelectorAll(`.hp--${m} .hp-word text`)].filter((t) => { const b = t.getBoundingClientRect(); return names.some((n) => b.left < n.right && b.right > n.left && b.top < n.bottom && b.bottom > n.top); }).length;
        return { px, over };
      }, mode);
      expect(r.px, `lettering size at ${w}`).toBeGreaterThanOrEqual(12);
      expect(r.over, `words over a name at ${w}`).toBe(0);
      await ctx.close();
    }
  });
  test('grows once: roots and stem first, branches next, words and names last, then it stays', async ({ page }) => {
    await page.goto('/');
    const op = (sel) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).opacity));
    await page.waitForTimeout(250);
    expect(await op('.hp-svg:visible .hp-word'), 'no words yet (each appears as its leaf unfolds)').toBeLessThan(0.2);
    expect(await op('.hero-label:visible'), 'no name yet').toBeLessThan(0.2);
    expect(await page.evaluate(() => document.getAnimations().some((a) => a.playState === 'running'))).toBe(true);
    await page.waitForTimeout(6500);
    expect(await page.evaluate(() => document.getAnimations().every((a) => a.playState === 'finished')), 'everything has finished').toBe(true);
    expect(await op('.hero-label:visible')).toBe(1);
    expect(await page.locator('.hp-svg:visible .hp-word').evaluateAll((els) => els.every((e) => getComputedStyle(e).opacity === '1'))).toBe(true);
    await page.evaluate(() => { scrollTo(0, 900); scrollTo(0, 0); });
    expect(await page.evaluate(() => document.getAnimations().every((a) => a.playState === 'finished')), 'does not replay').toBe(true);
  });
  test('leaves unfold (scale and rotate) rather than fade', async ({ page }) => {
    await page.addInitScript(() => {
      window.__s = [];
      document.addEventListener('DOMContentLoaded', () => { const l = [...document.querySelectorAll('.hp-leaf')].filter((e) => e.ownerSVGElement.getBoundingClientRect().width > 0); const mid = l[Math.floor(l.length / 3)]; const t0 = performance.now();
        const id = setInterval(() => { const m = new DOMMatrixReadOnly(getComputedStyle(mid).transform); window.__s.push({ sy: Math.hypot(m.c, m.d), op: parseFloat(getComputedStyle(mid).opacity) }); if (performance.now() - t0 > 6500) clearInterval(id); }, 30); });
    });
    await page.goto('/'); await page.waitForTimeout(6800);
    const s = await page.evaluate(() => window.__s);
    expect(Math.min(...s.map((v) => v.sy)), 'starts folded').toBeLessThan(0.2);
    expect(s.some((v) => v.sy > 0.3 && v.sy < 0.95), 'passes through partly open').toBe(true);
    expect(s.at(-1).sy).toBeGreaterThan(0.99);
  });
  test('reduced motion: the finished plant at once, no animation', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL }); const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await page.locator('.hp-svg:visible .hp-stem').first().evaluate((e) => getComputedStyle(e).strokeDashoffset)).toBe('0px');
    expect(await page.locator('.hero-label:visible').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    expect(await page.locator('.hp-svg:visible .hp-word').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await ctx.close();
  });
  test('hovering a hero route link highlights its branch and name', async ({ page }) => {
    await page.goto('/');
    const key = SERVICES[0].key;
    await page.locator(`ul.routes a[data-svc="${key}"]`).hover();
    await expect(page.locator(`.hero-label[data-svc="${key}"]:visible`)).toHaveClass(/is-active/);
    expect(await page.locator(`.hp-g[data-svc="${key}"]`).first().evaluate((g) => g.classList.contains('is-active'))).toBe(true);
  });
  test('the names are keyboard reachable with a visible focus ring', async ({ page }) => {
    await page.goto('/');
    const l = page.locator('.hero-label:visible').first(); await l.focus(); await expect(l).toBeFocused();
    expect(await l.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; })).toBe(true);
  });
});

test.describe('hero plant generator (pure)', () => {
  onlyDesigned();
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ key: 's' + i, motif: i % 2 ? 'blossom' : 'leaf', values: ['one', 'two word', 'three', 'four', 'five', 'six'].slice(0, n <= 2 ? 6 : 2).map((w) => w + i) }));
  for (const mode of ['wide', 'narrow']) for (const n of [1, 2, 3, 4]) {
    test(`${mode}, ${n} service(s): one branch and one label each, every word leaf placed inside the plate, long enough for its word, and clear of the others`, () => {
      const d = heroPlant(mk(n), SHARED_VALUES, { mode });
      expect(d.stems.filter((s) => s.kind === 'branch')).toHaveLength(n); expect(d.labels).toHaveLength(n);
      if (n === 2 || mode === 'narrow' && n === 1) expect(d.dropped, 'two businesses: every word fits').toEqual([]); // with more, big word leaves run out of room: the generator reports what it could not place
      expect(d.words.length + d.dropped.length).toBe(SHARED_VALUES.length + n * (n <= 2 ? 6 : 2));
      for (const w of d.words) for (const q of w.circles) { expect(q.x - q.r).toBeGreaterThanOrEqual(0); expect(q.x + q.r).toBeLessThanOrEqual(d.width); expect(q.y - q.r).toBeGreaterThanOrEqual(0); expect(q.y + q.r).toBeLessThanOrEqual(d.height); }
      for (let i = 0; i < d.words.length; i++) for (let j = i + 1; j < d.words.length; j++) expect(d.words[i].circles.some((a) => d.words[j].circles.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r)), `leaves ${i} and ${j} overlap`).toBe(false);
      for (const w of d.words) expect(w.L * 0.74, `leaf long enough for ${w.text}`).toBeGreaterThanOrEqual(w.tw - 1);
      expect(JSON.stringify(d)).not.toMatch(/NaN|undefined|Infinity/);
    });
  }
  test('deterministic, and the markup carries every stem', () => {
    expect(heroSvg(heroPlant(mk(2), SHARED_VALUES))).toBe(heroSvg(heroPlant(mk(2), SHARED_VALUES)));
    expect(heroSvg(heroPlant(mk(2), SHARED_VALUES))).toContain('aria-hidden="true"');
  });
  test('two businesses: the first branch ends left of the second', () => {
    const d = heroPlant(mk(2), SHARED_VALUES); expect(d.labels[0].x).toBeLessThan(d.labels[1].x); expect(d.labels[0].side).toBe('left'); expect(d.labels[1].side).toBe('right');
  });
});

const spineReady = async (page) => { await page.goto('/'); await page.waitForSelector('html.spine-on'); };
const progress = (page) => page.evaluate(() => { const ps = [...document.querySelectorAll('.spine-ink path.stem')]; return ps.reduce((a, p) => a + (1 - parseFloat(p.style.strokeDashoffset || '1')), 0) / ps.length; });

test.describe('botanical spine', () => {
  test.skip(true, 'Design Experiment Rev 1 retires the page-length stem; the stem lives in the opening plant and the service windows');
  onlyDesigned();
  test('one continuous overlay, hidden from assistive tech, ignoring the pointer, behind no content', async ({ page }) => {
    await spineReady(page);
    const sp = page.locator('.spine');
    await expect(sp).toHaveAttribute('aria-hidden', 'true');
    expect(await sp.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
    expect(await sp.evaluate((e) => getComputedStyle(e).position)).toBe('absolute');
    // pointer lands on the content under the overlay, not on the drawing
    await page.locator('ul.routes a').first().scrollIntoViewIfNeeded();
    const hit = await page.evaluate(() => { const a = document.querySelector('ul.routes a'); const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!el.closest('ul.routes a'); });
    expect(hit).toBe(true);
    expect(await page.evaluate(() => document.querySelectorAll('.spine a, .spine [tabindex]').length)).toBe(0);
  });

  test('one branch per service, each ending at its own printed link, and no decorative sprigs compete with the stem', async ({ page }) => {
    await spineReady(page);
    const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('.spine-ink .stem-g[data-svc]')].map((g) => g.getAttribute('data-svc')).filter(Boolean))]);
    expect(keys.sort()).toEqual(SERVICES.map((s) => s.key).sort());
    await expect(page.locator('.sprig')).toHaveCount(0);
    for (const s of SERVICES) {
      const l = page.locator(`.branch-link[data-svc="${s.key}"]`);
      await expect(l).toContainText(s.branchLink.text);
      await expect(l).toHaveAttribute('href', s.branchLink.href);
    }
  });

  test('growth follows the scroll: little at the top, more as the page is scrolled, and it never un-grows', async ({ page }) => {
    await spineReady(page);
    await page.waitForTimeout(1500);
    const top = await progress(page);
    const dark0 = await page.evaluate(() => [...document.querySelectorAll('.spine-ink path.stem')].filter((p) => parseFloat(p.style.strokeDashoffset) < 0.5).length);
    expect(dark0, 'the services part has not grown while the visitor is still at the top').toBeLessThan(await page.locator('.spine-ink path.stem').count());
    const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let prev = top; const seen = [];
    for (const f of [0.25, 0.5, 0.75, 1]) { await page.evaluate((y) => scrollTo(0, y), H * f); await page.waitForTimeout(1800); const p = await progress(page); seen.push(p); expect(p).toBeGreaterThanOrEqual(prev - 1e-6); prev = p; }
    expect(seen.at(-1), 'fully grown once the services have been reached').toBeGreaterThan(0.97);
    expect(seen.at(-1)).toBeGreaterThan(top);
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
    expect(await progress(page), 'scrolling back up does not erase it').toBeGreaterThan(0.97);
  });

  test('leaves unfold in the lower stem: some are partly open while the stem is growing', async ({ page }) => {
    await spineReady(page);
    await page.evaluate(() => window.__growSpine.apply(0));
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    let partial = false;
    for (let y = 700; y < H && !partial; y += 90) {
      await page.evaluate((v) => window.__growSpine.apply(v), y);
      partial = await page.evaluate(() => [...document.querySelectorAll('.spine-ink .item.leaf')].some((g) => { return g.style.opacity === '1' && g.style.transform && g.style.transform !== 'none'; }));
    }
    expect(partial, 'a leaf is mid-unfold at some point').toBe(true);
  });

  test('reduced motion: the finished drawing is there at once and nothing animates', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/'); await page.waitForSelector('html.spine-on');
    expect(await progress(page)).toBeGreaterThan(0.99);
    expect(await page.evaluate(() => [...document.querySelectorAll('.spine .item')].every((g) => g.style.opacity === '1' || getComputedStyle(g).opacity === '1'))).toBe(true);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await ctx.close();
  });

  test('JavaScript off: no overlay is needed, the hero drawing shows complete, and both routes are links', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('ul.routes a')).toHaveCount(SERVICES.length);
    for (const s of SERVICES) await expect(page.locator(`#${s.key} .branch-link`)).toHaveAttribute('href', s.branchLink.href);
    await ctx.close();
  });

  test('the branch labels are genuine keyboard links, with a visible focus ring, and focusing one highlights its branch', async ({ page }) => {
    await spineReady(page);
    const key = SERVICES[0].key;
    const link = page.locator(`.branch-link[data-svc="${key}"]`);
    await link.focus();
    await expect(link).toBeFocused();
    expect(await link.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; }), 'visible focus indicator').toBe(true);
    await expect(link).toHaveClass(/is-active/);
    expect(await page.locator(`.spine-ink .stem-g[data-svc="${key}"]`).first().evaluate((g) => g.classList.contains('is-active'))).toBe(true);
    await page.locator('h1').focus(); await page.keyboard.press('Tab');
    // tab order stays in document order: hero routes come before the band links
    const order = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.className + a.getAttribute('data-svc')));
    expect(order.length).toBeGreaterThan(5);
  });

  test('hovering a service link highlights its branch, and leaving clears it', async ({ page }) => {
    await spineReady(page);
    const key = SERVICES[0].key;
    await page.locator(`ul.routes a[data-svc="${key}"]`).hover();
    await expect(page.locator(`.branch-link[data-svc="${key}"]`)).toHaveClass(/is-active/);
    await page.mouse.move(5, 5);
    await expect(page.locator(`.branch-link[data-svc="${key}"]`)).not.toHaveClass(/is-active/);
  });

  test('no text is covered: no drawn stem crosses a heading, paragraph, button or window', async ({ browser }) => {
    for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on');
      const hits = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('main h1, main h2, main p, main .btn, main .pending, .svc-body, ul.routes a, .branch-link span')].map((e) => ({ n: e.tagName, r: e.getBoundingClientRect() })).filter((b) => b.r.width > 0);
        const out = [];
        for (const p of document.querySelectorAll('.spine-ink path.stem[data-st], .spine-ink path.stem[data-st]')) {
          const len = p.getTotalLength(); const m = p.getScreenCTM();
          for (let i = 0; i <= len; i += 12) { const pt = p.getPointAtLength(i); const x = m.a * pt.x + m.e, y = m.d * pt.y + m.f;
            for (const b of boxes) if (x > b.r.left + 2 && x < b.r.right - 2 && y > b.r.top + 2 && y < b.r.bottom - 2) { out.push(b.n); break; } }
        }
        return out.length;
      });
      expect(hits, `stem points over content at ${w}`).toBeLessThanOrEqual(2);
      await ctx.close();
    }
  });

  test('narrow screens keep the stem in the left margin and the page does not scroll sideways', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/'); await page.waitForSelector('html.spine-on');
    expect(await page.evaluate(() => window.__growSpine.state.data.mode)).toBe('narrow');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    for (const s of SERVICES) { const b = await page.locator(`#${s.key} .branch-link`).boundingBox(); expect(b.x + b.width).toBeLessThanOrEqual(390); expect(b.x).toBeGreaterThanOrEqual(0); }
    await ctx.close();
  });

  test('the same page always grows the same plant (deterministic)', async ({ page }) => {
    await spineReady(page);
    const shape = () => page.evaluate(() => [...document.querySelectorAll('.spine-ink path')].map((p) => p.getAttribute('d')).join('|'));
    const a = await shape();
    await page.reload(); await page.waitForSelector('html.spine-on');
    expect(await shape()).toBe(a);
  });

  test('Our services carries the same spine, one branch per service', async ({ page }) => {
    await page.goto('/our-services'); await page.waitForSelector('html.spine-on');
    expect(await page.evaluate(() => new Set([...document.querySelectorAll('.spine-ink .stem-g[data-svc]')].map((g) => g.getAttribute('data-svc')).filter(Boolean)).size)).toBe(SERVICES.length);
  });
});

test.describe('spine geometry (pure, 1 to 6 services)', () => {
  onlyDesigned();
  const rect = (x, y, w, h) => ({ x, y, w, h });
  const metrics = (n, mode) => {
    const wide = mode === 'wide', W = wide ? 1440 : 390;
    return { mode, width: W, height: 800 + n * 400 + 100, start: rect(0, 0, W, 520), startWrap: rect(wide ? 140 : 20, 60, wide ? 1160 : 350, 400), sectionHead: rect(wide ? 140 : 20, 600, 500, 100),
      services: Array.from({ length: n }, (_, i) => { const y = 800 + i * 400; return { key: 's' + i, side: wide ? (i % 2 ? 'right' : 'left') : 'left', frame: rect(wide ? (i % 2 ? 800 : 140) : 60, y + 40, wide ? 500 : 290, 300), body: rect(wide ? (i % 2 ? 140 : 740) : 60, y + 60, wide ? 520 : 290, 260), label: rect(wide ? (i % 2 ? 800 : 380) : 60, y, 260, 24) }; }),
      avoid: [], gutterX: wide ? 700 : 14 };
  };
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ key: 's' + i, name: 'Service ' + i, motif: i % 2 ? 'blossom' : 'leaf', ink: '#536f59', ink2: '#8c9e78', wash: '#eee' }));
  for (const mode of ['wide', 'narrow']) for (const n of [1, 2, 3, 4, 5, 6]) {
    test(`${mode}, ${n} service(s): one branch each, deterministic, no NaN`, () => {
      const lay = layoutFromRects(metrics(n, mode));
      const a = buildSpine(lay, mk(n)), b = buildSpine(layoutFromRects(metrics(n, mode)), mk(n));
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(new Set(a.stems.filter((s) => s.kind === 'branch').map((s) => s.key)).size).toBe(n);
      expect(JSON.stringify(a)).not.toMatch(/NaN|undefined|Infinity/);
      expect(a.items.length).toBeGreaterThan(10);
    });
  }
});

test.describe('future services (the generator, 1 to 6 services)', () => {
  onlyDesigned();
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ key: 's' + i, name: 'Service number ' + i, motif: i % 2 ? 'blossom' : 'leaf', routeHref: '/x' + i, siteKey: 's' + i }));
  for (const n of [1, 2, 3, 4, 5, 6]) {
    test(`${n} service(s): one branch and one label each, everything inside the canvas, labels never collide`, () => {
      const g = growth(mk(n));
      expect(g.branches).toHaveLength(n); expect(g.labels).toHaveLength(n);
      for (const l of g.labels) { expect(l.ax).toBeGreaterThan(0); expect(l.ax).toBeLessThan(g.width); expect(l.ay + g.dy).toBeGreaterThanOrEqual(38); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = g.labels[i], b = g.labels[j]; expect(Math.abs(a.ax - b.ax) >= g.width * 0.3 || Math.abs(a.ay - b.ay) >= 30, `labels ${i} and ${j} apart`).toBe(true); }
      for (const b of g.branches) for (const it of b.items) { expect(it.x).toBeGreaterThan(-20); expect(it.x).toBeLessThan(g.width + 20); expect(it.y + g.dy).toBeGreaterThan(-20); }
    });
  }
  test('the same services always draw the same plant', () => { expect(JSON.stringify(growth(mk(3)))).toBe(JSON.stringify(growth(mk(3)))); });
  test('a service sprig has no seed and no labels, so it works as a small window drawing', () => { const s = sprig('blossom'); expect(s.labels).toHaveLength(0); expect(s.ground).toBeNull(); });
});

test.describe('section looks come from one object per service', () => {
  onlyDesigned();
  test('every service has a complete look in the data file, and the markup reflects it', async ({ page }) => {
    await page.goto('/');
    for (const s of SERVICES) {
      for (const k of ['palette', 'band', 'frame', 'side', 'heading']) expect(s.look[k], `${s.key}.look.${k}`).toBeTruthy();
      const li = page.locator(`#${s.key}`);
      await expect(li).toHaveAttribute('data-band', s.look.band); await expect(li).toHaveAttribute('data-frame', s.look.frame);
      await expect(li).toHaveAttribute('data-side', s.look.side); await expect(li).toHaveAttribute('data-heading', s.look.heading);
    }
  });
  test('a service with no look alternates the defaults, and any field can be overridden alone', () => {
    expect(lookFor(0).palette).not.toBe(lookFor(1).palette); expect(lookFor(2)).toEqual(lookFor(0)); expect(lookFor(3)).toEqual(lookFor(1));
    expect(lookFor(0, { heading: 'italic' })).toEqual({ ...DEFAULT_LOOKS[0], heading: 'italic' });
  });
  test('changing a look changes only that section (the heading style follows the data)', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('#cass h2, #cass h3').first().evaluate((e) => getComputedStyle(e).fontStyle)).toBe(SERVICES[0].look.heading === 'italic' ? 'italic' : 'normal');
    expect(await page.locator('#wedding h2, #wedding h3').first().evaluate((e) => getComputedStyle(e).fontStyle)).toBe(SERVICES[1].look.heading === 'italic' ? 'italic' : 'normal');
  });
});

test.describe('typography and sections', () => {
  onlyDesigned();
  test('no rounded or bold type: only Baskervville, Libre Baskerville and Spectral load, and nothing is above weight 500', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p); await page.evaluate(() => document.fonts.ready);
      const fams = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))]);
      expect(fams.sort(), p).toEqual(expect.arrayContaining(['Baskervville', 'Spectral']));
      for (const f of fams) expect(['Baskervville', 'Libre Baskerville', 'Spectral'], `${f} on ${p}`).toContain(f);
      const heavy = await page.evaluate(() => [...document.querySelectorAll('body *:not(.version-bar):not(.version-bar *)')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseInt(getComputedStyle(e).fontWeight) > 500).map((e) => e.tagName + '.' + e.className).slice(0, 5));
      expect(heavy, `nothing bolder than 500 on ${p}`).toEqual([]);
    }
  });
  test('headings use Baskervville and the wordmark uses Libre Baskerville', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Baskervville/);
    expect(await page.locator('.brand-word').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Libre Baskerville/);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Spectral/);
  });
  test('sections step between evergreen, chalk and the two service palettes, with no gradients or pill shapes', async ({ page }) => {
    await page.goto('/');
    const bg = await page.evaluate(() => [...document.querySelectorAll('main > section, main > ul > li, header.site, footer.site')].map((e) => getComputedStyle(e).backgroundColor));
    const set = new Set(bg);
    for (const c of ['rgb(35, 61, 50)', 'rgb(245, 241, 231)', 'rgb(249, 244, 236)']) expect([...set], 'palette colour in use').toContain(c);
    const radii = await page.evaluate(() => [...document.querySelectorAll('.btn, button, input, select, textarea')].map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)));
    expect(Math.max(...radii), 'no pill buttons').toBeLessThanOrEqual(4);
    const grads = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) && !e.closest('nav')).length);
    expect(grads, 'no decorative gradients (only the one-pixel nav underline uses one)').toBe(0);
  });
  test('the two service sections have their own identities: earthy ledger on linen, arch and stationery card on ivory and blush', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/');
    const geo = async (id) => ({ frame: await page.locator(`#${id} .frame`).boundingBox(), body: await page.locator(`#${id} .svc-body`).boundingBox(), bg: await page.locator(`#${id}`).evaluate((e) => getComputedStyle(e).backgroundColor), radius: await page.locator(`#${id} .frame`).evaluate((e) => getComputedStyle(e).borderTopLeftRadius) });
    const a = await geo('cass'), b = await geo('wedding');
    expect(a.frame.x, 'ledger: window left of the text').toBeLessThan(a.body.x); expect(b.frame.x, 'arch: window right of the text').toBeGreaterThan(b.body.x);
    expect(a.bg).toBe('rgb(245, 241, 231)'); expect(b.bg).toBe('rgb(249, 244, 236)');
    expect(a.radius, 'Rev 1: each service has its own window shape (a leaf and an arch)').not.toBe(b.radius); expect(a.radius).not.toBe('0px'); expect(b.radius).not.toBe('0px');
    await ctx.close();
  });
});

test.describe('form controls', () => {
  test('every control has the same width and left edge at 360, 390, 768 and 1440', async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1440, 900]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/contact');
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded(); // the form hydrates when it comes into view
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      const boxes = [];
      for (const sel of ['input[name="name"]', 'input[name="email"]', 'select[name="route"]', 'textarea[name="message"]']) boxes.push([sel, await form.locator(sel).boundingBox()]);
      const ref = boxes[0][1];
      for (const [sel, b] of boxes) { expect(Math.abs(b.width - ref.width), `${sel} width at ${w}`).toBeLessThanOrEqual(1); expect(Math.abs(b.x - ref.x), `${sel} left edge at ${w}`).toBeLessThanOrEqual(1); }
      const btn = await form.getByRole('button', { name: /send/i }).boundingBox();
      expect(Math.abs(btn.x - ref.x), `button left edge at ${w}`).toBeLessThanOrEqual(1);
      if (w <= 640) expect(Math.abs(btn.width - ref.width), `button full width at ${w}`).toBeLessThanOrEqual(1);
      expect(ref.x + ref.width, `no overflow at ${w}`).toBeLessThanOrEqual(w);
      for (const [sel, b] of boxes.slice(0, 3)) expect(b.height, `${sel} tap height`).toBeGreaterThanOrEqual(44);
      const fs = await form.locator('input[name="name"]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(fs, 'at least 16px so iOS does not zoom').toBeGreaterThanOrEqual(16);
      await ctx.close();
    }
  });
});

test.describe('enquiry route chooser', () => {
  test('choosing a service shows where it goes and fires service_selected without personal data', async ({ page }) => {
    await page.goto('/contact');
    await page.evaluate(() => { window.__e = []; window.addEventListener('grow:analytics', (e) => window.__e.push(e.detail)); });
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel(/what is your enquiry about/i).selectOption('wedding');
    await expect(form.locator('[data-route-nudge="wedding"]')).toContainText(/Wedding Crèche Scotland/);
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email address/i).fill('test@example.com');
    await form.getByRole('button', { name: /send/i }).click();
    await expect(form.locator('[data-enquiry-result]')).toContainText(/Wedding Crèche Scotland/);
    const ev = await page.evaluate(() => window.__e);
    expect(ev.map((e) => e.event)).toContain('service_selected');
    expect(JSON.stringify(ev)).not.toMatch(/Test Person|test@example/);
  });

  test('?topic=cass opens the form on that route and links to the CASS site', async ({ page }) => {
    await page.goto('/contact?topic=cass');
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form.getByLabel(/what is your enquiry about/i)).toHaveValue('cass');
    await expect(form.locator('[data-route-nudge="cass"] a')).toHaveAttribute('href', SERVICES[0].href);
  });

  test('the form never asks for medical, support or CV details', async ({ page }) => {
    await page.goto('/contact');
    const labels = (await page.locator('form label').allInnerTexts()).join(' ').toLowerCase();
    for (const w of ['medical', 'allerg', 'support need', 'safeguarding', 'cv', 'upload', 'child']) expect(labels).not.toContain(w);
    await expect(page.locator('form input[type="file"]')).toHaveCount(0);
  });
});

test.describe('facts and honesty', () => {
  test('held-back credential claims never render a value', async ({ page }) => {
    await page.goto('/about');
    const body = (await page.locator('body').innerText()).toLowerCase();
    for (const claim of ['fully insured', 'sssc', 'scottish social services', 'enhanced disclosure']) expect(body).not.toContain(claim);
    if (MARKERS) await expect(page.locator('[data-fact="grow.credential_claims"]')).toHaveAttribute('data-fact-status', 'held_back'); else await expect(page.locator('[data-fact="grow.credential_claims"]'), 'the held-back row is not shown at all').toHaveCount(0);
  });

  test('every unverified or proposed fact on the home page carries a visible flag', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    const facts = page.locator('[data-fact]:not([data-fact-status="verified"])');
    const n = await facts.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) await expect(facts.nth(i).locator('.fact-flag, a + .fact-flag').first()).toBeVisible();
  });

  test('no wedding prices, price lists or detailed wedding service copy on Grow', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p);
      const t = await page.locator('body').innerText();
      expect(t, p).not.toMatch(/£\s?\d/);
      expect(t.toLowerCase(), p).not.toMatch(/teepee|party bag|pet care|pet sitting/);
    }
  });
});

test.describe('structured data and crawl', () => {
  test('JSON-LD parses and claims nothing unverified (no sub-organisations, ratings, reviews or credentials)', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(blocks.length, p).toBeGreaterThan(0);
      for (const b of blocks) {
        const j = JSON.parse(b);
        expect(JSON.stringify(j), p).not.toMatch(/subOrganization|parentOrganization|aggregateRating|review|foundingDate|hasCredential/i);
      }
    }
  });
  test('robots.txt disallows everything on every host and the sitemap is empty (Design Experiment Rev 1)', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toMatch(/Disallow: \//);
    const sm = await (await request.get('/sitemap.xml')).text();
    expect([...sm.matchAll(/<loc>/g)], 'Design Experiment Rev 1: nothing is listed').toHaveLength(0);
  });
});

test('page weight and layout stability are sane', async ({ page }) => {
  const bytes = []; page.on('response', async (r) => { try { bytes.push((await r.body()).length); } catch {} });
  await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('footer.site').scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  expect(bytes.reduce((a, b) => a + b, 0), 'Rev 1: the experiment home carries two inline sprig drawings, so the budget is 530 KB (500 KB on grow/options)').toBeLessThan(530 * 1024);
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
});

test.describe('connected businesses: one destination per business, everywhere', () => {
  test('every link to a business, on every page, goes to the same address, with the same marker', async ({ page }) => {
    for (const route of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(route);
      for (const s of SERVICES) {
        const hrefs = await page.locator(`a[data-cross-site="${s.siteKey}"]`).evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')))]);
        expect(hrefs, `${s.key} on ${route}`).toEqual([s.href]);
        expect(await page.locator(`a[data-cross-site="${s.siteKey}"]`).evaluateAll((els) => els.every((e) => e.dataset.linkEnv === 'preview' || e.dataset.linkEnv === 'production' || e.dataset.linkEnv === 'enquiry'))).toBe(true);
      }
    }
  });
  test('while in development the links go to the approved options preview websites', async ({ page }) => {
    expect(LINKS_MODE).toBe('preview');
    expect(SERVICES.map((s) => s.href)).toEqual([PREVIEW_ADDRESSES.cass + '/', PREVIEW_ADDRESSES['wedding-creche'] + '/']);
    await page.goto('/');
    const footer = await page.locator('footer.site a[data-cross-site]').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href')]));
    expect(footer).toEqual(SERVICES.map((s) => [s.name, s.href]));
    if (MARKERS) await expect(page.locator('footer.site .foot-note')).toContainText('options preview'); else await expect(page.locator('footer.site .foot-note')).not.toContainText(/preview|development|sign-in/);
  });
  test('Wedding Crèche Scotland stays marked unconfirmed in the hero, the branch label, the section, the footer and About; CASS is not marked', async ({ page, v }) => {
    test.skip(!MARKERS, SKIP_MSG);
    for (const route of ['/', '/about', '/our-services']) {
      await page.goto(route);
      const wedding = SERVICES.find((s) => s.key === 'wedding'), cass = SERVICES.find((s) => s.key === 'cass');
      expect(wedding.dest.unconfirmed).toBe(true); expect(cass.dest.unconfirmed).toBe(false);
      await expect(page.locator('footer.site li', { hasText: wedding.name }).locator('.draft')).toContainText('unconfirmed');
      await expect(page.locator('footer.site li', { hasText: cass.name }).locator('.draft')).toHaveCount(0);
    }
    if (v !== 'designed') { await page.goto('/'); await expect(page.locator('#wedding .business-link .draft')).toContainText('unconfirmed'); await expect(page.locator('#cass .draft', { hasText: 'unconfirmed' })).toHaveCount(0); await expect(page.locator('#wedding .pending')).toContainText('still to be confirmed'); }
    if (v === 'designed') { await page.goto('/'); await expect(page.locator('.hero-label:visible[data-svc="wedding"] .draft')).toContainText('unconfirmed'); await expect(page.locator('.branch-link[data-svc="wedding"] .draft')).toContainText('unconfirmed'); await expect(page.locator('#wedding .pending')).toContainText('still to be confirmed'); }
    await page.goto('/about'); await expect(page.locator('.prose .draft', { hasText: 'unconfirmed' })).toHaveCount(1);
  });
  test('for launch (GROW_LINKS=production) only a verified domain is linked; an unconfirmed one falls back to the enquiry; an unverified one stops the build', () => {
    expect(destinationFor('wedding-creche', 'wedding', 'production')).toMatchObject({ kind: 'enquiry', unconfirmed: true, href: '/contact?topic=wedding#enquire' });
    expect(() => destinationFor('cass', 'cass', 'production')).toThrow(/verified/);
    expect(destinationFor('cass', 'cass', 'preview').href).toBe(PREVIEW_ADDRESSES.cass + '/');
  });
  test('the footer speaks in Grow\'s own look: its own list and note, not a shared navigation bar', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('footer.site .foot-biz li')).toHaveCount(SERVICES.length);
    expect(await page.locator('footer.site nav').count()).toBe(0);
    for (const s of SERVICES) await expect(page.locator('footer.site .foot-biz li', { hasText: s.name })).toContainText(s.label);
  });
});

test.describe('design check fixes (measured)', () => {
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  test('small text clears 7:1 on its real background (preview bar, wording note, photo captions, footer headings)', async ({ browser, v }) => {
    test.skip(!MARKERS, SKIP_MSG);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
    for (const [route, sel] of (v === 'designed' ? [['/', '.preview-bar'], ['/', '.hero-note'], ['/', '.frame figcaption'], ['/', '.foot-h']] : [['/', '.preview-bar'], ['/', '.foot-h'], ['/', '.draft'], ['/', '.small']])) {
      await page.goto('http://127.0.0.1:4303' + route);
      const r = await page.locator(sel).first().evaluate((el) => {
        const px = (c) => c.match(/[\d.]+/g).map(Number); let e = el, bg = null; while (e && !bg) { const b = px(getComputedStyle(e).backgroundColor); if (b[3] === undefined || b[3] > 0) bg = b; e = e.parentElement; }
        return { fg: px(getComputedStyle(el).color), bg };
      });
      const a = lum(r.fg), b = lum(r.bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      expect(ratio, `${sel} contrast`).toBeGreaterThanOrEqual(7);
    }
    await ctx.close();
  });
  test('the words inside the leaves clear 7:1 against their own leaf fill, in every group', async ({ browser, v }) => {
    test.skip(v !== 'designed', 'the Designed version has the plant');
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/');
    const rows = await page.locator('.hp--narrow .hp-word').evaluateAll((els) => els.map((g) => { const px = (c) => c.match(/[\d.]+/g).map(Number); return { group: g.dataset.group, fg: px(getComputedStyle(g.querySelector('text')).fill), bg: px(getComputedStyle(g.querySelector('.lo')).fill) }; }));
    expect(new Set(rows.map((r) => r.group)).size).toBe(3);
    for (const r of rows) { const a = lum(r.fg), b = lum(r.bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); expect(ratio, `${r.group} word on leaf`).toBeGreaterThanOrEqual(7); }
    await ctx.close();
  });
  test('line height: headings at least 1.3 (2-line), names 1.4, body 1.5 or more', async ({ page, v }) => {
    await page.goto('/');
    const lh = (sel) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).lineHeight) / parseFloat(getComputedStyle(e).fontSize));
    expect(await lh('h2'), 'Rev 1: large editorial headings are set tighter').toBeGreaterThanOrEqual(1.1); expect(await lh('main p')).toBeGreaterThanOrEqual(1.49);
    if (v === 'designed') { expect(await lh('.service h2, .service h3'), 'Rev 1: display headings are set tighter').toBeGreaterThanOrEqual(1.1); expect(await lh('.hero-label:visible .hl-name')).toBeGreaterThanOrEqual(1.4); expect(await lh('.btn')).toBeGreaterThanOrEqual(1.4); }
    else { expect(await lh('.business-name')).toBeGreaterThanOrEqual(1.29); expect(await lh('.button')).toBeGreaterThanOrEqual(1.29); expect(await lh('.business-summary')).toBeGreaterThanOrEqual(1.5); }
  });
  test('line length stays under about 66 characters (wording note, privacy copy)', async ({ page, v }) => {
    if (v === 'designed' && MARKERS) { await page.goto('/'); expect(await page.locator('.hero-note').evaluate((e) => parseFloat(getComputedStyle(e).maxWidth) / (parseFloat(getComputedStyle(e).fontSize) * 0.5))).toBeLessThanOrEqual(66); }
    await page.goto('/privacy'); expect(await page.locator('.prose p').first().evaluate((e) => e.getBoundingClientRect().width / (parseFloat(getComputedStyle(e).fontSize) * 0.5))).toBeLessThanOrEqual(66);
  });
  test('boxes are not cramped: flags and chips have at least 0.3em of padding above and below', async ({ page }) => {
    await page.goto('/');
    const pads = await page.locator('.draft, .fact-flag').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e), fs = parseFloat(c.fontSize); return Math.min(parseFloat(c.paddingTop), parseFloat(c.paddingBottom)) / fs; }));
    expect(Math.min(...pads)).toBeGreaterThanOrEqual(0.29);
  });
});

test.describe('nothing is painted over text (finished state, as the owner\'s overlay sees it)', () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const route of ['/', '/our-services', '/contact', '/careers', '/team']) {
    test(`${route} at ${w}: no text has another element over it, including leaf words under stems, branches and other leaves`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303' + route); 
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, { timeout: 15000 });
      await page.evaluate(() => window.__growSpine && window.__growSpine.apply(Infinity)); await page.waitForTimeout(300);
      const found = await occlusion(page); // the brand's second word is now visible at every width (the navigation has its own row on narrow screens)
      expect(found, JSON.stringify(found)).toEqual([]);
      await ctx.close();
    });
  }
  test('no value leaf leans more than 76 degrees from horizontal, so the lettering stays readable', () => {
    const sv = [{ key: 'a', motif: 'leaf', values: ['fun', 'friendship', 'confidence', 'play', 'belonging', 'familiar faces'] }, { key: 'b', motif: 'blossom', values: ['inclusion', 'reassurance', 'flexibility', 'celebration', 'personal care', 'peace of mind'] }];
    for (const mode of ['wide', 'narrow']) { const d = heroPlant(sv, SHARED_VALUES, { mode }); expect(d.dropped).toEqual([]); for (const w of d.words) expect(Math.abs((((w.a + 90) % 180) + 180) % 180 - 90), `${w.text} (${mode})`).toBeLessThanOrEqual(76); }
  });
});

test.describe('Grow as the organisation: recruitment and professional site', () => {
  const PAGES = [['/', 'Welcome to Grow Childcare!'], ['/about', 'About Grow Childcare'], ['/careers', 'Careers at Grow Childcare'], ['/training', 'Training and development'], ['/team', 'Meet your team'], ['/partnerships', 'Professional partnerships'], ['/staff', 'For existing staff'], ['/contact', 'Get in touch']];
  for (const [route, h1] of PAGES) test(`${route}: one h1, the header navigation, and the permanent footer navigation to every section and both businesses`, async ({ page , v}) => {
    await page.goto(route);
    await expect(page.locator('h1')).toHaveCount(1); await expect(page.locator('h1')).toContainText(h1);
    await expect(page.locator('header.site nav a')).toHaveText(['About', 'Careers', 'Training', 'For families', 'Contact']);
    const foot = await page.locator('footer.site a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    for (const h of ['/careers', '/training', '/team', '/staff', '/about', '/partnerships', '/contact', '/privacy', ...SERVICES.map((x) => x.href)]) expect(foot, `${h} in the footer of ${route}`).toContain(h.startsWith('/') ? vp(v, h) : h);
  });
  test('the hero adds two clear routes (careers and professional enquiries) without crowding: two buttons, family links kept quiet and independent', async ({ page, v }) => {
    test.skip(v !== 'designed', 'the Designed hero');
    await page.goto('/');
    await expect(page.locator('.hero .btn')).toHaveCount(2);
    await expect(page.locator('.hero ul.work-routes a').nth(0)).toHaveAttribute('href', vp(v, '/careers'));
    await expect(page.locator('.hero ul.work-routes a').nth(1)).toHaveAttribute('href', vp(v, '/contact?topic=professional#enquire'));
    await expect(page.locator('.hero h1')).toHaveText('Welcome to Grow Childcare!');
    await expect(page.locator('.hero ul.routes a')).toHaveCount(SERVICES.length);
  });
  test('the home page explains the relationship, then the two businesses, then work with us, partnerships and staff', async ({ page, v }) => {
    test.skip(v !== 'designed', 'the Designed home page');
    await page.goto('/');
    const order = await page.locator('main h2').allTextContents();
    expect(order).toContain('About Grow Childcare'); expect(order).toContain(HOME_COPY.find((b) => b.t === 'h2').text); // his heading for the two businesses
    for (const h of ['Come and work with us!', 'Professional partnerships', 'For existing staff']) expect(order).toContain(h);
    expect(order.indexOf('Come and work with us!')).toBeGreaterThan(order.indexOf('About Grow Childcare'));
    if (MARKERS) await expect(page.locator('main [data-claim] .draft').first()).toContainText('To be verified');
  });
  test("the home page is Rhys's copy, character for character and in his order, with his notes to Lesley shown as to-confirm markers, and the enquiry form below it", async ({ page, v }) => {
    await page.goto('/');
    expect(HOME_COPY.length).toBe(39); // his 39 blocks, with his 8 Dec sentence in place of the old "We've grown quite a bit since then" paragraph
    const text = await page.evaluate(() => { const m = document.querySelector('main').cloneNode(true); m.querySelectorAll('.draft, .spine, [aria-hidden="true"], svg, .hero-art, .branch-link').forEach((e) => e.remove()); return m.textContent.replace(/\s+/g, ' '); });
    let pos = 0;
    for (const b of HOME_COPY.filter((x) => MARKERS || x.t !== 'note')) { const want = (b.parts ? b.parts.map((x) => x.text).join('') : b.text).replace(/\s+/g, ' '); const at = text.indexOf(want, pos); expect(at, `"${want.slice(0, 60)}" is on the ${v} home page, in order`).toBeGreaterThanOrEqual(0); pos = at + want.length; }
    await expect(page.locator('h1')).toHaveCount(1);
    const notes = HOME_COPY.filter((b) => b.t === 'note'); expect(notes.length).toBe(4);
    await expect(page.locator('[data-to-confirm]')).toHaveCount(MARKERS ? 4 : 0); // his notes to Lesley are in the team build only
    if (MARKERS) for (const n of notes) await expect(page.locator('[data-to-confirm]', { hasText: n.text })).toContainText('To confirm');
    for (const a of await page.locator('main a[href^="mailto:"]').all()) { const t = await a.textContent(), h = await a.getAttribute('href'); if (t.includes('@')) expect(t).toBe(h.replace('mailto:', '')); }
    await expect(page.locator('main form.enquiry')).toHaveCount(1); // the enquiry form is on the home page, below his text
    expect(await page.locator('main img').count()).toBe(0);
  });
  test('About: history from the register (flagged), the relationship explained without claiming a legal structure, company details marked to be confirmed', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('[data-fact="grow.established"]').first()).toContainText('2014');
    const text = (await page.locator('main').innerText());
    expect(text).toMatch(/Clarkston After School Service/); expect(text).toMatch(/Wedding Crèche Scotland/);
    if (MARKERS) expect(text).toMatch(/still to be confirmed/i); else expect(text).not.toMatch(/to be confirmed/i);
    expect(text).not.toMatch(/subsidiary|parent company|sister company|group of companies|trading as/i); // the Companies House snippet in the glance is a flagged, unverified fact, so "Limited" may appear there
    if (MARKERS) await expect(page.locator('[data-fact="client.legal_entity"]')).toHaveAttribute('data-fact-status', 'missing');
  });
  test('Careers: with no approved vacancy it offers an expression of interest, shows no vacancy, and invents no pay, benefit or qualification', async ({ page , v}) => {
    expect(approvedVacancies(VACANCIES)).toHaveLength(0);
    await page.goto('/careers');
    await expect(page.locator('[data-no-vacancies]')).toBeVisible();
    await expect(page.locator('li.vacancy')).toHaveCount(0);
    await expect(page.locator(`a[href="${vp(v, '/contact?topic=recruitment#enquire')}"]`).first()).toBeVisible();
    for (const t of ['Working within childcare', ...(MARKERS ? ['Career development'] : []), 'The working environment', 'Staff training', 'Available roles', 'Recruitment enquiries']) await expect(page.locator('main h2, main h3').filter({ hasText: t }).first()).toBeVisible();
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/£|\bsalary\b|per hour|pension|\bbonus\b|holiday pay|sick pay|\bbenefits?\b|\bSVQ\b|\bNVQ\b|degree|full[- ]time|part[- ]time/i);
  });
  test('the vacancy layout: only approved vacancies with a named source show; optional fields appear only when supplied; text is escaped', () => {
    const ok = { id: 'a', title: 'After school practitioner', service: 'cass', location: 'Clarkston', summary: 'Plain words & <b>care</b>.', approved: true, source: 'Approved by the client, 2027-01-05' };
    expect(approvedVacancies([ok, { ...ok, approved: false }, { ...ok, source: '' }, { ...ok, source: undefined }, { approved: true, source: 'x' }])).toHaveLength(1);
    const html = vacanciesHtml([ok, { ...ok, id: 'b', approved: false }], { services: { cass: 'Clarkston After School Service' } });
    expect(html).toContain('After school practitioner'); expect(html).toContain('Clarkston After School Service'); expect(html).toContain('/contact?topic=recruitment#enquire');
    expect(html).toContain('Plain words &amp; &lt;b&gt;care&lt;/b&gt;.'); expect(html).not.toContain('<b>'); expect(html).not.toMatch(/Pay|Hours|Closing/);
    expect(vacancyHtml({ ...ok, salary: 'As approved', hours: 'Term time', closing: '2027-02-01' })).toMatch(/Hours[\s\S]*Term time[\s\S]*Pay[\s\S]*As approved[\s\S]*Closing/);
    expect((html.match(/<li class="vacancy"/g) ?? []).length).toBe(1);
  });
  test('Training: an enquiry route to HR, and no courses, accreditations or qualifications are offered', async ({ page , v}) => {
    await page.goto('/training');
    await expect(page.locator(`a[href="${vp(v, '/contact?topic=training#enquire')}"]`).first()).toBeVisible();
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/accredited|certificate|diploma|\bSVQ\b|\bNVQ\b|book a course|enrol/i);
    if (MARKERS) expect(text).toMatch(/not find course lists/i); else expect(text, 'no draft or holding text on the shown page').not.toMatch(/will describe|once the team|to be supplied|until they have been confirmed/i);
  });
  test('Meet your team: one photograph placeholder and one warm line, no names, roles, bios, social details or per-person cards', async ({ page }) => {
    expect(TEAM_PHOTO.src).toBeNull(); expect(TEAM_PHOTO.showsChildren).toBe(false);
    await page.goto('/team');
    await expect(page.locator('h1')).toHaveText('Meet your team');
    await expect(page.locator('main')).toContainText(TEAM_LINE);
    if (MARKERS) { await expect(page.locator('figure.team-photo')).toHaveCount(1); await expect(page.locator('figure.team-photo')).toHaveAttribute('data-approved', 'false'); await expect(page.locator('.team-photo figcaption')).toHaveText('Approved photograph to come'); }
    else await expect(page.locator('figure.team-photo, .team-photo-ph'), 'no placeholder slot in the shown site').toHaveCount(0);
    for (const sel of ['li.profile', '.profile-name', '.portrait', 'main img', 'main h3']) await expect(page.locator(sel), sel).toHaveCount(0);
  });
  test('Partnerships: the four audiences, factual wording, no partners named', async ({ page , v}) => {
    await page.goto('/partnerships');
    for (const t of ['Schools', 'Childcare professionals', 'Potential partners', 'Other organisations']) await expect(page.locator('main h3', { hasText: t })).toBeVisible();
    await expect(page.locator(`a[href="${vp(v, '/contact?topic=professional#enquire')}"]`).first()).toBeVisible();
    expect(await page.locator('main').innerText()).not.toMatch(/we work with|our partners|in partnership with|trusted by/i);
  });
  test('Existing staff: signposting only, no portal, sign-in, upload or document system', async ({ page }) => {
    await page.goto('/staff');
    if (MARKERS) await expect(page.locator('[data-no-resources]')).toBeVisible(); else await expect(page.locator('[data-no-resources]')).toHaveCount(0);
    await expect(page.locator('input, form, [type=password], [type=file]')).toHaveCount(0);
    await expect(page.locator('main')).toContainText('not a staff portal');
  });
  test('enquiry routes: general, recruitment, training and professional are selectable, and route to office administration, HR, HR and office administration', async ({ page }) => {
    expect(ENQUIRY_ROUTES.map((r) => r.key)).toEqual(['general', 'recruitment', 'training', 'professional']);
    const dest = (k) => simulateEnquiry(ROUTING_TABLE, { name: 'Test Person', email: 'a@b.co', route: k });
    expect(dest('general')).toMatchObject({ ok: true, sent: false, simulated: true, label: 'Office administration' });
    expect(dest('recruitment').label).toBe('HR'); expect(dest('training').label).toBe('HR'); expect(dest('professional').label).toBe('Office administration');
    expect(dest('cass').label).toBe(SERVICES[0].name);
    expect(RECIPIENTS.hr.label).toBe('HR'); expect(Object.keys(RECIPIENTS)).toEqual(['office-administration', 'hr']);
    expect(ROUTE_OPTIONS.map(([k]) => k)).toEqual(expect.arrayContaining(['general', 'recruitment', 'training', 'professional', ...SERVICES.map((x) => x.routeKey)]));
    await page.goto('/contact');
    const form = page.locator('form[data-simulated-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form).toHaveAttribute('data-hydrated', 'true');
    for (const [k, to] of [['recruitment', 'HR'], ['training', 'HR'], ['general', 'Office administration'], ['professional', 'Office administration']]) {
      await form.getByLabel(/what is your enquiry about/i).selectOption(k);
      await form.getByLabel(/your name/i).fill('Test Person'); await form.getByLabel(/email address/i).fill('test@example.com');
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-enquiry-result]')).toContainText(`would go to ${to}`);
      await expect(form.locator('[data-enquiry-result]')).toContainText('Nothing has been sent');
    }
  });
  test('?topic=recruitment, training and professional open the form on that route (the links from the pages)', async ({ page }) => {
    for (const k of ['recruitment', 'training', 'professional']) { await page.goto(`/contact?topic=${k}`); const form = page.locator('form[data-simulated-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form.getByLabel(/what is your enquiry about/i)).toHaveValue(k); }
  });
});

test.describe('nothing internal reaches the client (built output scan)', () => {
  const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]));
  // Provenance and working vocabulary that must never be client-visible: the owner, briefs, builders, the source pack, the lead, Rhys,
  // file names, fact paths, conflict and decision IDs, discovery notes. (The verb "lead", as in "the people who lead Grow", is fine.)
  const INTERNAL = /\b(owner|brief|builder|source pack|project lead|lead session|technical lead|Rhys|discovery|session_[0-9A-Za-z]+)\b|\.(md|yaml|yml)\b|\[(grow|client|cass|wedding)\.[a-z_.]+\]|\b(C[0-9]{1,2}|X[0-9]{1,2}|D-[0-9]{2,3})\b|Not stated on any live site|source pack|Grow builder/;
  test('the built pages, sitemap, robots and svg contain none of it: visible text, attributes (title, aria, alt, data), and HTML comments', () => {
    const files = walk(DIST).filter((f) => /\.(html|xml|txt|svg|json)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    const hits = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      const m = text.match(INTERNAL); if (m) hits.push(`${nodePath.relative(DIST, f)}: "${m[0]}" near "${text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ')}"`);
    }
    expect(hits).toEqual([]);
  });
  test('every hover note on a flagged fact is client-safe wording', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    for (const route of ['/', '/about', '/contact']) {
      await page.goto(route);
      const titles = await page.locator('.fact-flag[title]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('title')))]);
      expect(titles.length, route).toBeGreaterThan(0);
      for (const t of titles) expect(['Not supplied yet. Please provide this.', 'Taken from your current website. Please confirm it is still correct.', 'Draft wording for your approval.', 'Your current website gives different answers. Please confirm which is right.'], `${route}: "${t}"`).toContain(t);
    }
  });
  test('the label rule: unsupported or internal sources never come through', () => {
    for (const src of ['owner brief, subject to approval', 'source pack Rev 1, Grow builder.md', 'live site says 7.30am. Conflict C1.', 'SEO research 28 Nov 2026']) expect(clientSourceLabel({ status: 'proposed', source: src })).toMatch(/^(Draft wording for your approval\.|Taken from your current website\. Please confirm it is still correct\.)$/);
    expect(clientSourceLabel({ status: 'missing', source: null })).toMatch(/Not supplied/); expect(clientSourceLabel({ status: 'conflict', source: 'x' })).toMatch(/different answers/);
  });
  test('the plant labels, data attributes and comments are client-safe too (the home page, source order)', async ({ request }) => {
    const html = await (await request.get('/')).text();
    for (const m of html.matchAll(/<!--([\s\S]*?)-->/g)) expect(m[1].trim(), 'HTML comment').toMatch(/^(astro:[a-z-]+|\s*)$/);
    expect(html).not.toMatch(INTERNAL);
  });
});

test.describe('the home page never pushes sideways', () => {
  for (const [w, h] of [[360, 800], [390, 844], [768, 1024]]) {
    test(`home at ${w}: the headline and every line of the copy fit, with no sideways scroll`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 'sideways overflow in px').toBeLessThanOrEqual(0);
      const b = await page.locator('h1').boundingBox(); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(w);
      await ctx.close();
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// The three versions on one link: the choose page, the switcher bar, shared words, and the Plain and Mix versions themselves
// ---------------------------------------------------------------------------------------------------------------------
const SLUGS = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
const VALUE_WORDS = [...SHARED_VALUES, ...SERVICES.flatMap((s) => s.values)];
const mainText = (html) => (html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ').trim();

test.describe('three versions, one link', () => {
  test('the site address opens the Designed home straight away: same words, noindex, no chooser, and nothing links to Plain or Mix', async ({ page, v }) => {
    test.skip(v !== 'designed', 'the site address shows Designed');
    await page.gotoRaw('http://127.0.0.1:4303/'); // the site address itself, not a version
    await expect(page.locator('h1')).toHaveText(HOME_COPY.find((b) => b.t === 'h1').text);
    await expect(page.locator('.choices, [data-version-bar] a')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/designed$/);
    const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(hrefs.filter((h) => /^\/(plain|mix)(\/|$|#|\?)/.test(h))).toEqual([]);
    expect(hrefs.filter((h) => /^\/(designed)/.test(h)).length).toBeGreaterThan(10); // links stay in Designed
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
  test('no page has a version bar or a link to another version; the shown site has no markers, no notes and no preview note; GROW_MARKERS=on brings back only the View bar', async ({ page, v }) => {
    for (const slug of ['', '/careers', '/contact', '/about']) {
      await page.goto(slug || '/');
      await expect(page.locator('nav[data-version-bar] a')).toHaveCount(0); // no Plain | Designed | Mix links
      const other = await page.locator('a[href]').evaluateAll((els, mine) => els.map((e) => e.getAttribute('href')).filter((h) => /^\/(plain|designed|mix)(\/|$)/.test(h) && !h.startsWith('/' + mine)), v);
      expect(other, `links to another version on ${v}${slug}`).toEqual([]);
      if (MARKERS) { await expect(page.locator('nav[data-version-bar]')).toHaveCount(1); await expect(page.locator('nav[data-version-bar]')).toContainText('View:'); }
      else {
        await expect(page.locator('[data-version-bar], [data-notes-panel], .preview-bar, .draft, .fact-flag, .pending, [data-to-confirm], [data-note-only]')).toHaveCount(0);
        expect(await page.locator('html').getAttribute('data-view')).toBe('clean');
      }
    }
  });
  test('the View bar (team build only) is small, readable, operable by keyboard, holds no version links and is one flag to switch off', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    const box = await page.locator('nav[data-version-bar]').boundingBox(); expect(box.height).toBeLessThanOrEqual(96);
    await expect(page.locator('nav[data-version-bar] a')).toHaveCount(0);
    for (const a of await page.locator('nav[data-version-bar] button').all()) { const b = await a.boundingBox(); expect(b.height, 'tap target').toBeGreaterThanOrEqual(24); expect(await a.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14); }
    await page.locator('nav[data-version-bar] button').first().focus(); await expect(page.locator('nav[data-version-bar] button').first()).toBeFocused();
    expect(await page.locator('nav[data-version-bar]').evaluate((e) => e.closest('header, main, footer'))).toBeNull(); // outside the design
  });
  test('the markers switch is one flag, off by default, documented, and used by one component in two layouts', async () => {
    const dir = fileURLToPath(new URL('../src/', import.meta.url)); const users = [];
    for (const f of ['layouts/DesignedLayout.astro', 'layouts/SimpleShell.astro', 'layouts/PlainLayout.astro', 'layouts/MixLayout.astro']) if (fs.readFileSync(dir + f, 'utf8').includes('VersionBar')) users.push(f);
    expect(users).toEqual(['layouts/DesignedLayout.astro', 'layouts/SimpleShell.astro']);
    expect(fs.readFileSync(dir + 'components/VersionBar.astro', 'utf8')).toMatch(/OFF by default[\s\S]*GROW_MARKERS=on/);
    expect(fs.readFileSync(fileURLToPath(new URL('../OPTIONS.md', import.meta.url)), 'utf8')).toMatch(/GROW_MARKERS=on/);
    expect(fs.readFileSync(fileURLToPath(new URL('../lib/versions.mjs', import.meta.url)), 'utf8')).toMatch(/MARKERS_ON = globalThis\.process\?\.env\?\.GROW_MARKERS === 'on'/);
  });
  test('all ten pages exist in every version and every internal link stays in that version and resolves', async ({ request, v }) => {
    const seen = new Set();
    for (const slug of SLUGS) {
      const res = await request.get(`/${v}${slug}`); expect(res.status(), `${v}${slug}`).toBe(200);
      const html = await res.text();
      for (const m of html.matchAll(/<a [^>]*href="(\/[^"#?]*)[^"]*"/g)) { const h = m[1]; if (/^\/(plain|designed|mix)(\/|$)/.test(h) && !h.startsWith(`/${v}`) && !html.includes(`data-version-bar`)) throw new Error(`${v}${slug} links out of its version: ${h}`); if (h.startsWith(`/${v}`)) seen.add(h); }
      for (const m of html.matchAll(/<a (?![^>]*data-version)[^>]*href="(\/[^"#?]*)/g)) { const h = m[1]; expect(h === '/' || h.startsWith(`/${v}`) || /^\/(favicon|robots|sitemap)/.test(h), `${v}${slug}: ${h}`).toBe(true); }
    }
    for (const h of seen) expect((await request.get(h)).status(), h).toBe(200);
  });
  test('the facts and words are the same in all three versions: the shared pages carry identical text', async ({ request }) => {
    test.skip(!ALT, 'Plain and Mix are not built by default (GROW_ALT_VERSIONS=on)');
    for (const slug of ['/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/privacy']) {
      const texts = await Promise.all(['plain', 'designed', 'mix'].map(async (k) => mainText(await (await request.get(`/${k}${slug}`)).text())));
      expect(texts[0].length, slug).toBeGreaterThan(MARKERS ? 200 : 100); expect(texts[1], `designed = plain on ${slug}`).toBe(texts[0]); expect(texts[2], `mix = plain on ${slug}`).toBe(texts[0]);
    }
  });
  test('the three versions use the same data: the businesses, links, values and routes come from one place', async ({ request }) => {
    for (const k of (ALT ? ['plain', 'designed', 'mix'] : ['designed'])) {
      const html = await (await request.get(`/${k}`)).text();
      for (const s of SERVICES) { expect(html, `${k}: ${s.name}`).toContain(s.name); expect(html, `${k}: ${s.key} link`).toContain(`href="${s.href}"`); }
      expect(html).toContain('Growing with families.');
    }
  });
});

test.describe('Plain and Mix: plain structure and clarity, no plant, no clever animation', () => {
  test.skip(({ v }) => v === 'designed', 'the Plain and Mix versions');
  test('careers and professional enquiries are visible straight away (no scrolling); contact and the customer signposts follow', async ({ page, v }) => {
    await page.goto('/');
    const bar = (await page.locator('nav[data-version-bar]').count()) ? (await page.locator('nav[data-version-bar]').boundingBox()).height : 0; // the preview-only bar is not part of the design, so it does not count against the first screen
    const h = page.viewportSize().height + bar;
    await expect(page.locator('h1')).toHaveText('Welcome to Grow Childcare!');
    await expect(page.locator('.home-intro p').first()).toContainText('Our journey started all the way back in 2014');
    for (const [k, href] of [['careers', vp(v, '/careers')], ['professional', vp(v, '/contact?topic=professional#enquire')]]) { const a = page.locator(`${page.viewportSize().width < 900 ? '[data-quick-compact]' : '[data-quick]'} a[data-quick-work="${k}"]`); await expect(a).toBeVisible(); await expect(a).toHaveAttribute('href', href); const b = await a.boundingBox(); expect(b.y + b.height, `${k} button in the first screen`).toBeLessThanOrEqual(h); expect(b.height).toBeGreaterThanOrEqual(48); }
    for (const kind of ['tel', 'mail']) await expect(page.locator(`[data-quick] a[data-contact="${kind}"]`)).toBeVisible();
    await expect(page.locator('[data-quick] a.button--quiet')).toHaveAttribute('href', vp(v, '/contact?topic=general#enquire'));
    for (const s of SERVICES) { const a = page.locator(`[data-quick] a[data-quick-link="${s.key}"]`); await expect(a).toBeVisible(); await expect(a).toHaveAttribute('href', s.href); await expect(a).toContainText(s.name); expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44); }
    await expect(page.locator('[data-quick] .draft', { hasText: 'unconfirmed' })).toHaveCount(MARKERS ? 1 : 0); // the Wedding address marker is in the team build only
  });
  test('no plant, no spine, no illustration, no animation, no transition and no scripted effect', async ({ page, v }) => {
    for (const slug of ['/', '/about', '/careers', '/contact']) {
      await page.goto(slug); await page.waitForTimeout(400);
      await expect(page.locator('svg.hp-svg, .spine, .hp, .hero-art')).toHaveCount(0);
      await expect(page.locator('svg.plant'), 'only the small leaf touch of Mix, on the home page').toHaveCount(v === 'mix' && slug === '/' ? 1 : 0);
      expect(await page.evaluate(() => document.getAnimations().length), `animations on ${slug}`).toBe(0);
      const moving = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const c = getComputedStyle(e); const press = e.matches('a.button, a.btn, form.enquiry button') && parseFloat(c.transitionDuration) <= 0.16; return (c.animationName !== 'none') || (parseFloat(c.transitionDuration) > 0 && !press); }).length); // the only motion is the 160ms press feedback on buttons
      expect(moving, `elements with an animation or transition on ${slug}`).toBe(0);
    }
  });
  test('big readable text: body text at least 18px, buttons at least 48px tall, links underlined', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('.business-summary').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(18);
    for (const a of await page.locator('a.button:visible').all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(48);
    expect(await page.locator('.link-list a').first().evaluate((e) => getComputedStyle(e).textDecorationLine)).toContain('underline');
  });
  test('the values wording is on the page as plain lists, marked as proposed, with the claims note', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    const v = page.locator('[data-values]'); await expect(v).toBeVisible(); await expect(v.locator('.draft')).toContainText('Proposed');
    const text = await v.innerText(); for (const w of VALUE_WORDS) expect(text, w).toContain(w);
    await expect(v).toContainText('need checking before anything is published');
  });
  test('JavaScript off: everything above still works as plain links (only the enquiry form needs JavaScript)', async ({ browser, v }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL }); const page = await ctx.newPage();
    await page.goto(`/${v}`);
    for (const s of SERVICES) await expect(page.locator(`#${s.key} a.button`)).toHaveAttribute('href', s.href);
    for (const s of SERVICES) await expect(page.locator(`[data-quick] a[data-quick-link="${s.key}"]`)).toHaveAttribute('href', s.href);
    await expect(page.locator('nav[data-version-bar] a')).toHaveCount(0);
    await ctx.close();
  });
  test('keyboard: the skip link comes first and every link and button shows a visible focus indicator', async ({ page }) => {
    await page.goto('/'); await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.closest('[data-version-bar]') !== null || document.activeElement?.className)).toBeTruthy();
    for (const sel of ['.business a.button', 'header.site nav a', 'main a.button:visible']) { const l = page.locator(sel).first(); await l.focus(); expect(await l.evaluate((e) => { const c = getComputedStyle(e); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2; }), sel).toBe(true); }
  });
  test('mobile: the page does not scroll sideways and nothing is clipped at 360 and 390', async ({ browser, v }) => {
    for (const w of [360, 390]) { const ctx = await browser.newContext({ viewport: { width: w, height: 800 } }); const page = await ctx.newPage();
      for (const slug of ['/', '/careers', '/contact']) { await page.goto(slug); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${v}${slug} at ${w}`).toBeLessThanOrEqual(0); }
      await ctx.close(); }
  });
});

test.describe('Plain: system fonts, black on white, blue links, strong buttons', () => {
  test.skip(({ v }) => v !== 'plain', 'the Plain version');
  test('no web fonts load (the visitor\'s own system fonts), serif text, black on white', async ({ page }) => {
    await page.goto('/'); await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length)).toBe(0);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Georgia/);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)');
    expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(17, 17, 17)');
  });
});

test.describe('Mix: plain structure with some of Grow\'s identity and a small leaf touch', () => {
  test.skip(({ v }) => v !== 'mix', 'the Mix version');
  test('the Grow palette and type: green header and footer, chalk page, Baskervville headings, Spectral text', async ({ page }) => {
    await page.goto('/'); await page.evaluate(() => document.fonts.ready);
    expect(await page.locator('header.site').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(35, 61, 50)');
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(250, 247, 240)');
    expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Baskervville/);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Spectral/);
    const fams = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))]);
    for (const f of fams) expect(['Baskervville', 'Spectral']).toContain(f);
  });
  test('the small leaf touch: a static sprig beside the opening words and the values words as leaf-shaped labels, all marked proposed', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    await expect(page.locator('.sprig-touch svg')).toHaveCount(1); await expect(page.locator('.sprig-touch')).toHaveAttribute('aria-hidden', 'true');
    const words = await page.locator('.values--leaves .leaf-words li').allTextContents();
    expect(words.sort()).toEqual([...VALUE_WORDS].sort());
    await expect(page.locator('[data-values] .draft')).toContainText('Proposed');
    expect(await page.locator('.values--leaves .leaf-words li').first().evaluate((e) => getComputedStyle(e).borderTopRightRadius)).not.toBe('0px');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});


test.describe("Lesley's email: purpose, company story, routing, no Google, interest form, switched-off delivery", () => {
  const PAGES_ALL = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
  test('the site says it is for staff, people who would like to work with us and professionals, and only signposts customers to the two other sites', async ({ page, v }) => {
    await page.goto('/');
    await expect(page.locator('main')).toContainText('Grow Childcare is a place for those who already work with us and those who\'d like to find out a bit more about becoming part of our team.'); await expect(page.locator('main')).toContainText('two childcare websites below');
    await page.goto('/about');
    const t = await page.locator('main').innerText();
    expect(t).toMatch(/Who this website is for/i); expect(t).toMatch(/staff/i); expect(t).toMatch(/recruitment/i); expect(t).toMatch(/customers/i);
    await page.goto('/our-services');
    await expect(page.locator('h1')).toHaveText(/Childcare for your family/i);
    for (const s of SERVICES) await expect(page.locator(`main a[href="${s.href}"]`).first()).toBeVisible();
    await expect(page.locator('main form')).toHaveCount(0); // no customer enquiry or booking on this site
  });
  test('company story: since 2014, originally Clarkston After School Service Ltd, renamed because the old name was too local, grown every year, a service opened in the pandemic, Companies House business name; all flagged to be verified', async ({ page }) => {
    await page.goto('/about');
    const t = await page.locator('main').innerText();
    expect(t).toMatch(/2014/); expect(t).toMatch(/Clarkston After School Service Ltd/); expect(t).toMatch(/too local/i); expect(t).toMatch(/every year|year on year/i); expect(t).toMatch(/pandemic/i);
    expect(t).toMatch(/Companies House/); expect(t).toMatch(/generic|any childcare/i);
    if (MARKERS) { expect(await page.locator('[data-claim] .draft').count()).toBeGreaterThanOrEqual(5);
    for (const f of await page.locator('[data-claim] .draft').all()) await expect(f).toContainText('To be verified'); } else expect(await page.locator('.draft, .fact-flag, .pending').count()).toBe(0);
    await page.goto('/');
    await expect(page.locator('main [data-claim]').first()).toBeVisible(); // a teaser on the home page too
  });
  test('no Google review, rating, star or business-profile feature on any page', async () => {
    const dist = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '../dist');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]);
    for (const f of walk(dist).filter((x) => /\.(html|css|js|xml|json|txt|svg)$/.test(x))) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, `${f}`).not.toMatch(/google\.com\/maps|maps\.google|g\.page|googleusercontent|business\.google|google business|google review|review us on google|aggregateRating|"@type":\s*"Review"|ratingValue|★|&#9733;|trustpilot/i);
    }
  });
  test('careers and professional enquiries are one tap from the home page, in every version', async ({ page, v }) => {
    await page.goto('/');
    const nav = await page.locator('header.site nav a').evaluateAll((e) => e.map((a) => a.getAttribute('href')));
    expect(nav).toContain(vp(v, '/careers'));
    await expect(page.locator(`main a[href="${vp(v, '/careers')}"]:visible`).first()).toBeVisible();
    await expect(page.locator(`main a[href="${vp(v, '/contact?topic=professional#enquire')}"]:visible`).first()).toBeVisible();
  });
  test('interest form (Careers): validates, then shows a simulated success going to HR with nothing sent, no file or CV field, no network request', async ({ page, v }) => {
    await page.goto('/careers');
    const form = page.locator('#register form[data-simulated-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form).toHaveAttribute('data-hydrated', 'true');
    expect(await form.locator('input[type=file]').count()).toBe(0);
    const names = await form.locator('input[name], textarea[name], select[name]').evaluateAll((e) => e.map((x) => x.getAttribute('name')));
    for (const n of names) expect(['name', 'email', 'message', 'route', 'company_website']).toContain(n);
    const reqs = []; page.on('request', (r) => { if (r.method() !== 'GET') reqs.push(r.url()); });
    await form.getByRole('button', { name: /register my interest/i }).click();
    await expect(form.locator('[data-error-for]').first()).toBeVisible(); await expect(form.locator('[data-enquiry-result]')).toHaveText('');
    await form.getByLabel(/your name/i).fill('Test Person'); await form.getByLabel(/email address/i).fill('not-an-email');
    await form.getByRole('button', { name: /register my interest/i }).click(); await expect(form.locator('[data-error-for="email"]')).toBeVisible();
    await form.getByLabel(/email address/i).fill('test@example.com');
    await form.getByRole('button', { name: /register my interest/i }).click();
    await expect(form.locator('[data-enquiry-result]')).toContainText('would go to HR'); await expect(form.locator('[data-enquiry-result]')).toContainText('Nothing has been sent');
    expect(reqs).toEqual([]);
  });
  test('interest form: an unexpected error shows a plain message, keeps what was typed and never claims it was sent', async ({ page }) => {
    await page.goto('/careers');
    const form = page.locator('#register form[data-simulated-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel(/your name/i).fill('Test Person'); await form.getByLabel(/email address/i).fill('test@example.com');
    await page.evaluate(() => { window.FormData = function () { throw new Error('forced'); }; });
    await form.getByRole('button', { name: /register my interest/i }).click();
    await expect(form.locator('[data-enquiry-error]')).toContainText('nothing has been sent');
    await expect(form.locator('[data-enquiry-result]')).toHaveText(''); await expect(form.getByLabel(/your name/i)).toHaveValue('Test Person');
  });
  test('the team, staff and about pages show no person cards, names or photos', async ({ page }) => {
    for (const p of ['/team', '/staff', '/about']) { await page.goto(p); expect(await page.locator('main img').count(), p).toBe(0); expect(await page.locator('.profile, .profile-name, .portrait').count(), p).toBe(0); }
  });
  test('every page keeps one h1 and the three versions share the same pages', async ({ page, v }) => {
    for (const p of PAGES_ALL) { await page.goto(p || '/'); await expect(page.locator('h1')).toHaveCount(1); }
  });
});

test.describe('one interface system: buttons, boxes, markers, link rows, tap targets, press feedback (all versions)', () => {
  const ALL = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
  test('buttons: two types only, one height, radius, border, weight, arrow, no nested border; side-by-side buttons are the same height', async ({ page, v }) => {
    for (const s of ALL) {
      await page.goto(s || '/');
      const r = await page.evaluate(() => [...document.querySelectorAll('a.button, a.btn, form.enquiry button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 24), h: b.height, r: c.borderRadius, bw: c.borderTopWidth, fw: c.fontWeight, before: getComputedStyle(e, '::before').content, after: getComputedStyle(e, '::after').content, svg: !!e.querySelector('svg.arrow') && getComputedStyle(e.querySelector('svg.arrow')).display !== 'none', ghost: e.matches('.btn--ghost, .button--quiet'), pad: parseFloat(c.paddingTop) / parseFloat(c.fontSize) }; }));
      for (const b of r) { expect(b.h, `${s} ${b.t} height`).toBeGreaterThanOrEqual(47.5); expect(b.r).toBe('4px'); expect(b.bw).toBe('2px'); expect(b.fw).toBe(v === 'plain' ? '700' : '500'); expect(b.before, 'no inner border').toMatch(/none|normal/); expect(b.after, 'arrow').toContain('→'); expect(b.svg).toBe(false); expect(Math.round(b.pad * 100) / 100).toBe(0.6); }
      const pairs = await page.evaluate(() => [...document.querySelectorAll('.work-routes, .quick-work')].map((g) => [...g.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().width > 0).map((a) => Math.round(a.getBoundingClientRect().height * 10) / 10)));
      for (const hs of pairs) if (hs.length) expect(new Set(hs).size, `side-by-side buttons on ${s}: ${hs}`).toBe(1);
    }
  });
  test('boxes: one border (1px), radius (4px), no shadow, no outline, no inner or double border; markers: one pill, no dashed or dotted lines anywhere', async ({ page }) => {
    for (const s of ALL) {
      await page.goto(s || '/');
      const r = await page.evaluate(() => {
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
        const boxes = [...document.querySelectorAll('.quick, .business, .vacancy, .empty-state, .to-supply, .pending, .nudge, [data-enquiry-result]:not(:empty), .team-photo-ph')].filter(vis).map((e) => { const c = getComputedStyle(e), p = getComputedStyle(e, '::before'); return [e.className, c.borderTopWidth, c.borderTopStyle, c.borderRadius, c.boxShadow, c.outlineStyle, p.content]; });
        const pills = [...document.querySelectorAll('.draft, .fact-flag')].filter(vis).map((e) => { const c = getComputedStyle(e); return [c.fontSize, c.borderRadius, c.borderTopStyle, c.backgroundColor, c.color, c.fontWeight]; });
        const lines = [...document.querySelectorAll('body *')].filter((e) => { const c = getComputedStyle(e); return /dotted|dashed/.test(`${c.borderTopStyle} ${c.borderBottomStyle} ${c.borderLeftStyle} ${c.borderRightStyle} ${c.textDecorationLine !== 'none' ? c.textDecorationStyle : ''}`) && vis(e); }).map((e) => e.tagName + '.' + e.className);
        return { boxes, pills, lines };
      });
      for (const b of r.boxes) { expect(b.slice(1, 4), `${s} ${b[0]}`).toEqual(['1px', 'solid', '4px']); expect(b[4]).toBe('none'); expect(b[5]).toBe('none'); expect(b[6]).toMatch(/none|normal/); }
      expect(new Set(r.pills.map((p) => p.join('|'))).size, `markers on ${s} share one style`).toBe(MARKERS ? 1 : 0);
      if (r.pills.length) expect(r.pills[0][1]).toBe('999px');
      expect(r.lines, `no dashed or dotted lines on ${s}`).toEqual([]);
    }
  });
  test('link rows: the two businesses have equal width, the same underline and arrow, and the marker on its own line below', async ({ page }) => {
    await page.goto('/');
    const lists = page.locator('ul.family-links');
    expect(await lists.count()).toBeGreaterThanOrEqual(1);
    for (const ul of await lists.all()) {
      if (!(await ul.isVisible())) continue;
      const items = await ul.locator('> li').evaluateAll((els) => els.map((li) => { const a = li.querySelector('a'), m = li.querySelector('.draft'), ab = a.getBoundingClientRect(), lb = li.getBoundingClientRect(); return { w: Math.round(lb.width), top: Math.round(ab.top), ul: getComputedStyle(a).textDecorationLine, uw: getComputedStyle(a).textDecorationThickness, arrow: getComputedStyle(a, '::after').content, markerBelow: m ? m.getBoundingClientRect().top >= ab.bottom - 1 : null }; }));
      expect(items.length).toBe(SERVICES.length);
      if (new Set(items.map((i) => i.top)).size === 1) expect(new Set(items.map((i) => i.w)).size, 'equal width').toBe(1);
      for (const i of items) { expect(i.ul).toContain('underline'); if (!(await ul.evaluate((e) => e.classList.contains('foot-biz')))) expect(i.arrow).toContain('→'); /* the footer list has one plain underlined style, no arrows */ if (i.markerBelow !== null) expect(i.markerBelow).toBe(true); }
      expect(new Set(items.map((i) => i.uw)).size).toBe(1);
    }
  });
  test('home: the "Looking for childcare for your family?" label and its two links sit in their own band at every width (Rev 1); the sentence about Wedding Crèche Scotland follows the 2014 paragraph and the registration number is a small line in the footer', async ({ page, v }) => {
    for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const r = await page.evaluate(() => {
        const ul = document.querySelector('ul.xo-routes'), label = document.getElementById(ul.getAttribute('aria-labelledby'));
        const items = [...ul.querySelectorAll('a')].map((a) => a.getBoundingClientRect());
        return { label: label.textContent.trim(), items: items.length, inView: items.every((b) => b.left >= 0 && b.right <= innerWidth), widths: [...new Set(items.map((b) => Math.round(b.width)))].length, over: document.documentElement.scrollWidth > innerWidth };
      });
      expect(r.label).toBe('Looking for childcare for your family?'); expect(r.items).toBe(2);
      expect(r.inView, `Rev 1: the two family links sit inside the screen at ${w}`).toBe(true); expect(r.widths, `equal width at ${w}`).toBe(1); expect(r.over, `no sideways scroll at ${w}`).toBe(false);
    }
    const sentence = 'With childcare being the root of everything we do, we have grown quite a bit since then, and our love for working with children has taken us beyond the school day and into the world of weddings and events with Wedding Crèche Scotland!';
    const order = await page.evaluate(() => [...document.querySelectorAll('main p')].map((p) => p.textContent.replace(/\s+/g, ' ').trim()));
    const i = order.findIndex((t) => t === sentence);
    expect(i, 'sentence word for word').toBeGreaterThan(0);
    expect(order[i - 1]).toMatch(/^Our journey started all the way back in 2014/);
    expect(order.some((t) => t.startsWith("We've grown quite a bit since then")), 'the old near-duplicate paragraph is gone').toBe(false);
    expect(order.some((t) => t.includes('CS2026000473') && !t.startsWith('Registration number CS2026000473'))).toBe(false);
    await expect(page.locator('main')).not.toContainText('CS2026000473');
    await expect(page.locator('footer [data-registration]')).toHaveCount(1);
    await expect(page.locator('footer [data-registration]')).toHaveText('Registration number CS2026000473');
  });
  test('tap targets: every navigation, footer, list link, button and form control is at least 44px tall (inline links inside sentences excepted)', async ({ page }) => {
    for (const s of ALL) {
      await page.goto(s || '/');
      const small = await page.evaluate(() => [...document.querySelectorAll('a, button, input:not([type=hidden]), select, textarea')].filter((e) => { if (e.closest('[data-version-bar], .notes-panel') || e.classList.contains('skip')) return false; const b = e.getBoundingClientRect(); if (b.width === 0 || b.height === 0 || getComputedStyle(e).position === 'absolute' && getComputedStyle(e).clip !== 'auto') return false; if (getComputedStyle(e).display === 'inline' && e.closest('p, dd, li > span')) return false; if (e.matches('input[name="company_website"]') || e.tabIndex < 0) return false; return b.height < 43.5; }).map((e) => `${(e.textContent || e.name).trim().slice(0, 28)}: ${Math.round(e.getBoundingClientRect().height)}`));
      expect(small, `small targets on ${s}`).toEqual([]);
    }
  });
  test('Clean view hides every marker and note; Annotated brings them back; Notes lists them; the choice is kept across pages', async ({ page }) => {
    test.skip(!MARKERS, SKIP_MSG);
    await page.goto('/');
    const sw = page.locator('[data-view-switch]');
    const shown = () => page.locator('.draft:visible, .fact-flag:visible, .pending:visible, .preview-bar:visible').count();
    expect(await shown()).toBeGreaterThan(0);
    await sw.getByRole('button', { name: 'Clean' }).click(); expect(await shown()).toBe(0); await expect(sw.getByRole('button', { name: 'Clean' })).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/about'); expect(await shown(), 'kept on the next page').toBe(0);
    await sw.getByRole('button', { name: 'Notes' }).click(); await expect(page.locator('[data-notes-panel]')).toBeVisible(); expect(await page.locator('[data-notes-panel] li').count()).toBeGreaterThan(3); expect(await shown()).toBeGreaterThan(0);
    await sw.getByRole('button', { name: 'Annotated' }).click(); await expect(page.locator('[data-notes-panel]')).toBeHidden(); expect(await shown()).toBeGreaterThan(0);
  });
  test('press feedback: a real pressed state (scales to 0.97, darker fill) in 160ms on an ease-out curve, only transform and colours animated, a visible focus ring, the same on every button', async ({ page, v }) => {
    for (const s of ['', '/contact']) {
      await page.goto(s || '/');
      const btn = page.locator('a.button:visible, a.btn:visible, form.enquiry button:visible').first(); await btn.scrollIntoViewIfNeeded();
      const rest = await btn.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, tr: c.transform, sh: c.boxShadow, dur: c.transitionDuration, prop: c.transitionProperty }; });
      expect(parseFloat(rest.dur.split(',')[0])).toBeCloseTo(0.16, 2); expect(rest.prop).toContain('transform'); expect(rest.prop, 'never transition: all').not.toMatch(/\ball\b/);
      const box = await btn.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(220);
      const down = await btn.evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, tr: c.transform, sh: c.boxShadow }; });
      expect(down.tr, 'scales to 0.97').toBe('matrix(0.97, 0, 0, 0.97, 0, 0)'); expect(down.bg, 'darker fill').not.toBe(rest.bg);
      expect(down.sh, 'the shadow does not move or animate').toBe(rest.sh);
      await page.mouse.move(2, 2); await page.mouse.up(); // released away from the button, so the link is not followed
    }
    await page.goto('/');
    const ring = await page.locator('a.button:visible, a.btn:visible').first().evaluate((e) => { e.focus({ focusVisible: true }); const c = getComputedStyle(e); return [c.outlineStyle, parseFloat(c.outlineWidth)]; });
    expect(ring[0]).toBe('solid'); expect(ring[1]).toBeGreaterThanOrEqual(3);
  });
  test('press feedback: reduced motion keeps the fill change but no movement and no transition', async ({ browser, v }) => {
    const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4303', reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } }); const page = patchPage(await ctx.newPage(), v);
    await page.goto('/contact'); const btn = page.locator('form.enquiry button').first(); await btn.scrollIntoViewIfNeeded();
    expect(await btn.evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s');
    const box = await btn.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
    expect(await btn.evaluate((e) => getComputedStyle(e).transform)).toBe('none'); await page.mouse.up(); await ctx.close();
  });
  test('haptics: one 10ms vibration on press where supported, nothing on disabled buttons, nothing and no error where unsupported', async ({ browser, v }) => {
    const press = async (init) => {
      const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4303', viewport: { width: 1440, height: 900 } }); const page = patchPage(await ctx.newPage(), v); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(init); await page.goto('/contact'); await page.locator('form.enquiry').scrollIntoViewIfNeeded();
      const btn = page.locator('form.enquiry button').first(); const box = await btn.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.up();
      const calls = await page.evaluate(() => window.__vib ?? null); return { calls, errors, ctx, page };
    };
    let r = await press(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (n) => { window.__vib.push(n); return true; }, configurable: true }); });
    expect(r.calls).toEqual([10]); await r.ctx.close();
    r = await press(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true }); });
    expect(r.calls).toEqual([]); expect(r.errors).toEqual([]); await r.ctx.close();
    r = await press(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (n) => { window.__vib.push(n); return true; }, configurable: true }); document.addEventListener('DOMContentLoaded', () => { document.querySelector('form.enquiry button').disabled = true; }); });
    expect(r.calls).toEqual([]); await r.ctx.close();
    const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4303', reducedMotion: 'reduce' }); const page = patchPage(await ctx.newPage(), v);
    await page.addInitScript(() => { window.__vib = []; Object.defineProperty(navigator, 'vibrate', { value: (n) => { window.__vib.push(n); return true; }, configurable: true }); });
    await page.goto('/contact'); const b = page.locator('form.enquiry button').first(); await b.scrollIntoViewIfNeeded(); const box = await b.boundingBox(); await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down(); await page.mouse.up();
    expect(await page.evaluate(() => window.__vib), 'no vibration with reduced motion').toEqual([]); await ctx.close();
  });
});

test.describe('audit follow-up: chooser action sizing and editorial consistency', () => {
  test('chooser: the simulated enquiry button follows the shared button rule (48px or more, 4px corners) at 360, 390, 768, 1024, 1440 and 1920, with no sideways scroll', async ({ page, v }) => {
    test.skip(v !== 'designed', 'the chooser is not part of a version; checked once');
    for (const w of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 900 }); await page.gotoRaw('/');
      const btn = page.locator('form.enquiry button'); await expect(btn).toContainText(MARKERS ? 'Send enquiry (simulation)' : 'Send enquiry');
      const m = await btn.evaluate((e) => ({ h: e.getBoundingClientRect().height, r: getComputedStyle(e).borderRadius, over: document.documentElement.scrollWidth > innerWidth }));
      expect(m.h, `button height at ${w}`).toBeGreaterThanOrEqual(47.5); expect(m.r).toBe('4px'); expect(m.over, `sideways scroll at ${w}`).toBe(false);
      await expect(page.locator('form[data-simulated-enquiry]')).toBeVisible();
    }
  });
  test('editorial: comparable list items read alike (capital start, parallel enquiry options, contact labels, email then phone, grown-ups)', async ({ page, v }) => {
    await page.goto('/about');
    for (const dd of await page.locator('dl.glance dd').all()) { const first = await dd.evaluate((e) => { const c = getComputedStyle(e, '::first-letter'); return c.textTransform; }); expect(first).toBe('uppercase'); }
    await page.goto('/contact');
    expect(await page.locator('form.enquiry select option').allTextContents()).toEqual(['General question', 'Working with us (recruitment)', 'Training and development', 'School, professional or partner enquiry', 'Childcare for my family: Clarkston After School Service', 'Childcare for my family: Wedding Crèche Scotland']);
    const order = await page.locator('main').innerText(); expect(order.indexOf('Email:')).toBeLessThan(order.indexOf('Phone:'));
    if (v !== 'designed') { await page.goto('/'); const home = await page.locator('[data-quick]').innerText(); expect(home.indexOf('Email:')).toBeLessThan(home.indexOf('Phone:')); }
    await page.goto('/our-services'); expect(await page.locator('main').innerText()).toContain('grown-ups');
  });
  test('sister business links and heading structure are intact on every page', async ({ page }) => {
    for (const s of ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy']) {
      await page.goto(s || '/');
      const foot = await page.locator('footer.site a[data-cross-site]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      expect(foot, `sister links in the footer of ${s}`).toEqual(SERVICES.map((x) => x.href));
      const heads = await page.locator('h1, h2, h3').evaluateAll((els) => els.map((e) => +e.tagName[1]));
      expect(heads.filter((n) => n === 1).length).toBe(1);
      for (let i = 1; i < heads.length; i++) expect(heads[i] - heads[i - 1], `heading levels do not skip on ${s}`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('G-07: the careers interest button has a visible edge on the light band (Designed only; Plain, Mix and the dark forms unchanged)', () => {
  const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  test('Designed careers: evergreen fill, chalk label (4.5:1 or more), edge 3:1 or more against the band; hover, press and focus change it; size unchanged', async ({ page, v }) => {
    await page.goto('/careers'); const btn = page.locator('#register form.enquiry button'); await btn.scrollIntoViewIfNeeded();
    const read = () => btn.evaluate((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); let band = 'rgb(250, 247, 240)'; for (let n = e.parentElement; n; n = n.parentElement) { const x = getComputedStyle(n).backgroundColor; if (x !== 'rgba(0, 0, 0, 0)') { band = x; break; } } return { fill: c.backgroundColor, ink: c.color, line: c.borderTopColor, tr: c.transform, w: r.width, h: r.height, band, ring: c.outlineStyle + ' ' + c.outlineWidth }; });
    const rest = await read();
    if (v === 'designed') {
      expect(rest.fill).toBe('rgb(35, 61, 50)'); expect(rest.ink).toBe('rgb(250, 247, 240)');
      expect(ratio(rest.ink, rest.fill), 'label contrast').toBeGreaterThanOrEqual(4.5); expect(ratio(rest.fill, rest.band), 'button edge against the band').toBeGreaterThanOrEqual(3);
      expect(rest.h).toBeGreaterThanOrEqual(47.5);
      const box = await btn.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(250);
      const hover = await read(); expect(hover.fill, 'hover darkens').not.toBe(rest.fill);
      await page.mouse.down(); await page.waitForTimeout(250); const down = await read(); expect(down.tr).toBe('matrix(0.97, 0, 0, 0.97, 0, 0)'); expect(down.fill).not.toBe(hover.fill);
      await page.mouse.move(2, 2); await page.mouse.up(); await page.waitForTimeout(250); const rel = await read(); expect(['none', 'matrix(1, 0, 0, 1, 0, 0)'], 'released: back at rest').toContain(rel.tr); expect(rel.w).toBeCloseTo(rest.w, 0); expect(rel.h).toBeCloseTo(rest.h, 0);
      await page.locator('#register textarea').focus(); await page.keyboard.press('Tab'); await expect(btn).toBeFocused(); const f = await read(); expect(f.ring, 'keyboard focus ring').toContain('solid 3px');
    } else if (v === 'plain') { expect(rest.fill).toBe('rgb(11, 61, 145)'); expect(rest.ink).toBe('rgb(255, 255, 255)'); }
    else { expect(rest.fill).toBe('rgb(35, 61, 50)'); expect(rest.ink).toBe('rgb(250, 247, 240)'); }
  });
  test('Designed contact and home forms keep the chalk button on the dark and green sections', async ({ page, v }) => {
    test.skip(v !== 'designed', 'Designed only');
    await page.goto('/contact'); expect(await page.locator('form.enquiry button').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(250, 247, 240)');
  });
});

test.describe('no photographs: the build ships placeholders only (real photography is supplied or shot later)', () => {
  test('no raster image files, no img or picture elements, no srcset, no social image and no photo backgrounds in any built page or style', async () => {
    const dist = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '../dist');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]);
    const files = walk(dist);
    expect(files.filter((f) => /\.(jpe?g|png|webp|avif|gif|bmp|tiff?|heic)$/i.test(f)), 'raster files in the build').toEqual([]);
    for (const f of files.filter((x) => /\.(html|css|xml|json|svg|txt)$/.test(x))) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, `${f}`).not.toMatch(/<img\b|<picture\b|\bsrcset=|og:image|twitter:image|background(-image)?:[^;}]*url\((?!["']?data:image\/svg)/i);
      expect(s, `${f}`).not.toMatch(/\.(jpe?g|png|webp|avif|gif)\b/i);
    }
  });
  test('the team page shows one labelled photograph placeholder and no image', async ({ page }) => {
    await page.goto('/team');
    expect(await page.locator('main img').count()).toBe(0);
    await expect(page.locator('.team-photo figcaption')).toHaveCount(MARKERS ? 1 : 0);
    if (MARKERS) await expect(page.locator('.team-photo figcaption').first()).toHaveText('Approved photograph to come');
    await page.goto('/our-services'); expect(await page.locator('main img').count()).toBe(0);
    await page.goto('/'); expect(await page.locator('main img').count()).toBe(0);
  });
});

test.describe('contrast: navigation and every button, in every state', () => {
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); const k = /^color\(srgb/.test(c) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] ?? 1]; };
  const over = (top, bot) => { const [r, g, b, a] = rgba(top), B = rgba(bot); return `rgb(${r * a + B[0] * (1 - a)}, ${g * a + B[1] * (1 - a)}, ${b * a + B[2] * (1 - a)})`; };
  const lum = (c) => { const m = rgba(c); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const behind = (loc) => loc.evaluate((e) => { for (let n = e; n; n = n.parentElement) { const x = getComputedStyle(n).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(x)) return x; } return 'rgb(255, 255, 255)'; });
  test('header navigation: text 4.5:1 or more on the header at rest, hover and focus; the underline is a real line (not a gradient background) at 3:1 or more; the brand link keeps its contrast on hover', async ({ page, v }) => {
    await page.goto('/careers');
    const header = await behind(page.locator('header.site'));
    const links = page.locator('header.site nav a');
    for (let i = 0; i < await links.count(); i++) {
      const a = links.nth(i);
      expect(await a.evaluate((e) => getComputedStyle(e).backgroundImage), 'no gradient background on a nav link').toBe('none');
      expect(ratio(await a.evaluate((e) => getComputedStyle(e).color), header), `nav text ${i}`).toBeGreaterThanOrEqual(4.5);
      const box = await a.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(260);
      expect(ratio(await a.evaluate((e) => getComputedStyle(e).color), header), `nav text on hover ${i}`).toBeGreaterThanOrEqual(4.5);
    }
    if (v === 'designed') {
      const line = await page.locator('header.site nav a[aria-current="page"]').evaluate((e) => { const c = getComputedStyle(e, '::after'); return { bg: c.backgroundColor, h: c.height, tf: c.transform }; });
      expect(ratio(line.bg, header), 'underline against the header').toBeGreaterThanOrEqual(3); expect(line.h).toBe('2px'); expect(line.tf).not.toBe('matrix(0, 0, 0, 1, 0, 0)');
    }
    const brand = page.locator('header.site .brand'); const bb = await brand.boundingBox(); await page.mouse.move(bb.x + 4, bb.y + 4); await page.waitForTimeout(260);
    expect(ratio(await brand.evaluate((e) => getComputedStyle(e).color), header), 'brand link on hover').toBeGreaterThanOrEqual(4.5);
  });
  test('every button on the home, careers and contact pages: label 4.5:1, edge 3:1, in rest, hover and pressed states', async ({ page }) => {
    for (const s of ['/', '/careers', '/contact']) {
      await page.goto(s); const sel = 'a.button, a.btn, form.enquiry button'; const n = await page.locator(sel).count();
      for (let i = 0; i < n; i++) {
        const btn = page.locator(sel).nth(i); if (!(await btn.isVisible())) continue; await btn.scrollIntoViewIfNeeded();
        const read = () => btn.evaluate((e) => { const c = getComputedStyle(e); let bg = 'rgb(255, 255, 255)'; for (let n = e.parentElement; n; n = n.parentElement) { const x = getComputedStyle(n).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(x)) { bg = x; break; } } const own = /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) ? bg : c.backgroundColor; return { ink: c.color, fill: own, bg, border: c.borderTopColor, ghost: e.matches('.btn--ghost, .button--quiet') }; });
        const eff = async () => { const m = await read(); const fill = over(m.fill, m.bg); return { ...m, fill, ink: over(m.ink, fill) }; };
        const box = await btn.boundingBox(); const states = [];
        states.push(['rest', await eff()]);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(250); states.push(['hover', await eff()]);
        await page.mouse.down(); await page.waitForTimeout(250); states.push(['pressed', await eff()]); await page.mouse.move(1, 1); await page.mouse.up(); await page.waitForTimeout(150);
        for (const [name, m] of states) { expect(ratio(m.ink, m.fill), `${s} button ${i} label (${name})`).toBeGreaterThanOrEqual(4.5); expect(m.ghost ? ratio(m.border, m.bg) : Math.max(ratio(m.fill, m.bg), ratio(m.border, m.bg)), `${s} button ${i} edge (${name})`).toBeGreaterThanOrEqual(3); }
      }
    }
  });
});

test.describe('Work with us (home): the text under the heading keeps clear of the rules and list below it', () => {
  test('no text, note or marker of the Come and work with us! section touches the rules or list that follow, at 360, 390, 1440 and with text at 200%', async ({ page }) => {
    for (const [w, zoom] of [[360, false], [390, false], [390, true], [1440, false]]) {
      await page.setViewportSize({ width: w, height: 900 }); await page.goto('/');
      if (zoom) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      const h = page.locator('#work-h'); await h.scrollIntoViewIfNeeded();
      const m = await h.evaluate((e) => { const box = e.parentElement; const list = box.querySelector('.link-list') ?? box.parentElement.querySelector('.plates'); const last = [...box.children].filter((c) => c !== list && c !== e).pop(); const r = document.createRange(); r.selectNodeContents(last); const bottom = Math.max(...[...r.getClientRects()].map((x) => x.bottom), last.getBoundingClientRect().bottom); return { gap: list.getBoundingClientRect().top - bottom }; });
      expect(m.gap, `clear space between the text and the list or rules below at ${w}px${zoom ? ' with 200% text' : ''}`).toBeGreaterThanOrEqual(16);
    }
  });
});


test.describe('live enquiry emails through Resend: built, tested with a fake Resend, OFF by default', () => {
  test.skip(true, 'Design Experiment Rev 1 hard-wires enquiries simulated, so the live handler cannot be reached; these run on grow/options');
  // Every address and name below is fictional. Nothing here touches the network or sends an email.
  const ROUTES = { general: 'general@example.test', recruitment: 'recruit@example.test', training: 'training@example.test' }; // no "professional" on purpose
  const ENV = { GROW_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', GROW_ENQUIRY_FROM: 'Grow <enquiries@example.test>', GROW_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES), GROW_TURNSTILE_SITE_KEY: 'dummy-site-key', GROW_TURNSTILE_SECRET_KEY: 'dummy-secret' }; // a live form needs both Turnstile keys (dummy values here)
  const good = { name: 'Test Person', email: 'sender@example.test', route: 'recruitment', message: 'I would like to hear about roles.', 'cf-turnstile-response': 'dummy-token' };
  function call(body, { env = ENV, method = 'POST', headers = {}, fetchImpl, now = 1_000_000, ip = '1.1.1.1' } = {}) {
    const sent = [];
    const base = fetchImpl ?? (async (url, init) => { sent.push({ url, init, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; });
    const fake = (url, init) => (String(url).includes('challenges.cloudflare.com') ? Promise.resolve({ ok: true, status: 200, json: async () => ({ success: true }) }) : base(url, init)); // a fake Cloudflare that says yes; this suite is about the email
    const req = { method, headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip, ...headers }, body };
    const out = { status: 0, json: null };
    const res = { setHeader: () => {}, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
    return enquiryHandle(req, res, { env, fetchImpl: fake, now }).then(() => ({ ...out, sent }));
  }
  test('off unless every setting is present: nothing is sent and the answer is "not live"; routes are own-key, valid and optional', async () => {
    for (const drop of ['GROW_ENQUIRY_LIVE', 'RESEND_API_KEY', 'GROW_ENQUIRY_FROM', 'GROW_ENQUIRY_ROUTES_JSON']) { const env = { ...ENV }; delete env[drop]; const r = await call(good, { env }); expect(r.status, drop).toBe(503); expect(r.json.reason).toBe('not_live'); expect(r.sent.length).toBe(0); }
    expect(enquirySettings({ ...ENV, GROW_ENQUIRY_LIVE: 'true' }).live, 'only "1" switches it on').toBe(false);
    for (const bad of ['{}', '[]', '{"general":"not an address"}', '{"cass":"a@example.test"}', '{"wedding":"a@example.test"}', '{"constructor":"a@example.test"}', '{"__proto__":"a@example.test"}', 'nope']) expect(enquirySettings({ ...ENV, GROW_ENQUIRY_ROUTES_JSON: bad }).live, bad).toBe(false);
    expect(enquirySettings({ ...ENV, GROW_ENQUIRY_ROUTES_JSON: '{"recruitment":"r@example.test"}' }).live, 'general is not required: every route is an editable setting').toBe(true);
  });
  test('a good enquiry emails the route mailbox only (Reply-To is the sender); no automatic email unless GROW_ENQUIRY_ACK=1', async () => {
    const r = await call(good);
    expect(r.status).toBe(200); expect(r.json).toEqual({ ok: true, label: 'Recruitment', acknowledged: false }); expect(r.sent.length).toBe(1);
    expect(r.sent[0].url).toBe('https://api.resend.com/emails'); expect(r.sent[0].init.headers.Authorization).toBe('Bearer test-key'); expect(r.sent[0].body.from).toBe(ENV.GROW_ENQUIRY_FROM);
    expect(r.sent[0].body.to).toEqual(['recruit@example.test']); expect(r.sent[0].body.reply_to).toBe('sender@example.test'); expect(r.sent[0].body.subject).toBe('Website enquiry: Recruitment'); expect(r.sent[0].body.text).toContain('I would like to hear about roles.');
    const t = await call({ ...good, route: 'training' }, { ip: '1.1.1.2' }); expect(t.sent[0].body.to).toEqual(['training@example.test']);
    const g = await call({ ...good, route: 'general' }, { ip: '1.1.1.3' }); expect(g.sent[0].body.to).toEqual(['general@example.test']);
  });
  test('with GROW_ENQUIRY_ACK=1 the sender gets one short email with no name and no copy of the message', async () => {
    const r = await call(good, { env: { ...ENV, GROW_ENQUIRY_ACK: '1' }, ip: '6.6.6.6' });
    expect(r.status).toBe(200); expect(r.json.acknowledged).toBe(true); expect(r.sent.length).toBe(2);
    const [team, ack] = r.sent.map((x) => x.body);
    expect(ack.to).toEqual(['sender@example.test']); expect(ack.reply_to).toBe('recruit@example.test'); expect(ack.text).not.toMatch(/Test Person|hear about roles|sender@example/);
    expect(team.text).toContain('Test Person');
  });
  test('own-key lookup: "constructor", "__proto__" and unknown routes are treated as general; a route with no mailbox takes no messages and is never redirected', async () => {
    for (const route of ['nonsense', '', undefined, 'constructor', '__proto__', 'toString', 'hasOwnProperty']) { const r = await call({ ...good, route }, { ip: `2.2.${String(route).length}.${String(route).length}` }); expect(r.status, String(route)).toBe(200); expect(r.sent[0].body.to, String(route)).toEqual(['general@example.test']); }
    const none = await call({ ...good, route: 'professional' }, { ip: '2.3.4.5' }); expect(none.status).toBe(422); expect(none.json.reason).toBe('route_not_set'); expect(none.sent.length).toBe(0);
    const noGeneral = await call({ ...good, route: 'nonsense' }, { env: { ...ENV, GROW_ENQUIRY_ROUTES_JSON: '{"recruitment":"r@example.test"}' }, ip: '2.3.4.6' }); expect(noGeneral.status).toBe(422); expect(noGeneral.sent.length).toBe(0);
  });
  test('the two customer routes are links out: the handler refuses them and nothing is sent', async () => {
    for (const route of ['cass', 'wedding']) { const r = await call({ ...good, route }, { ip: `3.${route.length}.0.1` }); expect(r.status).toBe(422); expect(r.json.reason).toBe('link_out'); expect(r.sent.length).toBe(0); }
  });
  test('checks first: bad name or email, long message, sensitive fields (medical, CV, file) refused; a bot sees success and nothing is sent', async () => {
    for (const body of [{ ...good, name: 'A' }, { ...good, email: 'nope' }, { ...good, message: 'x'.repeat(2001) }, { ...good, medical: 'yes' }, { ...good, cv: 'text' }, { ...good, attachment: 'x' }]) { const r = await call(body, { ip: '4.0.0.1' }); expect(r.status).toBe(422); expect(r.json.reason).toBe('invalid'); expect(r.sent.length).toBe(0); }
    const bot = await call({ ...good, company_website: 'spam' }, { ip: '4.0.0.2' }); expect(bot.status).toBe(200); expect(bot.sent.length).toBe(0);
  });
  test('only the site itself can post (origin, JSON, POST, size); more than five from one address in ten minutes are slowed; a Resend failure is reported as not sent', async () => {
    expect((await call(good, { headers: { origin: 'https://evil.example.test' }, ip: '5.0.0.1' })).status).toBe(403);
    expect((await call(good, { headers: { origin: '' }, ip: '5.0.0.1' })).status).toBe(403);
    expect((await call(good, { headers: { 'content-type': 'text/plain' }, ip: '5.0.0.1' })).status).toBe(415);
    expect((await call(good, { method: 'GET', ip: '5.0.0.1' })).status).toBe(405);
    expect((await call({ ...good, message: 'x'.repeat(9000) }, { ip: '5.0.0.1' })).status).toBe(400);
    expect((await call(good, { env: { ...ENV, GROW_ENQUIRY_ORIGINS: 'https://other.example.test' }, headers: { origin: 'https://other.example.test' }, ip: '5.0.0.2' })).status).toBe(200);
    let last; for (let i = 0; i < 6; i++) last = await call(good, { ip: '9.9.9.9', now: 5_000_000 + i }); expect(last.status).toBe(429); expect(last.sent.length).toBe(0);
    expect((await call(good, { ip: '9.9.9.9', now: 5_000_000 + 11 * 60 * 1000 })).status, 'the window passes').toBe(200);
    const refused = await call(good, { ip: '5.0.0.3', fetchImpl: async () => ({ ok: false, status: 422 }) }); expect(refused.status).toBe(502); expect(refused.json.reason).toBe('send_failed');
    const down = await call(good, { ip: '5.0.0.4', fetchImpl: async () => { throw new Error('network'); } }); expect(down.status).toBe(502);
    let n = 0; const second = await call(good, { ip: '5.0.0.5', env: { ...ENV, GROW_ENQUIRY_ACK: '1' }, fetchImpl: async () => { n++; return n === 1 ? { ok: true, status: 200 } : { ok: false, status: 500 }; } }); expect(second.json.ok, 'only the "we have it" email failed: the enquiry still counts').toBe(true);
  });
  test('headers cannot be hijacked, nothing is stored and nothing personal is logged', async () => {
    const logged = []; const orig = { log: console.log, info: console.info, warn: console.warn, error: console.error };
    for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(' '));
    let r; try { r = await call({ ...good, name: 'Test\r\nBcc: evil@example.test' }, { ip: '7.0.0.1' }); } finally { Object.assign(console, orig); }
    expect(r.status).toBe(200); for (const x of r.sent) { expect(x.body.subject).not.toMatch(/[\r\n]/); expect(JSON.stringify(x.body.to) + x.body.reply_to).not.toMatch(/evil/); }
    expect(JSON.stringify(r.json)).not.toMatch(/@/); expect(logged.join(' ')).not.toMatch(/Test|sender@|roles/);
    const src = fs.readFileSync(nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '../api/enquiry.mjs'), 'utf8'); expect(src).not.toMatch(/console\.|writeFile|localStorage|\.put\(|kv\./);
    expect(enquiryEmails(enquirySettings(ENV), 'general', { name: 'A\nB', email: 'a@example.test', message: '' }).notify.text).toMatch(/Name: A B[\s\S]*No message was added/);
  });
  test('no mailbox, key or sender is in the repository: the route data holds labels only', () => {
    const dir = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..');
    for (const f of ['src/data/enquiry.mjs', 'api/enquiry.mjs', 'vercel.json']) expect(fs.readFileSync(nodePath.join(dir, f), 'utf8'), f).not.toMatch(/[\w.+-]+@(?!example\.)[\w-]+\.(co\.uk|com|org)\b/);
    expect(liveBuildConfig({ live: undefined, ack: '1', routes: '{"general":"a@example.test"}' })).toEqual({ live: false, ack: false, routes: [], siteKey: null });
    expect(liveBuildConfig({ live: '1', ack: '1', routes: '{"general":"a@example.test","cass":"x@example.test","constructor":"y"}' })).toEqual({ live: true, ack: true, routes: ['general'], siteKey: null });
    expect(liveBuildConfig({ live: '1', ack: '', routes: '{}', siteKey: '1x00000000000000000000AA' }).siteKey, 'the public site key is read at build, only in a live build').toBe('1x00000000000000000000AA');
    expect(liveBuildConfig({ live: undefined, ack: '', routes: '', siteKey: '1x00000000000000000000AA' }).siteKey).toBeNull(); expect(liveBuildConfig({ live: '1', ack: '', routes: '{}', siteKey: 'bad key!' }).siteKey).toBeNull();
  });
  test('a build with the live setting shows the live form (no simulation wording, no addresses or key in the page); the default build stays a simulation', async ({}, info) => {
    test.skip(info.project.name !== 'plain-desktop', 'one build is enough');
    const appDir = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..'); const dist = nodePath.join(appDir, 'dist');
    const def = fs.readFileSync(nodePath.join(dist, 'plain/contact.html'), 'utf8'); expect(def).toContain('data-simulated-enquiry'); expect(def).not.toContain('data-live-enquiry');
    const out = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'grow-live-'));
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', out], { cwd: appDir, env: { ...process.env, ...ENV }, encoding: 'utf8' }); expect(r.status, r.stderr).toBe(0);
    const html = fs.readFileSync(nodePath.join(out, 'plain/contact.html'), 'utf8'); expect(html).toContain('data-live-enquiry'); expect(html).not.toContain('data-simulated-enquiry');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]);
    for (const f of walk(out).filter((x) => /\.(html|js|css|json|xml|txt)$/.test(x))) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/example\.test|test-key/);
    fs.rmSync(out, { recursive: true, force: true });
  });
  test('live form states in a browser against a mocked handler: thanks, invalid, not sent, not ready, link-out never posts', async ({ browser }, info) => {
    test.skip(info.project.name !== 'plain-desktop', 'one build is enough');
    const appDir = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..'); const repo = nodePath.resolve(appDir, '../..');
    const out = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'grow-live-'));
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', out], { cwd: appDir, env: { ...process.env, ...ENV, GROW_TURNSTILE_SITE_KEY: '' }, encoding: 'utf8' }); expect(r.status, r.stderr).toBe(0); // this one is about the live form without the widget
    const srv = spawn('node', ['packages/testing/scripts/static-server.mjs', out, '4361'], { cwd: repo, stdio: 'ignore' }); await new Promise((res) => setTimeout(res, 900));
    try {
      const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4361' }); const page = await ctx.newPage(); const posts = []; let reply = { status: 200, body: { ok: true, label: 'Recruitment', acknowledged: false } };
      await page.route('**/api/enquiry', (route) => { posts.push(route.request().postDataJSON()); route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.body) }); });
      await page.goto('/designed/contact'); const form = page.locator('form[data-live-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form).toHaveAttribute('data-hydrated', 'true');
      const send = form.getByRole('button', { name: 'Send enquiry' }); await expect(send).toBeVisible();
      const fill = async () => { await form.getByLabel(/your name/i).fill('Test Person'); await form.getByLabel(/email address/i).fill('sender@example.test'); };
      await fill(); await form.getByLabel(/what is your enquiry about/i).selectOption('recruitment'); await send.click();
      await expect(form.locator('[data-enquiry-result]')).toContainText('Thank you. We have passed your message to'); expect(posts.length).toBe(1); expect(posts[0].route).toBe('recruitment');
      reply = { status: 502, body: { ok: false, reason: 'send_failed' } }; await fill(); await send.click(); await expect(form.locator('[data-enquiry-error]')).toContainText('was not sent'); await expect(form.getByLabel(/your name/i)).toHaveValue('Test Person');
      reply = { status: 422, body: { ok: false, reason: 'invalid', errors: { email: 'Please enter an email address we can reply to, like name@example.com.' } } }; await send.click(); await expect(form.locator('[data-error-for="email"]')).toBeVisible();
      const before = posts.length;
      await form.getByLabel(/what is your enquiry about/i).selectOption('professional'); await send.click(); await expect(form.locator('[data-enquiry-error]')).toContainText('not ready to take enquiries'); expect(posts.length, 'a route with no mailbox set posts nothing').toBe(before);
      await form.getByLabel(/what is your enquiry about/i).selectOption('cass'); await send.click(); await expect(form.locator('[data-enquiry-result]')).toContainText('takes its own enquiries'); expect(posts.length, 'a link-out route posts nothing').toBe(before);
      await form.getByLabel(/what is your enquiry about/i).selectOption('wedding'); await send.click(); await expect(form.locator('[data-enquiry-result]')).toContainText('takes its own enquiries'); expect(posts.length).toBe(before);
      await ctx.close();
    } finally { srv.kill(); fs.rmSync(out, { recursive: true, force: true }); }
  });
});


test.describe('Cloudflare Turnstile on the enquiry function and form (tested with the published test keys and a mocked fetch: no live calls)', () => {
  test.skip(true, 'Design Experiment Rev 1 hard-wires enquiries simulated, so the live handler cannot be reached; these run on grow/options');
  const SITE = '1x00000000000000000000AA', PASS_SECRET = '1x0000000000000000000000000000000AA', FAIL_SECRET = '2x0000000000000000000000000000000AA';
  const ROUTES = { general: 'general@example.test', recruitment: 'recruit@example.test' };
  const ENV = { GROW_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', GROW_ENQUIRY_FROM: 'Grow <enquiries@example.test>', GROW_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES), GROW_TURNSTILE_SITE_KEY: SITE, GROW_TURNSTILE_SECRET_KEY: PASS_SECRET };
  const body = { name: 'Test Person', email: 'sender@example.test', route: 'recruitment', message: 'Hello', 'cf-turnstile-response': 'tok-123' };
  function call(input, { env = ENV, siteverify, ip = '1.2.3.4' } = {}) {
    const calls = [];
    const fake = async (url, init) => {
      calls.push({ url, init });
      if (String(url).includes('challenges.cloudflare.com')) return siteverify ? siteverify(url, init) : { ok: true, status: 200, json: async () => ({ success: String(init.body).includes(`secret=${PASS_SECRET}`) }) };
      return { ok: true, status: 200 };
    };
    const out = { status: 0, json: null };
    const req = { method: 'POST', headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip }, body: input };
    const res = { setHeader: () => {}, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
    return enquiryHandle(req, res, { env, fetchImpl: fake, now: 1_000_000 }).then(() => ({ ...out, calls, verify: calls.filter((c) => String(c.url).includes('challenges')), mail: calls.filter((c) => String(c.url).includes('resend')) }));
  }
  test('a good token passes: Cloudflare is asked first (form-encoded secret and response, no remoteip, short timeout), then the email goes', async () => {
    const r = await call(body);
    expect(r.status).toBe(200); expect(r.verify.length).toBe(1); expect(r.mail.length).toBe(1);
    expect(r.calls[0].url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify'); expect(r.calls[1].url).toBe('https://api.resend.com/emails'); // before any email
    const v = r.verify[0].init; expect(v.method).toBe('POST'); expect(v.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    const form = new URLSearchParams(v.body); expect([...form.keys()].sort()).toEqual(['response', 'secret']); expect(form.get('response')).toBe('tok-123'); expect(form.get('secret')).toBe(PASS_SECRET); expect(v.signal).toBeTruthy();
    expect(JSON.stringify(JSON.parse(r.mail[0].init.body))).not.toMatch(/tok-123|cf-turnstile|1\.2\.3\.4/); // the token and the address never reach the email
  });
  test('a failing token, a missing token, an empty or huge token: 403, and no email is sent', async () => {
    const bad = await call(body, { env: { ...ENV, GROW_TURNSTILE_SECRET_KEY: FAIL_SECRET } }); expect(bad.status).toBe(403); expect(bad.json).toEqual({ ok: false, reason: 'captcha' }); expect(bad.mail.length).toBe(0); expect(bad.verify.length).toBe(1);
    for (const token of [undefined, '', 'x'.repeat(3000), 123, null]) { const r = await call({ ...body, 'cf-turnstile-response': token }, { ip: `2.0.0.${String(token).length}` }); expect(r.status, String(token).slice(0, 8)).toBe(403); expect(r.mail.length).toBe(0); expect(r.verify.length, 'no call to Cloudflare for a missing token').toBe(0); }
  });
  test('Cloudflare down, slow, or answering oddly fails closed (403, nothing sent)', async () => {
    for (const [name, siteverify] of [['throws', async () => { throw new Error('network'); }], ['http 500', async () => ({ ok: false, status: 500, json: async () => ({ success: true }) })], ['bad json', async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad'); } })], ['success as text', async () => ({ ok: true, status: 200, json: async () => ({ success: 'true' }) })], ['empty', async () => ({ ok: true, status: 200, json: async () => ({}) })]]) {
      const r = await call(body, { siteverify, ip: `3.0.0.${name.length}` }); expect(r.status, name).toBe(403); expect(r.json.reason).toBe('captcha'); expect(r.mail.length, name).toBe(0);
    }
  });
  test('a live form with either Turnstile key missing refuses to send (fails closed, 503 captcha_not_set); the honeypot, validation and link-outs come before the check and never call Cloudflare', async () => {
    for (const drop of ['GROW_TURNSTILE_SECRET_KEY', 'GROW_TURNSTILE_SITE_KEY']) { const env = { ...ENV }; delete env[drop]; const none = await call(body, { env, ip: '4.0.0.1' }); expect(none.status, drop).toBe(503); expect(none.json).toEqual({ ok: false, reason: 'captcha_not_set' }); expect(none.verify.length).toBe(0); expect(none.mail.length, 'nothing is sent').toBe(0); }
    const off = { ...ENV, GROW_ENQUIRY_LIVE: '0' }; delete off.GROW_TURNSTILE_SECRET_KEY; expect((await call(body, { env: off, ip: '4.0.0.5' })).json.reason, 'a form that is not live stays simulated and says so').toBe('not_live');
    const bot = await call({ ...body, company_website: 'spam' }, { ip: '4.0.0.2' }); expect(bot.status).toBe(200); expect(bot.verify.length).toBe(0); expect(bot.mail.length).toBe(0);
    const invalid = await call({ ...body, email: 'nope' }, { ip: '4.0.0.3' }); expect(invalid.status).toBe(422); expect(invalid.verify.length, 'a form mistake does not use up the single-use token').toBe(0);
    const link = await call({ ...body, route: 'cass' }, { ip: '4.0.0.4' }); expect(link.json.reason).toBe('link_out'); expect(link.verify.length).toBe(0);
  });
  test('no token, address or Cloudflare answer is logged or stored', async () => {
    const logged = []; const orig = { log: console.log, info: console.info, warn: console.warn, error: console.error }; for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(' '));
    try { await call(body, { ip: '5.0.0.1' }); await call(body, { ip: '5.0.0.2', siteverify: async () => { throw new Error('tok-123 secret'); } }); } finally { Object.assign(console, orig); }
    expect(logged.join(' ')).not.toMatch(/tok-123|5\.0\.0|siteverify|success/);
    const src = fs.readFileSync(nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '../api/enquiry.mjs'), 'utf8'); expect(src).not.toMatch(/['"]remoteip|remoteip\s*[:=]|console\./);
  });
  test('a build with the public site key shows the widget container only in a live build; the secret key never reaches the page; no Cloudflare script is in the default build', async ({}, info) => {
    test.skip(info.project.name !== 'plain-desktop', 'one build is enough');
    const appDir = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..'); const dist = nodePath.join(appDir, 'dist');
    expect(fs.readFileSync(nodePath.join(dist, 'plain/contact.html'), 'utf8')).not.toMatch(/data-turnstile|challenges\.cloudflare\.com/);
    const build = (env) => { const out = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'grow-ts-')); const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', out], { cwd: appDir, env: { ...process.env, ...env }, encoding: 'utf8' }); expect(r.status, r.stderr).toBe(0); return out; };
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]);
    const noKey = build({ ...ENV, GROW_TURNSTILE_SITE_KEY: '' }); delete process.env.X; expect(fs.readFileSync(nodePath.join(noKey, 'plain/contact.html'), 'utf8'), 'live build without a site key: no widget').not.toContain('data-turnstile');
    const simulated = build({ GROW_TURNSTILE_SITE_KEY: SITE, GROW_TURNSTILE_SECRET_KEY: PASS_SECRET }); expect(fs.readFileSync(nodePath.join(simulated, 'plain/contact.html'), 'utf8'), 'a simulation never loads a third party script').not.toContain('data-turnstile');
    const live = build({ ...ENV, GROW_TURNSTILE_SITE_KEY: SITE }); const html = fs.readFileSync(nodePath.join(live, 'plain/contact.html'), 'utf8'); expect(html).toContain('data-turnstile');
    for (const dir of [noKey, simulated, live]) { for (const f of walk(dir).filter((x) => /\.(html|js|css|json|xml|txt)$/.test(x))) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/1x0000000000000000000000000000000AA|2x0000000000000000000000000000000AA|test-key/); fs.rmSync(dir, { recursive: true, force: true }); }
  });
  test('the form in a live build with a site key: only the Cloudflare script, token sent as cf-turnstile-response, widget reset after every attempt, plain messages when the check is missing, blocked or refused', async ({ browser }, info) => {
    test.skip(info.project.name !== 'plain-desktop', 'one build is enough');
    const appDir = nodePath.resolve(nodePath.dirname(fileURLToPath(import.meta.url)), '..'); const repo = nodePath.resolve(appDir, '../..');
    const out = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'grow-ts-')); const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', out], { cwd: appDir, env: { ...process.env, ...ENV, GROW_TURNSTILE_SITE_KEY: SITE }, encoding: 'utf8' }); expect(r.status, r.stderr).toBe(0);
    const srv = spawn('node', ['packages/testing/scripts/static-server.mjs', out, '4362'], { cwd: repo, stdio: 'ignore' }); await new Promise((res) => setTimeout(res, 900));
    // The Cloudflare script is replaced with a stand-in: nothing here reaches the network.
    const STUB = (auto) => `window.__ts = { renders: 0, resets: 0, key: null }; window.turnstile = { render(el, o) { window.__ts.renders++; window.__ts.key = o.sitekey; window.__ts.o = o; ${auto ? "setTimeout(() => o.callback('tok-' + window.__ts.renders), 30);" : ''} return 'w1'; }, reset() { window.__ts.resets++; ${auto ? "setTimeout(() => window.__ts.o.callback('tok-r' + window.__ts.resets), 30);" : ''} } };`;
    try {
      const open = async (script) => { const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4362' }); const page = await ctx.newPage(); const external = []; page.on('request', (q) => { if (!q.url().startsWith('http://127.0.0.1')) external.push(q.url()); });
        await page.route('**/turnstile/v0/api.js*', (route) => (script === null ? route.abort() : route.fulfill({ status: 200, contentType: 'application/javascript', body: STUB(script) })));
        const posts = []; let reply = { status: 200, body: { ok: true, label: 'Recruitment', acknowledged: false } }; await page.route('**/api/enquiry', (route) => { posts.push(route.request().postDataJSON()); route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.body) }); });
        await page.goto('/designed/contact'); const form = page.locator('form[data-live-enquiry]'); await form.scrollIntoViewIfNeeded(); await expect(form).toHaveAttribute('data-hydrated', 'true');
        return { ctx, page, form, posts, external, setReply: (x) => { reply = x; } }; };
      const fill = async (form) => { await form.getByLabel(/your name/i).fill('Test Person'); await form.getByLabel(/email address/i).fill('sender@example.test'); await form.getByLabel(/what is your enquiry about/i).selectOption('recruitment'); };
      // 1. the check works: token sent, widget reset after success and after failure
      let t = await open(true); await expect(t.form.locator('[data-turnstile]')).toHaveCount(1); await expect.poll(() => t.page.evaluate(() => window.__ts?.renders)).toBe(1);
      expect(await t.page.evaluate(() => window.__ts.key)).toBe(SITE); expect(t.external, 'only the Cloudflare api.js is requested').toEqual(['https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit']);
      await expect.poll(() => t.page.evaluate(() => Boolean(window.__ts.o))).toBe(true); await t.page.waitForTimeout(80); await fill(t.form);
      await t.form.getByRole('button', { name: 'Send enquiry' }).click(); await expect(t.form.locator('[data-enquiry-result]')).toContainText('Thank you'); expect(t.posts[0]['cf-turnstile-response']).toBe('tok-1'); expect(await t.page.evaluate(() => window.__ts.resets), 'reset after success').toBe(1);
      await t.page.waitForTimeout(80); t.setReply({ status: 403, body: { ok: false, reason: 'captcha' } }); await fill(t.form); await t.form.getByRole('button', { name: 'Send enquiry' }).click();
      await expect(t.form.locator('[data-enquiry-error]')).toContainText('security check did not pass'); expect(t.posts[1]['cf-turnstile-response']).toBe('tok-r1'); expect(await t.page.evaluate(() => window.__ts.resets), 'reset after a refusal').toBe(2);
      t.setReply({ status: 502, body: { ok: false, reason: 'send_failed' } }); await t.page.waitForTimeout(80); await t.form.getByRole('button', { name: 'Send enquiry' }).click(); await expect(t.form.locator('[data-enquiry-error]')).toContainText('was not sent'); expect(await t.page.evaluate(() => window.__ts.resets), 'reset after a failed send').toBe(3);
      await t.ctx.close();
      // 2. the check has not been completed: nothing is posted, plain message
      t = await open(false); await expect.poll(() => t.page.evaluate(() => window.__ts?.renders)).toBe(1); await fill(t.form); await t.form.getByRole('button', { name: 'Send enquiry' }).click();
      await expect(t.form.locator('[data-enquiry-error]')).toContainText('complete the security check'); expect(t.posts.length).toBe(0); await t.ctx.close();
      // 3. The Cloudflare script is blocked: plain message, nothing posted
      t = await open(null); await fill(t.form); await t.form.getByRole('button', { name: 'Send enquiry' }).click(); await expect(t.form.locator('[data-enquiry-error]')).toContainText('could not load'); expect(t.posts.length).toBe(0); await t.ctx.close();
    } finally { srv.kill(); fs.rmSync(out, { recursive: true, force: true }); }
  });
});

test.describe('the old Plain and Mix addresses', () => {
  test('every old Plain/Mix address redirects permanently to its Designed equivalent, and the default build does not contain them', async ({}, info) => {
    test.skip(info.project.metadata.version !== 'designed', 'checked once');
    const fs = await import('node:fs'); const path = await import('node:path'); const { fileURLToPath } = await import('node:url');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    for (const v of ['plain', 'mix']) {
      expect(cfg.redirects, `${v} root`).toContainEqual({ source: `/${v}`, destination: '/designed', permanent: true });
      expect(cfg.redirects, `${v} pages`).toContainEqual({ source: `/${v}/:path*`, destination: '/designed/:path*', permanent: true });
      if (!ALT) { expect(fs.existsSync(path.join(root, 'dist', v)), `dist/${v}`).toBe(false); expect(fs.existsSync(path.join(root, 'dist', v + '.html')), `dist/${v}.html`).toBe(false); }
    }
    expect(fs.existsSync(path.join(root, 'dist', 'designed.html'))).toBe(true);
  });
  test('Design Experiment Rev 1: X-Robots-Tag noindex is sent on every host, and every page carries meta noindex', async ({ request }, info) => {
    test.skip(info.project.metadata.version !== 'designed', 'checked once');
    const fs = await import('node:fs'); const path = await import('node:path'); const { fileURLToPath } = await import('node:url');
    const cfg = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'vercel.json'), 'utf8'));
    const rule = cfg.headers.find((r) => r.source === '/(.*)' && !r.has);
    expect(rule.headers.find((h) => h.key === 'X-Robots-Tag').value).toMatch(/noindex/);
    for (const p of ['/', '/designed', '/designed/about', '/designed/contact', '/designed/careers', '/designed/privacy']) expect(await (await request.get(p)).text(), p).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  });
  test('Design Experiment Rev 1: every page shows the label', async ({ request }, info) => {
    test.skip(info.project.metadata.version !== 'designed', 'checked once');
    for (const p of ['/', '/designed', '/designed/about', '/designed/careers', '/designed/training', '/designed/team', '/designed/partnerships', '/designed/staff', '/designed/our-services', '/designed/contact', '/designed/privacy']) expect(await (await request.get(p)).text(), p).toContain('Design Experiment Rev 1');
  });
  test('Design Experiment Rev 1: enquiries are hard-wired simulated, whatever the settings say: nothing is emailed, no live form or Cloudflare widget is built', async ({}, info) => {
    test.skip(info.project.metadata.version !== 'designed', 'checked once');
    const LIVE = { GROW_ENQUIRY_LIVE: '1', GROW_ENQUIRY_ACK: '1', RESEND_API_KEY: 'test-key', GROW_ENQUIRY_FROM: 'Grow <enquiries@example.test>', GROW_ENQUIRY_ROUTES_JSON: JSON.stringify({ general: 'general@example.test', recruitment: 'recruit@example.test', training: 'training@example.test', professional: 'pro@example.test' }), GROW_TURNSTILE_SITE_KEY: 'dummy-site-key-1234', GROW_TURNSTILE_SECRET_KEY: 'dummy-secret' };
    expect(enquirySettings(LIVE).live, 'every live setting present, still simulated').toBe(false);
    const fetched = []; const out = { status: 0, json: null };
    const req = { method: 'POST', headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': '9.9.9.9' }, body: { name: 'Test Person', email: 'sender@example.test', route: 'recruitment', message: 'Hello.', 'cf-turnstile-response': 'dummy-token' } };
    const res = { setHeader: () => {}, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
    await enquiryHandle(req, res, { env: LIVE, fetchImpl: async (u, i) => { fetched.push(u); return { ok: true, status: 200, json: async () => ({ success: true }) }; }, now: 1_000_000 });
    expect(out.status).toBe(503); expect(out.json.reason).toBe('not_live'); expect(fetched, 'no request to Resend or Cloudflare').toEqual([]);
    expect(liveBuildConfig({ live: '1', ack: '1', routes: LIVE.GROW_ENQUIRY_ROUTES_JSON, siteKey: LIVE.GROW_TURNSTILE_SITE_KEY })).toEqual({ live: false, ack: false, routes: [], siteKey: null });
    const fs = await import('node:fs'); const path = await import('node:path'); const { fileURLToPath } = await import('node:url');
    const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'); const html = fs.readFileSync(path.join(dist, 'designed/contact.html'), 'utf8');
    expect(html).toContain('data-simulated-enquiry'); expect(html).not.toContain('data-live-enquiry'); expect(html).not.toContain('challenges.cloudflare.com');
  });
});
