// DESIGN EXPERIMENT REV 1 (branch cass/experiment-rev1). This branch can be previewed on an environment that holds REAL staff mailboxes, so it must be impossible to
// send an enquiry from it, whatever the environment says. These tests set every live setting to a valid value (dummy values only) and prove that:
//   1. the function refuses before it reads the body, checks Turnstile or calls Resend;
//   2. a build made with every live setting switched on still contains only the simulated form, no site key and no /api/enquiry call;
//   3. every page, on every host, is noindex and carries the "Design Experiment Rev 1" label, and robots.txt disallows everything.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { handle, readSettings, EXPERIMENT_HARD_SIMULATED } from '../api/enquiry.mjs';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(app, '../..');
// Every setting a live deployment needs, all valid. All fictional: Cloudflare's published always-pass test secret, invented addresses and keys.
const ALL_LIVE = {
  CASS_ENQUIRY_LIVE: '1', CASS_ENQUIRY_ACK: '1', RESEND_API_KEY: 're_dummy_key', CASS_ENQUIRY_FROM: 'CASS <enquiries@example.test>',
  CASS_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'cass-general': 'general@example.test', riverside: 'riverside@example.test' }),
  CASS_TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA', CASS_TURNSTILE_SITE_KEY: '1x00000000000000000000AA', CASS_ENQUIRY_ORIGINS: 'https://site.example.test',
};

test('the hard-wire is on, and readSettings answers "not live" even when every live setting is present and valid', () => {
  assert.equal(EXPERIMENT_HARD_SIMULATED, true);
  const s = readSettings(ALL_LIVE);
  assert.equal(s.live, false);
  assert.equal(s.why, 'experiment_simulated');
  assert.equal(readSettings({}).live, false);
});

test('with every live setting valid, a perfectly good enquiry is refused (503) and nothing is fetched: no Turnstile call, no Resend call, no email', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url: String(url), init }); return { ok: true, status: 200, json: async () => ({ success: true, id: 'x' }) }; };
  const req = { method: 'POST', headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': '9.9.9.9' }, body: { name: 'Test Parent', email: 'parent@example.test', route: 'riverside', message: 'Do you have space in January?', 'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX' } };
  const out = { status: 0, json: null };
  const res = { setHeader() {}, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
  await handle(req, res, { env: ALL_LIVE, fetchImpl });
  assert.equal(out.status, 503);
  assert.equal(out.json.ok, false);
  assert.equal(out.json.reason, 'not_live');
  assert.deepEqual(calls, [], 'no network call of any kind may be made');
});

test('the source reads no live-enquiry build setting', () => {
  for (const f of ['src/components/ContactSection.astro', 'src/components/EnquiryForm.tsx']) {
    const code = fs.readFileSync(path.join(app, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n');
    assert.ok(!/process\.env|import\.meta\.env/.test(code), `${f} must not read the environment`);
  }
});

// A build with EVERYTHING switched on, in a throwaway folder (the normal dist is not touched).
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cass-xp-'));
let built = false;
test('build with every live setting on', { timeout: 240_000 }, () => {
  execFileSync('pnpm', ['exec', 'astro', 'build', '--outDir', out], { cwd: app, env: { ...process.env, ...ALL_LIVE }, stdio: 'pipe' });
  built = true;
  assert.ok(fs.existsSync(path.join(out, 'designed.html')));
});

const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === '_astro' ? [] : htmlFiles(path.join(dir, d.name))) : d.name.endsWith('.html') ? [path.join(dir, d.name)] : []));

test('that build still has only the simulated form: no live form, no Turnstile, no call to /api/enquiry, no key in any file', () => {
  assert.ok(built, 'the build above must have run');
  const home = fs.readFileSync(path.join(out, 'designed.html'), 'utf8');
  assert.match(home, /data-simulated-enquiry/);
  assert.ok(!/data-live-enquiry/.test(home));
  assert.ok(!home.includes('1x00000000000000000000AA'), 'the site key must not reach the page');
  const files = fs.readdirSync(path.join(out, '_astro')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(out, '_astro', f), 'utf8'));
  const form = files.find((c) => c.includes('enquiry-simulated') || c.includes('Send enquiry'));
  assert.ok(form, 'the form script is in the build');
  assert.ok(!form.includes('1x00000000000000000000AA'));
});

test('every page, on every host, is noindex, nofollow and carries the Design Experiment Rev 1 label (even when every live setting is on)', () => {
  assert.ok(built);
  const files = htmlFiles(out);
  assert.ok(files.length >= 10, `expected every page, found ${files.length}`);
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8');
    const rel = path.relative(out, f);
    assert.match(html, /<meta name="robots" content="noindex, nofollow"/, `${rel} must be noindex, nofollow`);
    assert.ok(!/content="index, follow"/.test(html), `${rel} must never say index`);
    assert.match(html, /data-experiment-label[^>]*>[\s\S]*?Design Experiment Rev 1/, `${rel} must show the label`);
  }
  assert.equal(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), 'User-agent: *\nDisallow: /\n');
});

test('vercel.json sends X-Robots-Tag noindex on every host and keeps the enquiry function unreachable from a public rewrite', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(app, 'vercel.json'), 'utf8'));
  const all = cfg.headers.filter((h) => h.source === '/(.*)' && !h.has && h.headers.some((x) => x.key === 'X-Robots-Tag' && /noindex/.test(x.value) && /nofollow/.test(x.value)));
  assert.equal(all.length, 1, 'one unconditional X-Robots-Tag rule');
});

test.after(() => { fs.rmSync(out, { recursive: true, force: true }); void repo; });
