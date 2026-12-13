// The Lead's design review of the one design (8 Dec 2026), relayed from Rhys. Each test names the item it checks. Skipped on purpose:
// 14 (the FAQ as an accordion: Rhys asked for no accordions on the wedding site), and the Lead's own skips (new palette colours, a
// new body font, a multi-step form, the map, stock photography). Nothing here sends anything: every enquiry is simulated.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MARKERS } from './markers.mjs';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const ONE = ['/', '/mix', '/mix/our-childcare', '/mix/enquire', '/mix/privacy'];
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const file = (u) => `${DIST}${u === '/' ? 'index' : u.slice(1)}.html`;
const DRAFT = /to be confirmed|to be supplied|to be verified|being confirmed|proposed relationship|verify it against/i;
const desktopOnly = (info) => test.skip(info.project.name !== 'desktop', 'checked at desktop');

test.describe('Global (items 1 to 5)', () => {
  test('5. no draft wording anywhere on the one design (the default build)', () => {
    test.skip(MARKERS, 'the markers build shows the gaps on purpose');
    for (const u of ONE) expect(visibleText(fs.readFileSync(file(u), 'utf8')), u).not.toMatch(DRAFT);
  });

  test('5. answers that need a detail we don’t have yet say "Just ask us", and the rows that need one are left out', async ({ page }) => {
    test.skip(MARKERS, 'the markers build shows the flagged placeholders');
    await page.goto('/mix/our-childcare');
    for (const q of ['Can parents pop in during the day?', 'What about food and allergies?', 'Can you look after the children at more than one wedding on the same date?']) {
      await expect(page.locator('#questions .s-faq', { hasText: q }), q).toContainText('Just ask us and we’ll talk it through.');
    }
    await expect(page.locator('#provide')).not.toContainText('A table of their own');
    await expect(page.locator('#where-we-cover')).not.toContainText('service area');
    await page.goto('/');
    await expect(page.locator('#faq-title').locator('xpath=..')).toContainText('Just ask us and we’ll talk it through.');
    await expect(page.locator('main')).not.toContainText(/Experience:\s*To be supplied/);
  });

  test('1. about 80px between sections on desktop, a 1200px page, and the same heading-to-content gap', async ({ page }, info) => {
    desktopOnly(info);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const pads = await page.locator('main > .s-section').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).paddingTop)));
    for (const p of pads) expect(p).toBe(80);
    expect(await page.locator('.s-wrap').first().evaluate((e) => e.getBoundingClientRect().width)).toBe(1200);
    const gaps = await page.locator('main .s-section h2.s-h2').evaluateAll((els) => els.map((e) => getComputedStyle(e).marginBottom));
    expect(new Set(gaps).size).toBe(1);
  });

  test('1. 48px between sections on a phone', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'checked on the phone');
    await page.goto('/');
    const pads = await page.locator('main > .s-section').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).paddingTop)));
    for (const p of pads) expect(p).toBe(48);
  });

  test('2. one button style: the same height, radius and weight everywhere, and no permanent underline in the main navigation', async ({ page }) => {
    for (const u of ['/', '/mix/our-childcare', '/mix/enquire']) {
      await page.goto(u);
      const styles = await page.locator('main a.s-btn:visible, header a.s-btn:visible').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return [s.borderRadius, s.fontWeight, s.minHeight].join(' '); }));
      expect(new Set(styles).size, u).toBe(1);
      const nav = await page.locator('.s-nav a:not(.s-btn)').evaluateAll((els) => els.map((e) => getComputedStyle(e).textDecorationLine));
      for (const d of nav) expect(d, u).toBe('none');
    }
    // in-text links keep their underline
    await page.goto('/mix/our-childcare');
    expect(await page.locator('.one-compare-note a').evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
  });

  test('3. the header is sticky, a little taller, with the enquiry button; "Scotland" sits on the script’s baseline', async ({ page }, info) => {
    await page.goto('/');
    const header = page.locator('.s-header');
    expect(await header.evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
    await expect(header.getByRole('link', { name: 'Make an enquiry' })).toBeVisible();
    await page.mouse.wheel(0, 2500);
    await expect(header).toBeInViewport();
    const [script, caps] = await Promise.all(['.s-header .s-brand-script', '.s-header .s-brand-caps'].map((s) => page.locator(s).boundingBox()));
    if (info.project.name === 'desktop') expect((await header.boundingBox()).height).toBeGreaterThanOrEqual(80);
    // On one line, with their baselines together (the capitals' box ends within a few pixels of the script's text baseline)
    expect(Math.abs((caps.y + caps.height) - (script.y + script.height))).toBeLessThan(12);
    expect(caps.x).toBeGreaterThan(script.x + script.width - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('4. the footer: the darker tone, a bigger logo, and the contact details as links', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('.s-footer');
    expect(await footer.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(62, 49, 43)'); // 60/30/10: the ink board
    expect(await footer.locator('.s-footer-brand .s-brand-script').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThan(30);
    await expect(footer.locator('[data-contact-fallback] a[href^="mailto:"]')).toHaveCount(1);
    await expect(footer.locator('[data-contact-fallback] a[href^="tel:"]')).toHaveCount(1);
  });
});

test.describe('Home (items 6 to 16)', () => {
  test('6 and 7. a much bigger headline with one line and the buttons, then the sections in the new order', async ({ page }, info) => {
    await page.goto('/');
    const hero = page.locator('.s-hero');
    // Dual offer (13 Dec): Rhys's heading line now sits above the proposed headline, then his first line
    await expect(hero.locator('.s-hero-text p[data-copy]')).toHaveText(['Childcare for your little guests on your big day', 'Hello and welcome to Wedding Crèche Scotland!']);
    await expect(hero.locator('.s-contact-line')).toHaveCount(0); // the footer carries it
    if (info.project.name === 'desktop') expect(await page.locator('h1').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(64);
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.querySelector('h1[id], h2[id]')?.id || e.getAttribute('aria-label') || e.id));
    const want = ['home-title', 'choose-title', 'promises-title', 'Welcome', // dual offer (13 Dec): choose your care and the five promises follow the opening
      'team-title', 'what-title', 'how-title', 'oos-title', 'seating-title', 'up-to-title', 'prices-title', 'The Little Guest Experience', 'who-title', 'faq-title', 'cta-title', 'book-title', 'Enquiry form'];
    expect(order.filter((o) => o !== 'booking-title')).toEqual(want);
  });

  test('7. the people: the credentials easy to scan, and no empty frames', async ({ page }) => {
    await page.goto('/');
    const team = page.locator('[data-team]');
    await expect(team.locator('[data-credentials] > p')).toHaveCount(4);
    await expect(team.locator('.s-photo, .polaroid, dl')).toHaveCount(0);
  });

  test('7. "a little bit different" is a split section: the heading on the left, the words on the right (Design Experiment Rev 1: no empty photo frame)', async ({ page }, info) => {
    desktopOnly(info);
    await page.goto('/');
    const sec = page.locator('section:has(#what-title)');
    const [head, text] = await Promise.all([sec.locator('#what-title').boundingBox(), sec.locator('.s-prose').boundingBox()]);
    expect(text.x).toBeGreaterThan(head.x + head.width - 1);
    if (!MARKERS) await expect(sec.locator('[data-photo-placeholder]')).toHaveCount(0); // the review build keeps its “Photo to follow” marker
  });

  test('7. how it works: compact numbered steps in a row', async ({ page }, info) => {
    desktopOnly(info);
    await page.goto('/');
    const ys = await page.locator('.one-steps > li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(ys).toHaveLength(3);
    expect(new Set(ys).size).toBe(1);
  });

  test('8. the order of service: one title, no repeated subtitle, every icon the same size and stroke', async ({ page }) => {
    await page.goto('/');
    const oos = page.locator('[data-order-of-service]');
    await expect(oos.locator('.oos-kicker')).toHaveCount(0);
    await expect(oos).not.toContainText(/^Order of service$/m);
    const icons = await oos.locator('.oos-icon svg').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${s.strokeWidth}`; }));
    expect(new Set(icons).size).toBe(1);
  });

  test('9. the seating board: shorter, a clear "pick a moment" line, and the moment’s card centred beside it', async ({ page }, info) => {
    desktopOnly(info);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    expect((await page.locator('.sb-frame').boundingBox()).height).toBeLessThan(1200); // 1370px before the review; the polish round added room inside and between the cards
    await expect(page.locator('.sb-choose')).toBeVisible();
    await expect(page.locator('.sb-choose')).toHaveText(/Pick a moment/);
    const [layout, notes] = await Promise.all([page.locator('.sb').boundingBox(), page.locator('.sb-notes').boundingBox()]);
    const mid = (b) => b.y + b.height / 2;
    expect(Math.abs(mid(notes) - mid(layout))).toBeLessThan(160);
    // (the polish round put the guest names back to a comfortable 16px: see the polish tests below)
  });

  test('10. "A little something for your younger guests" is folded in, and the activities are a grid of cards', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main h2', { hasText: 'A little something for your younger guests' })).toHaveCount(0);
    const sec = page.locator('section:has(#up-to-title)');
    await expect(sec.locator('.one-activities > li.one-card')).toHaveCount(5);
    await expect(sec.locator('.one-activities')).not.toContainText('•');
    await expect(sec).toContainText('Weddings are full of special moments');
  });

  test('11. packages: the starter package is the feature card, with the extras as smaller cards', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.s-packages .one-package');
    await expect(cards).toHaveCount(4);
    await expect(page.locator('.one-package-feature h3')).toHaveText(/^Starter package( \| Price to follow)?$/); // the price marker shows only in the review build
    await expect(page.locator('.one-package-feature')).toHaveCount(1);
  });

  test('12 and 13. the Little Guest Experience is a larger bordered card, and the four audiences follow', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('.one-lge').evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('solid');
    await expect(page.locator('[data-audiences] > li')).toHaveCount(4);
  });

  test('15. the closing: a short statement, one button, on a contrasting background', async ({ page }) => {
    await page.goto('/');
    const sec = page.locator('section:has(#cta-title)');
    await expect(sec.getByRole('link')).toHaveCount(1);
    await expect(sec).toContainText("Either way, we'd absolutely love to hear about what you've got planned!"); // Rhys's words, as he typed them
    for (const cut of ['You might already have most', 'find out whether we', 'We look forward to hearing']) await expect(sec).not.toContainText(cut);
    expect(await sec.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(53, 75, 67)'); // 60/30/10: the deep sage banner
  });

  test('16. Book your date: Rhys’s words, a bigger calendar and one line saying a date isn’t reserved until we confirm', async ({ page }, info) => {
    await page.goto('/');
    const sec = page.locator('#book-your-date');
    await expect(sec.locator('h2')).toHaveText('Book your date below and we will be in touch');
    await expect(sec.locator('[data-book-note]')).toHaveText('Your date isn’t reserved until we’ve confirmed it with you.');
    if (info.project.name === 'desktop') expect((await sec.locator('.cal').boundingBox()).width).toBeGreaterThan(560);
  });
});

test.describe('Our childcare (items 17 to 22)', () => {
  test('17. the intro on its own (no empty photo box), and "On this page" as wrapping links', async ({ page }) => {
    await page.goto('/mix/our-childcare');
    await expect(page.locator('.s-page-head [data-photo-placeholder], .s-page-head .s-photo')).toHaveCount(0); // polish round: the blank box is gone
    await expect(page.locator('.one-page-intro h1')).toHaveCount(1);
    await expect(page.locator('.one-jump ol')).toHaveCount(0);
    await expect(page.locator('.one-jump li a')).toHaveCount(9); // dual offer (13 Dec): plus the tiers and “Choosing the right care”
    expect(await page.locator('.one-jump ul').evaluate((e) => getComputedStyle(e).flexWrap)).toBe('wrap');
  });

  test('18 to 22. the menu’s three parts, two columns of what we bring, the timeline, the comparison and the cost grid', async ({ page }, info) => {
    await page.goto('/mix/our-childcare');
    await expect(page.locator('#little-guest-experience .one-menu-part h3')).toHaveText(['To start', 'Add to suit your event', 'Included']);
    await expect(page.locator('#provide .one-defs-grid')).toHaveCount(1);
    await expect(page.locator('#how-it-works .one-timeline > li')).toHaveCount(5);
    const cols = page.locator('#nanny-or-creche .one-compare-col');
    await expect(cols).toHaveCount(2);
    await expect(cols.nth(0).getByRole('link', { name: 'Enquire about a crèche' })).toHaveAttribute('href', '/mix/enquire');
    await expect(cols.nth(1).getByRole('link', { name: 'Enquire about babysitting' })).toHaveAttribute('href', '/mix/enquire');
    await expect(page.locator('#costs .one-costs > div')).toHaveCount(4);
    if (info.project.name === 'desktop') {
      const [a, b] = await Promise.all([cols.nth(0).boundingBox(), cols.nth(1).boundingBox()]);
      expect(Math.round(a.y)).toBe(Math.round(b.y));
      const ctaY = await cols.locator('.one-compare-cta').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      expect(ctaY[0]).toBe(ctaY[1]); // the rows line up, so the buttons do too
      // Design Experiment Rev 1: the costs are ruled rows, one under another, each heading beside its words
      const costs = await page.locator('#costs .one-costs > div').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
      expect(new Set(costs).size).toBe(1);
      const row = page.locator('#costs .one-costs > div').first();
      const [dt, dd] = await Promise.all([row.locator('dt').boundingBox(), row.locator('dd').boundingBox()]);
      expect(Math.round(dd.x)).toBeGreaterThan(Math.round(dt.x + dt.width));
    }
  });
});

test.describe('Make an enquiry (items 23 and 24)', () => {
  test('23. on desktop the form is on the left and "What happens next" stays in view on the right', async ({ page }, info) => {
    desktopOnly(info);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/mix/enquire');
    const [form, next] = await Promise.all([page.locator('.one-enquire .s-form').boundingBox(), page.locator('.one-next').boundingBox()]);
    expect(next.x).toBeGreaterThan(form.x + form.width - 1);
    expect(await page.locator('.one-next').evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
    await page.mouse.wheel(0, 1200);
    await expect(page.locator('.one-next')).toBeInViewport();
  });

  test('24. fields are 48px with soft, rounded borders; radios and tick boxes are option cards; the date says UK format; a bigger send button', async ({ page }) => {
    await page.goto('/mix/enquire');
    const form = page.locator('form[data-simulated-enquiry]');
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    for (const h of await form.locator('input.input, select.input').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(48);
    const input = form.locator('input[name="venue"]');
    expect(await input.evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth))).toBe(1);
    expect(await input.evaluate((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius))).toBeGreaterThan(0);
    await input.focus();
    expect(await input.evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
    const option = form.locator('label.who-option').first();
    expect(await option.evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('solid');
    expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(48);
    await option.click();
    expect(await option.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(233, 238, 232)'); // 60/30/10: a chosen card takes the pale sage band
    await expect(form.locator('#' + (await form.locator('input[name="date"]').getAttribute('aria-describedby')).split(' ')[0])).toHaveText(/Day, month and year, for example 12\/06\/2027/);
    expect((await form.getByRole('button', { name: /send your enquiry/i }).boundingBox()).height).toBeGreaterThanOrEqual(56);
  });
});

// The Lead's polish round (8 Dec), under Rhys's condition: Emil Kowalski's design-engineering rules and Impeccable.
test.describe('Polish round', () => {
  const rowsOf = (page, sel) => page.locator(sel).evaluateAll((els) => {
    const m = {};
    for (const e of els) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); (m[Math.round(r.top)] ||= []).push(Math.round(r.height)); }
    return Object.values(m);
  });
  const equalRows = (rows, what) => { for (const r of rows) expect(Math.max(...r) - Math.min(...r), `${what}: ${r}`).toBeLessThanOrEqual(1); };

  test('1, 4 and 5. cards in a row are the same height: enquiry options, packages, extras and costs', async ({ page }) => {
    for (const w of [768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/mix/enquire');
      await expect(page.locator('form[data-simulated-enquiry]')).toHaveAttribute('data-hydrated', 'true', { timeout: 15000 });
      equalRows(await rowsOf(page, '.rsvp-form .check:not(.check-inline)'), `${w} options`);
      await page.goto('/');
      equalRows(await rowsOf(page, '.s-packages .one-package'), `${w} packages`);
      equalRows(await rowsOf(page, '.one-activities > li'), `${w} activities`);
      equalRows(await rowsOf(page, '[data-audiences] > li'), `${w} audiences`);
      await page.goto('/mix/our-childcare');
      equalRows(await rowsOf(page, '#costs .one-costs > div'), `${w} costs`);
    }
  });

  test('2. more room between the form and "What happens next"', async ({ page }, info) => {
    desktopOnly(info);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/mix/enquire');
    expect(parseFloat(await page.locator('.one-enquire').evaluate((e) => getComputedStyle(e).columnGap))).toBeGreaterThanOrEqual(96);
  });

  test('3. the seating board: guest names at a comfortable size, more room inside and between the cards', async ({ page }) => {
    await page.goto('/');
    for (const s of await page.locator('.sb-card li, .sb-moment-hint').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)))) expect(s).toBeGreaterThanOrEqual(15);
    expect(parseFloat(await page.locator('.sb-card li').first().evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
    expect(parseFloat(await page.locator('.sb-card').first().evaluate((e) => getComputedStyle(e).paddingTop))).toBeGreaterThanOrEqual(18);
    expect(parseFloat(await page.locator('.sb-line').first().evaluate((e) => getComputedStyle(e).columnGap))).toBeGreaterThanOrEqual(16);
  });

  test('6. one outlined button: the same padding, border, radius and height as the main button, and the same press', async ({ page }) => {
    await page.goto('/');
    const m = (sel) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return [c.paddingTop, c.paddingLeft, c.borderTopWidth, c.borderTopStyle, c.borderRadius, c.minHeight, c.fontSize, c.transitionProperty, c.transitionDuration]; });
    expect(await m('.s-hero .s-btn-quiet')).toEqual(await m('.s-hero .s-btn:not(.s-btn-quiet)'));
  });

  test('6. press feedback: a 97% press over 160ms on an ease-out curve, never "transition: all"', async ({ page }, info) => {
    desktopOnly(info);
    for (const url of ['/', '/mix/our-childcare', '/mix/enquire']) {
      await page.goto(url);
      for (const t of await page.locator('.btn, .s-btn').evaluateAll((els) => els.map((e) => getComputedStyle(e).transitionProperty))) expect(t).not.toMatch(/\ball\b/);
    }
    await page.goto('/');
    const btn = page.locator('.s-hero .s-btn').first();
    const t = await btn.evaluate((e) => { const c = getComputedStyle(e); return [c.transitionProperty, c.transitionDuration, c.transitionTimingFunction]; });
    expect(t[0].split(', ')[0]).toBe('transform');
    expect(t[1].split(', ')[0]).toBe('0.16s');
    expect(t[2]).toContain('cubic-bezier(0.23, 1, 0.32, 1)');
    await btn.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    const box = await btn.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(260);
    const scale = await btn.evaluate((e) => Number((getComputedStyle(e).transform.match(/matrix\(([^,]+)/) || [])[1]));
    await page.mouse.up();
    expect(scale).toBeCloseTo(0.97, 2);
  });

  test('hover effects only where there is a mouse: a tap on a phone leaves no hover state behind', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'touch');
    await page.goto('/');
    const btn = page.locator('.s-hero .s-btn:not(.s-btn-quiet)').first();
    const rest = await btn.evaluate((e) => getComputedStyle(e).backgroundColor);
    await btn.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    await btn.tap();
    await page.waitForTimeout(300);
    expect(await btn.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(rest);
  });

  test('7. every section, the seating board’s included, ends on the standard rhythm: 80px on desktop, 48px on phones', async ({ page }, info) => {
    const want = info.project.name === 'desktop' ? 80 : 48;
    for (const url of ['/', '/mix/our-childcare']) {
      await page.goto(url);
      const ends = await page.evaluate(() => [...document.querySelectorAll('main > section.s-section')].map((s) => {
        const r = s.getBoundingClientRect(); let b = 0;
        for (const e of s.querySelectorAll('*')) { if (!e.offsetParent) continue; const q = e.getBoundingClientRect(); if (q.height) b = Math.max(b, q.bottom); }
        return [s.querySelector('h2')?.id ?? s.getAttribute('aria-label'), Math.round(r.bottom - b)];
      }));
      for (const [id, gap] of ends) { expect(gap, `${url} ${id}`).toBeGreaterThanOrEqual(want - 2); expect(gap, `${url} ${id}`).toBeLessThanOrEqual(want + 2); }
    }
  });
});
