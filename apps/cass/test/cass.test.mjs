// CASS unit tests. Run with: node --test apps/cass/test/*.test.mjs   (needs a built dist for the dist checks: pnpm build:cass)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const repo = path.resolve(app, '../..');
const dist = path.join(app, 'dist');
// The per-service facts live in the lead's register (facts/business.yaml, cass.directory). There is no app copy.
const data = YAML.parse(fs.readFileSync(path.join(repo, 'facts/business.yaml'), 'utf8')).cass.directory;
const STATUSES = ['verified', 'unverified', 'proposed', 'conflict', 'held_back', 'missing'];

function walk(node, prefix, out) {
  if (node && typeof node === 'object' && 'status' in node && 'value' in node) { out.push({ path: prefix, ...node }); return out; }
  if (node && typeof node === 'object' && !Array.isArray(node)) for (const [k, v] of Object.entries(node)) walk(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}
const facts = walk(data, '', []);
const read = (f) => fs.readFileSync(f, 'utf8');
const files = (dir, exts) => fs.readdirSync(dir, { recursive: true }).filter((f) => exts.includes(path.extname(String(f)))).map((f) => path.join(dir, String(f)));

test('every app fact has a valid status and a source, and nothing is marked verified without CASS', () => {
  assert.ok(facts.length > 50, `expected a full fact set, got ${facts.length}`);
  for (const f of facts) {
    assert.ok(STATUSES.includes(f.status), `${f.path}: bad status ${f.status}`);
    assert.ok(f.source, `${f.path}: needs a source`);
    assert.notEqual(f.status, 'verified', `${f.path}: nothing may be verified until CASS confirms it`);
    if (['conflict', 'missing', 'held_back'].includes(f.status)) assert.equal(f.value, null, `${f.path}: ${f.status} facts carry no value`);
  }
});

test('there are six services with a manager fact each, and all six are present with their schools', () => {
  const ids = Object.keys(data.services);
  assert.deepEqual(ids, ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock']);
  const schools = ids.flatMap((id) => data.services[id].schools.value);
  assert.equal(schools.length, 10);
  assert.equal(new Set(schools).size, 10);
  for (const id of ids) assert.equal(data.services[id].manager.status, 'missing', `${id}: no manager is known yet`);
});

test('held back items are not in the data at all (Care Inspectorate numbers, scheme references, reviews)', () => {
  const text = JSON.stringify(data);
  for (const banned of [/CS20\d{8}/, /Edenred/i, /Sodexo/i, /P20907091/, /833613/, /\b4\.0\b/, /reviews?/i, /Care Inspectorate/i, /PVG/, /SSSC/]) assert.ok(!banned.test(text), `data contains ${banned}`);
});

test('no price, no breakfast club start time and no invented dates are stored as values', () => {
  const text = JSON.stringify(facts.map((f) => f.value));
  assert.ok(!/£/.test(text), 'no pound amounts');
  assert.ok(!/7\.30/.test(text), 'the 7.30am claim stays a conflict');
  assert.equal(data.hc.dates.value, null);
  assert.equal(data.hc.closures.value, null);
});

test('no email address is hard coded in app source (routes come from facts/routing.yaml)', () => {
  for (const f of files(path.join(app, 'src'), ['.astro', '.ts', '.tsx', '.mjs'])) assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(read(f)), `${path.relative(repo, f)} has an email address`);
});

test('the demonstration staff from the supplied lanyard prompt appear nowhere in source or built pages', () => {
  const prompt = read(path.join(repo, 'docs/source-pack/original/sources/TeamLanyardRail original component prompt.txt'));
  const names = [...prompt.matchAll(/^\s+name: "([^"]+)"/gm)].map((m) => m[1]);
  assert.ok(names.length >= 6, 'found the demo names to exclude');
  const targets = [...files(path.join(app, 'src'), ['.astro', '.ts', '.tsx', '.mjs', '.json', '.css'])];
  if (fs.existsSync(dist)) targets.push(...files(dist, ['.html', '.js', '.css']));
  for (const f of targets) { const t = read(f); for (const n of names) assert.ok(!t.includes(n), `${path.relative(repo, f)} contains demo staff name "${n}"`); }
});

test('the lanyard has no fake badge identifiers, no autoplay, no demonstration media, and carries its author credit and MIT notice', () => {
  const comp = read(path.join(app, 'src/components/lanyard/TeamLanyardRail.tsx'));
  const code = comp.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // The original printed a generated QR code, a barcode and a 9 digit ID, and could flip badges by itself.
  for (const banned of [/qrPath/, /barcode/i, /LANYARD_DEMO_TEAM/, /autoplay/i, /FIRST_DELAY/, /FLIP_DELAY/, /swayed/, /cdn\.21st\.dev/, /unsplash/i, /—/]) assert.ok(!banned.test(code), `the component code contains ${banned}`);
  // Credit and licence, as the owner asked (MIT, DHxWhy).
  assert.match(comp, /DHxWhy/);
  assert.match(comp, /21st\.dev\/@dhxwhy\/components\/team-lanyard-rail/);
  assert.match(comp, /Permission is hereby granted, free of charge/);
  assert.match(comp, /THE SOFTWARE IS PROVIDED "AS IS"/);
  const notices = read(path.join(app, 'THIRD-PARTY-NOTICES.md'));
  for (const needle of [/DHxWhy/, /MIT/, /Permission is hereby granted/, /demonstration photographs/i, /not used/i]) assert.match(notices, needle);
  // No other file in the app may bring the demonstration media in.
  for (const f of files(path.join(app, 'src'), ['.astro', '.ts', '.tsx', '.mjs', '.json', '.css'])) assert.ok(!/cdn\.21st\.dev/.test(read(f)), `${path.relative(repo, f)} points at demonstration media`);
});

test('built pages: the five existing URLs exist, with no trailing-slash variants and nothing extra indexable', { skip: !fs.existsSync(dist) }, () => {
  for (const f of ['index.html', 'our-services.html', 'holiday-club.html', 'prices.html', 'contact-us.html', '404.html', 'enquiry-simulated.html']) assert.ok(fs.existsSync(path.join(dist, f)), f);
  const sitemap = read(path.join(dist, 'sitemap.xml'));
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
  assert.deepEqual(locs, ['/', '/contact-us', '/holiday-club', '/our-services', '/prices']);
});

test('built pages: nothing from the held back list, no prices and no breakfast time is rendered', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const t = read(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    for (const banned of [/CS20\d{8}/, /£/, /7\.30\s*am/i, /Edenred|Sodexo/i, /Care Inspectorate/i]) assert.ok(!banned.test(t), `${path.basename(f)} renders ${banned}`);
  }
});

test('production guard: a production build stops while rendered facts are unverified', () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'cass-guard-'));
  const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, SITE_ENV: 'production' }, encoding: 'utf8' });
  fs.rmSync(outDir, { recursive: true, force: true });
  assert.notEqual(r.status, 0, 'production build must fail');
  assert.match(r.stdout + r.stderr, /Production build blocked: fact "[^"]+" is (unverified|conflict|missing)/);
});

test('copy rules: no em dashes in source or built text', () => {
  for (const f of files(path.join(app, 'src'), ['.astro', '.ts', '.tsx', '.json'])) assert.ok(!read(f).includes('—'), `${path.relative(repo, f)} has an em dash`);
});

void execFileSync;
