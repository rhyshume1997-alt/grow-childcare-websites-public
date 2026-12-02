// The three review versions on one site: the choose-a-version page, the preview-only switcher, and the Plain and Mix
// versions (the Designed version keeps its own tests in interactions.spec.mjs, now under /designed).
import { test, expect } from '@playwright/test';
import { showVersionSwitcher, versionMeta, at, VERSIONS } from '../src/lib/versions.ts';

const SIMPLE = ['plain', 'mix'];
const PAGES = ['/', '/our-childcare', '/enquire', '/privacy'];

test.describe('choosing a version', () => {
  test('the site address opens a simple choice of the three versions, each linking to its home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Wedding Crèche Scotland: choose a version');
    for (const v of ['Plain', 'Designed', 'Mix']) await expect(page.getByRole('link', { name: `Open the ${v} version` })).toHaveAttribute('href', `/${v.toLowerCase()}`);
    // With JavaScript the sample form is tucked away behind one button, so the page stays a simple choice.
    await expect(page.locator('[data-chooser-form]')).toBeHidden();
    await page.getByRole('button', { name: 'Show the enquiry form' }).click();
    await expect(page.locator('form[data-simulated-enquiry]')).toBeVisible();
  });

  test('without JavaScript the choice and the form are both there', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Open the Mix version' })).toBeVisible();
    await expect(page.locator('form[data-simulated-enquiry]')).toBeVisible();
    await ctx.close();
  });
});

test.describe('the version switcher', () => {
  test('every page shows Plain | Designed | Mix, marks the current one, and each link opens the same page in that version', async ({ page }) => {
    for (const v of ['plain', 'designed', 'mix']) {
      for (const p of PAGES) {
        await page.goto(at(v, p));
        const bar = page.locator('[data-version-switcher]');
        await expect(bar).toBeVisible();
        await expect(bar.locator('a[aria-current="page"]')).toHaveText(VERSIONS.find((x) => x.key === v).label);
        for (const other of ['plain', 'designed', 'mix']) await expect(bar.locator(`[data-version-link="${other}"]`)).toHaveAttribute('href', at(other, p));
      }
    }
  });

  test('switching keeps you on the same page', async ({ page }) => {
    await page.goto('/mix/our-childcare');
    await page.locator('[data-version-link="plain"]').click();
    await expect(page).toHaveURL(/\/plain\/our-childcare$/);
    await page.locator('[data-version-link="designed"]').click();
    await expect(page).toHaveURL(/\/designed\/our-childcare$/);
    await expect(page.locator('h1')).toHaveText('Childcare that fits around the celebration');
  });

  test('the skip link is still the first thing you reach with the keyboard', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    for (const v of ['plain', 'designed', 'mix']) {
      await page.goto(at(v, '/'));
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus')).toHaveAttribute('href', '#main');
    }
  });

  test('preview only: a production build never shows the switcher, and page titles and descriptions stay within limits', () => {
    expect(showVersionSwitcher({ SITE_ENV: 'production' })).toBe(false);
    expect(showVersionSwitcher({})).toBe(true);
    const longest = versionMeta('plain', 'Wedding Crèche, Babysitting and Costs | Wedding Crèche Scotland', 'A wedding crèche or a babysitter, tailored to each celebration: how each works, the options you can add, and what changes the price.');
    expect(longest.title.length).toBeLessThanOrEqual(70);
    expect(longest.description.length).toBeLessThanOrEqual(160);
    expect(versionMeta('designed', 'A', 'B')).toEqual({ title: 'A', description: 'B' });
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
      await expect(page.locator('.s-hero .s-btn-big')).toHaveAttribute('href', `/${v}/enquire`);
      if (page.viewportSize().width >= 1024) {
        const glance = await page.locator('.s-glance').boundingBox();
        expect(glance.y, 'At a glance starts on the first screen').toBeLessThan(vh);
      }
      for (const t of ['Tailored to your day', 'A registered crèche', 'Babysitting, separately', 'An enquiry is free']) await expect(page.locator('.s-glance')).toContainText(t);
    });

    test('big, readable text and no animation', async ({ page }) => {
      await page.goto(`/${v}`);
      const size = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
      expect(size).toBeGreaterThanOrEqual(20);
      await page.locator('.s-hero .s-btn-big').hover();
      await page.mouse.wheel(0, 1500);
      await page.waitForTimeout(200); // the buttons' press and hover feedback settles within 120ms
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      // The only transitions are the buttons' press feedback (Rhys, 30 Nov): 80 to 120ms, and nothing else moves.
      const transitions = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('[data-version-switcher]') && !e.matches('.btn, .s-btn, .cal-nav') && parseFloat(getComputedStyle(e).transitionDuration) > 0).length);
      expect(transitions).toBe(0);
    });

    test('every unconfirmed fact keeps its flag, no prices are shown, and there are no photographs', async ({ page }) => {
      for (const p of PAGES) {
        await page.goto(at(v, p));
        const facts = await page.locator('[data-fact]').evaluateAll((els) => els.map((e) => ({ flag: !!e.querySelector('.fact-flag'), text: e.textContent })));
        for (const f of facts) expect(f.flag, `${p} ${f.text}`).toBe(true);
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
      expect(targets.length).toBe(7);
      for (const t of targets) expect(await page.locator(t).count(), t).toBe(1);
      for (const o of ['Additional childcare practitioners', 'Teepee hire', 'Party bags', 'Additional toys, games and equipment']) await expect(page.locator('#little-guest-experience')).toContainText(o);
    });

    test('parts of the day carry into the enquiry form', async ({ page }) => {
      await page.goto(`/${v}`);
      const card = page.locator('[data-moments-form]');
      await card.getByLabel(/The speeches/).check();
      await card.getByLabel(/Wedding breakfast/).check();
      await card.getByRole('button', { name: 'Add to my enquiry' }).click();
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
        await form.getByRole('button', { name: 'Check availability on the calendar' }).click();
        await expect(form.locator('.cal')).toBeVisible();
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

test('Mix keeps the identity lightly: the script only on short headings, and Plain downloads no web fonts', async ({ page }) => {
  await page.goto('/mix');
  const scripts = await page.locator('.s-script, .s-glance-title, .s-brand-script, .s-placecard-name').allTextContents();
  expect(scripts.length).toBeGreaterThan(2);
  for (const t of scripts) expect(t.replace(/\(.*?\)/g, '').trim().length, t).toBeLessThanOrEqual(32);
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
