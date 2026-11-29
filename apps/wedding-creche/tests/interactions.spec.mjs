// Interactions specific to Wedding Crèche Scotland. The shared suite (packages/testing/e2e) covers axe, overflow,
// skip link, reduced motion, JS off, noindex and the basic simulated enquiry at all five viewports.
import { test, expect } from '@playwright/test';

const events = async (page) => page.evaluate(() => window.__events ?? []);
async function listen(page) {
  await page.addInitScript(() => { window.__events = []; window.addEventListener('grow:analytics', (e) => window.__events.push(e.detail)); });
}

test('the welcome message and the invitation are on screen straight away, with no animation', async ({ page }) => {
  await page.goto('/');
  const vh = page.viewportSize().height;
  const h1 = await page.locator('h1').boundingBox();
  const lede = await page.locator('.welcome-text .lede').boundingBox();
  expect(h1.y + h1.height).toBeLessThanOrEqual(vh);
  expect(lede.y + lede.height).toBeLessThanOrEqual(vh);
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect(page.locator('[data-invitation-open]')).toBeVisible();
});

test('seating board: arrows, Home and End move and select; Tab goes into the open panel', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard test runs on desktop');
  await listen(page);
  await page.goto('/');
  await page.focus('#seat-ceremony');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#seat-reception')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#seat-reception')).toBeFocused();
  await expect(page.locator('#panel-reception')).toBeVisible();
  await expect(page.locator('#panel-ceremony')).toBeHidden();
  await page.keyboard.press('End');
  await expect(page.locator('#seat-table')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#seat-ceremony')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#seat-table')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await page.keyboard.press('Tab');
  await expect(page.locator('#panel-ceremony')).toBeFocused();
  expect(await page.locator('[role="tab"][tabindex="0"], [role="tab"]:not([tabindex])').count()).toBe(1);
  const ev = (await events(page)).filter((e) => e.event === 'disclosure_opened');
  expect(ev.length).toBeGreaterThan(0);
  expect(ev[0].props.where).toBe('seating-board');
});

test('seating board: a tap selects, and the chosen card and its detail are on screen together', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch test runs on the phone project');
  await page.goto('/');
  await page.locator('#the-day').scrollIntoViewIfNeeded();
  await page.locator('#seat-speeches').tap();
  await expect(page.locator('#seat-speeches')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-speeches')).toBeVisible();
  const vis = await page.evaluate(() => ['seat-speeches', 'panel-speeches'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }));
  expect(vis).toEqual([true, true]);
  const box = await page.locator('#seat-speeches').boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('without JavaScript all six moments and all six keepsakes are readable', async ({ browser }, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.locator('.seat-panel').evaluateAll((ps) => ps.filter((p) => p.getBoundingClientRect().height > 0).length)).toBe(6);
  expect(await page.locator('.print').evaluateAll((ps) => ps.filter((p) => getComputedStyle(p).opacity === '1').length)).toBe(6);
  await ctx.close();
});

test('every unconfirmed fact shows its status flag, and missing facts never show a value', async ({ page }) => {
  for (const path of ['/', '/our-childcare', '/enquire']) {
    await page.goto(path);
    const facts = await page.locator('[data-fact]').evaluateAll((els) => els.map((e) => ({ s: e.dataset.factStatus, flag: !!e.querySelector('.fact-flag'), text: e.textContent })));
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) expect(f.flag, `${path} ${f.text}`).toBe(true); // nothing is verified yet
    // the price list and credentials are never rendered
    await expect(page.locator('body')).not.toContainText('£');
  }
});

test('full RSVP: not-decided boxes, past date, success with focus and title, no personal data in events', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await listen(page);
  await page.goto('/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel('Date of your wedding or event').fill('2020-06-12');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(page.locator('.error-summary')).toBeFocused();
  await expect(form.locator('[data-error-for="date"]')).toContainText('already passed');
  await expect(form.locator('[data-error-for="name"]')).toBeVisible();
  await form.getByLabel("We haven't fixed a date yet").check();
  await expect(form.getByLabel('Date of your wedding or event')).toBeDisabled();
  await expect(form.getByLabel(/roughly when/i)).toBeVisible();
  await form.getByLabel("We haven't chosen a venue yet").check();
  await form.getByLabel(/roughly how many/i).selectOption('6-10');
  await form.getByLabel('3 to 5').check();
  await form.getByLabel('Evening').check();
  await form.getByLabel('Your name').fill('Alex Privatename');
  await form.getByLabel('Email address').fill('alex.private@example.com');
  await form.getByLabel(/phone/i).fill('07700 900123');
  await form.getByLabel(/anything else/i).fill('Secret note about our day');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(form.getByRole('button', { name: /sending/i })).toBeDisabled();
  const thanks = page.locator('[data-enquiry-result]');
  await expect(thanks).toContainText('Thank you, Alex');
  await expect(thanks).toContainText('not a booking confirmation');
  await expect(thanks).toBeFocused();
  await expect(page).toHaveTitle(/Thank you/);
  await expect(page.locator('.rsvp-aside')).toBeHidden();
  await expect(page.locator('h1')).toBeVisible();
  const dump = JSON.stringify(await events(page));
  for (const s of ['Alex', 'Privatename', 'alex.private', '07700', 'Secret', '6-10', '3-5']) expect(dump).not.toContain(s);
  const names = (await events(page)).map((e) => e.event);
  expect(names).toEqual(['enquiry_started', 'enquiry_failed', 'enquiry_submitted']);
});

test('a failed send keeps every answer, focuses the explanation and re-enables the button', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await listen(page);
  await page.goto('/enquire?simulate=failure');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel('Your name').fill('Sam Example');
  await form.getByLabel('Email address').fill('sam@example.com');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(page.locator('.send-error')).toBeVisible();
  await expect(page.locator('.send-error')).toBeFocused();
  await expect(form.getByLabel('Your name')).toHaveValue('Sam Example');
  await expect(form.getByRole('button', { name: /send your enquiry/i })).toBeEnabled();
  await expect(page.locator('[data-enquiry-result]')).toBeEmpty();
  const names = (await events(page)).map((e) => e.event);
  expect(names).toContain('enquiry_failed');
  expect(names).not.toContain('enquiry_submitted');
});

test('the form never asks for medical, support or safeguarding details, or children\'s names', async ({ page }) => {
  await page.goto('/enquire');
  const fields = await page.locator('form[data-simulated-enquiry] [name]').evaluateAll((els) => els.map((e) => e.getAttribute('name')));
  for (const n of fields) expect(n).not.toMatch(/medical|medication|allerg|diagnosis|support|asn|safeguard|child_name|dob/i);
});

test('clean review view hides the status flags but keeps them, and the register markers, in the page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/?view=clean');
  await expect(page.locator('html')).toHaveAttribute('data-view', 'clean');
  // a shared ?view=clean link must still say that details are unconfirmed
  await expect(page.locator('.proto-bar .clean-note')).toBeVisible();
  await expect(page.locator('.proto-bar .clean-note')).toContainText("Some details aren't confirmed yet");
  const flags = page.locator('.fact-flag');
  expect(await flags.count()).toBeGreaterThan(0);
  await expect(flags.first()).toBeHidden();
  await page.getByLabel('Annotated').check();
  await expect(flags.first()).toBeVisible();
  await page.getByLabel('Notes').check();
  await expect(page.locator('html')).toHaveClass(/review/);
});

for (const width of [320, 360, 390, 430, 768]) {
  test(`enquiry form at ${width}px: every control shares one width and edge, nothing overflows`, async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'sizes are set explicitly');
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    for (const path of ['/enquire', '/']) {
      await page.goto(path);
      if (path === '/') { await page.click('[data-invitation-open]'); await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open'); }
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded();
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      if (path === '/enquire') await form.getByLabel("We haven't fixed a date yet").check();
      const r = await page.evaluate(() => {
        const f = document.querySelector('form[data-simulated-enquiry]');
        const body = f.querySelector('.form-body').getBoundingClientRect();
        const c = [...f.querySelectorAll('.input')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
        return { lefts: [...new Set(c.map((b) => Math.round(b.left)))], rights: [...new Set(c.map((b) => Math.round(b.right)))],
          inside: c.every((b) => b.left >= body.left - 1 && b.right <= body.right + 1), n: c.length,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(r.n, `${path} controls`).toBeGreaterThan(3);
      expect(r.lefts, `${path} left edges`).toHaveLength(1);
      expect(r.rights, `${path} right edges`).toHaveLength(1);
      expect(r.inside, `${path} controls inside the form`).toBe(true);
      expect(r.overflow, `${path} page overflow`).toBeLessThanOrEqual(0);
    }
    await ctx.close();
  });
}

for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900]]) {
  test(`hero at ${w}x${h}: service description and primary enquiry action visible without scrolling`, async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop');
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    for (const sel of ['.welcome-text .lede', '.env-seal']) {
      const b = await page.locator(sel).first().boundingBox();
      expect(b.y + b.height, sel).toBeLessThanOrEqual(h);
    }
    await ctx.close();
  });
}

// ---------- The wedding invitation (home page enquiry) ----------

async function openState(page) { return page.locator('[data-invitation]').getAttribute('data-state'); }

test('invitation: keyboard opens it, focus goes to the card at once, Escape folds it away and returns focus', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await listen(page);
  await page.goto('/');
  const opener = page.locator('[data-invitation-open]');
  await expect(page.locator('[data-invitation-card]')).toHaveAttribute('inert', '');
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#inv-card-title')).toBeFocused(); // no waiting for the animation
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
  await expect(page.getByLabel('Your name')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await expect(opener).toBeFocused();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'closed', { timeout: 2000 });
  await expect(page.locator('[data-invitation-card]')).toHaveAttribute('inert', '');
  const ev = (await events(page)).filter((e) => e.event === 'disclosure_opened' && e.props.item === 'invitation');
  expect(ev).toHaveLength(1);
});

test('invitation: any key during the animation skips straight to the open card', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  await page.click('[data-invitation-open]');
  expect(await openState(page)).toBe('opening');
  await page.keyboard.press('Shift');
  expect(await openState(page)).toBe('open');
  await expect(page.getByLabel('Your name')).toBeVisible();
});

test('invitation: with reduced motion it opens instantly', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop');
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/');
  await page.click('[data-invitation-open]');
  expect(await openState(page)).toBe('open');
  await expect(page.getByLabel('Your name')).toBeVisible();
  await ctx.close();
});

test('invitation: a tap opens it on a phone, and the reply can be sent from inside the card', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await listen(page);
  await page.goto('/');
  await page.locator('[data-invitation-open]').tap();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel('Your name').fill('Robin Privatename');
  await form.getByLabel('Email address').fill('robin.private@example.com');
  await form.getByRole('button', { name: /send your reply/i }).tap();
  await expect(page.locator('[data-enquiry-result]')).toContainText('not a booking confirmation');
  const dump = JSON.stringify(await events(page));
  expect(dump).not.toContain('Robin');
  expect(dump).not.toContain('robin.private');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('invitation: without JavaScript the card is already open and the form is in the page', async ({ browser }, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('[data-invitation-open]')).toBeHidden();
  await expect(page.getByLabel('Your name')).toBeVisible();
  await ctx.close();
});

test('invitation: the closing "Kindly reply" button opens it, and the plain form stays one click away', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  await expect(page.locator('.inv-plain a[href="/enquire"]')).toBeVisible();
  await expect(page.locator('.site-nav a[href="/enquire"]')).toBeVisible();
  await page.locator('[data-open-invitation]').click();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', /opening|open/);
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
});

test('the clean-view notice only shows in clean view', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-view', 'annotated');
  await expect(page.locator('.proto-bar .clean-note')).toBeHidden();
  await page.getByLabel('Clean').check();
  await expect(page.locator('.proto-bar .clean-note')).toBeVisible();
  await page.getByLabel('Notes').check();
  await expect(page.locator('.proto-bar .clean-note')).toBeHidden();
});
