// Design Experiment Rev 1 (docs/EXPERIMENT-REV1.md): this branch can't send, store or book anything, and can't be indexed, whatever the
// environment says. Dummy values only. Replaces enquiry-live-build.test.mjs, whose live builds this branch no longer makes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import enquiry from '../api/enquiry.mjs';
import availability from '../api/availability.mjs';
import admin from '../api/admin.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const repo = path.resolve(app, '../..');
// Every switch this site has ever had, on, with dummy values
const ALL_ON = {
  WEDDING_ENQUIRY_LIVE: '1', WEDDING_ENQUIRY_ACK: '1', RESEND_API_KEY: 'dummy-resend-key', WEDDING_ENQUIRY_FROM: 'WCS <enquiries@example.test>',
  WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'wedding-director': 'director@example.test', 'wedding-general': 'office@example.test' }),
  WEDDING_TURNSTILE_SITE_KEY: '1x00000000000000000000AA', WEDDING_TURNSTILE_SECRET_KEY: 'dummy-ts-secret',
  WCS_TURNSTILE_SITE_KEY: '1x00000000000000000000AA', WCS_TURNSTILE_SECRET_KEY: 'dummy-ts-secret', WCS_BOOKINGS_LIVE: '1', PUBLIC_WCS_BOOKINGS_LIVE: '1',
  KV_REST_API_URL: 'https://store.example.test', KV_REST_API_TOKEN: 'dummy-token', ADMIN_PASSWORD: 'dummy-password', ADMIN_SESSION_SECRET: 'x'.repeat(40),
};
const fakeRes = () => { const out = { status: 0, headers: {}, body: '' }; return [out, { setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; }, set statusCode(v) { out.status = v; }, end: (b) => { out.body = b ?? ''; } }]; };
const req = (method, url, body) => ({ method, url, body, headers: { host: 'site.example.test', origin: 'https://site.example.test', 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.5' } });
const goodEnquiry = { name: 'Test Couple', email: 'couple@example.test', enquirer: 'couple', date: '2027-06-12', venue: 'A Venue', 'cf-turnstile-response': 'tok' };

test('the deployed functions ignore every live setting and make no network request', async () => {
  const saved = { ...process.env };
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (...a) => { calls.push(a); return { ok: true, status: 200, json: async () => ({ success: true }) }; };
  Object.assign(process.env, ALL_ON);
  try {
    let [out, res] = fakeRes();
    await enquiry(req('POST', '/api/enquiry', goodEnquiry), res);
    assert.equal(out.status, 503);
    assert.equal(JSON.parse(out.body).reason, 'not_live');
    [out, res] = fakeRes();
    await availability(req('GET', '/api/availability'), res);
    assert.equal(out.status, 503);
    [out, res] = fakeRes();
    await admin(req('GET', '/api/admin?action=session'), res);
    assert.deepEqual(JSON.parse(out.body), { setup: false, signedIn: false });
    [out, res] = fakeRes();
    await admin(req('POST', '/api/admin?action=login', { password: 'dummy-password' }), res);
    assert.equal(out.status, 503);
    assert.equal(out.headers['set-cookie'], undefined);
    assert.equal(calls.length, 0, 'no request to Resend, Cloudflare or the store');
  } finally {
    globalThis.fetch = realFetch;
    for (const k of Object.keys(ALL_ON)) if (!(k in saved)) delete process.env[k]; else process.env[k] = saved[k];
  }
});

test('a build with every switch on is still the simulation, labelled, noindex and closed to crawlers on every page', { timeout: 240_000 }, async () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'wcs-xp-'));
  const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, ...ALL_ON }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  let server;
  try {
    const pages = fs.readdirSync(outDir, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
    assert.ok(pages.length >= 15);
    for (const f of pages) {
      const html = fs.readFileSync(path.join(outDir, f), 'utf8');
      assert.match(html, /data-experiment-label[^>]*>[\s\S]*?Design Experiment Rev 1/, `${f}: label`);
      assert.match(html, /<meta name="robots" content="noindex/, `${f}: noindex`);
      assert.doesNotMatch(html, /data-live-enquiry/, `${f}: no live form`);
      assert.doesNotMatch(html, /challenges\.cloudflare\.com/, `${f}: no Turnstile`);
    }
    for (const f of ['index.html', 'mix/enquire.html', 'mix.html']) assert.match(fs.readFileSync(path.join(outDir, f), 'utf8'), /data-simulated-enquiry/, `${f}: simulated form`);
    assert.match(fs.readFileSync(path.join(outDir, 'enquiry-simulated.html'), 'utf8'), /Enquiries from this form are simulated/);
    assert.match(fs.readFileSync(path.join(outDir, 'robots.txt'), 'utf8'), /^Disallow: \/\s*$/m);
    for (const f of fs.readdirSync(outDir, { recursive: true }).map(String).filter((x) => /\.(js|html)$/.test(x))) {
      assert.doesNotMatch(fs.readFileSync(path.join(outDir, f), 'utf8'), /dummy-|1x00000000000000000000AA|example\.test/, `${f}: no setting value`);
    }

    // In a browser: sending posts nothing to the API and never asks for live availability.
    const port = 4440 + Math.floor(Math.random() * 40);
    server = spawn(process.execPath, [path.join(repo, 'packages/testing/scripts/static-server.mjs'), outDir, String(port)], { stdio: 'ignore' });
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((ok) => setTimeout(ok, 100)); } }
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const asked = [];
      await page.route('**/api/**', (route) => { asked.push(route.request().url()); return route.fulfill({ status: 500, body: '' }); });
      await page.route('https://challenges.cloudflare.com/**', (route) => { asked.push(route.request().url()); return route.abort(); });
      await page.goto(`${base}/`);
      await page.waitForSelector('#enquire form[data-hydrated="true"]');
      const form = page.locator('#enquire form');
      await form.getByLabel('Your name').fill('Test Couple');
      await form.getByLabel('Email address').fill('couple@example.test');
      await form.getByRole('button', { name: /send/i }).click();
      await page.locator('[data-enquiry-result]').getByText(/Simulation only\. Nothing has been sent/).waitFor();
      assert.deepEqual(asked, [], 'no request to /api or Cloudflare');
    } finally { await browser.close(); }
  } finally { server?.kill(); fs.rmSync(outDir, { recursive: true, force: true }); }
});
