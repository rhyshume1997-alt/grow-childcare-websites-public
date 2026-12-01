// Lesley's email of 30 Nov 2026, point by point, on all three versions (Plain, Designed and Mix).
// Each test names the point it covers. Nothing here sends anything: every enquiry is simulated.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { priceList, priceLabel, PRICE_PLACEHOLDER, OPTIONS, COLLECTIONS } from '../src/data/menu.ts';
import { deliveryStatus, composeEnquiryEmail, inboxFor } from '../src/lib/delivery.ts';
import { DIRECTOR_ROUTE, OFFICE_ROUTE } from '../src/data/recipients.ts';

const VERSIONS = ['plain', 'designed', 'mix'];
const at = (v, p) => (p === '/' ? `/${v}` : `/${v}${p}`);
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const AVAILABILITY = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../src/data/availability.json', import.meta.url)), 'utf8'));
const builtHtml = () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
  return walk(DIST).filter((f) => f.endsWith('.html')).map((f) => [f.slice(DIST.length), fs.readFileSync(f, 'utf8')]);
};
const desktopOnly = (info) => test.skip(info.project.name !== 'desktop', 'checked once, at desktop');

test.describe('1. Availability calendar, driven by a data file she maintains', () => {
  test('the data file is well formed: real dates, known states, a horizon, and nothing but a date and a state', () => {
    expect(typeof AVAILABILITY.sample).toBe('boolean');
    expect(AVAILABILITY.horizon).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(['available', 'unconfirmed', 'unavailable']).toContain(AVAILABILITY.default);
    for (const [day, state] of Object.entries(AVAILABILITY.dates)) {
      expect(day, 'dates are YYYY-MM-DD').toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(new Date(`${day}T00:00:00`).getTime()), day).toBe(false);
      expect(['available', 'unconfirmed', 'unavailable'], day).toContain(state);
    }
  });

  for (const v of VERSIONS) {
    test(`${v}: pick a preferred date on the calendar, see its state, and send an enquiry that books nothing`, async ({ page }, info) => {
      desktopOnly(info);
      const busy = Object.entries(AVAILABILITY.dates).find(([, s]) => s === 'unavailable')[0];
      await page.goto(at(v, '/enquire'));
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await form.getByLabel("We’re getting married", { exact: true }).check();
      await form.locator('input[name="date"]').fill(busy);
      await expect(form.locator('.date-status')).not.toBeEmpty();
      await form.getByRole('button', { name: 'Check availability on the calendar' }).click();
      const day = form.locator(`[data-day="${busy}"]`);
      await expect(day, 'a date marked unavailable in the file shows as unavailable').toHaveAttribute('aria-disabled', 'true');
      await expect(day).toHaveAttribute('aria-label', /unavailable/i);
      const free = form.locator('.cal-day.is-available:not([aria-disabled])').first();
      const chosen = await free.getAttribute('data-day');
      await free.click();
      await expect(form.locator('input[name="date"]')).toHaveValue(chosen);
      await expect(form.locator('.cal-note')).toContainText("Choosing a date doesn’t reserve it.");
      await form.getByLabel('Your name').fill('Sam Example');
      await form.getByLabel('Email address').fill('sam@example.com');
      await form.getByRole('button', { name: /send your enquiry/i }).click();
      const result = page.locator('[data-enquiry-result]');
      await expect(result).toContainText('Nothing has been sent');
      await expect(result).toContainText("This card isn’t a booking and doesn’t reserve the date.");
    });
  }

  test('the guide for keeping it up to date exists', () => {
    const guide = fs.readFileSync(fileURLToPath(new URL('../docs/availability.md', import.meta.url)), 'utf8');
    expect(guide).toMatch(/How to update/i);
  });
});

test.describe('Forms validate on every version', () => {
  for (const v of VERSIONS) {
    test(`${v}: sending an empty form lists what’s needed and links each error to its field`, async ({ page }, info) => {
      desktopOnly(info);
      await page.goto(at(v, '/enquire'));
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await form.getByRole('button', { name: /send your enquiry/i }).click();
      await expect(form.locator('.error-summary')).toBeVisible();
      await expect(form.locator('[data-error-for="email"]')).toBeVisible();
      await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
    });
  }
});

test.describe('1. No online payment anywhere; bookings are invoiced through Xero', () => {
  test('no page takes payment or loads a payment service, and the menu says so', async ({ page }, info) => {
    desktopOnly(info);
    for (const [file, html] of builtHtml()) {
      expect(html, file).not.toMatch(/stripe|paypal|checkout|square\.com|cc-number|autocomplete="cc-/i);
    }
    for (const v of VERSIONS) {
      await page.goto(at(v, '/our-childcare'));
      await expect(page.locator('#little-guest-experience')).toContainText('There is no online payment.');
      await expect(page.locator('#questions')).toContainText("No. Once your plan is agreed, we’ll send you an invoice through Xero.");
    }
  });
});

test.describe('3 and 4. Registration, the crèche, and babysitting as a separate unregistered service', () => {
  for (const v of VERSIONS) {
    test(`${v}: CS2026000473, up to 32 children, 3 months to 12 years in a crèche setting, all marked to be verified`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const compare = page.locator('#nanny-or-creche');
      for (const value of ['CS2026000473', 'up to 32 children', '3 months to 12 years']) {
        const f = compare.locator('[data-fact]', { hasText: value }).first();
        await expect(f).toHaveAttribute('data-fact-status', 'unverified');
        await expect(f.locator('.fact-flag')).toHaveText(/Unverified/);
      }
      await expect(compare).toContainText('To be verified against the Care Inspectorate register before publishing.');
      await expect(compare).toContainText('in a crèche setting');
      await expect(compare).toContainText('A registered crèche');
      await expect(compare).toContainText('not a registered service');
      await expect(compare).toContainText('the same team as the crèche');
      await expect(compare).toContainText("isn’t covered by the crèche’s Care Inspectorate registration");
    });
  }
});

test.describe('5. The biggest message: tailored to each wedding or event', () => {
  for (const v of VERSIONS) {
    test(`${v}: the home page heading says it, on the first screen`, async ({ page }) => {
      await page.goto(at(v, '/'));
      const h1 = page.locator('h1');
      await expect(h1).toHaveText(/tailored to your wedding or event/i);
      await expect(page.locator('body')).toContainText('around your day and each family');
      const box = await h1.boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    });
  }
});

test.describe('4 and 7. Staffing follows the national standards with no ratio detail; insurance wording is neutral', () => {
  test('no built page shows a ratio, and the only insurance wording is the neutral, flagged sentence', () => {
    for (const [file, html] of builtHtml()) {
      const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
      expect(text, file).not.toMatch(/\bratio|\b1\s*:\s*\d\b|\b\d\s+staff\s+(to|per)\s+\d/i);
      const insurance = text.replace(/\s+/g, ' ').replace(/ \./g, '.').match(/[^.]*insur[^.]*\./gi) ?? [];
      for (const sentence of insurance) expect(sentence, `${file}: insurance is only ever the neutral, per-booking sentence`).toContain('Specialist insurance is arranged for each booking (Unverified).');
    }
  });

  for (const v of VERSIONS) {
    test(`${v}: staffing follows the National Health and Social Care Standards, and insurance is arranged per booking (both flagged)`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const standards = page.locator('#nanny-or-creche [data-fact]', { hasText: 'National Health and Social Care Standards' });
      await expect(standards).toHaveAttribute('data-fact-status', 'unverified');
      await expect(page.locator('#questions')).toContainText('Are you insured?');
      await expect(page.locator('#questions [data-fact]', { hasText: 'Specialist insurance is arranged for each booking' })).toHaveAttribute('data-fact-status', 'unverified');
    });
  }
});

test.describe('7. A service menu: three levels, optional extras, placeholder prices only', () => {
  test('the extras she named are there, and the price fields are editable placeholders', () => {
    const names = OPTIONS.map((o) => o.name.toLowerCase()).join(' | ');
    for (const extra of ['additional childcare practitioners', 'extended childcare hours', 'teepee', 'party bags']) expect(names).toContain(extra);
    expect(COLLECTIONS.map((c) => c.tier)).toEqual(['Bronze', 'Silver', 'Gold']);
    for (const item of [...OPTIONS, ...COLLECTIONS]) expect(priceLabel(item, {})).toBe(PRICE_PLACEHOLDER);
  });

  test('real prices can only come in privately at build time, and only when published is switched on', () => {
    expect(priceList({})).toEqual({});
    expect(priceList({ WCS_PRICE_LIST: '{"teepee":"from 10"}' }), 'not published: ignored').toEqual({});
    expect(priceList({ WCS_PRICES_PUBLISHED: 'true', WCS_PRICE_LIST: '{"teepee":"from 10","party-bags":"  "}' })).toEqual({ teepee: 'from 10' });
    expect(() => priceList({ WCS_PRICES_PUBLISHED: 'true', WCS_PRICE_LIST: 'not json' })).toThrow(/not valid JSON/);
    expect(priceLabel({ id: 'teepee' }, { teepee: 'from 10' })).toBe('from 10');
  });

  for (const v of VERSIONS) {
    test(`${v}: the menu and the three collections show placeholders, never a price`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      await expect(page.locator('#collections h3')).toHaveCount(3);
      for (const t of ['Bronze', 'Silver', 'Gold']) await expect(page.locator('#collections')).toContainText(t);
      await expect(page.locator('#collections')).toContainText(PRICE_PLACEHOLDER);
      await expect(page.locator('#little-guest-experience')).toContainText(PRICE_PLACEHOLDER);
      for (const extra of ['Additional childcare practitioners', 'Extended childcare hours', 'Teepee hire', 'Party bags']) await expect(page.locator('#little-guest-experience')).toContainText(extra);
      await expect(page.locator('body')).not.toContainText('£');
    });
  }

  test('Designed and Mix set the menu and collections as stationery', async ({ page }) => {
    await page.goto('/designed/our-childcare');
    await expect(page.locator('.menu-card')).toBeVisible();
    await page.goto('/mix/our-childcare');
    await expect(page.locator('.s-menu-card')).toBeVisible();
    await expect(page.locator('#collections .s-stationery')).toBeVisible();
  });
});

test.describe('9. Routing: wedding bookings to Lesley, general enquiries to the Grow Childcare office', () => {
  test('ready to switch on: nothing is live without a mode, every setting, every inbox and an explicit yes', () => {
    expect(deliveryStatus({})).toMatchObject({ mode: 'simulated', live: false });
    const smtp = deliveryStatus({ WCS_ENQUIRY_DELIVERY: 'smtp' });
    expect(smtp.live).toBe(false);
    expect(smtp.missing).toEqual(expect.arrayContaining(['SMTP_HOST', 'SMTP_PASSWORD', 'WCS_BOOKINGS_INBOX', 'WCS_ENQUIRY_LIVE=yes']));
    expect(smtp.missing, 'the general inbox is already known').not.toContain('WCS_GENERAL_INBOX');
    const graph = deliveryStatus({ WCS_ENQUIRY_DELIVERY: 'microsoft-graph', MS_TENANT_ID: 't', MS_CLIENT_ID: 'c', MS_CLIENT_SECRET: 's', MS_SENDER_MAILBOX: 'web@example.com', WCS_BOOKINGS_INBOX: 'bookings@example.com' });
    expect(graph.missing).toEqual(['WCS_ENQUIRY_LIVE=yes']);
    expect(deliveryStatus({ ...Object.fromEntries(['MS_TENANT_ID', 'MS_CLIENT_ID', 'MS_CLIENT_SECRET'].map((k) => [k, 'x'])), WCS_ENQUIRY_DELIVERY: 'microsoft-graph', MS_SENDER_MAILBOX: 'web@example.com', WCS_BOOKINGS_INBOX: 'bookings@example.com', WCS_ENQUIRY_LIVE: 'yes' }).live).toBe(true);
    expect(deliveryStatus({ WCS_ENQUIRY_DELIVERY: 'carrier-pigeon' }).mode, 'unknown modes fall back to simulated').toBe('simulated');
  });

  test('the email each route would get: the right inbox, only the form answers, never the anti-spam field', () => {
    expect(inboxFor(OFFICE_ROUTE, {})).toBe('hello@growchildcare.co.uk');
    expect(inboxFor(DIRECTOR_ROUTE, {}), "Lesley’s address is never in the repository").toBeNull();
    const mail = composeEnquiryEmail(DIRECTOR_ROUTE, { name: 'Sam Example', email: 'sam@example.com', date: '2027-06-12', moments: ['ceremony', 'speeches'], company_website: 'spam', medical: 'x' }, { WCS_BOOKINGS_INBOX: 'bookings@example.com' });
    expect(mail.to).toBe('bookings@example.com');
    expect(mail.replyTo).toBe('sam@example.com');
    expect(mail.subject).toBe('Wedding childcare enquiry for 2027-06-12 (website)');
    expect(mail.text).toContain('Parts of the day: ceremony, speeches');
    expect(mail.text).not.toMatch(/spam|medical/);
    expect(mail.text).toContain('This is an enquiry, not a booking.');
    expect(composeEnquiryEmail(OFFICE_ROUTE, { name: 'A', email: 'a@example.com' }, {}).subject).toBe('General enquiry (website)');
  });

  for (const v of VERSIONS) {
    test(`${v}: a couple’s enquiry would go to Lesley, a general one to the office (simulated, nothing sent)`, async ({ page }, info) => {
      desktopOnly(info);
      for (const [who, expected] of [["We’re getting married", 'Lesley (wedding and event bookings)'], ['Other', 'the Grow Childcare office (general enquiries)']]) {
        await page.goto(at(v, '/enquire'));
        const form = page.locator('form[data-simulated-enquiry]');
        await expect(form).toHaveAttribute('data-hydrated', 'true');
        await form.getByLabel(who, { exact: true }).check();
        await form.getByLabel('Your name').fill('Sam Example');
        await form.getByLabel('Email address').fill('sam@example.com');
        await form.getByRole('button', { name: /send your enquiry/i }).click();
        await expect(page.locator('[data-enquiry-result] .ack')).toContainText(`would go to ${expected}`);
        await expect(page.locator('[data-enquiry-result] .ack')).toContainText('Nothing has been sent');
      }
    });
  }

  test('no inbox is written into any page', () => {
    for (const [file, html] of builtHtml()) {
      const islands = [...html.matchAll(/props="([^"]*)"/g)].map((m) => m[1]).join(' ');
      expect(islands, file).not.toMatch(/inbox&quot;:\[0,&quot;[^&]+@/);
    }
  });
});

test.describe('9. No Google reviews or business profile anywhere', () => {
  test('no review widgets, star ratings, maps, business-profile links or Google scripts on any page', () => {
    for (const [file, html] of builtHtml()) {
      expect(html, file).not.toMatch(/google\.com\/maps|maps\.googleapis|maps\.app\.goo\.gl|g\.page|business\.google|googletagmanager|elfsight|trustindex|reviews?\.io|AggregateRating|"@type":"Review"|★/i);
      expect(html.replace(/<[^>]+>/g, ' '), file).not.toMatch(/google review/i);
    }
  });
});
