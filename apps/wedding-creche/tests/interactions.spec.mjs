// Interactions specific to Wedding Crèche Scotland. The shared suite (packages/testing/e2e) covers axe, overflow,
// skip link, reduced motion, JS off, noindex and the basic simulated enquiry at all five viewports.
import { test, expect } from '@playwright/test';
import { MARKERS as REVIEW_MARKERS, markersOnly } from './markers.mjs';

const events = async (page) => page.evaluate(() => window.__events ?? []);
async function listen(page) {
  await page.addInitScript(() => { window.__events = []; window.addEventListener('grow:analytics', (e) => window.__events.push(e.detail)); });
}

test('the welcome message and the invitation are on screen straight away, with no animation', async ({ page }) => {
  await page.goto('/designed');
  const vh = page.viewportSize().height;
  const h1 = await page.locator('h1').boundingBox();
  const lede = await page.locator('.welcome-text .lede').first().boundingBox(); // Rhys's welcome (2 Dec) is several paragraphs
  expect(h1.y + h1.height).toBeLessThanOrEqual(vh);
  expect(lede.y + lede.height).toBeLessThanOrEqual(vh);
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect(page.locator('[data-invitation-open]')).toBeVisible();
});

test('table plan: one framed board with eight tables, and The Little Guests reads without any interaction', async ({ page }, info) => {
  await page.goto('/designed');
  const plan = page.locator('[data-table-plan]');
  await plan.scrollIntoViewIfNeeded();
  await expect(plan.locator('.tp-frame .tp-mat .tp-plan')).toHaveCount(1);
  await expect(plan.locator('#tp-little-title')).toHaveText('The Little Guests');
  await expect(page.locator('.tp-note:visible')).toHaveCount(1); // the first moment's note is already showing
  await expect(page.locator('#moment-panel-ceremony')).toBeVisible();
  await expect(plan.locator('figcaption')).toContainText('invented');
  const visibleTables = await plan.locator('.tp-table').evaluateAll((ts) => ts.filter((t) => t.getBoundingClientRect().height > 0).length);
  expect(visibleTables).toBe(8); // every table stays, on phones too: the sheet is recomposed, not cut down
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('table plan: arrows, Home and End move between moments; Tab goes into the open detail', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'keyboard test runs on desktop');
  await listen(page);
  await page.goto('/designed');
  await page.focus('#moment-ceremony');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#moment-reception')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#moment-reception')).toBeFocused();
  await expect(page.locator('#moment-panel-reception')).toBeVisible();
  await expect(page.locator('#moment-panel-ceremony')).toBeHidden();
  await page.keyboard.press('End');
  await expect(page.locator('#moment-evening')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#moment-ceremony')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#moment-evening')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await page.keyboard.press('Tab');
  await expect(page.locator('#moment-panel-ceremony')).toBeFocused();
  expect(await page.locator('.tp-moments [role="tab"][tabindex="0"], .tp-moments [role="tab"]:not([tabindex])').count()).toBe(1);
  const ev = (await events(page)).filter((e) => e.event === 'disclosure_opened');
  expect(ev.length).toBeGreaterThan(0);
  expect(ev[0].props.where).toBe('table-plan');
});

test('table plan: a tap on a moment shows its detail on screen, with comfortable targets', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'touch test runs on the phone project');
  await page.goto('/designed');
  await page.locator('#moment-speeches').scrollIntoViewIfNeeded();
  await page.locator('#moment-speeches').tap();
  await expect(page.locator('#moment-speeches')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#moment-panel-speeches')).toBeVisible();
  await page.waitForTimeout(600);
  const r = await page.locator('#moment-panel-speeches').boundingBox();
  expect(r.y).toBeLessThan(page.viewportSize().height);
  const box = await page.locator('#moment-speeches').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

// Review, 2 Dec: the detail card never floats over the menu. It stays in the page's flow: beside the board on wide screens,
// below it where there's no room. Checked for every moment, at every scroll position through the board.
test('table plan: the detail card never overlaps or covers the board, beside it on wide screens and below it on phones', async ({ page }, info) => {
  await page.goto('/designed');
  const wide = info.project.name === 'desktop';
  expect(await page.locator('.tp-notes').evaluate((n) => getComputedStyle(n).position)).toBe('static');
  for (const id of ['ceremony', 'reception', 'breakfast', 'speeches', 'evening']) {
    const tab = page.locator(`#moment-${id}`);
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    await expect(page.locator(`#moment-panel-${id}`)).toBeVisible();
    await page.waitForTimeout(350);
    const worst = await page.evaluate(async (pid) => {
      const card = document.getElementById(pid), board = document.querySelector('.tp-frame');
      const b = board.getBoundingClientRect();
      let most = 0;
      for (let y = Math.max(0, b.top + scrollY - 900); y <= b.bottom + scrollY; y += 80) {
        window.scrollTo(0, y); await new Promise((r) => requestAnimationFrame(r));
        const c = card.getBoundingClientRect(), f = board.getBoundingClientRect();
        const ox = Math.min(c.right, f.right) - Math.max(c.left, f.left), oy = Math.min(c.bottom, f.bottom) - Math.max(c.top, f.top);
        if (ox > 0 && oy > 0) most = Math.max(most, ox * oy);
      }
      return most;
    }, `moment-panel-${id}`);
    expect(worst, `${id}: the card overlaps the board`).toBe(0);
    const [card, frame] = await Promise.all([page.locator(`#moment-panel-${id}`).boundingBox(), page.locator('.tp-frame').boundingBox()]);
    if (wide) expect(card.x, `${id}: beside the board, with a gap`).toBeGreaterThan(frame.x + frame.width);
    else expect(card.y, `${id}: below the board`).toBeGreaterThan(frame.y + frame.height);
  }
  if (wide) {
    // With a moment in the middle of the screen, tapping it shows its card on screen too, level with The Little Guests.
    const vh = page.viewportSize().height;
    for (const id of ['ceremony', 'evening']) {
      await page.locator(`#moment-${id}`).evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await page.locator(`#moment-${id}`).click();
      // the page may glide the card into view, so wait for it to settle on screen
      await expect.poll(async () => { const r = await page.locator(`#moment-panel-${id}`).boundingBox(); return r.y >= 0 && r.y + r.height <= vh; }, { message: `${id}: card on screen`, timeout: 3000 }).toBe(true);
    }
  }
});

// Rhys, 3 Dec: the Little Guests card stands straight. No tilt at any width, and under the board (phones and tablets) it's
// centred on the page with equal padding either side and its words centred.
for (const width of [360, 390, 768]) {
  test(`table plan at ${width}px: the moment card is straight and centred, with equal padding either side`, async ({ browser }, info) => {
    test.skip(info.project.name !== 'phone');
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/designed');
    for (const id of ['ceremony', 'evening']) {
      await page.locator(`#moment-${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#moment-${id}`).tap();
      const card = page.locator(`#moment-panel-${id}`);
      await expect(card).toBeVisible();
      await card.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const m = await card.evaluate((el) => {
        const c = el.getBoundingClientRect(), cs = getComputedStyle(el), page = document.documentElement.clientWidth;
        const r = document.createRange(); let L = 1e9, R = -1e9;
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { if (!w.currentNode.textContent.trim()) continue; r.selectNodeContents(w.currentNode); for (const q of r.getClientRects()) { L = Math.min(L, q.left); R = Math.max(R, q.right); } }
        return { transform: cs.transform, pad: [parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)], onPage: [c.left, page - c.right], text: [L - c.left, c.right - R] };
      });
      expect(m.transform, `${id}: no tilt`).toBe('none');
      expect(Math.abs(m.pad[0] - m.pad[1]), `${id}: equal padding`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(m.onPage[0] - m.onPage[1]), `${id}: centred on the page`).toBeLessThanOrEqual(1);
      expect(Math.abs(m.text[0] - m.text[1]), `${id}: its words sit centred`).toBeLessThanOrEqual(2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await ctx.close();
  });
}

test('table plan: the moment card has no tilt on wide screens either', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed');
  await page.locator('#moment-speeches').scrollIntoViewIfNeeded();
  await page.locator('#moment-speeches').click();
  const card = page.locator('#moment-panel-speeches');
  await card.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('without JavaScript all five moments and all six keepsakes are readable', async ({ browser }, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/designed');
  expect(await page.locator('.tp-note').evaluateAll((ps) => ps.filter((p) => p.getBoundingClientRect().height > 0).length)).toBe(5);
  expect(await page.locator('.print').evaluateAll((ps) => ps.filter((p) => getComputedStyle(p).opacity === '1').length)).toBe(6);
  await ctx.close();
});

test('every unconfirmed fact shows its status flag, and missing facts never show a value', async ({ page }) => {
  markersOnly();
  for (const path of ['/designed', '/designed/our-childcare', '/designed/enquire']) {
    await page.goto(path);
    const facts = await page.locator('[data-fact]').evaluateAll((els) => els.map((e) => ({ s: e.dataset.factStatus, flag: !!e.querySelector('.fact-flag'), text: e.textContent })));
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) expect(f.flag, `${path} ${f.text}`).toBe(true); // nothing is verified yet
    // the price list and credentials are never rendered
    await expect(page.locator('body')).not.toContainText('£');
  }
});

test('a missing fact at the top of the home page wraps instead of overflowing the page (worst case: one long token)', async ({ page }) => {
  await page.goto('/designed');
  // the tagline went with the old wording (2 Dec); the place card's name is the fact at the top of the page now
  await page.locator('.placecard-name .fact').evaluate((el) => { el.firstChild.textContent = '[wedding_creche.signature_offer_name]'; el.insertAdjacentText('beforeend', 'x'.repeat(60)); });
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test('full RSVP: not-decided boxes, past date, success with focus and title, no personal data in events', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await listen(page);
  await page.goto('/designed/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel('Date of the wedding or event').fill('2020-06-12');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(page.locator('.error-summary')).toBeFocused();
  await expect(form.locator('[data-error-for="date"]')).toContainText('already passed');
  await expect(form.locator('[data-error-for="name"]')).toBeVisible();
  await form.getByLabel("The date isn’t fixed yet").check();
  await expect(form.getByLabel('Date of the wedding or event')).toBeDisabled();
  await expect(form.getByLabel(/roughly when/i)).toBeVisible();
  await form.getByLabel("The venue isn’t chosen yet").check();
  await form.getByLabel(/roughly how many/i).selectOption('6-10');
  await form.getByLabel('3 to 5').check();
  await form.getByLabel('Evening').check();
  await form.getByLabel('Your name').fill('Alex Privatename');
  await form.getByLabel('Email address').fill('alex.private@example.com');
  await form.getByLabel(/phone/i).fill('07700 900123');
  await form.getByLabel(/what childcare would help/i).fill('Secret note about our day');
  await form.getByRole('button', { name: /send/i }).click();
  await expect(form.getByRole('button', { name: /sending/i })).toBeDisabled();
  const thanks = page.locator('[data-enquiry-result]');
  await expect(thanks).toContainText('Thank you, Alex');
  await expect(thanks.locator('.date-card')).toContainText('Date to be decided');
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
  await page.goto('/designed/enquire?simulate=failure');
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

test('the form never asks for medical, support or safeguarding details, or children’s names', async ({ page }) => {
  await page.goto('/designed/enquire');
  const fields = await page.locator('form[data-simulated-enquiry] [name]').evaluateAll((els) => els.map((e) => e.getAttribute('name')));
  for (const n of fields) expect(n).not.toMatch(/medical|medication|allerg|diagnosis|support|asn|safeguard|child_name|dob/i);
});

test('clean review view hides the status flags but keeps them, and the register markers, in the page', async ({ page }, info) => {
  markersOnly();
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed?view=clean');
  await expect(page.locator('html')).toHaveAttribute('data-view', 'clean');
  // a shared ?view=clean link must still say that details are unconfirmed
  await expect(page.locator('.proto-bar .clean-note')).toBeVisible();
  await expect(page.locator('.proto-bar .clean-note')).toContainText("Some details aren’t confirmed yet");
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
    for (const path of ['/designed/enquire', '/designed']) {
      await page.goto(path);
      if (path === '/designed') { await page.click('[data-invitation-open]'); await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open'); }
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded();
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      if (path === '/designed/enquire') await form.getByLabel("The date isn’t fixed yet").check();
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
    await page.goto('/designed');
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
  await page.goto('/designed');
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
  await page.goto('/designed');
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
  await page.goto('/designed');
  await page.click('[data-invitation-open]');
  expect(await openState(page)).toBe('open');
  await expect(page.getByLabel('Your name')).toBeVisible();
  await ctx.close();
});

test('invitation: a tap opens it on a phone, and the reply can be sent from inside the card', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await listen(page);
  await page.goto('/designed');
  await page.locator('[data-invitation-open]').tap();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel('Your name').fill('Robin Privatename');
  await form.getByLabel('Email address').fill('robin.private@example.com');
  await form.getByRole('button', { name: /send your enquiry/i }).tap();
  await expect(page.locator('[data-enquiry-result]')).toContainText('not a booking confirmation');
  const dump = JSON.stringify(await events(page));
  expect(dump).not.toContain('Robin');
  expect(dump).not.toContain('robin.private');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('invitation: without JavaScript the card is already open and the form is in the page', async ({ browser }, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/designed');
  await expect(page.locator('[data-invitation-open]')).toBeHidden();
  await expect(page.getByLabel('Your name')).toBeVisible();
  await ctx.close();
});

test('order of the day: the ticked parts open the invitation already ticked, and the standard form stays one click away', async ({ page }) => {
  await page.goto('/designed');
  await expect(page.locator('.inv-plain a[href="/designed/enquire"]')).toBeVisible();
  const otd = page.locator('[data-order-of-day]');
  await otd.scrollIntoViewIfNeeded();
  await expect(otd).toContainText('not a package');
  await expect(otd).toContainText('Nothing is booked');
  await otd.getByText('The ceremony').click();
  await otd.getByText('The evening').click();
  await otd.getByRole('button', { name: 'Add to my enquiry' }).click();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 4000 });
  const form = page.locator('[data-invitation] form');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await expect.poll(() => form.locator('input[name="moments"]:checked').evaluateAll((els) => els.map((e) => e.value))).toEqual(['ceremony', 'evening']);
  await expect(otd.locator('a[href="/designed/enquire"]')).toBeVisible();
});

test('order of the day: the enquiry page picks up the parts from the link, and without JavaScript the card is a plain form', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed/enquire?moments=speeches,breakfast');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await expect.poll(() => form.locator('input[name="moments"]:checked').evaluateAll((els) => els.map((e) => e.value).sort())).toEqual(['breakfast', 'speeches']);
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL });
  const p = await ctx.newPage();
  await p.goto('/designed');
  await expect(p.locator('[data-order-of-day]')).toHaveAttribute('action', '/designed/enquire');
  await expect(p.locator('[data-order-of-day]')).toHaveAttribute('method', 'get');
  await ctx.close();
});

test('success card: "A date to remember" uses the event date, says enquiry received and confirms nothing, and downloads locally', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel("I’m a wedding planner or event organiser", { exact: true }).check();
  await form.getByLabel('Date of the event', { exact: true }).fill('2027-06-12');
  await form.getByLabel('Your name').fill('Sam Example');
  await form.getByLabel('Email address').fill('sam@example.com');
  await form.getByRole('button', { name: /send your enquiry/i }).click();
  const card = page.locator('[data-enquiry-result] .date-card');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('A date to remember');
  await expect(card).toContainText('For the little guests');
  await expect(card).toContainText('Saturday 12 June 2027');
  await expect(card).toContainText('Enquiry received');
  await expect(card).toContainText('Childcare arrangements are yet to be confirmed');
  await expect(card).toContainText("doesn’t reserve the date");
  await expect(card).not.toContainText(/save the date|confirmed booking|reserved/i);
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download this card' }).click()]);
  expect(download.suggestedFilename()).toBe('wedding-creche-enquiry-card.png');
  expect(requests.filter((u) => !u.startsWith('blob:') && !u.startsWith('data:'))).toEqual([]); // made on the device, nothing uploaded
});

test('success card: with no date it says the date is to be decided, and a guest gets "For your little guests"', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await page.goto('/designed/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByLabel("I’m attending as a guest", { exact: true }).check();
  await form.getByLabel('Your name').fill('Sam Example');
  await form.getByLabel('Email address').fill('sam@example.com');
  await form.getByRole('button', { name: /send your enquiry/i }).click();
  const card = page.locator('[data-enquiry-result] .date-card');
  await expect(card).toContainText('For your little guests');
  await expect(card).toContainText('Date to be decided');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('the clean-view notice only shows in clean view', async ({ page }, info) => {
  markersOnly();
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed');
  await expect(page.locator('html')).toHaveAttribute('data-view', 'annotated');
  await expect(page.locator('.proto-bar .clean-note')).toBeHidden();
  await page.getByLabel('Clean').check();
  await expect(page.locator('.proto-bar .clean-note')).toBeVisible();
  await page.getByLabel('Notes').check();
  await expect(page.locator('.proto-bar .clean-note')).toBeHidden();
});

// Every enquiry pathway: the wording adapts to who's asking, nothing promises a place, and analytics
// gets only a category, never what was typed.
const PATHS = [
  { label: "We’re getting married", key: 'couple', date: 'Date of your wedding', count: /roughly how many children are coming/i, note: null, org: false, thanks: 'hearing more about your day', terms: true },
  { label: "I’m attending as a guest", key: 'guest', date: 'Date of the wedding', count: /how many of your children/i, note: /check with whoever is organising the wedding/i, org: false, thanks: 'check the arrangements with whoever is organising the wedding', terms: false },
  { label: "I’m a parent or relative helping organise the wedding", key: 'family', date: 'Date of the wedding', count: /roughly how many children are coming/i, note: /whoever is organising the wedding/i, org: false, thanks: 'speak to the couple too', terms: true },
  { label: "I’m a wedding planner or event organiser", key: 'planner', date: 'Date of the event', count: /expected/i, note: /more than one event/i, org: true, thanks: 'work alongside you', terms: true },
  { label: "I’m enquiring on behalf of a venue", key: 'venue', date: 'Date of the event', count: /if you know/i, note: /working with us more generally/i, org: false, thanks: 'talk about your venue', terms: false },
  { label: 'Other', key: 'other', date: 'Date of the event', count: /roughly how many children\?/i, note: /how you’re involved/i, org: false, thanks: 'the celebration and the little guests', terms: true },
];

test('enquiry pathways: "Who’s making the enquiry?" adapts the form for each kind of visitor', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await listen(page); // once: each page load gets a fresh event list
  for (const pth of PATHS) {
    await page.goto('/designed/enquire');
    const form = page.locator('form[data-simulated-enquiry]');
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    // the question comes first, before the date
    const order = await form.evaluate((f) => { const q = f.querySelector('.who'); const d = f.querySelector('input[name="date"]'); return Boolean(q.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING); });
    expect(order, pth.key).toBe(true);
    await form.getByLabel(pth.label, { exact: true }).check();
    await expect(form.getByLabel(pth.date, { exact: true }), pth.key).toBeVisible();
    await expect(form.getByLabel(pth.count), pth.key).toBeVisible();
    if (pth.note) await expect(form.locator('.who-note'), pth.key).toContainText(pth.note);
    else await expect(form.locator('.who-note'), pth.key).toHaveText('');
    await expect(form.locator('input[name="organisation"]'), pth.key).toHaveCount(pth.org ? 1 : 0);
    // details can be left as "still being arranged"
    await expect(form.locator('input[name="date_unknown"]')).toHaveCount(1);
    await form.getByLabel('Your name').fill('Sam Privatename');
    await form.getByLabel('Email address').fill('sam.private@example.com');
    await form.getByRole('button', { name: /send your enquiry/i }).click();
    const thanks = page.locator('[data-enquiry-result]');
    await expect(thanks, pth.key).toContainText(pth.thanks);
    await expect(thanks, pth.key).toContainText('not a booking confirmation');
    await expect(thanks.locator('.thanks-small'), pth.key).toHaveCount(pth.terms ? 1 : 0);
    const sent = (await events(page)).filter((e) => e.event === 'enquiry_submitted');
    expect(sent, pth.key).toHaveLength(1);
    expect(sent[0].props.enquirer).toBe(pth.key);
    const dump = JSON.stringify(await events(page));
    for (const s of ['Sam', 'Privatename', 'sam.private']) expect(dump).not.toContain(s);
  }
});

test('enquiry form: says it confirms nothing, and asks nothing that identifies a child', async ({ page }) => {
  for (const path of ['/designed/enquire', '/designed']) {
    await page.goto(path);
    if (path === '/designed') await page.locator('[data-invitation-open]').click();
    const form = page.locator('form[data-simulated-enquiry]').first();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await expect(form.locator('.form-foot')).toContainText("doesn’t confirm that childcare is available or reserve a date");
    const names = await form.locator('input, select, textarea').evaluateAll((els) => [...new Set(els.map((e) => e.name))]);
    const allowed = ['route', 'enquirer', 'date', 'date_unknown', 'date_rough', 'venue', 'venue_unknown', 'moments', 'guest_count', 'bands', 'name', 'email', 'phone', 'organisation', 'message', 'company_website', 'services']; // services: menu item names only (2 Dec)
    for (const n of names) expect(allowed, `${path} field ${n}`).toContain(n);
    await expect(form).toContainText("We don’t need names or any other details about the children");
  }
});

test('invitation: a wedding guest can reply on a phone, and is told the couple or venue is checked first', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await page.goto('/designed');
  await expect(page.locator('.env-address')).toContainText('For the little guests');
  await expect(page.locator('.env-address')).toContainText('An invitation to talk about childcare');
  await expect(page.locator('.inv-hint')).toContainText('to start a childcare enquiry');
  await expect(page.locator('[data-invitation-open]')).toHaveAccessibleName(/start a childcare enquiry/i);
  await page.locator('[data-invitation-open]').tap();
  await expect(page.locator('[data-invitation]')).toHaveAttribute('data-state', 'open', { timeout: 3000 });
  const form = page.locator('[data-invitation] form');
  await form.getByLabel("I’m attending as a guest", { exact: true }).tap();
  await expect(form.locator('.who-note')).toContainText("doesn’t mean a place is available");
  await form.getByLabel('Your name').fill('Sam Example');
  await form.getByLabel('Email address').fill('sam@example.com');
  await form.getByRole('button', { name: /send your enquiry/i }).tap();
  await expect(page.locator('[data-invitation] [data-enquiry-result]')).toContainText('check the arrangements with whoever is organising the wedding');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('Grow family: sister links go to the approved preview addresses, and the relationship is marked proposed', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const path of ['/designed', '/designed/our-childcare', '/designed/enquire']) {
    await page.goto(path + '?view=clean'); // proposed wording must survive the clean view too
    const footer = page.locator('.footer-family');
    await expect(footer.locator('a[data-cross-site="grow"]')).toHaveAttribute('href', 'https://gcw-grow-preview.vercel.app/');
    await expect(footer.locator('a[data-cross-site="cass"]')).toHaveAttribute('href', 'https://gcw-cass-preview.vercel.app/');
    await expect(footer).toContainText('proposed relationship, still to be confirmed');
  }
  await page.goto('/designed');
  const family = page.locator('.family');
  await expect(family.locator('h2')).toHaveText('Part of the Grow family');
  await expect(family.locator('.family-note')).toContainText('Proposed relationship, still to be confirmed');
  await expect(family.locator('.family-note [data-fact]')).toHaveAttribute('data-fact-status', 'proposed');
  await expect(family.locator('a[data-cross-site]')).toHaveCount(2);
});

// Client feedback revision (30 Nov): calendar, routing, services and the menu.
test('calendar: browse to a date, choose it, and it fills the date field without reserving anything', async ({ page }, info) => {
  await page.goto('/designed/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  const toggle = form.getByRole('button', { name: 'Check availability on the calendar' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(form.locator('.cal')).toBeVisible();
  await expect(form.locator('.cal')).toContainText('Demonstration dates only: not real availability or bookings');
  await expect(form.locator('.cal-key')).toContainText('Available for enquiry');
  await expect(form.locator('.cal-key')).toContainText('Availability unconfirmed');
  await expect(form.locator('.cal-key')).toContainText('Unavailable');
  await expect(form.getByRole('button', { name: 'Previous month' })).toBeDisabled(); // nothing in the past
  // Browse forward to June 2027 from whatever month it is today (the test used to assume November 2026).
  for (let i = 0; i < 24 && (await form.locator('.cal-title').textContent()) !== 'June 2027'; i++) await form.getByRole('button', { name: 'Next month' }).click();
  await expect(form.locator('.cal-title')).toHaveText('June 2027');
  await expect(form.locator('[data-day="2027-06-19"]')).toHaveAttribute('aria-label', /Unavailable/);
  await expect(form.locator('[data-day="2027-06-26"]')).toHaveAttribute('aria-label', /Availability unconfirmed/);
  await form.locator('[data-day="2027-06-19"]').click({ force: true });
  await expect(form.locator('input[name="date"]')).toHaveValue('');
  await form.locator('[data-day="2027-06-12"]').click();
  await expect(form.locator('input[name="date"]')).toHaveValue('2027-06-12');
  await expect(form.locator('.date-status')).toHaveText("Saturday 12 June 2027: available for enquiry. This doesn’t reserve the date.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('calendar: keyboard moves by day, week and month, and Enter chooses', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/designed/enquire');
  const form = page.locator('form[data-simulated-enquiry]');
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  await form.getByRole('button', { name: 'Check availability on the calendar' }).click();
  await form.locator('.cal-day[tabindex="0"]').focus();
  const start = await page.evaluate(() => document.activeElement.dataset.day);
  await page.keyboard.press('ArrowDown');
  const week = await page.evaluate(() => document.activeElement.dataset.day);
  expect(new Date(week) - new Date(start)).toBe(7 * 864e5);
  await page.keyboard.press('PageDown');
  await expect(form.locator('.cal-title')).not.toHaveText(new Date(start).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }));
  const chosen = await page.evaluate(() => document.activeElement.dataset.day);
  await page.keyboard.press('Enter');
  const state = await page.evaluate(() => document.activeElement.className);
  if (!/is-unavailable/.test(state)) await expect(form.locator('input[name="date"]')).toHaveValue(chosen);
  expect(await form.locator('.cal-day[tabindex="0"]').count()).toBe(1);
});

test('routing: booking enquiries go to Lesley, general ones to the Grow Childcare office (simulated)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const [label, expected] of [["We’re getting married", 'Lesley (wedding and event bookings)'], ["I’m attending as a guest", 'Lesley (wedding and event bookings)'], ['Other', 'the Grow Childcare office (general enquiries)']]) {
    await page.goto('/designed/enquire');
    const form = page.locator('form[data-simulated-enquiry]');
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel(label, { exact: true }).check();
    await form.getByLabel('Your name').fill('Sam Example');
    await form.getByLabel('Email address').fill('sam@example.com');
    await form.getByRole('button', { name: /send your enquiry/i }).click();
    await expect(page.locator('[data-enquiry-result] .ack')).toContainText(`would go to ${expected}`);
    await expect(page.locator('[data-enquiry-result] .ack')).toContainText('Nothing has been sent');
  }
});

test('our childcare: crèche and babysitting are separate, client facts are flagged, and no prices are published', async ({ page }) => {
  await page.goto('/designed/our-childcare');
  const compare = page.locator('#nanny-or-creche');
  await expect(compare).toContainText('Individual babysitting');
  await expect(compare).toContainText("isn’t covered by the crèche’s Care Inspectorate registration");
  for (const value of ['up to 32 children', '3 months to 12 years', 'CS2026000473']) {
    const f = compare.locator('[data-fact]', { hasText: value }).first();
    await expect(f).toHaveAttribute('data-fact-status', 'unverified');
    if (REVIEW_MARKERS) await expect(f.locator('.fact-flag')).toHaveText(/Unverified/);
    else await expect(f.locator('.fact-flag')).toHaveCount(0);
  }
  await expect(compare).toContainText('CS2026000473');
  const menu = page.locator('.menu-card');
  for (const o of ['Additional childcare practitioners', 'Teepee hire', 'Party bags', 'Additional toys, games and equipment']) await expect(menu).toContainText(o);
  await expect(page.locator('#collections')).toHaveCount(0); // review, 1 Dec: no tiers or collections
  await expect(page.locator('body')).not.toContainText('£');
});

// Client review (lead request, 30 Nov): nothing client-visible may carry internal provenance. Strict: no exemptions.
// 1) The built output (pages, sitemap, robots, svg, css, js, json) is scanned as files, so view-source, comments,
//    island props and every attribute (title, aria, alt, data-*) are covered.
// 2) The rendered pages are scanned too, after the enquiry form has hydrated, so text added by script is covered.
// 3) Every hover note on a flagged fact must be one of the four client wordings, or a pending fact's own request.
import fs from 'node:fs';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { clientSourceLabel, CLIENT_LABELS } from '../src/lib/client-labels.mjs';
import { PENDING } from '../src/lib/pendingFacts.ts';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
// Working vocabulary: the owner, briefs, builders, the source pack, the lead, Rhys, discovery notes, session IDs and
// working files. ("lead" alone is a normal word, so only its internal senses are listed.)
const INTERNAL_WORDS = /\b(owner|brief|builder|source pack|project lead|the lead|lead session|technical lead|rhys|discovery|session_[0-9a-z]+|FACTS-NEEDED|SHARED-REQUESTS|business\.ya?ml|routing\.ya?ml)\b|\.(md|ya?ml)\b/i;
// Register fact paths (grow.x, wedding_creche.x, client.x, cass.x) and conflict or decision IDs (C1, X2, D-01).
const INTERNAL_IDS = /(?<![\w.])(grow|wedding_creche|client|cass|tolra)\.[a-z][a-z_]*\b|\bconflict [A-Z]?\d+\b|\b(C\d{1,2}|X\d{1,2}|D-\d{2,3})\b/;
// Drawing geometry (SVG path data, in HTML or compiled into the scripts, and the date card's canvas Path2D, "C20 30") isn't text anyone reads; drop it before
// looking for IDs. A dotted name inside another (react.client.reference) isn't a fact path, hence the lookbehind.
const stripGeometry = (t) => t.replace(/\s(d|points|viewBox|transform)="[^"]*"/g, '').replace(/(Path2D\(|\bd:)`[^`]*`/g, '');
const internal = (t) => t.match(INTERNAL_WORDS) ?? stripGeometry(t).match(INTERNAL_IDS);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(nodePath.join(d, e.name)) : [nodePath.join(d, e.name)]));

test.describe('nothing internal reaches the client', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'one viewport is enough'));

  test('built output: pages, sitemap, robots, svg, css, js and json carry no provenance, fact paths or conflict IDs', () => {
    const files = walk(DIST).filter((f) => /\.(html|xml|txt|svg|json|webmanifest|css|js|mjs)$/.test(f));
    expect(files.filter((f) => f.endsWith('.html')).length).toBeGreaterThanOrEqual(15);
    const hits = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      const m = internal(text);
      if (m) { const at = text.indexOf(m[0]); hits.push(`${nodePath.relative(DIST, f)}: "${m[0]}" near "${text.slice(Math.max(0, at - 50), at + 60).replace(/\s+/g, ' ')}"`); }
    }
    expect(hits, hits.join('\n')).toEqual([]);
  });

  test('HTML comments in the built pages are only the framework markers', () => {
    for (const f of walk(DIST).filter((x) => x.endsWith('.html'))) {
      for (const m of fs.readFileSync(f, 'utf8').matchAll(/<!--([\s\S]*?)-->/g)) expect(m[1].trim(), nodePath.relative(DIST, f)).toMatch(/^(astro:[a-z-]+|\[if [^\]]+\][\s\S]*|)$/);
    }
  });

  test('rendered pages: visible text, comments and every attribute, including data-*, after hydration', async ({ page }) => {
    const found = [];
    for (const url of ['/', '/enquiry-simulated', '/404', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`, `/${v}?view=notes`, `/${v}/enquire?view=notes`])]) {
      await page.goto(url);
      if (url.includes('/enquire')) { await page.locator('form[data-hydrated="true"]').waitFor(); await page.getByLabel("I’m attending as a guest", { exact: true }).check(); }
      const items = await page.evaluate(() => {
        const out = [];
        const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (n.parentElement && /^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) && n.parentElement.type !== 'application/ld+json') continue;
          const t = n.textContent.trim(); if (t) out.push({ where: n.nodeType === 8 ? 'comment' : 'text', t });
        }
        for (const el of document.querySelectorAll('*')) {
          if (el.closest('svg') && !['title', 'desc'].includes(el.tagName.toLowerCase()) && el.tagName.toLowerCase() !== 'svg') continue; // geometry
          for (const a of el.getAttributeNames()) {
            if (a === 'style' || a === 'class' || a === 'd' || a === 'viewbox') continue;
            if (a === 'title' || a === 'alt' || a === 'placeholder' || a === 'content' || a.startsWith('aria-') || a.startsWith('data-') || a === 'value' || a === 'name' || a === 'id' || a === 'href' || a === 'props') {
              const v = el.getAttribute(a); if (v) out.push({ where: `${el.tagName.toLowerCase()}[${a}]`, t: v });
            }
          }
        }
        return out;
      });
      for (const i of items) {
        const m = internal(i.t);
        if (m) found.push(`${url} ${i.where}: "${m[0]}" in ${i.t.slice(0, 90)}`);
      }
    }
    expect(found, found.join('\n')).toEqual([]);
  });

  test('every hover note on a flagged fact is client wording', async ({ page }) => {
    markersOnly();
    const pending = Object.values(PENDING).map((f) => f.source);
    const seen = new Set();
    for (const url of ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`])]) {
      await page.goto(url);
      const notes = await page.locator('.fact-flag').evaluateAll((els) => els.map((e) => e.getAttribute('title')));
      for (const t of notes) { expect(t, `${url}: every flag explains itself`).toBeTruthy(); expect([...CLIENT_LABELS, ...pending], `${url}: "${t}"`).toContain(t); seen.add(t); }
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  test('the label rule: internal sources never come through', () => {
    for (const src of ['owner brief, subject to approval', 'source pack Rev 1, Grow builder.md', 'live site says 7.30am. Conflict C1.', 'discovery call notes', 'facts/business.yaml']) expect(CLIENT_LABELS).toContain(clientSourceLabel({ status: 'proposed', source: src }));
    expect(clientSourceLabel({ status: 'missing', source: null })).toBe('Not supplied yet. Please provide this.');
    expect(clientSourceLabel({ status: 'conflict', source: 'C3 in brief' })).toBe('Your current website gives different answers. Please confirm which is right.');
    expect(clientSourceLabel({ status: 'unverified', source: 'live site, 2026' })).toBe('Taken from your current website. Please confirm it is still correct.');
  });
});
