import test from 'node:test';
import assert from 'node:assert/strict';
import { robotsTxt, sitemapXml, jsonld, seoMeta } from '../index.mjs';

test('robots.txt disallows everything outside production', () => {
  assert.equal(robotsTxt('cass', {}), 'User-agent: *\nDisallow: /\n');
  assert.match(robotsTxt('cass', { SITE_ENV: 'production' }), /Sitemap: https:\/\/clarkstonafterschool\.com\/sitemap\.xml/);
});
test('sitemap lists absolute, de-duplicated URLs', () => {
  const xml = sitemapXml('cass', ['/', '/our-services', '/our-services/']);
  assert.equal((xml.match(/<loc>/g) || []).length, 2);
  assert.match(xml, /<loc>https:\/\/clarkstonafterschool\.com\/our-services<\/loc>/);
});
test('JSON-LD builders drop empty values', () => {
  const o = jsonld.organization({ siteKey: 'grow', name: 'Grow Childcare', email: undefined });
  assert.equal(o['@type'], 'Organization');
  assert.equal('email' in o, false);
});
test('meta is noindex outside production and rejects long titles', () => {
  assert.equal(seoMeta({ siteKey: 'grow', path: '/', title: 't', description: 'd', env: {} }).robots, 'noindex, nofollow');
  assert.throws(() => seoMeta({ siteKey: 'grow', path: '/', title: 'x'.repeat(66), description: 'd', env: {} }), /Title over/);
  assert.throws(() => seoMeta({ siteKey: 'grow', path: '/', title: '', description: 'd', env: {} }));
});
