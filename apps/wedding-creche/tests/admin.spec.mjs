// Lesley's bookings page (/admin), against a mock of /api/admin (the real handler is covered by test/bookings.test.mjs).
// Dummy data only: nothing here is a real person, password or key.
import { test, expect } from '@playwright/test';

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const inMonth = (day) => iso(new Date(now.getFullYear(), now.getMonth() + 1, day)); // next month: always in the future
const D1 = inMonth(12);
const D2 = inMonth(19);
const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const ID3 = '33333333-3333-4333-8333-333333333333';
const PASSWORD = 'dummy-password';
const CSRF = 'dummy-csrf-token-0123456789';

// A small stand-in for the server: the same rules as api/_lib/bookings.mjs, kept in memory for one test.
async function mockAdmin(page, { setup = true, signedIn = false } = {}) {
  const state = {
    signedIn, tries: 0, posts: [],
    reqs: [
      { id: ID1, status: 'provisional', date: D1, created: 2, dateBooked: false, past: false, details: { name: 'Sam Example', email: 'sam@example.com', enquirer: 'Getting married', venue: 'A Test Venue', children: '6 to 10' } },
      { id: ID2, status: 'provisional', date: D2, created: 1, dateBooked: false, past: false, details: { name: 'Alex Example', email: 'alex@example.com', enquirer: 'Wedding planner' } },
      { id: ID3, status: 'nodate', date: '', created: 3, dateBooked: false, past: false, details: { name: 'Jo Example', email: 'jo@example.com', roughDate: 'Next summer' } },
    ],
    booked: new Set(),
  };
  const dates = () => {
    const out = {};
    for (const r of state.reqs) if (r.status === 'provisional') out[r.date] = 'limited';
    for (const d of state.booked) out[d] = 'booked';
    return out;
  };
  await page.route('**/api/admin?action=*', async (route) => {
    const req = route.request();
    const action = new URL(req.url()).searchParams.get('action');
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(body) });
    if (!setup) return json(action === 'session' ? 200 : 503, action === 'session' ? { setup: false, signedIn: false } : { ok: false, reason: 'not_set_up' });
    if (action === 'session') return json(200, state.signedIn ? { setup: true, signedIn: true, csrf: CSRF } : { setup: true, signedIn: false });
    const body = req.postDataJSON?.() ?? null;
    if (action === 'login') {
      state.tries += 1;
      if (state.tries > 5) return json(429, { ok: false, reason: 'slow_down' });
      if (body?.password !== PASSWORD) return json(401, { ok: false, reason: 'wrong' });
      state.signedIn = true;
      return json(200, { ok: true, csrf: CSRF });
    }
    if (!state.signedIn) return json(401, { ok: false, reason: 'signed_out' });
    if (req.method() === 'POST') {
      state.posts.push({ action, body, csrf: req.headers()['x-csrf-token'] });
      if (req.headers()['x-csrf-token'] !== CSRF) return json(403, { ok: false, reason: 'csrf' });
    }
    if (action === 'logout') { state.signedIn = false; return json(200, { ok: true }); }
    if (action === 'requests') return json(200, { ok: true, requests: state.reqs.filter((r) => r.status === 'provisional' || r.status === 'nodate').map((r) => ({ ...r, dateBooked: state.booked.has(r.date) })) });
    if (action === 'calendar') return json(200, { ok: true, dates: dates() });
    if (action === 'decide') {
      const r = state.reqs.find((x) => x.id === body.id);
      if (body.decision === 'accept') { r.status = 'accepted'; state.booked.add(r.date); } else r.status = r.status === 'nodate' ? 'closed' : 'rejected';
      return json(200, { ok: true });
    }
    if (action === 'mark') {
      if (body.state === 'booked') state.booked.add(body.date); else state.booked.delete(body.date);
      return json(200, { ok: true, state: dates()[body.date] ?? 'available' });
    }
    return json(400, { ok: false });
  });
  return state;
}

async function signIn(page) {
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('[data-admin-state="signed-in"]')).toBeVisible();
}
const toNextMonth = (page) => page.locator('[data-admin-diary]').getByRole('button', { name: 'Next month' }).click();
const day = (page, d) => page.locator(`[data-admin-diary] [data-day="${d}"]`);

test.describe('Bookings page (/admin)', () => {
  test('is hidden from search and from the site: noindex, no referrer, not linked, not in the sitemap', async ({ page, request }) => {
    await mockAdmin(page, { setup: false });
    await page.goto('/admin');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');
    await expect(page.locator('h1')).toHaveText('Bookings');
    for (const path of ['/', '/mix/enquire', '/mix/childcare']) {
      await page.goto(path);
      await expect(page.locator('a[href*="admin"]')).toHaveCount(0);
    }
    const sitemap = await request.get('/sitemap.xml');
    if (sitemap.ok()) expect(await sitemap.text()).not.toContain('admin');
  });

  test('with nothing switched on it says “Not set up yet” and asks for nothing', async ({ page }) => {
    await mockAdmin(page, { setup: false });
    await page.goto('/admin');
    await expect(page.locator('[data-admin-state="not-set-up"]')).toContainText('Not set up yet');
    await expect(page.locator('input')).toHaveCount(0);
  });

  test('sign in: a wrong password says so, the right one opens the page; too many tries are refused', async ({ page }) => {
    const state = await mockAdmin(page);
    await page.goto('/admin');
    await expect(page.getByLabel('Password')).toHaveAttribute('required', '');
    await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password');
    await page.getByLabel('Password').fill('not-it');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.locator('#admin-error')).toHaveText('That password isn’t right. Please try again.');
    await expect(page.getByLabel('Password')).toHaveAttribute('aria-invalid', 'true');
    for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'Sign in' }).click(); await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled(); }
    await expect(page.locator('#admin-error')).toHaveText('Too many tries. Please wait 15 minutes, then try again.');
    expect(state.tries).toBe(6);
  });

  test('accept books the date; reject frees it; every change sends the CSRF token', async ({ page }) => {
    const state = await mockAdmin(page);
    await page.goto('/admin');
    await signIn(page);
    const cards = page.locator('.admin-request');
    await expect(cards).toHaveCount(3);
    const first = page.locator(`[data-request="${ID1}"]`);
    await expect(first.locator('.admin-who')).toHaveText('Sam Example');
    await expect(first.getByRole('link', { name: 'sam@example.com' })).toHaveAttribute('href', 'mailto:sam@example.com');
    await toNextMonth(page);
    await expect(day(page, D1)).toHaveClass(/is-unconfirmed/);

    await first.getByRole('button', { name: 'Accept' }).click();
    await expect(page.locator('.admin-message')).toContainText('is now booked');
    await expect(page.locator(`[data-request="${ID1}"]`)).toHaveCount(0);
    await expect(day(page, D1)).toHaveClass(/is-unavailable/);
    await expect(day(page, D1)).toHaveAttribute('aria-pressed', 'true');

    await page.locator(`[data-request="${ID2}"]`).getByRole('button', { name: 'Reject' }).click();
    await expect(page.locator('.admin-message')).toContainText('has been taken off');
    await expect(day(page, D2)).toHaveClass(/is-available/);

    await page.locator(`[data-request="${ID3}"]`).getByRole('button', { name: 'Mark as dealt with' }).click();
    await expect(page.locator('.admin-request')).toHaveCount(0);
    await expect(page.getByText('There are no date requests waiting for you.')).toBeVisible();
    expect(state.posts.length).toBe(3);
    for (const p of state.posts) expect(p.csrf).toBe(CSRF);
  });

  test('tap a day to block it, tap again to free it', async ({ page }) => {
    const state = await mockAdmin(page, { signedIn: true });
    await page.goto('/admin');
    await expect(page.locator('[data-admin-state="signed-in"]')).toBeVisible();
    await toNextMonth(page);
    const d = inMonth(3);
    await day(page, d).click();
    await expect(day(page, d)).toHaveClass(/is-unavailable/);
    await expect(page.locator('.admin-message')).toContainText('is now booked');
    await day(page, d).click();
    await expect(day(page, d)).toHaveClass(/is-available/);
    await expect(page.locator('.admin-message')).toContainText('is now available');
    expect(state.posts.map((p) => p.body)).toEqual([{ date: d, state: 'booked' }, { date: d, state: 'available' }]);
  });

  test('past days cannot be changed, and you cannot go back before this month', async ({ page }) => {
    const state = await mockAdmin(page, { signedIn: true });
    await page.goto('/admin');
    await expect(page.locator('[data-admin-diary]').getByRole('button', { name: 'Previous month' })).toBeDisabled();
    if (now.getDate() > 1) {
      const past = iso(new Date(now.getFullYear(), now.getMonth(), 1));
      await expect(day(page, past)).toHaveAttribute('aria-disabled', 'true');
      await day(page, past).click({ force: true });
      await page.waitForTimeout(300);
      expect(state.posts).toEqual([]);
    }
  });

  test('a session that has run out goes back to the sign-in with a note', async ({ page }) => {
    const state = await mockAdmin(page, { signedIn: true });
    await page.goto('/admin');
    await expect(page.locator('.admin-request')).toHaveCount(3);
    state.signedIn = false;
    await page.locator(`[data-request="${ID1}"]`).getByRole('button', { name: 'Accept' }).click();
    await expect(page.locator('[data-admin-state="signed-out"]')).toContainText('You were signed out. Please sign in again.');
  });

  for (const width of [320, 390]) {
    test(`phone ${width}px: no sideways scroll, big buttons, and every diary day is easy to tap`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await mockAdmin(page, { signedIn: true });
      await page.goto('/admin');
      await expect(page.locator('.admin-request')).toHaveCount(3);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      for (const b of await page.locator('.admin-actions .btn').all()) {
        const box = await b.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(48);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
      for (const b of await page.locator('[data-admin-diary] .cal-day').all()) {
        const box = await b.boundingBox();
        expect(box.height, await b.getAttribute('data-day')).toBeGreaterThanOrEqual(44);
        expect(box.width, await b.getAttribute('data-day')).toBeGreaterThanOrEqual(width <= 320 ? 38 : 44);
      }
      const right = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.admin *')].map((e) => e.getBoundingClientRect().right)));
      expect(right).toBeLessThanOrEqual(width + 0.5);
    });
  }
});
