// The Lead's follow-ups to Rhys's 8 Dec brief: the booking calendar, no payment wording, and the registration number in the footer.
// Nothing here sends anything: every enquiry is simulated.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const builtHtml = () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
  return walk(DIST).filter((f) => f.endsWith('.html')).map((f) => [f.slice(DIST.length), fs.readFileSync(f, 'utf8')]);
};
const builtJs = () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
  return walk(DIST).filter((f) => f.endsWith('.js')).map((f) => [f.slice(DIST.length), fs.readFileSync(f, 'utf8')]);
};
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const PAYMENT = /xero|invoic|pay online|online payment|payment method|nothing to pay|card payment|bank transfer/i;

async function openBooking(page) {
  await page.goto('/');
  const section = page.locator('#book-your-date');
  await expect(section.locator('.cal')).toBeVisible();
  await expect(page.locator('#enquire form')).toHaveAttribute('data-hydrated', 'true');
  return section;
}

test.describe('Book your date (the one design)', () => {
  test('the section is headed in Rhys’s words and the opening button goes to it', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#book-your-date');
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('Book your date below and we will be in touch');
    const cta = page.locator('.s-hero [data-book-cta]');
    await expect(cta).toHaveAttribute('href', '#book-your-date');
    await cta.click();
    await expect(page).toHaveURL(/#book-your-date$/);
    await expect(section.locator('.cal')).toBeInViewport();
    // The closing "Tell us about your day" button goes there too
    await expect(page.locator('#cta-title').locator('xpath=..').getByRole('link')).toHaveAttribute('href', '#book-your-date');
  });

  test('picking a date fills the enquiry form’s date field and moves on to the rest of the form', async ({ page }) => {
    const section = await openBooking(page);
    // a date a few weeks ahead: move to next month, so it's never in the past
    await section.getByRole('button', { name: 'Next month' }).click();
    const day = section.locator('.cal-day:not([aria-disabled])').nth(10);
    const chosen = await day.getAttribute('data-day');
    await day.click();
    const form = page.locator('#enquire form');
    await expect(form.locator('input[name="date"]')).toHaveValue(chosen);
    await expect(form.locator('input[name="venue"]')).toBeFocused();
    await expect(form.locator('input[name="date"]')).toBeInViewport();
    await expect(section.locator('[data-book-date-chosen]')).toContainText('It’s now in the form below.');
    await expect(day).toHaveClass(/is-chosen/);
    await expect(form.locator('.date-status')).toHaveText('This is a request only and doesn’t reserve the date. We’ll be in touch to confirm.');
  });

  test('past dates can’t be chosen, and there’s no going back before this month', async ({ page }) => {
    const section = await openBooking(page);
    await expect(section.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    const past = section.locator('.cal-day.is-past');
    const n = await past.count();
    for (let i = 0; i < n; i++) {
      await expect(past.nth(i)).toHaveAttribute('aria-disabled', 'true');
      await expect(past.nth(i)).toHaveAttribute('aria-label', /in the past/);
    }
    if (n) {
      await past.first().click({ force: true }); // aria-disabled: a real click still lands, and must do nothing
      await expect(page.locator('#enquire input[name="date"]')).toHaveValue('');
      await expect(section.locator('[data-book-date-chosen]')).toBeEmpty();
    }
    // the booking look (the Lead, 9 Dec): today is greyed and can't be chosen either; tomorrow is open unless it's booked
    const t = today();
    await expect(section.locator(`[data-day="${iso(t)}"]`)).toHaveAttribute('aria-disabled', 'true');
    await expect(section.locator(`[data-day="${iso(t)}"]`)).toHaveAttribute('aria-label', /today, can’t be chosen/);
    const tomorrow = section.locator(`[data-day="${iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1))}"]:not(.is-unavailable)`);
    if (await tomorrow.count()) await expect(tomorrow).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('it works with the keyboard: arrows move, Enter chooses, and it never moves into the past', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'keyboard checked at desktop');
    const section = await openBooking(page);
    const t = today();
    const todayBtn = section.locator(`[data-day="${iso(t)}"]`);
    await expect(todayBtn).toHaveAttribute('tabindex', '0');
    await todayBtn.focus();
    await page.keyboard.press('ArrowLeft'); // yesterday is in the past: focus stays on today
    await expect(todayBtn).toBeFocused();
    await page.keyboard.press('ArrowDown'); // a week on
    await page.keyboard.press('ArrowRight'); // and a day
    const target = iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 8));
    await expect(section.locator(`[data-day="${target}"]`)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#enquire input[name="date"]')).toHaveValue(target);
    await expect(page.locator('#enquire input[name="venue"]')).toBeFocused();
  });

  test('it reads like a booking app: booked days greyed and struck through, unconfirmed days dotted but open, the chosen day filled, and a key', async ({ page }) => {
    const section = await openBooking(page);
    // a month in the (unchanged) sample data with a booked and an unconfirmed day
    for (let i = 0; i < 30 && !(await section.locator('[data-day="2027-06-05"]').count()); i++) await section.getByRole('button', { name: 'Next month' }).click();
    const booked = section.locator('[data-day="2027-06-05"]');
    await expect(booked).toHaveClass(/is-unavailable/);
    await expect(booked).toHaveAttribute('aria-disabled', 'true');
    await expect(booked).toHaveAttribute('aria-label', /, Booked$/);
    expect(await booked.evaluate((e) => getComputedStyle(e).textDecorationLine)).toContain('line-through'); // not colour alone
    await booked.click({ force: true });
    await expect(page.locator('#enquire input[name="date"]')).toHaveValue('');
    const maybe = section.locator('[data-day="2027-06-26"]');
    await expect(maybe).toHaveClass(/is-unconfirmed/);
    await expect(maybe).not.toHaveAttribute('aria-disabled', 'true');
    await expect(maybe).toHaveAttribute('aria-label', /, Unconfirmed$/);
    expect(await maybe.evaluate((e) => getComputedStyle(e, '::after').content)).not.toBe('none'); // the dot
    const open = section.locator('[data-day="2027-06-08"]');
    await expect(open).toHaveAttribute('aria-label', /, Available$/);
    expect(await open.evaluate((e) => getComputedStyle(e).borderTopStyle)).toBe('solid');
    await open.click();
    await expect(open).toHaveClass(/is-chosen/);
    expect(await open.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(53, 75, 67)'); // 60/30/10: the chosen day is deep sage
    await expect(section.locator('.cal-key li')).toHaveText(['14Available', '14Unconfirmed', '14Booked']);
    await expect(section.locator('.cal-note')).toHaveText('Demonstration dates only: not real availability or bookings.');
    // the form's own date field still has no availability calendar on the one design
    const form = page.locator('#enquire form');
    await expect(form.getByRole('button', { name: /availability/i })).toHaveCount(0);
    await expect(form.locator('.cal')).toHaveCount(0);
  });

  for (const width of [320, 360, 375, 390, 430]) {
    test(`at ${width}px nothing spills sideways, with the calendar open and a date chosen, and each day is as big a tap target as fits`, async ({ browser }, info) => {
      test.skip(info.project.name !== 'phone', 'checked on phones');
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, baseURL: info.project.use.baseURL });
      const page = await ctx.newPage();
      const section = await openBooking(page);
      await section.getByRole('button', { name: 'Next month' }).tap();
      const day = section.locator('.cal-day:not([aria-disabled])').nth(3);
      await day.tap();
      await expect(page.locator('#enquire input[name="date"]')).not.toHaveValue('');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scroll').toBeLessThanOrEqual(width);
      for (const sel of ['#book-your-date .cal', '#enquire input[name="date"]', '#enquire form']) {
        const r = await page.locator(sel).first().boundingBox();
        expect(r.x, sel).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width, sel).toBeLessThanOrEqual(width);
      }
      for (const [w, h] of await section.locator('.cal-day').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }))) {
        expect(w).toBeGreaterThanOrEqual(39.5); expect(h).toBeGreaterThanOrEqual(40);
      }
      await ctx.close();
    });
  }

  test('a calendar you can use on a phone: every day is a decent tap target and nothing spills sideways', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'checked on the phone');
    const section = await openBooking(page);
    const sizes = await section.locator('.cal-day').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
    for (const [w, h] of sizes) { expect(w).toBeGreaterThanOrEqual(40); expect(h).toBeGreaterThanOrEqual(40); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await section.getByRole('button', { name: 'Next month' }).tap();
    const day = section.locator('.cal-day:not([aria-disabled])').first();
    const chosen = await day.getAttribute('data-day');
    await day.tap();
    await expect(page.locator('#enquire input[name="date"]')).toHaveValue(chosen);
  });

  test('sending says we’ll be in touch to confirm, and it’s a request, not a booking', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'checked once, at desktop');
    const section = await openBooking(page);
    await section.getByRole('button', { name: 'Next month' }).click();
    await section.locator('.cal-day:not([aria-disabled])').nth(5).click();
    const form = page.locator('#enquire form');
    await form.getByLabel('Your name').fill('Sam Example');
    await form.getByLabel('Email address').fill('sam@example.com');
    await form.getByRole('button', { name: /send your enquiry/i }).click();
    const result = page.locator('[data-enquiry-result]');
    await expect(result.locator('[data-confirm-note]')).toHaveText('We’ll be in touch to confirm your date.');
    await expect(result).toContainText('This card isn’t a booking and doesn’t reserve the date.');
    await expect(result).toContainText('Nothing has been sent');
  });
});

test.describe('No payment wording (the Lead, 8 Dec)', () => {
  test('no page or script mentions Xero, invoices or how to pay', () => {
    for (const [file, html] of builtHtml()) expect(visibleText(html), file).not.toMatch(PAYMENT);
    for (const [file, js] of builtJs()) expect(js, file).not.toMatch(/xero|invoic|pay online|online payment|nothing to pay/i);
  });

  test('the questions no longer ask about paying online', async ({ page }) => {
    await page.goto('/mix/our-childcare');
    await expect(page.locator('main')).not.toContainText(/pay online|invoice|xero/i);
  });
});

test.describe('The registration number in the footer (the Lead, 8 Dec)', () => {
  test('every page’s footer says it once, as plain text with no link', () => {
    // admin.html is Lesley’s private bookings page (docs/BOOKINGS.md): not public, noindex, no site footer.
    for (const [file, html] of builtHtml().filter(([f]) => f !== 'admin.html')) {
      const footer = html.match(/<footer class="(?:s-footer|site-footer)"[\s\S]*?<\/footer>/)?.[0] ?? '';
      expect(footer, `${file} has a footer`).not.toBe('');
      expect(footer.match(/Registration number CS2026000473/g)?.length ?? 0, file).toBe(1);
      expect(footer, file).not.toMatch(/<a[^>]*>[^<]*CS2026000473/);
    }
  });
});
