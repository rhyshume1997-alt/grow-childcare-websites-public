// The old Plain and Designed versions are no longer served (the Lead, 9 Dec). vercel.json sends every /plain and /designed URL, with a
// permanent redirect, to the same page on the one design; /mix and everything else are untouched. The pages are still built, unlinked,
// so the browser suites can keep using them locally; on Vercel the redirects run before any file is served.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const { redirects = [], cleanUrls, trailingSlash } = JSON.parse(fs.readFileSync(`${app}vercel.json`, 'utf8'));

// Vercel's source patterns, as far as these use them: :name(a|b) is one segment from the list, :name* is any number of segments.
function compile(source) {
  const names = [];
  const re = source.replace(/\/:(\w+)(\([^)]*\))?(\*)?/g, (_, name, alt, star) => {
    names.push(name);
    if (star) return '(?:/(.*))?';
    return `/(${alt ? alt.slice(1, -1) : '[^/]+'})`;
  });
  return { re: new RegExp(`^${re}$`), names };
}
function resolve(path) {
  for (const r of redirects) {
    const { re, names } = compile(r.source);
    const m = path.match(re);
    if (!m) continue;
    const params = Object.fromEntries(names.map((n, i) => [n, m[i + 1] ?? '']));
    return { to: r.destination.replace(/:(\w+)\*?/g, (_, n) => params[n]), permanent: r.permanent };
  }
  return null;
}
// A one-design page exists for a path if Astro builds it from src/pages.
const exists = (path) => (path === '/' ? fs.existsSync(`${app}src/pages/index.astro`) : fs.existsSync(`${app}src/pages${path}.astro`));
const pagesIn = (dir) => fs.readdirSync(`${app}src/pages/${dir}`).filter((f) => f.endsWith('.astro')).map((f) => f.replace(/\.astro$/, ''));

test('every /plain and /designed page redirects permanently to the same page on the one design', () => {
  assert.equal(cleanUrls, true);
  assert.equal(trailingSlash, false);
  for (const version of ['plain', 'designed']) {
    for (const page of pagesIn(version)) {
      const from = page === 'index' ? `/${version}` : `/${version}/${page}`;
      const r = resolve(from);
      assert.ok(r, `${from} redirects`);
      assert.equal(r.permanent, true, `${from} is permanent`);
      assert.equal(r.to, page === 'index' ? '/' : `/mix/${page}`, from);
      assert.ok(exists(r.to), `${from} -> ${r.to} is a real page`);
    }
  }
  for (const [from, to] of [['/plain', '/'], ['/designed', '/'], ['/designed/enquire', '/mix/enquire'], ['/plain/our-childcare', '/mix/our-childcare'], ['/plain/privacy', '/mix/privacy'], ['/designed/anything/else', '/'], ['/plain/no-such-page', '/']]) {
    assert.equal(resolve(from)?.to, to, from);
  }
});

test('the one design and everything else are not redirected', () => {
  for (const path of ['/', '/mix', '/mix/enquire', '/mix/our-childcare', '/mix/privacy', '/enquiry-simulated', '/admin', '/api/enquiry', '/plainly', '/designer', '/mix/plain']) {
    assert.equal(resolve(path), null, path);
  }
});
