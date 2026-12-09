// Search engines and the preview addresses (the Lead, 9 Dec). The two preview hosts Lesley and Rhys open, gcw-wedding-options and
// gcw-wedding-preview, always send X-Robots-Tag noindex on every path, through header rules scoped to those hosts only, so the
// real domain can be made indexable at launch by removing the prototype-stage rule for every host, without touching these.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const { headers = [] } = JSON.parse(fs.readFileSync(`${app}vercel.json`, 'utf8'));
const PREVIEW_HOSTS = ['gcw-wedding-options.vercel.app', 'gcw-wedding-preview.vercel.app'];
const robotsOf = (rule) => rule.headers.find((h) => h.key.toLowerCase() === 'x-robots-tag')?.value;
const hostOf = (rule) => rule.has?.find((h) => h.type === 'host')?.value;

// The X-Robots-Tag a host gets on a path from the host-scoped rules alone (the global prototype rule is checked separately below).
function hostScopedRobots(host, path) {
  let value;
  for (const r of headers) {
    if (!r.has || hostOf(r) !== host) continue;
    if (!new RegExp(`^${r.source}$`).test(path)) continue;
    value = robotsOf(r) ?? value;
  }
  return value;
}

test('the two preview hosts send noindex on every path, from rules scoped to them', () => {
  for (const host of PREVIEW_HOSTS) {
    for (const path of ['/', '/mix', '/mix/enquire', '/mix/our-childcare', '/mix/privacy', '/admin', '/api/enquiry', '/sitemap.xml', '/_astro/x.js', '/no-such-page']) {
      assert.match(hostScopedRobots(host, path) ?? '', /\bnoindex\b/, `${host}${path}`);
    }
  }
});

test('the host-scoped rules apply to those two hosts only, matched exactly', () => {
  const scoped = headers.filter((r) => r.has);
  assert.deepEqual(scoped.map(hostOf).sort(), [...PREVIEW_HOSTS].sort());
  for (const r of scoped) {
    assert.deepEqual(r.has, [{ type: 'host', value: hostOf(r) }], 'one exact host condition, nothing else');
    assert.equal(r.missing, undefined);
    assert.equal(r.source, '/(.*)');
  }
  for (const host of ['wedding-creche-scotland.invalid', 'www.example.com', 'gcw-wedding-options-git-main.vercel.app', 'gcw-cass-options.vercel.app', 'gcw-wedding-preview.vercel.app.example.com']) {
    assert.equal(hostScopedRobots(host, '/'), undefined, host);
  }
});

test('at the prototype stage every host is still noindex (the rule to remove at launch is the one without a host)', () => {
  const global = headers.filter((r) => !r.has && r.source === '/(.*)');
  assert.equal(global.length, 1);
  assert.match(robotsOf(global[0]), /\bnoindex\b/);
});
