// The live enquiry handler (api/enquiry.mjs), tested with a fake Resend: nothing here touches the network or sends an email.
// Every address and name below is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, readSettings, buildEmails } from '../api/enquiry.mjs';

const ROUTES = { 'cass-general': 'general@example.test', riverside: 'riverside@example.test', giffnock: 'giffnock@example.test' };
const ENV = { CASS_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', CASS_ENQUIRY_FROM: 'CASS <enquiries@example.test>', CASS_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES) };
const goodBody = { name: 'Test Parent', email: 'parent@example.test', route: 'riverside', message: 'Do you have space in January?' };

function call(body, { env = ENV, method = 'POST', headers = {}, fetchImpl, now = 1_000_000, ip = '1.1.1.1' } = {}) {
  const sent = [];
  const fakeFetch = fetchImpl ?? (async (url, init) => { sent.push({ url, init, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; });
  const req = { method, headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip, ...headers }, body };
  const out = { status: 0, headers: {}, json: null };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
  return handle(req, res, { env, fetchImpl: fakeFetch, now }).then(() => ({ ...out, sent }));
}

test('it is off unless every setting is present: nothing is sent and the answer is "not live"', async () => {
  for (const drop of ['CASS_ENQUIRY_LIVE', 'RESEND_API_KEY', 'CASS_ENQUIRY_FROM', 'CASS_ENQUIRY_ROUTES_JSON']) {
    const env = { ...ENV }; delete env[drop];
    const r = await call(goodBody, { env });
    assert.equal(r.status, 503, drop); assert.equal(r.json.reason, 'not_live'); assert.equal(r.sent.length, 0);
  }
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_LIVE: 'true' }).live, false, 'only "1" switches it on');
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_ROUTES_JSON: JSON.stringify({ 'cass-general': 'not an address' }) }).live, false);
  assert.equal(readSettings({ ...ENV, CASS_ENQUIRY_ROUTES_JSON: JSON.stringify({ ...ROUTES, recruitment: 'hr@example.test' }) }).live, false, 'there is no recruitment route');
});

test('a good enquiry sends the team an email (Reply-To is the parent) and the parent one "we have it" email, to the right mailbox', async () => {
  const r = await call(goodBody);
  assert.equal(r.status, 200); assert.equal(r.json.ok, true);
  assert.equal(r.sent.length, 2);
  for (const s of r.sent) { assert.equal(s.url, 'https://api.resend.com/emails'); assert.equal(s.init.headers.Authorization, 'Bearer test-key'); assert.ok(s.init.headers['Idempotency-Key']); assert.equal(s.body.from, ENV.CASS_ENQUIRY_FROM); }
  const [team, parent] = r.sent.map((s) => s.body);
  assert.deepEqual(team.to, ['riverside@example.test']); assert.equal(team.reply_to, 'parent@example.test');
  assert.match(team.text, /Do you have space in January\?/); assert.match(team.subject, /Riverside/);
  assert.deepEqual(parent.to, ['parent@example.test']); assert.equal(parent.reply_to, 'riverside@example.test');
  assert.match(parent.text, /not a booking confirmation/); assert.doesNotMatch(parent.text, /Do you have space/, 'the message is not echoed back');
});

test('an unknown or missing service goes to general enquiries, and a service with no mailbox set falls back to general too', async () => {
  for (const route of ['nonsense', '', undefined, 'holiday-club', 'recruitment']) {
    const r = await call({ ...goodBody, route }, { ip: `2.2.2.${String(route).length}` });
    assert.equal(r.status, 200, String(route));
    assert.deepEqual(r.sent[0].body.to, ['general@example.test'], String(route));
  }
});

test('checks come first: bad name or email, a long message and sensitive fields are refused with nothing sent', async () => {
  for (const body of [{ ...goodBody, name: 'A' }, { ...goodBody, email: 'nope' }, { ...goodBody, message: 'x'.repeat(2001) }, { ...goodBody, medical: 'yes' }]) {
    const r = await call(body);
    assert.equal(r.status, 422); assert.equal(r.json.reason, 'invalid'); assert.ok(Object.keys(r.json.errors).length); assert.equal(r.sent.length, 0);
  }
});

test('a bot that fills the hidden field sees success, and nothing is sent', async () => {
  const r = await call({ ...goodBody, company_website: 'spam' });
  assert.equal(r.status, 200); assert.equal(r.sent.length, 0);
});

test('only the site itself can post: a wrong or missing origin, a non-JSON body, a GET and a huge body are refused', async () => {
  assert.equal((await call(goodBody, { headers: { origin: 'https://evil.example.test' } })).status, 403);
  assert.equal((await call(goodBody, { headers: { origin: '' } })).status, 403);
  assert.equal((await call(goodBody, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await call(goodBody, { method: 'GET' })).status, 405);
  assert.equal((await call({ ...goodBody, message: 'x'.repeat(9000) })).status, 400);
  const allowed = await call(goodBody, { env: { ...ENV, CASS_ENQUIRY_ORIGINS: 'https://other.example.test' }, headers: { origin: 'https://other.example.test' } });
  assert.equal(allowed.status, 200, 'an extra origin can be allowed by setting');
});

test('more than five enquiries from one address in ten minutes are slowed down; a different address is fine', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + i });
  assert.equal(last.status, 429); assert.equal(last.sent.length, 0);
  assert.equal((await call(goodBody, { ip: '8.8.8.8', now: 5_000_100 })).status, 200);
  assert.equal((await call(goodBody, { ip: '9.9.9.9', now: 5_000_000 + 11 * 60 * 1000 })).status, 200, 'the window passes');
});

test('if Resend refuses the team email, the parent is told it was not sent; if only the "we have it" email fails, the enquiry still counts', async () => {
  const refuse = await call(goodBody, { ip: '3.3.3.3', fetchImpl: async () => ({ ok: false, status: 422 }) });
  assert.equal(refuse.status, 502); assert.equal(refuse.json.reason, 'send_failed');
  const timeout = await call(goodBody, { ip: '3.3.3.4', fetchImpl: async () => { throw new Error('network'); } });
  assert.equal(timeout.status, 502);
  let n = 0;
  const second = await call(goodBody, { ip: '3.3.3.5', fetchImpl: async () => { n++; return n === 1 ? { ok: true, status: 200 } : { ok: false, status: 500 }; } });
  assert.equal(second.status, 200); assert.equal(second.json.ok, true);
});

test('emails cannot be hijacked: line breaks in the name never reach a header, and the answer never contains an address', async () => {
  const r = await call({ ...goodBody, name: 'Test\r\nBcc: evil@example.test', email: 'parent@example.test' }, { ip: '4.4.4.4' });
  assert.equal(r.status, 200);
  for (const s of r.sent) { assert.doesNotMatch(s.body.subject, /[\r\n]/); assert.doesNotMatch(JSON.stringify(s.body.to) + s.body.reply_to, /evil/); }
  assert.doesNotMatch(JSON.stringify(r.json), /@/);
  const { notify } = buildEmails(readSettings(ENV), 'riverside', { name: 'A\nB', email: 'a@example.test', message: '' });
  assert.match(notify.text, /Name: A B/); assert.match(notify.text, /No message was added/);
});

// The build switch. The default build (tested elsewhere) stays a simulation; CASS_ENQUIRY_LIVE=1 gives the live form on every version.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(f, 'utf8');

test('build switch: CASS_ENQUIRY_LIVE=1 gives the live form on all three versions, with no mailbox, key or setting name in any built file', () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'cass-live-'));
  try {
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, CASS_ENQUIRY_LIVE: '1' }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const f of ['plain/contact-us.html', 'designed/contact-us.html', 'mix/contact-us.html', 'designed.html']) {
      const html = read(path.join(outDir, f));
      assert.match(html, /data-live-enquiry/, `${f}: live form`);
      assert.doesNotMatch(html, /data-simulated-enquiry/, `${f}: not the simulation`);
      assert.doesNotMatch(html, /This form is a simulation/, `${f}: no simulation note`);
    }
    const js = fs.readdirSync(path.join(outDir, '_astro')).filter((x) => x.endsWith('.js')).map((x) => read(path.join(outDir, '_astro', x))).join('\n');
    assert.match(js, /\/api\/enquiry/, 'the form posts to the handler');
    for (const f of fs.readdirSync(outDir, { recursive: true }).filter((x) => /\.(html|js|css)$/.test(String(x)))) {
      const t = read(path.join(outDir, String(f)));
      assert.doesNotMatch(t, /RESEND|CASS_ENQUIRY|re_[A-Za-z0-9]{10,}|hello@/, `${f}: no key, setting name or general mailbox`);
    }
  } finally { fs.rmSync(outDir, { recursive: true, force: true }); }
});
