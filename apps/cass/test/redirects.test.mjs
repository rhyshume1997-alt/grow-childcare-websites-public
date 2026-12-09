// The preview is one design (Designed). The old Plain and Mix versions are still built, but on Vercel every one of their URLs is a permanent redirect to the Designed equivalent.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(app, 'vercel.json'), 'utf8'));
const dist = path.join(app, 'dist');

// A tiny matcher for the two shapes used: an exact path, and "/x/:path*".
function redirectFor(url) {
  for (const r of config.redirects ?? []) {
    if (r.source.endsWith('/:path*')) {
      const base = r.source.slice(0, -'/:path*'.length);
      if (url.startsWith(`${base}/`)) return { ...r, to: r.destination.replace(':path*', url.slice(base.length + 1)) };
    } else if (url === r.source) return { ...r, to: r.destination };
  }
  return null;
}

test('every Plain and Mix URL is a permanent redirect to its Designed equivalent', () => {
  for (const v of ['plain', 'mix']) {
    assert.deepEqual(redirectFor(`/${v}`) && redirectFor(`/${v}`).to, '/designed', `${v} home`);
    for (const page of ['our-services', 'holiday-club', 'prices', 'contact-us']) {
      const r = redirectFor(`/${v}/${page}`);
      assert.ok(r, `${v}/${page} has a redirect`);
      assert.equal(r.to, `/designed/${page}`, `${v}/${page} goes to the Designed page`);
      assert.equal(r.permanent, true, `${v}/${page} is permanent`);
    }
    assert.equal(redirectFor(`/${v}/our-services.html`).to, '/designed/our-services.html', 'an .html address is covered too');
    assert.equal(redirectFor(`/${v}.html`).to, '/designed');
    assert.equal(redirectFor(`/${v}`).permanent, true);
  }
});

test('the one design is never redirected, and no redirect loops', () => {
  for (const url of ['/', '/designed', '/designed/our-services', '/designed/prices', '/designed/holiday-club', '/designed/contact-us', '/enquiry-simulated', '/robots.txt', '/sitemap.xml']) assert.equal(redirectFor(url), null, url);
  for (const r of config.redirects) assert.equal(redirectFor(r.destination.replace(':path*', 'x')), null, `${r.source}: the destination is not itself redirected`);
});

test('every built Plain and Mix page is covered by a redirect, and every Designed page it points to exists', { skip: !fs.existsSync(dist) }, () => {
  for (const v of ['plain', 'mix']) {
    const pages = [`${v}.html`, ...fs.readdirSync(path.join(dist, v)).filter((f) => f.endsWith('.html')).map((f) => `${v}/${f}`)];
    assert.ok(pages.length >= 5, `${v}: pages found`);
    for (const f of pages) {
      const url = '/' + f.replace(/\.html$/, '');
      const r = redirectFor(url);
      assert.ok(r, `${url} is redirected`);
      assert.ok(fs.existsSync(path.join(dist, r.to.slice(1) + '.html')), `${url} -> ${r.to} exists in the build`);
    }
  }
});

// Search engines are kept out of the two preview hosts only. The real domain must stay indexable at launch, so no rule may send X-Robots-Tag for every host.
const PREVIEW_HOSTS = ['gcw-cass-options.vercel.app', 'gcw-cass-preview.vercel.app'];
const headersFor = (host, url = '/designed') => {
  const out = {};
  for (const rule of config.headers ?? []) {
    if (!/^\/\(\.\*\)$/.test(rule.source) && rule.source !== url) continue;
    const hostRule = (rule.has ?? []).filter((h) => h.type === 'host');
    if (hostRule.length && !hostRule.every((h) => h.value === host)) continue;
    if ((rule.has ?? []).some((h) => h.type !== 'host')) continue;
    for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
};

test('X-Robots-Tag: noindex is sent on every path of the two preview hosts, and on no other host', () => {
  for (const host of PREVIEW_HOSTS) for (const url of ['/', '/designed', '/designed/prices', '/plain/our-services', '/robots.txt', '/sitemap.xml']) {
    assert.match(headersFor(host, url)['X-Robots-Tag'] ?? '', /\bnoindex\b/, `${host}${url}`);
  }
  for (const host of ['clarkstonafterschool.com', 'www.clarkstonafterschool.com', 'gcw-grow-options.vercel.app', 'example.test']) {
    assert.equal(headersFor(host)['X-Robots-Tag'], undefined, `${host} stays indexable`);
  }
  // Every rule that carries it is limited to a preview host, with a host condition and nothing else loose.
  for (const rule of config.headers) if (rule.headers.some((h) => h.key === 'X-Robots-Tag')) {
    assert.equal(rule.source, '/(.*)', 'every path');
    assert.equal(rule.has?.length, 1); assert.equal(rule.has[0].type, 'host'); assert.ok(PREVIEW_HOSTS.includes(rule.has[0].value));
  }
});

test('the other security headers still apply to every host', () => {
  for (const host of ['clarkstonafterschool.com', ...PREVIEW_HOSTS]) {
    const h = headersFor(host);
    assert.equal(h['Referrer-Policy'], 'strict-origin-when-cross-origin', host);
    assert.equal(h['X-Content-Type-Options'], 'nosniff', host);
    assert.match(h['Permissions-Policy'], /camera=\(\)/, host);
  }
});
