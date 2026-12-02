// Rhys's home page copy (2 Dec 2026), word for word, in the existing home page design on Plain, Designed and Mix: every line of
// src/copy/home.md is on the page exactly as written and in his order (each carries data-copy), the private slots (prices,
// email) show markers in this public build, the note to Lesley shows as a "to confirm" marker, and the enquiry form works.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(fileURLToPath(new URL('../src/copy/home.md', import.meta.url)), 'utf8');
// What a reader sees for each line: the markdown marks are formatting, not words.
const visible = (l) => l.replace(/^#{1,3} /, '').replace(/^\*\*Button:\*\* /, '').replace(/^\*\*Email:\*\* \[(.*)\]\(mailto:.*\)$/, 'Email: $1').replace(/^\*\*(.*)\*\*$/, '$1');
const LINES = SRC.split('\n').filter((l) => l.trim()).map(visible);
const MARKERS = { price: 'Price to follow', email: 'Email address to follow' };
const withMarkers = (l) => l.replace(/\{\{price:[a-z-]+\}\}/g, MARKERS.price).replace(/\{\{email\}\}/g, MARKERS.email);
const NOTE = LINES.find((l) => /^\[.*\]$/.test(l));

test('the copy file holds no price figure and no email address (they are private settings)', () => {
  expect(SRC).not.toMatch(/£\s?\d|\d+\s?(pounds|per hour)/i);
  expect(SRC).not.toMatch(/[^\s@{}]+@[^\s@{}]+\.[a-z]{2,}/i);
  expect(SRC).not.toMatch(/&#x20;|mailto\\:/, 'export artifacts removed');
  expect(LINES.length).toBe(60);
});

for (const v of ['plain', 'designed', 'mix']) {
  test(`${v}: every line of Rhys’s copy is on the home page exactly as written, in his order`, async ({ page }) => {
    await page.goto(`/${v}`);
    const blocks = await page.locator('[data-copy]').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const expected = LINES.map((l) => (l === NOTE ? `To confirm with Lesley ${l}` : withMarkers(l)));
    expect(blocks).toEqual(expected);
    await expect(page.locator('h1')).toHaveText('Childcare for your little guests on your big day');
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test(`${v}: the note to Lesley and the private slots are visible markers, and they stay visible in the clean view`, async ({ page }) => {
    await page.goto(`/${v}?view=clean`);
    await expect(page.locator('[data-to-confirm]')).toHaveCount(1);
    await expect(page.locator('[data-to-confirm] .to-confirm')).toBeVisible();
    expect(await page.locator('[data-private-slot]').count()).toBe(6);
    await expect(page.locator('body')).not.toContainText('£');
    expect(await page.locator('main img, main picture, main video').count(), 'no photographs').toBe(0);
  });

  test(`${v}: "Tell us about your day" leads to the enquiry form on the same page, which still sends (simulated)`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto(`/${v}`);
    const button = page.getByRole('link', { name: 'Tell us about your day' });
    await expect(button).toHaveCount(1);
    await button.click();
    if (v === 'designed') await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
    const form = page.locator(v === 'designed' ? '[data-invitation] form[data-simulated-enquiry]' : '#enquire form[data-simulated-enquiry]');
    await expect(form).toBeVisible();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel('Your name').fill('Sam Example');
    await form.getByLabel('Email address').fill('sam@example.com');
    await form.getByRole('button', { name: /send your enquiry/i }).click();
    await expect(page.locator('[data-enquiry-result]')).toContainText('Nothing has been sent');
  });
}

// Rhys, 2 Dec: same design, only the words change. The sections his copy has no text for are still there, unchanged.
test('the existing home sections and buttons are all still there', async ({ page }) => {
  await page.goto('/designed');
  for (const sel of ['[data-invitation]', '[data-table-plan]', '.keepsakes', '.who-section', '.guestbook', '[data-order-of-day]', '.family', '.faqs', '.placecard-link']) await expect(page.locator(sel).first(), sel).toBeAttached();
  for (const v of ['plain', 'mix']) {
    await page.goto(`/${v}`);
    for (const sel of ['.s-hero .s-btn-big', '.s-glance', '[data-moments-form]', '.s-photo', '.s-faqs', '#family-title', '#enquire form']) await expect(page.locator(sel).first(), `${v} ${sel}`).toBeAttached();
  }
});

// Rhys, 3 Dec: the service sections are click-down accordions. Each shows only its title row to start; a click, Enter or Space
// drops its words down, and several can be open at once. The words don't change, and without JavaScript nothing is hidden.
const SECTIONS = ['So, what do we get up to?', 'A little something for your younger guests', 'Our childcare packages and prices', "Let's have a chat about your plans"];
for (const v of ['plain', 'designed', 'mix']) {
  test(`${v}: the four service sections are click-down accordions`, async ({ page }) => {
    await page.goto(`/${v}`);
    const toggles = page.locator('.acc-toggle');
    await expect(toggles).toHaveText(SECTIONS);
    for (const t of await toggles.all()) {
      await expect(t).toHaveAttribute('aria-expanded', 'false');
      for (const id of (await t.getAttribute('aria-controls')).split(' ')) await expect(page.locator(`#${id}`)).toBeHidden();
      expect((await t.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
    }
    await toggles.nth(1).click();
    await toggles.nth(2).focus();
    await page.keyboard.press('Enter');
    await expect(toggles.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(toggles.nth(2)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Weddings are full of special moments')).toBeVisible();
    await expect(page.getByText('We know there\'s a lot to think about')).toBeVisible();
    await toggles.nth(1).press(' ');
    await expect(toggles.nth(1)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Weddings are full of special moments')).toBeHidden();
  });

  test(`${v}: without JavaScript every service section is open and readable`, async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto(`/${v}`);
    for (const t of ['Weddings are full of special moments', "We know there's a lot to think about"]) await expect(page.getByText(t)).toBeVisible();
    await ctx.close();
  });
}
