// The build switch. A normal build stays a simulation (the browser suite in tests/ covers it). A build made with
// WEDDING_ENQUIRY_LIVE=1 gives the live form on every version, with no key, setting name or mailbox in any built file, and the
// form posts the date and the services chosen to /api/enquiry. With WEDDING_TURNSTILE_SITE_KEY too, the form shows Cloudflare's
// spam check. The handler and Cloudflare's script are both stand-ins in the browser: nothing is sent and nothing reaches Cloudflare.
// Run with: node --test apps/wedding-creche/test/*.test.mjs (it builds the site twice into temporary folders).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const app = fileURLToPath(new URL('..', import.meta.url));
const repo = path.resolve(app, '../..');
const read = (f) => fs.readFileSync(f, 'utf8');
const TEST_SITE_KEY = '1x00000000000000000000AA'; // Cloudflare's published test site key (always passes)
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js';

function build(env) {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'wcs-live-'));
  const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, ...env }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return outDir;
}
async function serve(outDir) {
  const port = 4390 + Math.floor(Math.random() * 50);
  const server = spawn(process.execPath, [path.join(repo, 'packages/testing/scripts/static-server.mjs'), outDir, String(port)], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((ok) => setTimeout(ok, 100)); } }
  return { base, stop: () => server.kill() };
}
// A stand-in for the handler: records what the form posts and answers as told.
async function mockHandler(page) {
  const state = { posted: [], answer: { status: 200, body: { ok: true, label: 'Lesley (wedding and event bookings)', acknowledged: false } } };
  await page.route('**/api/enquiry', async (route) => { state.posted.push(route.request().postDataJSON()); await route.fulfill({ status: state.answer.status, contentType: 'application/json', body: JSON.stringify(state.answer.body) }); });
  return state;
}
async function fillAndSend(page, base) {
  await page.goto(`${base}/designed/enquire`);
  const form = page.locator('form[data-live-enquiry]');
  await page.waitForSelector('form[data-hydrated="true"]');
  await form.getByLabel('We’re getting married', { exact: true }).check();
  await form.locator('input[name="date"]').fill('2027-06-12');
  await form.getByLabel('Starter package').check();
  await form.getByLabel('Teepee hire').check();
  await form.getByLabel('Ceremony').check();
  await form.getByLabel('Wedding breakfast').check();
  await form.getByLabel('Your name').fill('Test Couple');
  await form.getByLabel('Email address').fill('couple@example.test');
  return form;
}

test('build switch: WEDDING_ENQUIRY_LIVE=1 gives the live form everywhere, leaks nothing, and posts the date and services (no Turnstile keys)', { timeout: 240_000 }, async () => {
  const outDir = build({ WEDDING_ENQUIRY_LIVE: '1', WEDDING_TURNSTILE_SITE_KEY: '' });
  let server;
  try {
    for (const f of ['plain/enquire.html', 'designed/enquire.html', 'mix/enquire.html', 'designed.html', 'index.html']) {
      const html = read(path.join(outDir, f));
      assert.match(html, /data-live-enquiry/, `${f}: live form`);
      assert.doesNotMatch(html, /data-simulated-enquiry/, `${f}: not the simulation`);
      assert.doesNotMatch(html, /This form is a simulation/, `${f}: no simulation note`);
    }
    assert.match(read(path.join(outDir, 'enquiry-simulated.html')), /Without JavaScript this form can’t send an enquiry/);
    const js = fs.readdirSync(path.join(outDir, '_astro')).filter((x) => x.endsWith('.js')).map((x) => read(path.join(outDir, '_astro', x))).join('\n');
    assert.match(js, /\/api\/enquiry/, 'the form posts to the handler');
    for (const f of fs.readdirSync(outDir, { recursive: true }).filter((x) => /\.(html|js|css|txt|xml|json)$/.test(String(x)))) {
      const t = read(path.join(outDir, String(f)));
      assert.doesNotMatch(t, /RESEND|WEDDING_ENQUIRY|WEDDING_TURNSTILE|re_[A-Za-z0-9]{10,}|wedding-director"\s*:\s*"[^"]*@/, `${f}: no key, setting name or mailbox`);
    }

    server = await serve(outDir);
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const cloudflare = [];
      page.on('request', (r) => { if (r.url().includes('cloudflare')) cloudflare.push(r.url()); });
      const handler = await mockHandler(page);
      const form = await fillAndSend(page, server.base);
      assert.equal(await page.locator('[data-turnstile-field]').count(), 0, 'no spam check without a site key');
      await form.getByRole('button', { name: 'Send your enquiry' }).click();
      await page.locator('[data-enquiry-result] .ack').waitFor();
      assert.equal(handler.posted.length, 1);
      const sent = handler.posted[0];
      assert.equal(sent.date, '2027-06-12'); assert.deepEqual(sent.services, ['starter', 'teepee']); assert.deepEqual(sent.moments, ['ceremony', 'breakfast']);
      assert.equal(sent.enquirer, 'couple'); assert.equal(sent.route, 'wedding-director'); assert.equal(sent.company_website, '');
      assert.equal('cf-turnstile-response' in sent, false);
      const thanks = await page.locator('[data-enquiry-result]').innerText();
      assert.match(thanks, /We have passed your enquiry to Lesley \(wedding and event bookings\)\. Nothing is booked yet\./); assert.match(thanks, /We’ll be in touch to confirm your date\./); assert.doesNotMatch(thanks, /xero|invoic|nothing to pay/i);
      assert.doesNotMatch(thanks, /Simulation|would go to/);

      // The handler says it wasn't sent: the visitor is told, and nothing they typed is lost.
      handler.answer = { status: 502, body: { ok: false, reason: 'send_failed' } };
      const again = await fillAndSend(page, server.base);
      await again.getByRole('button', { name: 'Send your enquiry' }).click();
      await page.locator('.send-error').waitFor({ state: 'visible' });
      assert.match(await page.locator('.send-error').innerText(), /Sorry, that didn’t send/);
      assert.equal(await again.getByLabel('Your name').inputValue(), 'Test Couple');
      assert.deepEqual(cloudflare, [], 'nothing is loaded from Cloudflare without a site key');
    } finally { await browser.close(); }
  } finally {
    server?.stop();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('Turnstile: with a site key the live form loads Cloudflare’s script, sends the token, resets after a failed send, and says so if the script is blocked', { timeout: 240_000 }, async () => {
  const outDir = build({ WEDDING_ENQUIRY_LIVE: '1', WEDDING_TURNSTILE_SITE_KEY: TEST_SITE_KEY });
  let server;
  try {
    for (const f of fs.readdirSync(outDir, { recursive: true }).filter((x) => /\.(html|js)$/.test(String(x)))) {
      assert.doesNotMatch(read(path.join(outDir, String(f))), /WEDDING_TURNSTILE|0000000000000000000000000000000AA/, `${f}: no setting name and no secret`);
    }
    server = await serve(outDir);
    const browser = await chromium.launch();
    try {
      // Cloudflare's script, stood in for: it adds a hidden cf-turnstile-response input and "solves" at once; reset() issues a new token.
      const fakeScript = `window.turnstile = { n: 0, resets: 0, opts: null, input: null,
        render(el, o) { this.opts = o; el.dataset.sitekey = o.sitekey; const i = document.createElement('input'); i.type = 'hidden'; i.name = o['response-field-name']; el.appendChild(i); this.input = i; this.solve(); return 'w1'; },
        solve() { this.input.value = 'XXXX.DUMMY.TOKEN.' + (++this.n); setTimeout(() => this.opts.callback(this.input.value), 10); },
        reset(id) { this.resets++; this.input.value = ''; this.solve(); } };`;
      const page = await browser.newPage();
      const scripts = [];
      await page.route(`${SCRIPT}*`, (route) => { scripts.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'text/javascript', body: fakeScript }); });
      const handler = await mockHandler(page);
      let form = await fillAndSend(page, server.base);
      await page.locator('[data-turnstile-field] input[name="cf-turnstile-response"]').waitFor({ state: 'attached' });
      assert.deepEqual(scripts, [`${SCRIPT}?render=explicit`], 'only Cloudflare’s script, explicit render, loaded once');
      assert.equal(await page.locator('[data-turnstile-field] .turnstile').getAttribute('data-sitekey'), TEST_SITE_KEY);

      // First send fails at the handler (the check failed there): the widget is reset and the visitor is told plainly.
      handler.answer = { status: 403, body: { ok: false, reason: 'challenge' } };
      await page.waitForFunction(() => window.turnstile?.n >= 1);
      await form.getByRole('button', { name: 'Send your enquiry' }).click();
      await page.locator('.send-error').waitFor({ state: 'visible' });
      assert.match(await page.locator('.send-error').innerText(), /The spam check didn’t work/);
      assert.equal(handler.posted[0]['cf-turnstile-response'], 'XXXX.DUMMY.TOKEN.1');
      assert.equal(await page.evaluate(() => window.turnstile.resets), 1, 'reset after a failed send');

      // Second send, with the fresh token, goes through.
      handler.answer = { status: 200, body: { ok: true, label: 'Lesley (wedding and event bookings)', acknowledged: false } };
      await page.waitForFunction(() => window.turnstile.n >= 2);
      await form.getByRole('button', { name: 'Send your enquiry' }).click();
      await page.locator('[data-enquiry-result] .ack').waitFor();
      assert.equal(handler.posted[1]['cf-turnstile-response'], 'XXXX.DUMMY.TOKEN.2', 'a new token each time');

      // Script blocked: a plain message, and nothing is posted, including when the form is sent from the keyboard.
      const blocked = await browser.newPage();
      await blocked.route(`${SCRIPT}*`, (route) => route.abort());
      const blockedHandler = await mockHandler(blocked);
      form = await fillAndSend(blocked, server.base);
      await blocked.locator('[data-check-error]').waitFor();
      assert.match(await blocked.locator('[data-check-error]').innerText(), /The spam check couldn’t load/);
      await form.getByLabel('Email address').focus();
      await blocked.keyboard.press('Enter');
      await blocked.locator('.send-error').waitFor({ state: 'visible' });
      assert.match(await blocked.locator('.send-error').innerText(), /couldn’t load/);
      assert.equal(blockedHandler.posted.length, 0, 'nothing is sent without the check');
    } finally { await browser.close(); }
  } finally {
    server?.stop();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

// The booking system switch (docs/BOOKINGS.md). The calendar asks /api/availability (a stand-in here) and shows Limited and Booked days;
// if that fails it keeps the sample dates. No private setting name reaches any built file, and the bookings page is built but noindex.
test('bookings switch: WCS_BOOKINGS_LIVE=1 shows live Limited and Booked days, falls back to the sample, and leaks no setting', { timeout: 240_000 }, async () => {
  const outDir = build({ WCS_BOOKINGS_LIVE: '1', WEDDING_ENQUIRY_LIVE: '', WCS_TURNSTILE_SITE_KEY: '', WEDDING_TURNSTILE_SITE_KEY: '' });
  let server;
  try {
    for (const f of fs.readdirSync(outDir, { recursive: true }).filter((x) => /\.(html|js|css|txt|xml|json)$/.test(String(x)))) {
      assert.doesNotMatch(read(path.join(outDir, String(f))), /ADMIN_PASSWORD|ADMIN_SESSION_SECRET|KV_REST_API|UPSTASH_REDIS|WCS_TURNSTILE_SECRET|WCS_BOOKINGS_LIVE/, `${f}: no setting name`);
    }
    assert.match(read(path.join(outDir, 'admin.html')), /<meta name="robots" content="noindex/);
    assert.doesNotMatch(read(path.join(outDir, 'sitemap.xml')), /admin/);
    server = await serve(outDir);
    const browser = await chromium.launch();
    try {
      const t = new Date();
      const day = (n) => { const d = new Date(t.getFullYear(), t.getMonth() + 1, n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
      const open = async (answer) => {
        const page = await browser.newPage();
        const asked = [];
        await page.route('**/api/availability', (route) => { asked.push(route.request().method()); return route.fulfill(answer); });
        await page.goto(`${server.base}/`);
        const cal = page.locator('#book-your-date .cal');
        await cal.waitFor();
        await page.waitForFunction(() => document.querySelector('#enquire form')?.getAttribute('data-hydrated') === 'true');
        return { page, cal, asked };
      };
      // Live: one Limited day and one Booked day next month.
      const live = await open({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, dates: { [day(10)]: 'limited', [day(17)]: 'booked', 'not-a-date': 'booked', [day(20)]: 'secret' } }) });
      await live.page.waitForFunction(() => /Limited/.test(document.querySelector('#book-your-date .cal-key')?.textContent ?? ''));
      assert.deepEqual(live.asked, ['GET']);
      assert.match(await live.cal.locator('.cal-key').innerText(), /Available[\s\S]*Limited[\s\S]*Booked/);
      assert.equal(await live.cal.getByText('Demonstration dates only').count(), 0, 'no demonstration note on live data');
      await live.cal.getByRole('button', { name: 'Next month' }).click();
      assert.match(await live.cal.locator(`[data-day="${day(10)}"]`).getAttribute('class'), /is-unconfirmed/);
      assert.match(await live.cal.locator(`[data-day="${day(17)}"]`).getAttribute('class'), /is-unavailable/);
      assert.equal(await live.cal.locator(`[data-day="${day(17)}"]`).getAttribute('aria-disabled'), 'true', 'a booked day can’t be chosen');
      assert.match(await live.cal.locator(`[data-day="${day(20)}"]`).getAttribute('class'), /is-available/, 'an unknown state is ignored');
      await live.page.close();

      // The store unreachable (503): the sample dates and their key stay.
      const down = await open({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false }) });
      await down.page.waitForTimeout(300);
      assert.deepEqual(down.asked, ['GET']);
      assert.match(await down.cal.locator('.cal-key').innerText(), /Unconfirmed/);
      assert.doesNotMatch(await down.cal.locator('.cal-key').innerText(), /Limited/);
      assert.equal(await down.cal.getByText('Demonstration dates only').count(), 1, 'the sample keeps its note');
      await down.page.close();
    } finally { await browser.close(); }
  } finally { server?.stop(); fs.rmSync(outDir, { recursive: true, force: true }); }
});
