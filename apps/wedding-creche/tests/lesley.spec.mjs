// Lesley's email of 30 Nov 2026, point by point, on all three versions (Plain, Designed and Mix).
// Each test names the point it covers. Nothing here sends anything: every enquiry is simulated.
import { test, expect } from '@playwright/test';
import { MARKERS as REVIEW_MARKERS, markersOnly } from './markers.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { priceList, priceLabel, PRICE_PLACEHOLDER, STARTER as MENU_STARTER, OPTIONS as MENU_OPTIONS } from '../src/data/menu.ts';
import { readSettings, buildEmails, routeFor as liveRouteFor, ROUTE_LABELS as LIVE_LABELS, ENQUIRERS, MOMENTS as LIVE_MOMENTS, AGE_BANDS as LIVE_BANDS, COUNTS as LIVE_COUNTS, SERVICES as LIVE_SERVICES } from '../api/enquiry.mjs';
import { WHO, MOMENTS as FORM_MOMENTS, AGE_BANDS as FORM_BANDS, COUNTS as FORM_COUNTS, GUEST_COUNTS } from '../src/lib/enquiryOptions.ts';
import { routeFor, ROUTE_LABELS } from '../src/data/recipients.ts';
const COUNTS_KEYS = (list) => list.map(([k]) => k).filter(Boolean);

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

  // The one design (Mix) shows no availability (8 Dec): its date is a request only, tested in booking.spec.mjs.
  for (const v of VERSIONS.filter((x) => x !== 'mix')) {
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
      // client:idle can wait a while when the whole suite runs at once (AUDIT-2026-12): allow longer for the first page of a run
      await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 15000 });
      await form.getByRole('button', { name: /send your enquiry/i }).click();
      await expect(form.locator('.error-summary')).toBeVisible();
      await expect(form.locator('[data-error-for="email"]')).toBeVisible();
      await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
    });
  }
});

test.describe('1. No online payment anywhere, and (the Lead, 8 Dec) no Xero or invoicing wording', () => {
  test('no page takes payment or loads a payment service, and the menu and questions say nothing about paying', async ({ page }, info) => {
    desktopOnly(info);
    for (const [file, html] of builtHtml()) {
      expect(html, file).not.toMatch(/stripe|paypal|checkout|square\.com|cc-number|autocomplete="cc-/i);
    }
    for (const v of VERSIONS) {
      await page.goto(at(v, '/our-childcare'));
      await expect(page.locator('#little-guest-experience')).toContainText('Your plan sets out the price.');
      await expect(page.locator('#little-guest-experience')).not.toContainText(/xero|invoice|online payment/i);
      await expect(page.locator('#questions')).not.toContainText(/xero|invoice|pay online/i);
    }
  });
});

test.describe('3 and 4. Registration, the crèche, and babysitting as a separate unregistered service', () => {
  for (const v of VERSIONS) {
    test(`${v}: CS2026000473, up to 32 children, 3 months to 12 years in a crèche setting, all marked unverified in the register`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const compare = page.locator('#nanny-or-creche');
      for (const value of ['CS2026000473', 'up to 32 children', '3 months to 12 years']) {
        const f = compare.locator('[data-fact]', { hasText: value }).first();
        await expect(f).toHaveAttribute('data-fact-status', 'unverified');
        if (REVIEW_MARKERS) await expect(f.locator('.fact-flag')).toHaveText(/Unverified/);
        else await expect(f.locator('.fact-flag')).toHaveCount(0);
      }
      await expect(compare).not.toContainText(/to be verified/i); // no draft wording (design review, 8 Dec): the register check is the flag's job
      await expect(compare).toContainText('in a crèche setting');
      await expect(compare).toContainText('We are a professionally registered service'); // Rhys's words, 8 Dec
      await expect(compare).toContainText('not a registered service');
      await expect(compare).toContainText('the same team as the crèche');
      await expect(compare).toContainText("isn’t covered by the crèche’s Care Inspectorate registration");
    });
  }
});

test.describe('5. The biggest message: tailored to each wedding or event', () => {
  for (const v of VERSIONS) {
    test(`${v}: the home page heading is Rhys’s, on the first screen`, async ({ page }) => {
      await page.goto(at(v, '/'));
      const h1 = page.locator('h1');
      // 2 Dec: Rhys's own heading and words replace the earlier proposed ones.
      await expect(h1).toHaveText(v === 'mix' ? 'Every little guest deserves a place.' : 'Childcare for your little guests on your big day'); // dual offer (13 Dec): the one design leads with the proposed core message, Rhys's line just above it
      if (v === 'mix') await expect(page.locator('.xp-eyebrow')).toHaveText('Childcare for your little guests on your big day');
      await expect(page.locator('body')).toContainText('No two weddings are quite the same');
      const box = await h1.boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    });
  }
});

test.describe('4. Staffing follows the national standards with no ratio detail; no insurance claim until cover is in place', () => {
  test('no built page shows a ratio, and nothing mentions insurance (Lesley: claim nothing until it is in place)', () => {
    for (const [file, html] of builtHtml()) {
      const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
      expect(text, file).not.toMatch(/\bratio|\b1\s*:\s*\d\b|\b\d\s+staff\s+(to|per)\s+\d/i);
      expect(text, file).not.toMatch(/insur/i);
      expect(html, file).not.toMatch(/insur/i); // not in attributes or notes either
    }
  });

  for (const v of VERSIONS) {
    test(`${v}: staffing follows the National Health and Social Care Standards (flagged)`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const standards = page.locator('#nanny-or-creche [data-fact]', { hasText: 'National Health and Social Care Standards' });
      await expect(standards).toHaveAttribute('data-fact-status', 'unverified');
    });
  }
});

test.describe('Service menu, rebuilt from the 2026 events price list (review, 1 Dec)', () => {
  test('the menu holds only price-list items, every price is a placeholder, and there are no tiers or collections', async () => {
    const menu = await import('../src/data/menu.ts');
    expect(menu.COLLECTIONS, 'the bronze, silver and gold collections are gone').toBeUndefined();
    expect(menu.STARTER.description).toMatch(/two and a half hours, with two of our team, for up to six children\. It includes a range of play equipment, toys, games and resources\./);
    expect(menu.OPTIONS.map((o) => o.id)).toEqual(['practitioners', 'teepee', 'party-bags', 'equipment']);
    for (const item of [menu.STARTER, ...menu.OPTIONS]) expect(priceLabel(item, {})).toBe(PRICE_PLACEHOLDER);
    expect(menu.OPTIONS.find((o) => o.id === 'teepee').description).toMatch(/cushions and bunting or fairy lights/);
    expect(menu.OPTIONS.find((o) => o.id === 'practitioners').description).toMatch(/day rate until 7pm and an evening rate from 7pm/);
    expect(menu.OPTIONS.find((o) => o.id === 'equipment').description).toMatch(/inflatables and ball pools, on request/);
  });

  test('real prices can only come in privately at build time, and only when published is switched on', () => {
    expect(priceList({})).toEqual({});
    expect(priceList({ WCS_PRICE_LIST: '{"teepee":"from 10"}' }), 'not published: ignored').toEqual({});
    expect(priceList({ WCS_PRICES_PUBLISHED: 'true', WCS_PRICE_LIST: '{"teepee":"from 10","party-bags":"  "}' })).toEqual({ teepee: 'from 10' });
    expect(() => priceList({ WCS_PRICES_PUBLISHED: 'true', WCS_PRICE_LIST: 'not json' })).toThrow(/not valid JSON/);
    expect(priceLabel({ id: 'teepee' }, { teepee: 'from 10' })).toBe('from 10');
  });

  for (const v of VERSIONS) {
    test(`${v}: starter package, options, inclusions and capacity, with no tiers, no unsupported items and no figures`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      const menu = page.locator('#little-guest-experience');
      await expect(menu).toContainText('Starter package');
      await expect(menu).toContainText('two and a half hours, with two of our team');
      await expect(menu).toContainText('for up to six children');
      await expect(menu).toContainText('play equipment, toys, games and resources');
      // distinguished from the registered capacity, which stays flagged
      await expect(menu.locator('[data-fact]', { hasText: 'up to 32 children' })).toHaveAttribute('data-fact-status', 'unverified');
      for (const o of ['Additional childcare practitioners', 'Teepee hire', 'Party bags', 'Additional toys, games and equipment']) await expect(menu).toContainText(o);
      await expect(menu.locator('[data-fact]', { hasText: 'a complimentary consultation meeting of up to two hours' })).toHaveAttribute('data-fact-status', 'unverified');
      await expect(menu.locator('[data-fact]', { hasText: 'set up and clear up time at each event' })).toHaveAttribute('data-fact-status', 'unverified');
      await expect(menu).toContainText('Every arrangement is tailored to your event');
      if (REVIEW_MARKERS) await expect(menu).toContainText(PRICE_PLACEHOLDER);
      else { await expect(menu).not.toContainText(PRICE_PLACEHOLDER); await expect(menu.locator('.s-price, .menu-price')).toHaveCount(0); } // as is: unpublished prices are left out
      await expect(page.locator('#collections')).toHaveCount(0);
      const body = page.locator('body');
      await expect(body).not.toContainText('£');
      for (const gone of [/bronze|silver|gold/i, /bell tent/i, /\bpet\b/i, /Extended childcare hours/, /Something for your event/]) await expect(body).not.toContainText(gone);
      // credentials and travel, from the price list, flagged until approved
      for (const fact of ['SSSC registered', 'qualified first aider and a member of senior management', 'mileage charge applies outside the Glasgow area']) {
        await expect(page.locator('[data-fact]', { hasText: fact }).first()).toHaveAttribute('data-fact-status', 'unverified');
      }
    });
  }

  test('Designed and Mix keep the menu as stationery', async ({ page }) => {
    await page.goto('/designed/our-childcare');
    await expect(page.locator('.menu-card')).toBeVisible();
    await page.goto('/mix/our-childcare');
    await expect(page.locator('.s-menu-card')).toBeVisible();
  });

  // Review, 1 Dec: beside the heading, the tall menu left empty space to its left. It now sits under the heading,
  // centred in the page, at every width, in every version.
  for (const v of VERSIONS) {
    test(`${v}: the menu sits under the page heading and is centred, with nothing empty beside it`, async ({ page }) => {
      for (const width of [390, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(at(v, '/our-childcare'));
        const lede = await page.locator('h1').boundingBox();
        const card = await page.locator(v === 'designed' ? '.menu-card' : '#little-guest-experience .s-menu').boundingBox();
        expect(card.y, `${width}: the menu starts below the heading`).toBeGreaterThan(lede.y + lede.height);
        if (v !== 'plain') expect(Math.abs(card.x + card.width / 2 - width / 2), `${width}: the menu is centred`).toBeLessThanOrEqual(2);
      }
    });
  }
});

test.describe('9. Routing: wedding bookings to Lesley, general enquiries to the Grow Childcare office', () => {
  // Live sending is the Resend handler in api/enquiry.mjs (its own tests: test/enquiry-live.test.mjs). These check it agrees with the site.
  test('live sending is off unless every WEDDING_ENQUIRY_ setting is there, and no mailbox is in the repository', () => {
    expect(readSettings({}).live).toBe(false);
    const env = { WEDDING_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'k', WEDDING_ENQUIRY_FROM: 'WCS <enquiries@example.test>', WEDDING_ENQUIRY_ROUTES_JSON: '{"wedding-director":"director@example.test"}' };
    expect(readSettings(env).live).toBe(true);
    for (const drop of Object.keys(env)) { const e = { ...env }; delete e[drop]; expect(readSettings(e).live, drop).toBe(false); }
    expect(readSettings({ ...env, WEDDING_ENQUIRY_ROUTES_JSON: '{"wedding-general":"office@example.test"}' }).live, "Lesley's route is required").toBe(false);
  });

  test('the handler routes and words things exactly as the site does: same rule, same labels, same answers', () => {
    expect(LIVE_LABELS).toEqual(ROUTE_LABELS);
    for (const who of ['', ...WHO.map(([w]) => w), 'nonsense']) for (const hasDate of [true, false]) expect(liveRouteFor(who, hasDate), `${who} ${hasDate}`).toBe(routeFor(who, hasDate));
    expect(Object.keys(ENQUIRERS)).toEqual(WHO.map(([w]) => w));
    expect(LIVE_MOMENTS).toEqual(Object.fromEntries(FORM_MOMENTS));
    expect(LIVE_BANDS).toEqual(Object.fromEntries(FORM_BANDS));
    expect(Object.keys(LIVE_COUNTS).sort()).toEqual([...new Set([...COUNTS_KEYS(FORM_COUNTS), ...COUNTS_KEYS(GUEST_COUNTS)])].sort());
    expect(LIVE_SERVICES).toEqual(Object.fromEntries([MENU_STARTER, ...MENU_OPTIONS].map((i) => [i.id, i.name])));
  });

  test('the email Lesley gets carries the date and the services chosen, says it is not a booking, and never a price', () => {
    const settings = readSettings({ WEDDING_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'k', WEDDING_ENQUIRY_FROM: 'WCS <enquiries@example.test>', WEDDING_ENQUIRY_ROUTES_JSON: '{"wedding-director":"director@example.test"}' });
    const { notify } = buildEmails(settings, 'wedding-director', { name: 'Sam Example', email: 'sam@example.test', enquirer: 'couple', date: '2027-06-12', moments: ['ceremony', 'speeches'], services: ['starter', 'teepee', 'made-up'], company_website: 'spam', medical: 'x' });
    expect(notify.subject).toBe('Wedding childcare enquiry for Saturday 12 June 2027 (website)');
    expect(notify.text).toContain('Date: Saturday 12 June 2027');
    expect(notify.text).toContain('Services of interest: Starter package, Teepee hire');
    expect(notify.text).toContain('Parts of the day: Ceremony, Speeches');
    expect(notify.text).toContain('This is an enquiry, not a booking. No date has been reserved and nothing has been paid.');
    expect(notify.text).not.toMatch(/spam|medical|made-up|£|Price/);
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

// 2 Dec: Lesley hasn't answered these yet. Each is a marked placeholder, never a guess, on all three versions.
test.describe('Open questions for Lesley, and the single-team approach (2 Dec)', () => {
  for (const v of VERSIONS) {
    test(`${v}: prices, weddings per date, the 7pm rate, deposit and cancellation are flagged placeholders; pet care stays off the page`, async ({ page }) => {
      await page.goto(at(v, '/our-childcare'));
      for (const q of ['Are your prices on the website?', 'Can you look after the children at more than one wedding on the same date?', 'Is it different in the evening?', 'Is there a deposit, and what if we need to cancel?']) {
        const faq = page.locator('#questions').locator(':is(.faq, .s-faq, details)', { hasText: q }).first();
        await expect(faq, q).toBeAttached();
        // Design review, 8 Dec (item 5): in the default build the one design shows no draft wording, so these are answered
        // "Just ask us and we’ll talk it through." The markers build still shows the flagged placeholders.
        if (!REVIEW_MARKERS && v !== 'designed') { await expect(faq).toContainText('Just ask us and we’ll talk it through.'); await expect(faq.locator('[data-pending-fact]')).toHaveCount(0); continue; }
        const facts = faq.locator('[data-pending-fact]');
        expect(await facts.count(), q).toBeGreaterThan(0);
        for (const f of await facts.all()) {
          await expect(f).toHaveAttribute('data-fact-status', 'missing');
          if (REVIEW_MARKERS) await expect(f.locator('.fact-flag')).toHaveText(/Missing, to be supplied/);
          else await expect(f.locator('.fact-flag')).toHaveCount(0);
        }
      }
      await expect(page.locator('body')).not.toContainText(/\bpet\b/i);
      await expect(page.locator('body')).not.toContainText(/deposit of|£/);
    });

    test(`${v}: the team section names no staff and shows no individual photographs (one team photograph to come)`, async ({ page }) => {
      await page.goto(at(v, '/'));
      const team = page.locator('section', { has: page.locator('#team-title') });
      await expect(team.locator('#team-title')).toHaveText('Meet the people looking after your little guests'); // Rhys's heading, 2 Dec
      if (v === 'mix') { await expect(team.locator('.s-photo, [data-photo-placeholder]')).toHaveCount(0); await expect(team).not.toContainText(/photograph to come|will go here/); await expect(team.locator('[data-credentials] p')).toHaveCount(4); } // design review, 8 Dec: no empty frames, the credentials easy to scan
      else await expect(team).toContainText('One team photograph to come');
      await expect(team).not.toContainText(/biography|names and roles/i);
      expect(await team.locator('img, picture').count()).toBe(0);
    });
  }
});
