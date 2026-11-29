import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, VIEWPORTS, absoluteUrl, crossSiteLinks, siteEnv } from '../index.mjs';

test('agreed viewports are exactly 360, 390, 768, 1440 and 1920', () => {
  assert.deepEqual(VIEWPORTS.map((v) => v.width), [360, 390, 768, 1440, 1920]);
});
test('three sites, unique ports and branch prefixes', () => {
  const s = Object.values(SITES);
  assert.equal(s.length, 3);
  assert.equal(new Set(s.map((x) => x.previewPort)).size, 3);
  assert.equal(new Set(s.map((x) => x.branchPrefix)).size, 3);
});
test('absolute URLs have no trailing slash except the root', () => {
  assert.equal(absoluteUrl('cass', '/our-services/'), 'https://clarkstonafterschool.com/our-services');
  assert.equal(absoluteUrl('cass', '/'), 'https://clarkstonafterschool.com/');
  assert.throws(() => absoluteUrl('cass', 'x'));
});
test('Grow links to both children, children link back to Grow', () => {
  assert.deepEqual(crossSiteLinks('grow').map((l) => l.key), ['cass', 'wedding-creche']);
  assert.deepEqual(crossSiteLinks('cass').map((l) => l.key), ['grow']);
  assert.equal(crossSiteLinks('grow')[1].placeholder, true);
});
test('only SITE_ENV=production is production', () => {
  assert.equal(siteEnv({}), 'preview');
  assert.equal(siteEnv({ SITE_ENV: 'prod' }), 'preview');
  assert.equal(siteEnv({ SITE_ENV: 'production' }), 'production');
});
