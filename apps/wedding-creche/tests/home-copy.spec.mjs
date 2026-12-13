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
const RAW = SRC.split('\n').filter((l) => l.trim());
const LINES = RAW.map(visible);
// Which of Rhys's sections each line is in: 0 is the opening, then one per "## " heading, in his order.
const SECTION = (() => { let n = 0; return RAW.map((l) => (l.startsWith('## ') ? ++n : n)); })();
// The three lines cut from the closing for a short statement (the Lead's design review, 8 Dec; listed in docs/HOME-COPY.md)
const CLOSING_CUT = /^(You might already have most|If you'd like to find out|We look forward to hearing)/;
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
    const shown = (l) => (REVIEW_MARKERS ? (l === NOTE ? `To confirm with Lesley ${l}` : withMarkers(l)) : asIs(l));
    let items = LINES.map((l, i) => ({ v: shown(l), s: SECTION[i], raw: RAW[i] })).filter((p) => p.v !== null && (REVIEW_MARKERS || p.v !== 'Booking your date')); // as is: that section held only the note, so it isn't shown
    if (v === 'mix') {
      // The one design, after the Lead's design review (8 Dec). Still word for word, in this order: the opening's heading and first
      // line, then the rest of the opening; the people (section 6); "a little bit different" (1); what we get up to (2) with "A little
      // something for your younger guests" (3) folded in, its heading dropped as a repeat; the packages (4); "Let's have a chat" (5),
      // a question in the FAQ now, so its heading isn't shown; the closing (7) with three lines cut for a short statement; and (8).
      // The bullet list is a grid of cards, and a card shows the words after the bullet.
      const sec = (n) => items.filter((p) => p.s === n);
      items = [...sec(0), ...sec(6), ...sec(1), ...sec(2), ...sec(3).slice(1), ...sec(4), ...sec(5).slice(1), ...sec(7).filter((p) => !CLOSING_CUT.test(p.v)), ...sec(8)]
        .map((p) => (p.raw.startsWith('• ') ? { ...p, v: p.v.replace(/^•\s*/, '') } : p));
    }
    expect(blocks).toEqual(items.map((p) => p.v));
    // Dual offer (Rhys, 13 Dec): the one design's headline is the proposed core message; Rhys's line stays, word for word, just above it.
    await expect(page.locator('h1')).toHaveText(v === 'mix' ? 'Every little guest deserves a place.' : 'Childcare for your little guests on your big day');
    if (v === 'mix') await expect(page.locator('.xp-eyebrow')).toHaveText('Childcare for your little guests on your big day');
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
    for (const sel of ['.s-hero .s-btn-big', '[data-invite-card]', '[data-order-of-service]', '[data-seating-board]', '[data-credentials]', '[data-audiences]', '.s-faqs', '[data-faq-chat]', '#enquire form']) await expect(page.locator(sel).first(), `${path} ${sel}`).toBeAttached();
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
  // Design review, 8 Dec: a row of audience cards, Rhys's two and then planners and venues in the site's existing words
  await expect(page.locator('section:has(#who-title) [data-audiences] h3')).toHaveText([...COUPLES.items.map((i) => i.title), 'Planners and organisers', 'Venues']);
  for (const i of COUPLES.items) await expect(page.locator('section:has(#who-title)')).toContainText(i.text);
  await expect(page.locator('[data-faq-chat] h3')).toHaveText(CHAT_QUESTION);
  await expect(page.locator('#chat-title, h2:has-text("Let\'s have a chat about your plans")')).toHaveCount(0);
  if (REVIEW_MARKERS) await expect(page.locator('[data-photo-placeholder] [data-photo-marker]')).toHaveText('Photo to follow');
  else { await expect(page.locator('[data-photo-marker]')).toHaveCount(0); await expect(page.locator('.polaroid[data-photo-placeholder]')).toHaveCount(0); } // Design Experiment Rev 1: no empty frame without an approved photo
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
