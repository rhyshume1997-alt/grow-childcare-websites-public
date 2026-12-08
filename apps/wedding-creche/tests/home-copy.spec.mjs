// Rhys's home page copy (2 Dec 2026), word for word, in the existing home page design on Plain, Designed and Mix: every line of
// src/copy/home.md is on the page exactly as written and in his order (each carries data-copy), the private slots (prices,
// email) show markers in this public build, the note to Lesley shows as a "to confirm" marker, and the enquiry form works.
import { test, expect } from '@playwright/test';
import { MARKERS as REVIEW_MARKERS, markersOnly } from './markers.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(fileURLToPath(new URL('../src/copy/home.md', import.meta.url)), 'utf8');
// What a reader sees for each line: the markdown marks are formatting, not words.
const visible = (l) => l.replace(/\*([^*]+)\*/g, (m, w, i, all) => (/^\*\*/.test(all) ? m : w)).replace(/^#{1,3} /, '').replace(/^\*\*Button:\*\* /, '').replace(/^\*\*Email:\*\* \[(.*)\]\(mailto:.*\)$/, 'Email: $1').replace(/^\*\*(.*)\*\*$/, '$1');
const LINES = SRC.split('\n').filter((l) => l.trim()).map(visible);
const MARKERS = { price: 'Price to follow', email: 'Email address to follow' };
const withMarkers = (l) => l.replace(/\{\{price:[a-z-]+\}\}/g, MARKERS.price).replace(/\{\{email\}\}/g, MARKERS.email);
const NOTE = LINES.find((l) => /^\[.*\]$/.test(l));
// As is (8 Dec): with the review markers off, the note to Lesley isn't shown, and an unset price or email is left out (with its " | ").
const asIs = (l) => (l === NOTE || /^\{\{price:[a-z-]+\}\}$/.test(l) || /^Email: \{\{email\}\}$/.test(l) ? null : l.replace(/\s*\|\s*\{\{price:[a-z-]+\}\}/g, ''));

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
    let expected = REVIEW_MARKERS ? LINES.map((l) => (l === NOTE ? `To confirm with Lesley ${l}` : withMarkers(l))) : LINES.map(asIs).filter((l) => l !== null && l !== 'Booking your date'); // as is: that section held only the note, so it isn't shown
    if (v === 'mix') {
      // The one design (8 Dec): "Let's have a chat about your plans" is a question in the FAQ now, so its heading isn't shown and
      // its paragraphs come after the team section, still word for word.
      const start = expected.indexOf("Let's have a chat about your plans"), end = expected.indexOf('Meet the people looking after your little guests');
      const chat = expected.slice(start + 1, end);
      expected = expected.filter((l, i) => i < start || i >= end);
      const afterTeam = expected.indexOf("We'd love to be part of your special day!");
      expected.splice(afterTeam, 0, ...chat);
    }
    expect(blocks).toEqual(expected);
    await expect(page.locator('h1')).toHaveText('Childcare for your little guests on your big day');
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test(`${v}: the note to Lesley and the private slots are visible markers, and they stay visible in the clean view`, async ({ page }) => {
    markersOnly();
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
  await page.goto('/plain');
  for (const sel of ['.s-hero .s-btn-big', '.s-glance', '[data-moments-form]', '.s-photo', '.s-faqs', '#family-title', '#enquire form']) await expect(page.locator(sel).first(), `plain ${sel}`).toBeAttached();
  // The one design (8 Dec): the invitation card, the order of service, the Polaroid placeholder, the seating board and the form
  for (const path of ['/', '/mix']) {
    await page.goto(path);
    for (const sel of ['.s-hero .s-btn-big', '[data-invite-card]', '[data-order-of-service]', '[data-photo-placeholder]', '[data-seating-board]', '.s-photo', '.s-faqs', '[data-faq-chat]', '#enquire form']) await expect(page.locator(sel).first(), `${path} ${sel}`).toBeAttached();
  }
});

// Rhys, 8 Dec: the one design's new pieces, with his words exactly (only spelling, capitals and punctuation fixed).
import { GLANCE_INVITE, ORDER_OF_SERVICE, COUPLES, CHAT_QUESTION } from '../src/content/one.ts';
test('the one design: the invitation card, "a little bit different", the order of service, the couples section and the chat question', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('[data-invite-card]');
  await expect(card).toContainText(GLANCE_INVITE.title);
  await expect(card).toContainText(GLANCE_INVITE.top);
  for (const i of GLANCE_INVITE.items) { await expect(card).toContainText(i.title); await expect(card).toContainText(i.text); }
  await expect(page.locator('#what-title')).toHaveText('Every wedding is a little bit different');
  await expect(page.locator('#what-title em')).toHaveText('little');
  const oos = page.locator('[data-order-of-service]');
  await expect(oos.locator('.oos-item-title')).toHaveText(ORDER_OF_SERVICE.items.map((i) => i.title));
  for (const i of ORDER_OF_SERVICE.items) await expect(oos).toContainText(i.text);
  expect(await oos.locator('.oos-icon svg').count(), 'a fine-line icon for each').toBe(4);
  await expect(oos, 'no times: our service, not a schedule').not.toContainText(/\d{1,2}(:\d{2})?\s?(am|pm)|\d{1,2}:\d{2}/i);
  await expect(page.locator('#who-title')).toHaveText(COUPLES.heading);
  await expect(page.locator('section:has(#who-title)')).toContainText(COUPLES.intro);
  await expect(page.locator('section:has(#who-title) dt')).toHaveText(COUPLES.items.map((i) => i.title));
  await expect(page.locator('[data-faq-chat] h3')).toHaveText(CHAT_QUESTION);
  await expect(page.locator('#chat-title, h2:has-text("Let\'s have a chat about your plans")')).toHaveCount(0);
  if (REVIEW_MARKERS) await expect(page.locator('[data-photo-placeholder] [data-photo-marker]')).toHaveText('Photo to follow');
  else { await expect(page.locator('[data-photo-marker]')).toHaveCount(0); await expect(page.locator('.polaroid[data-photo-placeholder]')).toHaveText(''); }
  expect(await page.locator('main img, main picture').count(), 'no photographs').toBe(0);
  for (const gone of ['Which parts of the day?', 'Part of the Grow family', 'Who we help', 'Whoever you are at the wedding']) await expect(page.locator('main h2', { hasText: gone })).toHaveCount(0);
});

test('the one design: the seating board is clickable, and its card never covers the board', async ({ page }) => {
  await page.goto('/');
  const board = page.locator('[data-seating-board]');
  await expect(board.locator('.sb-head-title')).toHaveText('Find your seat');
  expect(await board.locator('.sb-card').count()).toBe(8);
  expect(await board.locator('.sb-peg').count()).toBeGreaterThanOrEqual(11);
  await page.locator('#moment-speeches').click();
  await expect(page.locator('#moment-speeches')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#moment-panel-speeches')).toBeVisible();
  await expect(page.locator('#moment-panel-ceremony')).toBeHidden();
  const [c, f] = await Promise.all([page.locator('#moment-panel-speeches').boundingBox(), page.locator('.sb-frame').boundingBox()]);
  const overlap = Math.min(c.x + c.width, f.x + f.width) > Math.max(c.x, f.x) && Math.min(c.y + c.height, f.y + f.height) > Math.max(c.y, f.y);
  expect(overlap, 'the card sits beside or below the board, never over it').toBe(false);
  expect(await page.locator('#moment-panel-speeches').evaluate((e) => getComputedStyle(e).transform)).toBe('none');
});
