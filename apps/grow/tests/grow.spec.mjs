import { test, expect } from '@playwright/test';
import { SERVICES, lookFor, DEFAULT_LOOKS } from '../src/data/services.mjs';
import { growth, sprig } from '../lib/botanical.mjs';

test.describe('service routes are always reachable', () => {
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
  test('mobile: both service links and the whole drawing sit in the first screen, with no scrolling', async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/');
      for (const a of await page.locator('ul.routes a').all()) { const box = await a.boundingBox(); expect(box.y + box.height, `route link inside ${w}x${h}`).toBeLessThanOrEqual(h); }
      const plant = await page.locator('.hero-plant').boundingBox();
      expect(plant.y + plant.height, `drawing inside ${w}x${h}`).toBeLessThanOrEqual(h);
      expect(plant.height).toBeGreaterThan(180);
      for (const l of await page.locator('.hero-plant .plant-label').all()) { const b = await l.boundingBox(); expect(b.y + b.height, `label inside ${w}x${h}`).toBeLessThanOrEqual(h); expect(b.x, 'label inside the left edge').toBeGreaterThanOrEqual(0); expect(b.x + b.width, 'label inside the right edge').toBeLessThanOrEqual(w); }
      const nav = await page.locator('header.site nav ul').boundingBox(); expect(nav.x + nav.width, `navigation fits on one row at ${w}`).toBeLessThanOrEqual(w);
      await ctx.close();
    }
  });
  test('desktop: the drawing sits in the right half beside the copy, and the links stay left', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/');
    const copy = await page.locator('.hero-copy').boundingBox(); const art = await page.locator('.hero-plant').boundingBox();
    expect(art.x).toBeGreaterThan(copy.x + copy.width - 40);
    expect(art.x + art.width).toBeLessThanOrEqual(1440);
    await ctx.close();
  });
});

test.describe('growth illustration', () => {
  test('one branch per service, so adding a service adds a branch, and it is hidden from assistive technology', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-plant .branch')).toHaveCount(SERVICES.length);
    await expect(page.locator('.hero-plant')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.sprig')).toHaveCount(SERVICES.length);
  });

  test('draws once: animates through the stem, finishes, and does not replay', async ({ page }) => {
    await page.addInitScript(() => {
      window.__samples = [];
      document.addEventListener('DOMContentLoaded', () => {
        const el = document.querySelector('.hero-plant .branch .draw');
        const t0 = performance.now();
        const id = setInterval(() => { window.__samples.push(parseFloat(getComputedStyle(el).strokeDashoffset)); if (performance.now() - t0 > 3500) clearInterval(id); }, 50);
      });
    });
    await page.goto('/');
    await expect(page.locator('.hero-plant')).toHaveClass(/is-drawn/);
    await page.waitForTimeout(3800);
    const s = await page.evaluate(() => window.__samples);
    expect(Math.max(...s), 'starts undrawn').toBeGreaterThan(0.9);
    expect(s.some((v) => v > 0.05 && v < 0.95), 'passes through partial states').toBe(true);
    expect(s.at(-1), 'ends complete').toBe(0);
    expect(await page.evaluate(() => document.querySelectorAll('.hero-plant .item').length)).toBeGreaterThan(20);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.locator('.hero-plant .branch .draw').first().evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset)), 'does not replay').toBe(0);
  });

  test('reduced motion: shows the finished drawing immediately and nothing runs', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.hero-plant .draw').first().evaluate((p) => getComputedStyle(p).strokeDashoffset)).toBe('0px');
    expect(await page.locator('.hero-plant .item').first().evaluate((p) => getComputedStyle(p).opacity)).toBe('1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await ctx.close();
  });

  test('JavaScript off: the drawing shows complete', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.hero-plant .draw').first().evaluate((p) => getComputedStyle(p).strokeDashoffset)).toBe('0px');
    expect(await page.locator('.hero-plant .item').first().evaluate((p) => getComputedStyle(p).opacity)).toBe('1');
    await ctx.close();
  });
});


test.describe('plant sequence and labels', () => {
  test('grows in order: seed, stem, branches, then leaves unfold and labels are printed last', async ({ page }) => {
    await page.addInitScript(() => {
      window.__t = {}; const q = (s) => document.querySelector(s);
      document.addEventListener('DOMContentLoaded', () => {
        const t0 = performance.now(); const done = (k) => { if (!(k in window.__t)) window.__t[k] = Math.round(performance.now() - t0); };
        const seed = q('.hero-plant .seed'), trunk = q('.hero-plant .trunk .draw'), branch = q('.hero-plant .branch .draw'), leaf = q('.hero-plant .leaf'), label = q('.hero-plant .plant-label');
        const sc = (el) => { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return Math.hypot(m.a, m.b) * Math.hypot(m.c, m.d); };
        const id = setInterval(() => {
          if (parseFloat(getComputedStyle(seed).opacity) > 0.5) done('seedVisible');
          if (parseFloat(getComputedStyle(trunk).strokeDashoffset) < 0.02) done('trunkDone');
          if (parseFloat(getComputedStyle(branch).strokeDashoffset) < 0.02) done('branchDone');
          if (sc(leaf) > 0.97) done('firstLeafOpen');
          if (parseFloat(getComputedStyle(label).opacity) > 0.97) done('labelsPrinted');
          if (performance.now() - t0 > 6500) clearInterval(id);
        }, 30);
      });
    });
    await page.goto('/');
    await page.waitForTimeout(6800);
    const t = await page.evaluate(() => window.__t);
    expect(Object.keys(t).sort()).toEqual(['branchDone', 'firstLeafOpen', 'labelsPrinted', 'seedVisible', 'trunkDone']);
    expect(t.seedVisible, 'a seed appears first').toBeLessThan(t.trunkDone);
    expect(t.trunkDone, 'the stem finishes before the branches').toBeLessThan(t.branchDone);
    expect(t.branchDone, 'leaves are still unfolding as the branch finishes, and labels come last').toBeLessThan(t.labelsPrinted);
    expect(t.labelsPrinted, 'the whole sequence is over within about five seconds').toBeLessThan(5200);
  });

  test('leaves unfold (scale and rotate into place) instead of fading in', async ({ page }) => {
    await page.addInitScript(() => {
      window.__s = [];
      document.addEventListener('DOMContentLoaded', () => {
        const leaves = [...document.querySelectorAll('.hero-plant .leaf')]; const mid = leaves[Math.floor(leaves.length / 2)]; const t0 = performance.now();
        const id = setInterval(() => { const m = new DOMMatrixReadOnly(getComputedStyle(mid).transform); window.__s.push({ sx: Math.hypot(m.a, m.b), sy: Math.hypot(m.c, m.d), ang: Math.atan2(m.b, m.a) * 180 / Math.PI, op: parseFloat(getComputedStyle(mid).opacity) }); if (performance.now() - t0 > 6000) clearInterval(id); }, 30);
      });
    });
    await page.goto('/'); await page.waitForTimeout(6300);
    const s = await page.evaluate(() => window.__s);
    expect(Math.min(...s.map((v) => v.sy)), 'starts folded (thin)').toBeLessThan(0.15);
    expect(s.some((v) => v.sy > 0.3 && v.sy < 0.9), 'passes through partly open').toBe(true);
    expect(s.some((v) => Math.abs(v.ang) > 5 && v.op > 0.9), 'rotates as it opens, fully opaque while doing so').toBe(true);
    expect(s.at(-1).sy).toBeGreaterThan(0.99);
  });

  test('one printed label per service, in the plant, linked and pointer-only', async ({ page }) => {
    await page.goto('/');
    const labels = page.locator('.hero-plant .plant-label');
    await expect(labels).toHaveCount(SERVICES.length);
    const box = await page.locator('.hero-plant').boundingBox();
    for (const [i, s] of SERVICES.entries()) {
      const l = labels.nth(i); await expect(l).toContainText(s.name); await expect(l).toHaveAttribute('href', s.routeHref); await expect(l).toHaveAttribute('tabindex', '-1');
      const b = await l.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(box.x - 2); expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 2);
    }
    await expect(page.locator('.hero-plant')).toHaveAttribute('aria-hidden', 'true');
    // the conventional links are separate, visible and keyboard reachable
    for (const a of await page.locator('ul.routes a').all()) { await expect(a).toBeVisible(); await expect(a).not.toHaveAttribute('tabindex', '-1'); }
  });

  test('hovering a service link highlights its branch and label, and leaving clears it', async ({ page }) => {
    await page.goto('/'); await page.waitForTimeout(5200);
    const key = SERVICES[0].key;
    const w = () => page.locator(`.hero-plant .branch[data-svc="${key}"] .stem`).first().evaluate((e) => parseFloat(getComputedStyle(e).strokeWidth));
    const before = await w();
    await page.locator(`ul.routes a[data-svc="${key}"]`).hover();
    await expect(page.locator(`.hero-plant .plant-label[data-svc="${key}"]`)).toHaveClass(/is-active/);
    await expect.poll(w).toBeGreaterThan(before * 1.4);
    await page.mouse.move(5, 5);
    await expect(page.locator(`.hero-plant .plant-label[data-svc="${key}"]`)).not.toHaveClass(/is-active/);
  });
});

test.describe('future services (the generator, 1 to 6 services)', () => {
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
  test('every service has a complete look in the data file, and the markup reflects it', async ({ page }) => {
    await page.goto('/');
    for (const s of SERVICES) {
      for (const k of ['band', 'frame', 'side', 'heading']) expect(s.look[k], `${s.key}.look.${k}`).toBeTruthy();
      const li = page.locator(`#${s.key}`);
      await expect(li).toHaveAttribute('data-band', s.look.band); await expect(li).toHaveAttribute('data-frame', s.look.frame);
      await expect(li).toHaveAttribute('data-side', s.look.side); await expect(li).toHaveAttribute('data-heading', s.look.heading);
    }
  });
  test('a service with no look alternates the defaults, and any field can be overridden alone', () => {
    expect(lookFor(0).band).toBe('light'); expect(lookFor(1).band).toBe('dark'); expect(lookFor(2)).toEqual(lookFor(0)); expect(lookFor(3)).toEqual(lookFor(1));
    expect(lookFor(0, { heading: 'italic' })).toEqual({ ...DEFAULT_LOOKS[0], heading: 'italic' });
  });
  test('changing a look changes only that section (the heading style follows the data)', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('#cass h2, #cass h3').first().evaluate((e) => getComputedStyle(e).fontStyle)).toBe(SERVICES[0].look.heading === 'italic' ? 'italic' : 'normal');
    expect(await page.locator('#wedding h2, #wedding h3').first().evaluate((e) => getComputedStyle(e).fontStyle)).toBe(SERVICES[1].look.heading === 'italic' ? 'italic' : 'normal');
  });
});

test.describe('typography and sections', () => {
  test('no rounded or bold type: only Baskervville, Libre Baskerville and Spectral load, and nothing is above weight 500', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p); await page.evaluate(() => document.fonts.ready);
      const fams = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))]);
      expect(fams.sort(), p).toEqual(expect.arrayContaining(['Baskervville', 'Spectral']));
      for (const f of fams) expect(['Baskervville', 'Libre Baskerville', 'Spectral'], `${f} on ${p}`).toContain(f);
      const heavy = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseInt(getComputedStyle(e).fontWeight) > 500).map((e) => e.tagName + '.' + e.className).slice(0, 5));
      expect(heavy, `nothing bolder than 500 on ${p}`).toEqual([]);
    }
  });
  test('headings use Baskervville and the wordmark uses Libre Baskerville', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Baskervville/);
    expect(await page.locator('.brand-word').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Libre Baskerville/);
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Spectral/);
  });
  test('sections step clearly between evergreen, chalk, eucalyptus and green, with no gradients or pill shapes', async ({ page }) => {
    await page.goto('/');
    const bg = await page.evaluate(() => [...document.querySelectorAll('main > section, main > ul > li, header.site, footer.site')].map((e) => getComputedStyle(e).backgroundColor));
    const set = new Set(bg);
    for (const c of ['rgb(35, 61, 50)', 'rgb(250, 247, 240)', 'rgb(228, 230, 213)', 'rgb(83, 111, 89)']) expect([...set], 'palette colour in use').toContain(c);
    const radii = await page.evaluate(() => [...document.querySelectorAll('.btn, button, input, select, textarea')].map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)));
    expect(Math.max(...radii), 'no pill buttons').toBeLessThanOrEqual(3);
    const grads = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) && !e.closest('nav')).length);
    expect(grads, 'no decorative gradients (only the one-pixel nav underline uses one)').toBe(0);
  });
  test('the two service sections are built differently: ledger window left on chalk, arch window right on evergreen', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/');
    const geo = async (id) => ({ frame: await page.locator(`#${id} .frame`).boundingBox(), body: await page.locator(`#${id} .svc-body`).boundingBox(), bg: await page.locator(`#${id}`).evaluate((e) => getComputedStyle(e).backgroundColor), radius: await page.locator(`#${id} .frame`).evaluate((e) => getComputedStyle(e).borderTopLeftRadius) });
    const a = await geo('cass'), b = await geo('wedding');
    expect(a.frame.x, 'ledger: window left of the text').toBeLessThan(a.body.x); expect(b.frame.x, 'arch: window right of the text').toBeGreaterThan(b.body.x);
    expect(a.bg).toBe('rgb(250, 247, 240)'); expect(b.bg).toBe('rgb(35, 61, 50)');
    expect(parseFloat(a.radius)).toBeLessThan(5); expect(parseFloat(b.radius)).toBeGreaterThan(100);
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
    await form.getByLabel(/which service/i).selectOption('wedding');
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
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass');
    await expect(form.locator('[data-route-nudge="cass"] a')).toHaveAttribute('href', 'https://clarkstonafterschool.com/');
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
    await expect(page.locator('[data-fact="grow.credential_claims"]')).toHaveAttribute('data-fact-status', 'held_back');
  });

  test('every unverified or proposed fact on the home page carries a visible flag', async ({ page }) => {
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
  test('preview robots.txt disallows everything and the sitemap lists the five indexable pages', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toMatch(/Disallow: \//);
    const sm = await (await request.get('/sitemap.xml')).text();
    expect([...sm.matchAll(/<loc>/g)]).toHaveLength(5);
  });
});

test('page weight and layout stability are sane', async ({ page }) => {
  const bytes = []; page.on('response', async (r) => { try { bytes.push((await r.body()).length); } catch {} });
  await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('.service').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  expect(bytes.reduce((a, b) => a + b, 0)).toBeLessThan(500 * 1024);
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
});
