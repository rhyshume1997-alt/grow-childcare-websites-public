// The build switch. A normal build stays a simulation (the browser suite in tests/ covers it). A build made with
// WEDDING_ENQUIRY_LIVE=1 gives the live form on every version, with no key, setting name or mailbox in any built file, and the
// form posts the date and the services chosen to /api/enquiry. The handler is mocked in the browser: nothing is sent.
// Run with: node --test apps/wedding-creche/test/*.test.mjs (it builds the site once into a temporary folder).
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

test('build switch: WEDDING_ENQUIRY_LIVE=1 gives the live form everywhere, leaks nothing, and posts the date and services', { timeout: 240_000 }, async () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'wcs-live-'));
  let server;
  try {
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, WEDDING_ENQUIRY_LIVE: '1' }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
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
      assert.doesNotMatch(t, /RESEND|WEDDING_ENQUIRY|re_[A-Za-z0-9]{10,}|wedding-director"\s*:\s*"[^"]*@/, `${f}: no key, setting name or mailbox`);
    }

    // In a browser, against a mocked handler.
    const port = 4390 + Math.floor(Math.random() * 50);
    server = spawn(process.execPath, [path.join(repo, 'packages/testing/scripts/static-server.mjs'), outDir, String(port)], { stdio: 'ignore' });
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((ok) => setTimeout(ok, 100)); } }
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const posted = [];
      let answer = { status: 200, body: { ok: true, label: 'Lesley (wedding and event bookings)', acknowledged: false } };
      await page.route('**/api/enquiry', async (route) => { posted.push(route.request().postDataJSON()); await route.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) }); });
      const fill = async () => {
        await page.goto(`${base}/designed/enquire`);
        const form = page.locator('form[data-live-enquiry]');
        await assert.doesNotReject(form.waitFor());
        await page.waitForSelector('form[data-hydrated="true"]');
        await form.getByLabel('We’re getting married', { exact: true }).check();
        await form.locator('input[name="date"]').fill('2027-06-12');
        await form.getByLabel('Starter package').check();
        await form.getByLabel('Teepee hire').check();
        await form.getByLabel('Ceremony').check();
        await form.getByLabel('Wedding breakfast').check();
        await form.getByLabel('Your name').fill('Test Couple');
        await form.getByLabel('Email address').fill('couple@example.test');
        await form.getByRole('button', { name: 'Send your enquiry' }).click();
        return form;
      };
      await fill();
      await page.locator('[data-enquiry-result] .ack').waitFor();
      assert.equal(posted.length, 1);
      const sent = posted[0];
      assert.equal(sent.date, '2027-06-12'); assert.deepEqual(sent.services, ['starter', 'teepee']); assert.deepEqual(sent.moments, ['ceremony', 'breakfast']);
      assert.equal(sent.enquirer, 'couple'); assert.equal(sent.route, 'wedding-director'); assert.equal(sent.company_website, '');
      const thanks = await page.locator('[data-enquiry-result]').innerText();
      assert.match(thanks, /We have passed your enquiry to Lesley \(wedding and event bookings\)\. Nothing is booked and there is nothing to pay\./);
      assert.doesNotMatch(thanks, /Simulation|would go to/);

      // The handler says it wasn't sent: the visitor is told, and nothing they typed is lost.
      answer = { status: 502, body: { ok: false, reason: 'send_failed' } };
      const form = await fill();
      await page.locator('.send-error').waitFor({ state: 'visible' });
      assert.match(await page.locator('.send-error').innerText(), /Sorry, that didn’t send/);
      assert.equal(await form.getByLabel('Your name').inputValue(), 'Test Couple');
      assert.equal(await page.locator('[data-enquiry-result] .ack').count(), 0);
    } finally { await browser.close(); }
  } finally {
    server?.kill();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
