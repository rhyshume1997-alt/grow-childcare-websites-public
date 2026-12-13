// The review versions on one site. Since 8 Dec there's one design (Mix with Designed's seating board): the site address opens it, and
// nothing a visitor sees links to Plain or Designed, which are still built, unlinked and not indexable.
import { test, expect } from '@playwright/test';
import { MARKERS as REVIEW_MARKERS, markersOnly } from './markers.mjs';
import { showVersionSwitcher, versionMeta, at, VERSIONS, ONE_DESIGN, SHOW_VERSION_LINKS } from '../src/lib/versions.ts';

const SIMPLE = ['plain', 'mix'];
const PAGES = ['/', '/our-childcare', '/enquire', '/privacy'];

test.describe('one design (Rhys, 8 Dec)', () => {
  test('the site address opens the one design’s home page, with no chooser and no switcher', async ({ page }) => {
    expect(ONE_DESIGN).toBe('mix'); expect(SHOW_VERSION_LINKS).toBe(false);
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Every little guest deserves a place.'); // dual offer (13 Dec)
    await expect(page.locator('.xp-eyebrow')).toHaveText('Childcare for your little guests on your big day');
    await expect(page.locator('[data-seating-board]')).toBeAttached();
    await expect(page.locator('[data-version-switcher]')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/choose a version|Plain version|Designed version|Mix version|About the three versions/i);
    await expect(page.locator('form[data-simulated-enquiry]')).toBeAttached();
  });

  test('no page of the one design, nor the shared pages, links to Plain or Designed, or shows a version label', async ({ page }) => {
    for (const p of ['/', '/mix', '/mix/our-childcare', '/mix/enquire', '/mix/privacy', '/enquiry-simulated', '/404']) {
      await page.goto(p);
      expect(await page.locator('a[href^="/plain"], a[href^="/designed"]').count(), p).toBe(0);
      await expect(page.locator('[data-version-switcher]'), p).toHaveCount(0);
      await expect(page, p).not.toHaveTitle(/\b(Plain|Designed|Mix)\b/);
    }
  });

  test('Plain and Designed are still built, unlinked and not indexable, and only the one design is in the sitemap', async ({ page, request }) => {
    for (const p of ['/plain', '/designed', '/plain/our-childcare', '/designed/enquire']) {
      expect((await request.get(p)).status(), p).toBe(200);
      await page.goto(p);
      await expect(page.locator('meta[name="robots"]'), p).toHaveAttribute('content', /noindex/);
    }
    const map = await (await request.get('/sitemap.xml')).text();
    expect(map).toMatch(/\/mix</); expect(map).not.toMatch(/\/(plain|designed)/);
  });

  test('the skip link is still the first thing you reach with the keyboard', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    for (const p of ['/', '/mix/our-childcare', '/mix/enquire']) {
      await page.goto(p);
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus'), p).toHaveAttribute('href', '#main');
    }
  });

  test('preview only: a production build never shows the switcher, and page titles and descriptions stay within limits', () => {
    expect(showVersionSwitcher({ SITE_ENV: 'production' })).toBe(false);
    expect(showVersionSwitcher({})).toBe(true);
    const longest = versionMeta('plain', 'Wedding Crèche, Babysitting and Costs | Wedding Crèche Scotland', 'A wedding crèche or a babysitter, tailored to each celebration: how each works, the options you can add, and what changes the price.');
    expect(longest.title.length).toBeLessThanOrEqual(70);
    expect(longest.description.length).toBeLessThanOrEqual(160);
    expect(versionMeta('designed', 'A', 'B').title, 'the kept Designed pages say which version they are').toMatch(/Designed/);
    expect(versionMeta('mix', 'A', 'B'), 'the one design is just the site').toEqual({ title: 'A', description: 'B' });
  });
});

for (const v of SIMPLE) {
  test.describe(`${v} version`, () => {
    test('what it is, what it covers and how to enquire are on the first screen', async ({ page }) => {
      await page.goto(`/${v}`);
      const vh = page.viewportSize().height;
      const h1 = await page.locator('h1').boundingBox();
      // 2 Dec: Rhys's welcome is several paragraphs, so the hero's own button can sit below the first screen; the header's
      // enquiry button is always on it.
      const btn = await page.locator(`header a[href="/${v}/enquire"]`).boundingBox();
      expect(h1.y + h1.height).toBeLessThanOrEqual(vh);
      expect(btn.y + btn.height, 'an enquiry button is visible without scrolling').toBeLessThanOrEqual(vh);
      // The one design (8 Dec): the opening button goes to the booking calendar on the same page
      await expect(page.locator('.s-hero .s-btn-big')).toHaveAttribute('href', v === 'mix' ? '#book-your-date' : `/${v}/enquire`);
      const glance = v === 'mix' ? '[data-invite-card]' : '.s-glance'; // the one design (8 Dec): the invitation card
      if (page.viewportSize().width >= 1024) {
        const box = await page.locator(glance).boundingBox();
        expect(box.y, 'the card on the right starts on the first screen').toBeLessThan(vh);
      }
      const words = v === 'mix' ? ['We invite you to look at what we do in a glance', 'A registered crèche', 'Babysitting service'] : ['Tailored to your day', 'A registered crèche', 'Babysitting, separately', 'An enquiry is free'];
      for (const t of words) await expect(page.locator(glance)).toContainText(t);
    });

    test('big, readable text and no animation', async ({ page }) => {
      await page.goto(`/${v}`);
      const size = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
      expect(size).toBeGreaterThanOrEqual(20);
      await page.locator('.s-hero .s-btn-big').hover();
      await page.mouse.wheel(0, 1500);
      await page.waitForTimeout(300); // the buttons' press and hover feedback settles within 160ms
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      // The only transitions are the buttons' press feedback (Rhys, 30 Nov; 160ms on the one design since the polish round), and nothing else moves.
      const transitions = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('[data-version-switcher]') && !e.matches('.btn, .s-btn, .cal-nav') && parseFloat(getComputedStyle(e).transitionDuration) > 0).length);
      expect(transitions).toBe(0);
    });

    test('every unconfirmed fact keeps its flag, no prices are shown, and there are no photographs', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(at(v, p));
        const facts = await page.locator('[data-fact]').evaluateAll((els) => els.map((e) => ({ flag: !!e.querySelector('.fact-flag'), text: e.textContent })));
        for (const f of facts) expect(f.flag, `${p} ${f.text}`).toBe(REVIEW_MARKERS); // as is (8 Dec): no flags unless the review markers are on
        await expect(page.locator('body')).not.toContainText('£');
        expect(await page.locator('main img, main picture, main video').count(), 'placeholders only, no photographs').toBe(0);
      }
      await page.goto(at(v, '/our-childcare'));
      for (const value of ['up to 32 children', '3 months to 12 years', 'CS2026000473']) await expect(page.locator('#nanny-or-creche [data-fact]', { hasText: value }).first()).toHaveAttribute('data-fact-status', 'unverified');
      await expect(page.locator('#collections')).toHaveCount(0); // review, 1 Dec: no tiers or collections
    });

    test('our childcare: the jump links all lead somewhere, and the menu lists the options', async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const targets = await page.locator('.s-contents a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(targets.length).toBe(v === 'mix' ? 9 : 7); // dual offer (13 Dec): the one design adds the tiers and “Choosing the right care”
      for (const t of targets) expect(await page.locator(t).count(), t).toBe(1);
      for (const o of ['Additional childcare practitioners', 'Teepee hire', 'Party bags', 'Additional toys, games and equipment']) await expect(page.locator('#little-guest-experience')).toContainText(o);
    });

    test('parts of the day carry into the enquiry form', async ({ page }) => {
      if (v === 'plain') {
        await page.goto(`/${v}`);
        const card = page.locator('[data-moments-form]');
        await card.getByLabel(/The speeches/).check();
        await card.getByLabel(/Wedding breakfast/).check();
        await card.getByRole('button', { name: 'Add to my enquiry' }).click();
      } else {
        // The one design (8 Dec) dropped the home page's "Which parts of the day?" as repetition; the link still fills the form.
        await page.goto(`/${v}/enquire?moments=breakfast&moments=speeches`);
      }
      await expect(page).toHaveURL(new RegExp(`/${v}/enquire\\?moments=breakfast&moments=speeches$`));
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await expect.poll(() => form.locator('input[name="moments"]:checked').evaluateAll((els) => els.map((e) => e.value).sort())).toEqual(['breakfast', 'speeches']);
    });

    test('the same enquiry pathways: routing, the calendar, and a simulated send that keeps you in this version', async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop');
      for (const [label, expected] of [["We’re getting married", 'Lesley (wedding and event bookings)'], ['Other', 'the Grow Childcare office (general enquiries)']]) {
        await page.goto(at(v, '/enquire'));
        const form = page.locator('form[data-simulated-enquiry]');
        await expect(form).toHaveAttribute('data-hydrated', 'true');
        await form.getByLabel(label, { exact: true }).check();
        if (v === 'mix') await expect(form.getByRole('button', { name: /availability/i }), 'the one design shows no availability (8 Dec)').toHaveCount(0);
        else {
          await form.getByRole('button', { name: 'Check availability on the calendar' }).click();
          await expect(form.locator('.cal')).toBeVisible();
        }
        await form.getByLabel('Your name').fill('Sam Example');
        await form.getByLabel('Email address').fill('sam@example.com');
        await form.getByRole('button', { name: /send your enquiry/i }).click();
        const result = page.locator('[data-enquiry-result]');
        await expect(result.locator('.ack')).toContainText(`would go to ${expected}`);
        await expect(result).toContainText('Nothing has been sent');
        await expect(result.getByRole('link', { name: 'Read about our childcare' })).toHaveAttribute('href', `/${v}/our-childcare`);
        await expect(result.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', `/${v}`);
      }
    });

    test('without JavaScript the form still goes to the simulated page and sends nothing', async ({ browser }, info) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL });
      const page = await ctx.newPage();
      await page.goto(at(v, '/enquire'));
      await page.locator('form[data-simulated-enquiry] button[type="submit"]').click();
      await expect(page).toHaveURL(/\/enquiry-simulated$/);
      await expect(page.locator('h1')).toHaveText('Nothing has been sent');
      await ctx.close();
    });
  });
}

test('Mix keeps the identity lightly: the script is the logo’s alone, and Plain downloads no web fonts', async ({ page }) => {
  await page.goto('/mix');
  // Design review, 8 Dec: every heading is in the site's serif; the script is only in the logo (the header and the footer)
  await expect(page.locator('.s-script')).toHaveCount(0);
  const scripts = await page.locator('main *, header *, footer *').evaluateAll((els) => els.filter((e) => /Petit/.test(getComputedStyle(e).fontFamily) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => e.className));
  expect(scripts).toEqual(['s-brand-script', 's-brand-script']);
  const fonts = [];
  page.on('request', (r) => { if (r.url().includes('/fonts/')) fonts.push(r.url()); });
  for (const p of PAGES) await page.goto(at('plain', p));
  expect(fonts).toEqual([]);
});

test('the same facts in every version: one register, shown alike', async ({ page }) => {
  const seen = {};
  for (const v of ['plain', 'designed', 'mix']) {
    await page.goto(at(v, '/our-childcare'));
    seen[v] = (await page.locator('#nanny-or-creche [data-fact]').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim()).sort();
  }
  expect(seen.plain).toEqual(seen.designed);
  expect(seen.mix).toEqual(seen.designed);
});
