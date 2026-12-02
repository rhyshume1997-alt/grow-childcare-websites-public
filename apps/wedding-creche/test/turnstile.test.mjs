// Cloudflare Turnstile in the live enquiry handler, with a mocked fetch: nothing reaches Cloudflare or Resend.
// The keys are Cloudflare's published test keys (always pass / always fail), never real ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, turnstileOk } from '../api/enquiry.mjs';

const PASS_SECRET = '1x0000000000000000000000000000000AA';
const FAIL_SECRET = '2x0000000000000000000000000000000AA';
const ROUTES = { 'wedding-director': 'director@example.test' };
const BASE = { WEDDING_ENQUIRY_LIVE: '1', RESEND_API_KEY: 'test-key', WEDDING_ENQUIRY_FROM: 'WCS <enquiries@example.test>', WEDDING_ENQUIRY_ROUTES_JSON: JSON.stringify(ROUTES) };
const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const body = { name: 'Test Couple', email: 'couple@example.test', enquirer: 'couple', date: '2027-06-12', 'cf-turnstile-response': TOKEN };

// A stand-in for Cloudflare and Resend. Cloudflare's test secrets behave as documented: 1x… passes, 2x… fails.
function fakeNet({ cloudflare = 'up' } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url.startsWith('https://challenges.cloudflare.com/')) {
      if (cloudflare === 'down') throw new Error('network');
      if (cloudflare === '500') return { ok: false, status: 500, json: async () => ({}) };
      const form = new URLSearchParams(init.body);
      return { ok: true, status: 200, json: async () => ({ success: form.get('secret') === PASS_SECRET && Boolean(form.get('response')) }) };
    }
    return { ok: true, status: 200, json: async () => ({ id: 'x' }) };
  };
  return { calls, fetchImpl };
}
function call(input, env, net, ip) {
  const req = { method: 'POST', headers: { origin: 'https://site.example.test', host: 'site.example.test', 'content-type': 'application/json', 'x-forwarded-for': ip }, body: input };
  const out = { status: 0, json: null };
  const res = { setHeader() {}, set statusCode(v) { out.status = v; }, end: (t) => { out.json = JSON.parse(t); } };
  return handle(req, res, { env, fetchImpl: net.fetchImpl, now: 1_000_000 }).then(() => out);
}
const resendCalls = (net) => net.calls.filter((c) => c.url === 'https://api.resend.com/emails');
const cfCalls = (net) => net.calls.filter((c) => c.url.startsWith('https://challenges.cloudflare.com/'));

test('pass: a good token is checked with Cloudflare first (form-encoded secret and response, no remote IP), then the email goes', async () => {
  const net = fakeNet();
  const r = await call(body, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: PASS_SECRET }, net, '10.0.0.1');
  assert.equal(r.status, 200); assert.equal(r.json.ok, true);
  assert.equal(net.calls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify', 'Cloudflare is asked before anything is sent');
  const cf = cfCalls(net)[0];
  assert.equal(cf.init.method, 'POST'); assert.equal(cf.init.headers['Content-Type'], 'application/x-www-form-urlencoded'); assert.ok(cf.init.signal, 'a timeout is set');
  const form = new URLSearchParams(cf.init.body);
  assert.deepEqual([...form.keys()].sort(), ['response', 'secret']); assert.equal(form.get('response'), TOKEN); assert.equal(form.has('remoteip'), false);
  assert.equal(resendCalls(net).length, 1);
  assert.doesNotMatch(JSON.parse(resendCalls(net)[0].init.body).text, /DUMMY|turnstile/i, 'the token never reaches the email');
});

test('fail: Cloudflare says no, so the answer is 403 and nothing is sent', async () => {
  const net = fakeNet();
  const r = await call(body, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: FAIL_SECRET }, net, '10.0.0.2');
  assert.equal(r.status, 403); assert.equal(r.json.reason, 'challenge'); assert.equal(resendCalls(net).length, 0);
});

test('missing token: refused with 403 without asking Cloudflare, and nothing is sent', async () => {
  for (const [i, token] of [undefined, '', '   ', 42, ['a'], 'x'.repeat(2049)].entries()) {
    const net = fakeNet();
    const input = { ...body }; if (token === undefined) delete input['cf-turnstile-response']; else input['cf-turnstile-response'] = token;
    const r = await call(input, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: PASS_SECRET }, net, `10.0.1.${i}`);
    assert.equal(r.status, 403, String(token).slice(0, 20)); assert.equal(cfCalls(net).length, 0); assert.equal(resendCalls(net).length, 0);
  }
});

test('Cloudflare down or erroring: fail closed with 403, nothing sent', async () => {
  for (const [i, cloudflare] of ['down', '500'].entries()) {
    const net = fakeNet({ cloudflare });
    const r = await call(body, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: PASS_SECRET }, net, `10.0.2.${i}`);
    assert.equal(r.status, 403, cloudflare); assert.equal(resendCalls(net).length, 0);
  }
  assert.equal(await turnstileOk(PASS_SECRET, TOKEN, async () => ({ ok: true, status: 200, json: async () => { throw new Error('not json'); } })), false);
  assert.equal(await turnstileOk(PASS_SECRET, TOKEN, async () => ({ ok: true, status: 200, json: async () => ({ success: 'true' }) })), false, 'only success: true counts');
});

test('no secret: the check is skipped, so builds without keys still work (and the honeypot still catches bots)', async () => {
  const net = fakeNet();
  const input = { ...body }; delete input['cf-turnstile-response'];
  const r = await call(input, BASE, net, '10.0.3.1');
  assert.equal(r.status, 200); assert.equal(cfCalls(net).length, 0); assert.equal(resendCalls(net).length, 1);
  const bot = fakeNet();
  const trapped = await call({ ...body, company_website: 'spam' }, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: PASS_SECRET }, bot, '10.0.3.2');
  assert.equal(trapped.status, 200); assert.equal(bot.calls.length, 0, 'a bot that fills the hidden field never reaches Cloudflare or Resend');
});

test('nothing about the token, the address or Cloudflare’s answer is logged, and the reply holds none of it', async () => {
  const logged = [];
  const orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(' '));
  let r;
  try {
    r = await call(body, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: FAIL_SECRET }, fakeNet(), '10.0.4.1');
    await call(body, { ...BASE, WEDDING_TURNSTILE_SECRET_KEY: PASS_SECRET }, fakeNet({ cloudflare: 'down' }), '10.0.4.2');
  } finally { Object.assign(console, orig); }
  assert.deepEqual(logged, []);
  assert.doesNotMatch(JSON.stringify(r.json), /DUMMY|10\.0\.4|success|secret/i);
});
