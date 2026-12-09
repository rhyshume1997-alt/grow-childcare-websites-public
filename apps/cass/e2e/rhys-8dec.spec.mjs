// Rhys's feedback of 8 Dec 2026 on Designed and Mix: stronger banners, a framed fountain photo, What we do in three columns, the first service box not clipped,
// the parents heading and curly quotes, the contact wording, holiday photos in one line, and public emails put together by script (none in the page source).
import { test, expect, VERSIONS } from './fixtures.mjs';

const at = (v, p = '') => `/${v}${p}`;
const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];

for (const v of VERSIONS.filter((x) => x !== 'plain')) {
  test.describe(`${v}: Rhys 8 Dec`, () => {
    test('the hero and the page banners have a green edge on top and underneath and stand apart from the header', async ({ page }) => {
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: the hero and the page banners are plain linen with no coloured edge; the banner sits on one thin olive rule under its words.
        for (const [path, sel] of [['', '.home-intro'], ['/our-services', '.page-head'], ['/holiday-club', '.page-head'], ['/contact-us', '.page-head']]) {
          await page.goto(at(v, path));
          const b = await page.locator(sel).first().evaluate((el) => { const c = getComputedStyle(el); return { top: c.borderTopWidth, bottom: c.borderBottomWidth, bg: c.backgroundColor, bgImage: c.backgroundImage }; });
          expect(b.bg, `${path}: linen`).toBe('rgb(245, 241, 231)');
          expect(b.bgImage, `${path}: no gradient behind the words`).toBe('none');
          expect([b.top, b.bottom], `${path}: no coloured edge`).toEqual(['0px', '0px']);
        }
        await page.goto(at(v, '/our-services'));
        expect(await page.locator('.page-head .wrap').first().evaluate((el) => getComputedStyle(el).borderBottomWidth), 'one thin rule under the words').toBe('1px');
        await page.goto(at(v));
        await expect(page.locator('.home-intro h1')).toHaveText('Out of school care for families across East Renfrewshire');
        await expect(page.locator('.home-intro .btn')).toHaveText([/Find your service/, /Get in touch/]);
        return;
      }
      for (const [path, sel] of [['', '.home-intro'], ['/our-services', '.page-head'], ['/holiday-club', '.page-head'], ['/contact-us', '.page-head']]) {
        await page.goto(at(v, path));
        const b = await page.locator(sel).first().evaluate((el) => { const c = getComputedStyle(el); return { top: c.borderTopWidth + ' ' + c.borderTopColor, bottom: c.borderBottomWidth, bg: c.backgroundColor, bgImage: c.backgroundImage }; });
        expect(parseFloat(b.top), `${path}: top edge`).toBeGreaterThanOrEqual(4);
        expect(parseFloat(b.bottom), `${path}: bottom edge`).toBeGreaterThanOrEqual(4);
      }
      await page.goto(at(v));
      await expect(page.locator('.home-intro h1')).toHaveText('Out of school care for families across East Renfrewshire');
      await expect(page.locator('.home-intro .btn')).toHaveText([/Find your service/, /Get in touch/]);
    });

    test('the fountain photo has a soft white frame that fades into the page (no hard box), and keeps its alt text', async ({ page }) => {
      await page.goto(at(v));
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: the fountain photo sits in a paper mat with one thin line, shown whole, with its alt text.
        const mat = page.locator('[data-scenic] .xp-mat');
        await expect(mat).toHaveCount(1);
        const m = await mat.evaluate((el) => { const c = getComputedStyle(el); const i = el.querySelector('img').getBoundingClientRect(); const ni = el.querySelector('img'); return { bg: c.backgroundColor, bw: c.borderTopWidth, sh: c.boxShadow, mask: c.maskImage || c.webkitMaskImage, shown: i.width / i.height, natural: ni.naturalWidth / ni.naturalHeight }; });
        expect(m.bg).toBe('rgb(251, 249, 244)');
        expect(m.bw).toBe('1px');
        expect(m.sh, 'no shadow').toBe('none');
        expect(m.mask === 'none' || m.mask === undefined, 'no fade mask').toBe(true);
        expect(Math.abs(m.shown - m.natural) / m.natural, 'shown whole, not cropped').toBeLessThan(0.03);
        expect((await mat.locator('img').getAttribute('alt'))?.length).toBeGreaterThan(10);
        return;
      }
      const frame = page.locator('[data-scenic] .scenic-frame');
      await expect(frame).toHaveCount(1);
      const css = await frame.evaluate((el) => { const c = getComputedStyle(el); return { mask: c.maskImage || c.webkitMaskImage, bg: c.backgroundColor, border: c.borderTopWidth }; });
      expect(css.mask, 'its edges fade').toContain('gradient');
      expect(css.bg).toBe('rgb(255, 255, 255)');
      expect(css.border).toBe('0px');
      expect((await frame.locator('img').getAttribute('alt'))?.length).toBeGreaterThan(10);
    });

    test('What we do: no boxes, three bold headings side by side with thin green lines on a wide screen, stacked with thin lines across on a phone', async ({ page }, info) => {
      await page.goto(at(v));
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: three editorial rows, one under the other, each on a thin olive rule with a number, a heading, the words and (where approved) a photograph.
        const rows = page.locator('#what-we-do .do');
        await expect(rows).toHaveCount(3);
        const ys = [];
        for (const it of await rows.all()) {
          const c = await it.evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { top: s.borderTopWidth, bg: s.backgroundColor, h: Number(getComputedStyle(el.querySelector('h3')).fontWeight), num: !!el.querySelector('.do-num'), y: r.top }; });
          expect(c.top, 'a thin rule on top').toBe('1px');
          expect(c.bg, 'no box').toBe('rgba(0, 0, 0, 0)');
          expect(c.h).toBeGreaterThanOrEqual(450);
          expect(c.num).toBe(true);
          ys.push(c.y);
        }
        expect(ys[0] < ys[1] && ys[1] < ys[2], 'one under the other').toBe(true);
        expect(await page.locator('#what-we-do .do-photo img').count(), 'three approved photographs, one per row').toBe(3);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        return;
      }
      const items = page.locator('#what-we-do .do');
      await expect(items).toHaveCount(3);
      for (const it of await items.all()) {
        const c = await it.evaluate((el) => { const s = getComputedStyle(el); return { bw: s.borderTopWidth, bg: s.backgroundColor, h: getComputedStyle(el.querySelector('h3')).fontWeight }; });
        expect(c.bw).toBe('0px');
        expect(c.bg).toBe('rgba(0, 0, 0, 0)');
        expect(Number(c.h)).toBeGreaterThanOrEqual(700);
      }
      const boxes = await items.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top) }; }));
      const wide = info.project.metadata.viewport.width >= 960;
      if (wide) { expect(new Set(boxes.map((b) => b.y)).size, 'side by side').toBe(1); expect(boxes[0].x < boxes[1].x && boxes[1].x < boxes[2].x).toBe(true); }
      else { expect(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, 'stacked').toBe(true); }
      const line = await items.nth(1).evaluate((el) => { const s = getComputedStyle(el, '::before'); return { w: s.width, h: s.height, bg: s.backgroundColor }; });
      expect(line.bg).not.toBe('rgba(0, 0, 0, 0)');
      expect(wide ? line.w : line.h, 'a thin line').toBe('1px');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

    test('Our services: every closed row (Riverside first) has its full box, border on all four sides, nothing cut off', async ({ page }) => {
      await page.goto(at(v, '/our-services'));
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: numbered rows on thin rules (no box): a rule under every row, nothing cut off, nothing sideways.
        const rows = page.locator('details.svc');
        await expect(rows).toHaveCount(7);
        for (const r of await rows.all()) {
          const m = await r.evaluate((el) => {
            const s = getComputedStyle(el); const sum = el.querySelector('summary'); const sb = sum.getBoundingClientRect();
            const kids = [...sum.children].map((k) => k.getBoundingClientRect());
            return { sides: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], radius: s.borderTopLeftRadius, bg: s.backgroundColor, kidsInside: kids.every((k) => k.left >= sb.left - 0.5 && k.right <= sb.right + 0.5 && k.top >= sb.top - 0.5 && k.bottom <= sb.bottom + 0.5), number: getComputedStyle(sum, '::before').content };
          });
          expect(m.sides, 'a thin rule under the row, nothing else').toEqual(['0px', '0px', '1px', '0px']);
          expect(m.bg).toBe('rgba(0, 0, 0, 0)');
          expect(m.number, 'numbered').toContain('counter(svc');
          expect(m.kidsInside).toBe(true);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        return;
      }
      const rows = page.locator('details.svc');
      await expect(rows).toHaveCount(7);
      for (const r of await rows.all()) {
        const m = await r.evaluate((el) => {
          const s = getComputedStyle(el); const sum = el.querySelector('summary'); const sb = sum.getBoundingClientRect(); const eb = el.getBoundingClientRect();
          const kids = [...sum.children].map((k) => k.getBoundingClientRect());
          return { sides: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], padTop: s.paddingTop, padBottom: s.paddingBottom, fill: eb.height - sb.height, kidsInside: kids.every((k) => k.left >= sb.left - 0.5 && k.right <= sb.right + 0.5 && k.top >= sb.top - 0.5 && k.bottom <= sb.bottom + 0.5), over: [sum.scrollWidth - sum.clientWidth, sum.scrollHeight - sum.clientHeight] };
        });
        expect(m.sides, 'a full border').toEqual(['1px', '1px', '1px', '1px']);
        expect([m.padTop, m.padBottom], 'no leftover padding from the old list style').toEqual(['0px', '0px']);
        expect(m.fill, 'the box is the height of its row, no empty strip').toBeLessThanOrEqual(2 + 2);
        expect(m.kidsInside).toBe(true);
        expect(m.over[0]).toBeLessThanOrEqual(0); expect(m.over[1]).toBeLessThanOrEqual(0);
      }
    });

    test('the parents heading is "What our parents have to say about us" (and the On this page link), and every comment is in curly quotes', async ({ page }) => {
      await page.goto(at(v));
      await expect(page.locator('#parents-say h2')).toHaveText('What our parents have to say about us');
      await expect(page.locator('nav.jump a[href="#parents-say"]')).toHaveText('What our parents have to say about us');
      for (const t of await page.locator('#parents-say blockquote').allInnerTexts()) { expect(t.startsWith('“') && t.endsWith('”'), t).toBe(true); expect(t).not.toMatch(/"/); }
      await expect(page.locator('#parents-say [data-placeholder-note]')).toContainText('Placeholder initials: confirm with CASS before publishing live.');
      await expect(page.locator('#parents-say figcaption')).toHaveText(['A.B.', 'C.D.', 'E.F.', 'G.H.']);
    });

    test('contact: the general question line is gone and the dropdown wording is there; the dropdown has a general option and each service', async ({ page }) => {
      await page.goto(at(v, '/contact-us'));
      await expect(page.locator('#enquire')).not.toContainText('A general question');
      await expect(page.locator('[data-enquire-how]')).toHaveText('For general enquiries, please select from our dropdown menu in the enquiry form adjacent. If you are looking for information from a service, or requesting a place from a service please select the service you require from the dropdown and we will be in touch with the relevant information.');
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded();
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      const values = await form.getByLabel(/which service/i).locator('option').evaluateAll((os) => os.map((o) => o.value));
      expect(values).toEqual(['cass-general', ...SERVICES, 'holiday-club']);
      await expect(form.getByLabel(/which service/i).locator('option').first()).toHaveText('General enquiry');
      await expect(form.locator('[data-turnstile], [name="cf-turnstile-response"]')).toHaveCount(0); // the check is only switched on with the live settings, which this build has off
    });

    test('holiday club: all the photographs sit in one line on a wide screen (no stagger) and wrap one under the other on a phone', async ({ page }, info) => {
      await page.goto(at(v, '/holiday-club'));
      const items = page.locator('.photo-row > li');
      await expect(items).toHaveCount(3);
      const boxes = await items.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: Math.round(r.top) }; }));
      const wide = info.project.metadata.viewport.width >= 768;
      if (wide) expect(new Set(boxes.map((b) => b.y)).size, 'one line').toBe(1);
      else expect(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y, 'one under the other').toBe(true);
      for (const fig of await page.locator('.photo-row .photo').all()) expect(await fig.evaluate((el) => getComputedStyle(el).transform), 'no tilt or stagger').toBe('none');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'the page itself never slides sideways').toBeLessThanOrEqual(0);
    });
  });
}

for (const v of VERSIONS) {
  test.describe(`${v}: public emails`, () => {
    test('no address or mailto in the source; the script puts each service address together, with its click tracking attributes', async ({ page }) => {
      const res = await page.request.get(at(v, '/contact-us'));
      const src = await res.text();
      expect(src).not.toMatch(/mailto:/i);
      expect(src).not.toMatch(/@clarkstonafterschool|@growchildcare/i);
      await page.goto(at(v, '/contact-us'));
      for (const id of SERVICES) {
        const a = page.locator(`a[href^="mailto:"][data-route="${id}"]`);
        await expect(a).toHaveCount(1);
        await expect(a).toHaveAttribute('data-contact', 'email');
        await expect(a).toHaveText(`${id === 'st-clares-and-calderwood-lodge' ? 'stclares' : id}@clarkstonafterschool.com`);
      }
      await expect(page.locator('a[data-email-fallback]')).toHaveCount(0);
    });

    test('with scripting off each address is replaced by a plain link to the enquiry form for that service, and the phone numbers stay', async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL, viewport: test.info().project.use.viewport });
      const page = await ctx.newPage();
      await page.goto(at(v, '/contact-us'));
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
      const links = page.locator('a[data-email-fallback]');
      await expect(links).toHaveCount(6);
      for (const id of SERVICES) await expect(page.locator(`[data-email-slot][data-route="${id}"] a`)).toHaveAttribute('href', new RegExp(`/contact-us\\?service=${id}#enquire$`));
      await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
      await ctx.close();
    });
  });
}
