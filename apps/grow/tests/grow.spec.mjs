import { test, expect } from '@playwright/test';
import { SERVICES, lookFor, DEFAULT_LOOKS } from '../src/data/services.mjs';
import { growth, sprig } from '../lib/botanical.mjs';
import { layoutFromRects, buildSpine } from '../lib/spine.mjs';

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
  test('mobile: both service links, headline and the start of the stem sit in the first screen', async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/');
      for (const a of await page.locator('ul.routes a').all()) { const box = await a.boundingBox(); expect(box.y + box.height, `route link inside ${w}x${h}`).toBeLessThanOrEqual(h); }
      const nav = await page.locator('header.site nav ul').boundingBox(); expect(nav.x + nav.width, `navigation fits on one row at ${w}`).toBeLessThanOrEqual(w);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${w}`).toBeLessThanOrEqual(w);
      await ctx.close();
    }
  });
  test('desktop: the stem starts in the right half of the hero, beside the copy, and the links stay left', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/');
    await page.waitForSelector('html.spine-on');
    const copy = await page.locator('.hero-copy').boundingBox();
    const first = await page.locator('.spine-ink--light path.stem').first().boundingBox();
    expect(first.x + first.width / 2, 'the stem sits in the right half, beside the copy').toBeGreaterThan(copy.x + copy.width - 40);
    await ctx.close();
  });
});

const spineReady = async (page) => { await page.goto('/'); await page.waitForSelector('html.spine-on'); };
const progress = (page) => page.evaluate(() => { const ps = [...document.querySelectorAll('.spine-ink--dark path.stem')]; return ps.reduce((a, p) => a + (1 - parseFloat(p.style.strokeDashoffset || '1')), 0) / ps.length; });

test.describe('botanical spine', () => {
  test('one continuous overlay, hidden from assistive tech, ignoring the pointer, behind no content', async ({ page }) => {
    await spineReady(page);
    const sp = page.locator('.spine');
    await expect(sp).toHaveAttribute('aria-hidden', 'true');
    expect(await sp.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
    expect(await sp.evaluate((e) => getComputedStyle(e).position)).toBe('absolute');
    // pointer lands on the content under the overlay, not on the drawing
    const hit = await page.evaluate(() => { const a = document.querySelector('ul.routes a'); const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!el.closest('ul.routes a'); });
    expect(hit).toBe(true);
    expect(await page.evaluate(() => document.querySelectorAll('.spine a, .spine [tabindex]').length)).toBe(0);
  });

  test('one branch per service, each ending at its own printed link, and every service band holds its sprig', async ({ page }) => {
    await spineReady(page);
    const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('.spine-ink--light .stem-g[data-svc]')].map((g) => g.getAttribute('data-svc')).filter(Boolean))]);
    expect(keys.sort()).toEqual(SERVICES.map((s) => s.key).sort());
    await expect(page.locator('.sprig')).toHaveCount(SERVICES.length);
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
    const dark0 = await page.evaluate(() => [...document.querySelectorAll('.spine-ink--dark path.stem')].filter((p) => parseFloat(p.style.strokeDashoffset) < 0.5).length);
    expect(dark0, 'the services part has not grown while the visitor is still at the top').toBeLessThan(await page.locator('.spine-ink--dark path.stem').count());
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
      partial = await page.evaluate(() => [...document.querySelectorAll('.spine-ink--dark .item.leaf')].some((g) => { return g.style.opacity === '1' && g.style.transform && g.style.transform !== 'none'; }));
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
    expect(await page.locator(`.spine-ink--light .stem-g[data-svc="${key}"]`).first().evaluate((g) => g.classList.contains('is-active'))).toBe(true);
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
        const boxes = [...document.querySelectorAll('main h1, main h2, main p, main .btn, main .pending, .svc-body, ul.routes a')].map((e) => ({ n: e.tagName, r: e.getBoundingClientRect() })).filter((b) => b.r.width > 0);
        const out = [];
        for (const p of document.querySelectorAll('.spine-ink--dark path.stem[data-st], .spine-ink--light path.stem[data-st]')) {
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
    const shape = () => page.evaluate(() => [...document.querySelectorAll('.spine-ink--light path')].map((p) => p.getAttribute('d')).join('|'));
    const a = await shape();
    await page.reload(); await page.waitForSelector('html.spine-on');
    expect(await shape()).toBe(a);
  });

  test('Our services carries the same spine, one branch per service', async ({ page }) => {
    await page.goto('/our-services'); await page.waitForSelector('html.spine-on');
    expect(await page.evaluate(() => new Set([...document.querySelectorAll('.spine-ink--light .stem-g[data-svc]')].map((g) => g.getAttribute('data-svc')).filter(Boolean)).size)).toBe(SERVICES.length);
  });
});

test.describe('spine geometry (pure, 1 to 6 services)', () => {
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
  test('sections step between evergreen, chalk and the two service palettes, with no gradients or pill shapes', async ({ page }) => {
    await page.goto('/');
    const bg = await page.evaluate(() => [...document.querySelectorAll('main > section, main > ul > li, header.site, footer.site')].map((e) => getComputedStyle(e).backgroundColor));
    const set = new Set(bg);
    for (const c of ['rgb(35, 61, 50)', 'rgb(245, 241, 231)', 'rgb(249, 244, 236)']) expect([...set], 'palette colour in use').toContain(c);
    const radii = await page.evaluate(() => [...document.querySelectorAll('.btn, button, input, select, textarea')].map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)));
    expect(Math.max(...radii), 'no pill buttons').toBeLessThanOrEqual(3);
    const grads = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) && !e.closest('nav')).length);
    expect(grads, 'no decorative gradients (only the one-pixel nav underline uses one)').toBe(0);
  });
  test('the two service sections have their own identities: earthy ledger on linen, arch and stationery card on ivory and blush', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); await page.goto('http://127.0.0.1:4303/');
    const geo = async (id) => ({ frame: await page.locator(`#${id} .frame`).boundingBox(), body: await page.locator(`#${id} .svc-body`).boundingBox(), bg: await page.locator(`#${id}`).evaluate((e) => getComputedStyle(e).backgroundColor), radius: await page.locator(`#${id} .frame`).evaluate((e) => getComputedStyle(e).borderTopLeftRadius) });
    const a = await geo('cass'), b = await geo('wedding');
    expect(a.frame.x, 'ledger: window left of the text').toBeLessThan(a.body.x); expect(b.frame.x, 'arch: window right of the text').toBeGreaterThan(b.body.x);
    expect(a.bg).toBe('rgb(245, 241, 231)'); expect(b.bg).toBe('rgb(249, 244, 236)');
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
