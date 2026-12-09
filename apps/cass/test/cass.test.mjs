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

const VERSIONS = ['plain', 'designed', 'mix'];
const PAGE_PATHS = ['', '/our-services', '/holiday-club', '/prices', '/contact-us'];
test('built pages: the five existing pages exist once per version (/plain, /designed, /mix), the site address is the designed home, only the designed pages are listed', { skip: !fs.existsSync(dist) }, () => {
  for (const f of ['index.html', '404.html', 'enquiry-simulated.html']) assert.ok(fs.existsSync(path.join(dist, f)), f);
  for (const v of VERSIONS) for (const p of PAGE_PATHS) assert.ok(fs.existsSync(path.join(dist, p ? `${v}${p}.html` : `${v}.html`)), `${v}${p}`);
  const sitemap = read(path.join(dist, 'sitemap.xml'));
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
  assert.deepEqual(locs, PAGE_PATHS.map((p) => `/designed${p}`).sort());
  const root = read(path.join(dist, 'index.html'));
  assert.match(root, /Out of school care for families across East Renfrewshire/, 'the site address is the designed home page');
  assert.doesNotMatch(root, /Choose a version of the site/);
});

test('versions: every internal link on a version page stays inside that version, and the bar carries no links to other versions anywhere', { skip: !fs.existsSync(dist) }, () => {
  for (const v of VERSIONS) for (const p of PAGE_PATHS) {
    const full = read(path.join(dist, p ? `${v}${p}.html` : `${v}.html`));
    assert.doesNotMatch(full, /data-version-bar|data-version=|About these versions/, `${v}${p}: no switcher and no link to another version`);
    assert.match(full, /data-markers/, `${v}${p}: the Markers switch stays`);
    const html = full;
    for (const m of html.matchAll(/\bhref="(\/[^"]*)"/g)) {
      const href = m[1];
      if (/^\/(_astro|fonts|favicon)/.test(href) || href === '/') continue; // assets, and the one link back to the choose page
      assert.ok(href.startsWith(`/${v}`) || href.startsWith('/enquiry-simulated'), `${v}${p}: link ${href} leaves the version`);
    }
  }
  for (const f of files(dist, ['.html'])) {
    const t = read(f);
    if (path.relative(dist, f).startsWith('plain') || path.relative(dist, f).startsWith('mix')) continue; // those two are unlinked, and may link inside themselves
    assert.doesNotMatch(t, /href="\/(plain|mix)["\/#?]/, `${path.relative(dist, f)} links to a version that is not part of the preview`);
  }
});

test('versions: the switcher is preview only (off when SITE_ENV is production) and removable in one place', () => {
  assert.match(read(path.join(app, 'src/components/VersionBar.astro')), /switcherOn\(\)/);
  assert.match(read(path.join(app, 'src/lib/versions.ts')), /process\.env\.SITE_ENV !== 'production'/);
  assert.match(read(path.join(app, 'src/lib/versions.ts')), /export const VERSION_SWITCHER = true/);
  assert.match(read(path.join(app, 'src/lib/versions.ts')), /export const SHOW_VERSION_LINKS = false/, 'the links to the other versions are off');
  const users = files(path.join(app, 'src'), ['.astro']).filter((f) => /<VersionBar /.test(read(f)) && !f.endsWith('VersionBar.astro')).map((f) => path.relative(app, f)).sort();
  assert.deepEqual(users, ['src/layouts/Base.astro', 'src/layouts/Simple.astro'], 'the bar is included from the two layouts only');
});

test('built pages: nothing from the held back list, no prices, no ratings, stars or review widgets (anonymous parent comments are allowed)', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const t = read(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    for (const banned of [/£/, /Edenred|Sodexo/i, /★|⭐|\bout of 5\b|\b\d(\.\d)? stars?\b/i, /google reviews?|trustpilot/i]) assert.ok(!banned.test(t), `${path.basename(f)} renders ${banned}`);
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

// Local facts and photographs (new data files that the content owner edits)
const local = JSON.parse(read(path.join(app, 'src/data/local-facts.json')));
const photos = JSON.parse(read(path.join(app, 'src/data/photos.json')));
const family = JSON.parse(read(path.join(app, 'src/data/family.json')));

test('local facts: every claim has a valid status and a source, and nothing is marked verified', () => {
  const claims = walk(local, '', []);
  assert.ok(claims.length >= 8, `expected the local claims, got ${claims.length}`);
  for (const c of claims) {
    assert.ok(STATUSES.includes(c.status), `${c.path}: bad status ${c.status}`);
    if (c.status !== 'missing') assert.ok(c.source, `${c.path}: needs a source`);
    assert.notEqual(c.status, 'verified', `${c.path}: nothing is verified until CASS confirms it`);
    if (['conflict', 'missing', 'held_back'].includes(c.status)) assert.equal(c.value, null, `${c.path}: ${c.status} claims carry no value`);
  }
});

test('local facts: no price, no email address, no phone number and no scheme reference', () => {
  const text = JSON.stringify(local);
  for (const banned of [/£/, /\bVAT\b/i, /[\w.+-]+@[\w-]+\.[\w.]+/, /\b0\d{3,4} ?\d{3} ?\d{3,4}\b/, /CS20\d{8}/, /deposit/i]) assert.ok(!banned.test(text), `local facts contain ${banned}`);
});

test('photographs: at least six distinct Life at CASS placeholders, each with a brief, no children, and nothing approved without an approver', () => {
  const life = photos.slots.filter((s) => s.section === 'life');
  assert.ok(life.length >= 6, `need six or more Life at CASS frames, got ${life.length}`);
  assert.equal(new Set(photos.slots.map((s) => s.id)).size, photos.slots.length, 'slot ids are unique');
  assert.equal(new Set(life.map((s) => s.brief)).size, life.length, 'each Life at CASS brief is different');
  for (const s of photos.slots) {
    assert.ok(s.brief && s.brief.length > 30, `${s.id}: needs a brief that describes the photograph to take`);
    assert.doesNotMatch(s.brief, /\b(boy|girl|kids?|child(ren)?|toddler|baby)\b/i, `${s.id}: a brief never asks for a child in the picture`);
    if (s.src) { assert.ok(s.alt, `${s.id}: an approved photograph needs alt text`); assert.ok(s.approvedBy, `${s.id}: an approved photograph needs an approver`); }
    else { assert.equal(s.alt, null, `${s.id}: a placeholder has no alt text yet`); assert.equal(s.approvedBy, null); }
  }
});

test('photographs: the repository contains no image files in the app source or built pages while none is approved', { skip: !fs.existsSync(dist) }, () => {
  const approved = photos.slots.filter((s) => s.src).length;
  if (approved) return;
  const imgs = files(dist, ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']).filter((f) => !/favicon|og-/.test(f));
  assert.deepEqual(imgs, []);
  for (const f of files(dist, ['.html'])) assert.doesNotMatch(read(f), /<img\b/, `${path.relative(dist, f)} has an image tag`);
});

test('Grow family: both sites are listed, no address is invented, and each address that is set resolves to the protected preview or an https origin', () => {
  assert.deepEqual(family.sites.map((s) => s.key), ['grow', 'wedding-creche']);
  assert.deepEqual(family.sites.map((s) => s.href), ['https://gcw-grow-options.vercel.app/', 'https://gcw-wedding-options.vercel.app/'], 'the options preview addresses given by the lead, not the unverified config origins');
  for (const s of family.sites) {
    assert.ok(s.name);
    if (s.href) assert.equal(s.preview, true, `${s.key}: a preview address must be marked so it is replaced before launch`);
    if (s.href !== null) assert.match(s.href, /^https:\/\/[a-z0-9.-]+\/?$/, `${s.key}: href must be an https address`);
  }
});

test('production guard: local facts are part of the dataset the guard checks, so unconfirmed ones block a production build', () => {
  assert.match(read(path.join(app, 'src/lib/cass.ts')), /local: localFacts/, 'local facts are merged into the guarded dataset');
  assert.ok(walk(local, '', []).every((c) => c.status !== 'verified'), 'every local claim is unconfirmed, so a production build stops until CASS confirms them (see the production guard test above)');
});

// Client feedback revision (handbook information)
const inspections = JSON.parse(read(path.join(app, 'src/data/inspections.json')));
const pricing = JSON.parse(read(path.join(app, 'src/data/pricing.json')));
const SIX = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];

test('client information: opening times, capacities and per service options are recorded exactly and all unconfirmed', () => {
  assert.equal(local.hours.breakfast.value, '7.30am until 9am');
  assert.equal(local.hours.after_school.value, 'from school closure until 6pm');
  assert.equal(local.hours.holiday_full.value, '7.45am until 6pm');
  assert.equal(local.hours.holiday_short.value, '10am until 3pm');
  const caps = Object.fromEntries(SIX.map((id) => [id, local.svc[id].capacity.value]));
  assert.deepEqual(caps, { riverside: '33', carlibar: '60', netherlee: '60', 'st-clares-and-calderwood-lodge': '100', eaglesham: '60', giffnock: '64' });
  assert.deepEqual(local.svc.carlibar.offers.value, ['After school care'], 'Carlibar is after school care only');
  assert.deepEqual(local.svc.eaglesham.offers.value, ['Breakfast club', 'After school care']);
  assert.deepEqual(local.school_run.walking_bus.value.sort(), ['giffnock', 'netherlee', 'riverside']);
  assert.match(local.svc.eaglesham.schoolrun.value, /Jackton/);
  for (const id of SIX) for (const k of ['capacity', 'offers', 'base', 'schoolrun']) assert.notEqual(local.svc[id][k].status, 'verified');
  for (const k of Object.keys(local.hours)) assert.equal(local.hours[k].status, 'unverified');
});

test('inspections: six rows with their registration numbers, no link until it is on a Care Inspectorate domain with a checker and date, never a rating', () => {
  assert.deepEqual(inspections.services.map((x) => x.id), SIX);
  for (const x of inspections.services) {
    if (x.reportUrl) { assert.match(x.reportUrl, /^https:\/\/(www\.)?careinspectorate\.(com|scot|gov\.scot)\//); assert.ok(x.checkedBy && x.checkedOn); assert.ok(['verified', 'unverified'].includes(x.status), `${x.id}: a link needs a status`); }
    else { assert.equal(x.checkedBy, null); assert.equal(x.checkedOn, null); }
  }
  assert.doesNotMatch(JSON.stringify(inspections.services.map(({ reportUrl, registrationNumber, ...rest }) => rest)), /grade|rating|stars?\b/i, 'no grade, rating or stars');
  assert.deepEqual(Object.fromEntries(inspections.services.map((x) => [x.id, x.registrationNumber])), { riverside: 'CS2014324238', carlibar: 'CS2025000341', netherlee: 'CS2017360298', 'st-clares-and-calderwood-lodge': 'CS2017354277', eaglesham: 'CS2021000125', giffnock: 'CS2023000408' }, 'the six registration numbers shown on the current CASS website');
  for (const x of inspections.services) assert.notEqual(x.registrationStatus, 'verified', `${x.id}: the number stays unconfirmed until CASS checks it against the Care Inspectorate register`);
  const linked = inspections.services.filter((x) => x.reportUrl).map((x) => x.id);
  assert.deepEqual(linked, ['st-clares-and-calderwood-lodge'], 'only the address found on the public Care Inspectorate search is linked; the rest wait for confirmed addresses');
});

test('pricing: editable fields with effective dates, no amounts committed, rows match the prices page', () => {
  assert.equal(pricing.periods.revised.effective.value, 'January 2027');
  assert.deepEqual(Object.keys(pricing.rows), ['breakfast', 'after_school', 'holiday_short', 'holiday_full_term', 'holiday_full_non_term']);
  const cells = walk(pricing.rows, '', []);
  assert.equal(cells.length, 10);
  for (const c of cells) { assert.equal(c.value, null, `${c.path}: amounts are supplied separately and are not committed`); assert.equal(c.status, 'missing'); }
  assert.doesNotMatch(JSON.stringify({ r: pricing.rows, p: pricing.periods }), /£|\d+\.\d{2}/);
});

test('built home page: no option is implied at every location, and the new sections are present', { skip: !fs.existsSync(dist) }, () => {
  const html = read(path.join(dist, 'designed.html'));
  const carlibar = html.match(/<details class="svc" data-service="carlibar"[\s\S]*?<\/details>/)[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.doesNotMatch(carlibar, /Breakfast club/, 'Carlibar is after school care only');
  assert.match(carlibar, /CS2025000341/);
  for (const id of ['about', 'what-we-do', 'services', 'team', 'parents-say', 'life-at-cass', 'faq', 'grow-family', 'enquire']) assert.match(html, new RegExp(`id="${id}"`), `home has #${id}`);
});

test('built pages: hover text, labels, data attributes and comments are client safe (no file names, owner, brief, builder, source pack, conflict ids, live site)', { skip: !fs.existsSync(dist) }, () => {
  const internal = /facts\/|\.ya?ml\b|\bowner\b|\bbrief\b|\bbuilder\b|source pack|discovery|\bC[1-9]\b|\bconflicts?\b|apps\/cass|FACTS-NEEDED|live site|\(simulated\)/i;
  const allowedTips = new Set([
    'Taken from your current website. Please confirm it is still correct.', 'Supplied by you. Please confirm it is correct.', 'Draft wording for your approval.',
    'Not supplied yet. Please provide this.', 'Your current website gives different answers. Please confirm which is right.', 'Not shown until you confirm it.',
  ]);
  let tips = 0;
  for (const f of files(dist, ['.html'])) {
    const html = read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
    for (const m of html.matchAll(/\b(title|aria-label|alt|placeholder|data-[a-z-]+)="([^"]*)"/g)) {
      assert.doesNotMatch(m[2], internal, `${path.basename(f)}: ${m[1]}="${m[2].slice(0, 80)}" has internal wording`);
      if (m[1] === 'title') { tips++; assert.ok(allowedTips.has(m[2].replace(/&#39;/g, "'")), `${path.basename(f)}: unexpected title "${m[2].slice(0, 80)}"`); }
    }
    for (const m of html.matchAll(/<!--([\s\S]*?)-->/g)) if (!/^astro:/.test(m[1].trim())) assert.fail(`${path.basename(f)}: HTML comment "${m[1].slice(0, 60)}"`);
  }
  assert.ok(tips > 50, 'the marks carry hover text');
});

// Enquiry routing and prices (the client's email)
const routingConfig = JSON.parse(read(path.join(app, 'src/data/enquiry-routing.json')));
const { checkEnquiryRouting, deliveryReady } = await import(path.join(app, 'src/lib/enquiry-routing.ts'));
const { checkPricing, amountsInRepo, applyPrivatePricing, loadPricing } = await import(path.join(app, 'src/lib/pricing.ts'));

test('enquiry routing: general goes to the general mailbox, there is no recruitment or training route, and it stays simulated', () => {
  assert.deepEqual(checkEnquiryRouting(routingConfig), []);
  assert.equal(routingConfig.mode, 'simulated');
  assert.equal(routingConfig.delivery.mode, 'simulated');
  assert.equal(routingConfig.routes['cass-general'].inbox, 'hello@growchildcare.co.uk');
  assert.deepEqual(Object.keys(routingConfig.routes), ['cass-general']);
  assert.notEqual(routingConfig.routes['cass-general'].status, 'verified');
});

test('enquiry routing: sending is ready to switch on later (settings listed, none supplied), and no secret or staff name is in the file', () => {
  assert.equal(deliveryReady(routingConfig), false, 'the sending settings are still to be supplied');
  for (const k of ['host', 'port', 'secure', 'fromAddress', 'fromName']) assert.ok(k in routingConfig.delivery.settings, `settings has ${k}`);
  assert.ok(routingConfig.delivery.switchOn.length >= 3);
  const text = JSON.stringify(routingConfig);
  assert.doesNotMatch(text, /password\s*"\s*:|smtp_pass\s*=|secret\s*"\s*:|token\s*"\s*:/i);
  assert.doesNotMatch(text, /Thomson|Rushworth/, 'staff names stay out of the public repository');
});

test('enquiry routing: the check catches a live mode, a missing or bad address, a recruitment route and a secret setting', () => {
  const bad = (f) => checkEnquiryRouting(f(JSON.parse(JSON.stringify(routingConfig))));
  assert.match(bad((c) => { c.mode = 'live'; return c; }).join(' '), /Only "simulated"/);
  assert.match(bad((c) => { c.delivery.mode = 'smtp'; return c; }).join(' '), /delivery\.mode/);
  assert.match(bad((c) => { c.routes['cass-general'].inbox = 'nope'; return c; }).join(' '), /valid email/);
  assert.match(bad((c) => { delete c.routes['cass-general']; return c; }).join(' '), /missing/);
  assert.match(bad((c) => { c.routes.recruitment = { label: 'x', inbox: 'a@b.co', status: 'unverified' }; return c; }).join(' '), /no recruitment or training/);
  assert.match(bad((c) => { c.delivery.settings.password = 'x'; return c; }).join(' '), /looks like a secret/);
});

test('built pages: customers only. No recruitment, hiring, careers, HR or training content in any version', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const t = read(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(t, /recruit|we.re hiring|careers?\b|vacanc|work(ing)? with us|hr@growchildcare|training course/i, `${path.basename(f)} has staff or recruitment content`);
  }
});

test('built pages: the company note is in every page of every version, and no Google Business Profile, review or map feature exists', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const html = read(f);
    if (/^(404|enquiry-simulated)\.html$/.test(path.basename(f))) continue;
    assert.match(html, /Grow Childcare, formerly Clarkston After School Service Ltd, trading since 2014\./, `${path.basename(f)} has the company note`);
  }
  for (const f of files(dist, ['.html'])) assert.doesNotMatch(read(f), /business profile|google reviews?|leave a review|maps\.google|google\.com\/maps|g\.page|<iframe/i, `${path.basename(f)}`);
});

test('pricing: the repository file is valid, has no amounts and says so, and every mistake is caught in plain words', () => {
  assert.deepEqual(checkPricing(pricing), []);
  assert.equal(pricing.approvedForRepo, false, 'amounts are not approved for the public repository');
  assert.deepEqual(amountsInRepo(pricing), []);
  assert.equal(pricing.periods.revised.effective.value, 'January 2027');
  const clone = () => JSON.parse(JSON.stringify(pricing));
  let c = clone(); c.rows.breakfast.revised = { value: 'AMOUNT', status: 'unverified', source: 'test' };
  assert.deepEqual(checkPricing(c), []);
  assert.throws(() => loadPricing(c, undefined), /approvedForRepo is false/, 'typing an amount into the public file needs approval');
  c.approvedForRepo = true;
  assert.doesNotThrow(() => loadPricing(c, undefined));
  c = clone(); c.rows.breakfast.revised = { value: 'AMOUNT', status: 'missing', source: null };
  assert.match(checkPricing(c).join(' '), /cannot be "missing"/);
  c = clone(); c.rows.breakfast.revised = { value: 'AMOUNT', status: 'unverified', source: null };
  assert.match(checkPricing(c).join(' '), /needs a source/);
  c = clone(); c.rows.breakfast.revised = { value: null, status: 'unverified', source: 'x' };
  assert.match(checkPricing(c).join(' '), /status must be "missing"/);
  c = clone(); c.rows.breakfast.revised = { value: 'x', status: 'maybe', source: 'x' };
  assert.match(checkPricing(c).join(' '), /unknown status/);
});

test('pricing: the private build setting merges amounts in without any file change, and rejects unknown rows, periods and bad JSON', () => {
  const merged = applyPrivatePricing(pricing, JSON.stringify({ rows: { breakfast: { revised: 'AMOUNT' } }, effective: { current: 'a date' } }));
  assert.equal(merged.rows.breakfast.revised.value, 'AMOUNT');
  assert.equal(merged.rows.breakfast.revised.status, 'unverified');
  assert.equal(merged.periods.current.effective.value, 'a date');
  assert.equal(pricing.rows.breakfast.revised.value, null, 'the repository data is not changed');
  assert.equal(applyPrivatePricing(pricing, undefined), pricing);
  assert.throws(() => applyPrivatePricing(pricing, '{not json'), /not valid JSON/);
  assert.throws(() => applyPrivatePricing(pricing, JSON.stringify({ rows: { nope: { revised: 'x' } } })), /no price row called "nope"/);
  assert.throws(() => applyPrivatePricing(pricing, JSON.stringify({ rows: { breakfast: { never: 'x' } } })), /no period called "never"/);
});

// The shared design system (buttons, boxes, markers, press feedback)
test('design system: every page of every version links the shared system sheet last, and no page uses a third button kind', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const html = read(f);
    if (/^404\.html$/.test(path.basename(f))) continue;
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+\.css)"/g)].map((m) => m[1]);
    assert.ok(sheets.length >= 2, `${path.basename(f)} links its sheets`);
    const at = sheets.findIndex((h) => /system\.[\w-]+\.css$/.test(h));
    assert.ok(at > 0, `${path.basename(f)}: the system sheet follows the per-site sheet, so its rules win`);
    // Sheets linked after it (island bundles) must not restyle buttons or markers.
    for (const h of sheets.slice(at + 1)) {
      const css = read(path.join(dist, h));
      assert.doesNotMatch(css, /\.btn\b|\.fact-flag\b/, `${path.basename(f)}: ${h} must not define buttons or markers`);
    }
    for (const cls of html.matchAll(/class="([^"]*\bbtn\b[^"]*)"/g)) {
      const kinds = cls[1].split(/\s+/).filter((c) => c.startsWith('btn') && c !== 'btn');
      assert.deepEqual(kinds.length === 1 && ['btn--primary', 'btn--secondary'].includes(kinds[0]), true, `${path.basename(f)}: button "${cls[1]}" must be btn--primary or btn--secondary`);
    }
  }
});

test('design system: the button, box and marker rules live in one file and the per-site sheets no longer define them', () => {
  const system = read(path.join(app, 'src/styles/system.css'));
  assert.match(system, /min-height: 3rem/, 'buttons are at least 48px');
  assert.match(system, /\.btn:active[^}]*transform: scale\(0\.97\)/, 'the pressed state is a 0.97 scale');
  assert.doesNotMatch(system, /\.btn:active[^}]*translateY/, 'no shadow dip stacked on the scale');
  assert.match(system, /--press-ms: 160ms/, 'the press takes 160ms');
  assert.match(system, /--press-ease: cubic-bezier\(0\.23, 1, 0\.32, 1\)/, 'the strong ease-out curve');
  assert.match(system, /@media \(hover: hover\) and \(pointer: fine\) \{ \.btn:hover/, 'hover only where a real pointer can hover');
  assert.doesNotMatch(system, /transition: all/, 'never transition: all');
  assert.match(system, /prefers-reduced-motion: reduce/, 'reduced motion is respected');
  for (const f of ['site.css', 'simple.css']) {
    const css = read(path.join(app, 'src/styles', f));
    assert.doesNotMatch(css, /^\.btn\b|^\.fact-flag\b|^\.btn--/m, `${f} must not define buttons or markers`);
    assert.doesNotMatch(css, /text-decoration: underline dotted/, `${f}: no dotted underline through body text`);
  }
});

test('press and haptics: one shared script rule, feature-detected, skips disabled controls and reduced motion', () => {
  const js = read(path.join(app, 'src/scripts/enhance.ts'));
  assert.match(js, /typeof navigator\.vibrate === 'function'/, 'feature detected');
  assert.match(js, /navigator\.vibrate\(10\)/, 'a 10ms vibration');
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /aria-disabled="true"/, 'disabled controls are skipped');
  assert.equal((js.match(/navigator\.vibrate\(/g) || []).length, 1, 'one place vibrates, not one per button');
});

// ---- Lesley's reply (2 Dec 2026): one Meet your team section, no Famly, a Call button for each service, one general enquiries link, a small
// link to Grow Childcare, anonymous parent comments, and the policies in brief. Checked on every page of all three versions.
const HOMES = ['plain', 'designed', 'mix'];
const SERVICE_NAMES = { riverside: 'Riverside', carlibar: 'Carlibar', netherlee: 'Netherlee', 'st-clares-and-calderwood-lodge': 'St Clare’s and Calderwood Lodge', eaglesham: 'Eaglesham', giffnock: 'Giffnock' };
const pageText = (f) => read(f).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const sectionOf = (html, id) => (html.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`)) ?? [''])[0];

test('Famly is gone: no link, no text, no tracking, anywhere in the source or the built site', { skip: !fs.existsSync(dist) }, () => {
  // The shared analytics package (lead-owned) still lists an old event name; it is never sent from a CASS page, so that one bundle is left out.
  for (const f of [...files(path.join(app, 'src'), ['.astro', '.ts', '.tsx', '.mjs', '.json', '.css']), ...files(dist, ['.html', '.js', '.css'])].filter((x) => !/_astro[\\/]analytics\./.test(x))) {
    assert.doesNotMatch(read(f), /famly/i, `${path.relative(repo, f)} still mentions Famly`);
  }
});

test('Meet your team: one section on each home page with one photograph placeholder, and no names, roles, bios, cards, lanyard or images', { skip: !fs.existsSync(dist) }, () => {
  for (const v of HOMES) {
    const html = read(path.join(dist, `${v}.html`));
    assert.equal((html.match(/id="team"/g) || []).length, 1, `${v}: exactly one Meet your team section`);
    const team = sectionOf(html, 'team');
    assert.match(team, /<h2[^>]*>[\s\S]*Meet the people behind CASS[\s\S]*<\/h2>/);
    assert.equal((team.match(/data-photo="team-photo"/g) || []).length, 1, `${v}: one team photograph slot`);
    assert.doesNotMatch(team, /<img\b|<li\b|<canvas\b|<svg\b/, `${v}: no image, no per-person cards in the section`);
    const text = pageText(path.join(dist, `${v}.html`));
    assert.doesNotMatch(read(path.join(dist, `${v}.html`)), />\s*Service manager\s*</i, `${v}: no Service manager label`);
    assert.doesNotMatch(text, /Name to be supplied|Meet the managers|Our managers|office team|First point of contact/i, `${v}: no manager, role or named contact content`);
  }
  for (const f of files(dist, ['.html', '.js', '.css'])) assert.doesNotMatch(read(f), /lanyard|data-badge|StaffLanyard/i, `${path.relative(dist, f)} still has lanyard markup`);
});

test('contact: a Call button for each service with its own number, the dropdown wording instead of a general link, no general mailbox, no staff names, no other numbers', { skip: !fs.existsSync(dist) }, () => {
  const numbers = Object.fromEntries(Object.keys(SERVICE_NAMES).map((id) => [id, String(data.services[id].phone.value).replace(/\D/g, '')]));
  for (const v of HOMES) for (const page of ['contact-us', 'our-services']) {
    const html = read(path.join(dist, v, `${page}.html`));
    for (const [id, name] of Object.entries(SERVICE_NAMES)) {
      const m = html.match(new RegExp(`<a class="btn btn--secondary" href="tel:(\\d+)"[^>]*data-route="${id}"[^>]*>Call ${name.replace(/[’']/g, '.')}`));
      assert.ok(m, `${v}/${page}: a Call button for ${name}`);
      assert.equal(m[1], numbers[id], `${v}/${page}: the Call button for ${name} uses that service's own number`);
    }
  }
  for (const v of HOMES) {
    const html = read(path.join(dist, v, 'contact-us.html'));
    assert.equal((html.match(/href="[^"]*service=cass-general[^"]*"/g) || []).length, 0, `${v}: no "a general question" link on the contact page any more`);
    assert.doesNotMatch(html, /A general question/);
    assert.ok(html.includes('For general enquiries, please select from our dropdown menu in the enquiry form adjacent. If you are looking for information from a service, or requesting a place from a service please select the service you require from the dropdown and we will be in touch with the relevant information.'), `${v}: the dropdown wording is on the contact page, exactly as Rhys supplied it`);
  }
  const allowed = new Set(Object.values(numbers));
  for (const f of files(dist, ['.html', '.js'])) {
    const t = read(f);
    assert.doesNotMatch(t, /hello@/, `${path.relative(dist, f)} shows a general mailbox`);
    for (const m of t.matchAll(/\b07\d{3} ?\d{6}\b/g)) assert.ok(allowed.has(m[0].replace(/\D/g, '')), `${path.relative(dist, f)} shows a number that is not a service number: ${m[0]}`);
  }
});

test('Grow Childcare: every page has one small "Looking for work?" link to Grow, and no recruitment form, route or mailbox', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html'])) {
    const html = read(f);
    assert.equal((html.match(/data-grow-job-link/g) || []).length, 1, `${path.relative(dist, f)}: one Grow link`);
    assert.match(html, /data-grow-job-link>Looking for work\? <a href="[^"]+" data-cross-site="grow">See Grow Childcare<\/a>/);
    assert.doesNotMatch(html, /service=recruitment|hr@|type="file"|Attach|We.re hiring/i, `${path.relative(dist, f)}: no recruitment form`);
  }
});

test('policies: the policies section is gone from every version, and so are the old journey, offer and story sections', { skip: !fs.existsSync(dist) }, () => {
  for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    for (const id of ['policies', 'school-day', 'offer', 'our-story', 'parents']) assert.doesNotMatch(html, new RegExp(`id="${id}"`), `${v}: no #${id}`);
    assert.doesNotMatch(html, /Our policies in brief|Family Handbook, which we give out/);
  }
});

// The build switch (kept in this file so it never builds at the same time as the production guard test, which also writes a temporary build). The default build (tested elsewhere) stays a simulation; CASS_ENQUIRY_LIVE=1 gives the live form on every version.

test('build switch: CASS_ENQUIRY_LIVE=1 gives the live form on all three versions, with no mailbox, key or setting name in any built file', () => {
  const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'cass-live-'));
  try {
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, CASS_ENQUIRY_LIVE: '1' }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(read(path.join(outDir, 'index.html')), /data-live-enquiry/, 'the site address (the designed home) form is live too');
    assert.doesNotMatch(read(path.join(outDir, 'index.html')), /simulated for now|data-simulated-enquiry/, 'and carries no simulation hint');
    for (const f of ['plain/contact-us.html', 'designed/contact-us.html', 'mix/contact-us.html', 'plain.html', 'mix.html', 'designed.html']) {
      const html = read(path.join(outDir, f));
      assert.match(html, /data-live-enquiry/, `${f}: live form`);
      assert.doesNotMatch(html, /data-simulated-enquiry/, `${f}: not the simulation`);
      assert.doesNotMatch(html, /This form is a simulation/, `${f}: no simulation note`);
      assert.doesNotMatch(html, /simulated for now|Nothing is sent until/, `${f}: no stale "simulated for now" hint`);
    }
    const js = fs.readdirSync(path.join(outDir, '_astro')).filter((x) => x.endsWith('.js')).map((x) => read(path.join(outDir, '_astro', x))).join('\n');
    assert.match(js, /\/api\/enquiry/, 'the form posts to the handler');
    for (const f of fs.readdirSync(outDir, { recursive: true }).filter((x) => /\.(html|js|css)$/.test(String(x)))) {
      const t = read(path.join(outDir, String(f)));
      assert.doesNotMatch(t, /RESEND|CASS_ENQUIRY|re_[A-Za-z0-9]{10,}|hello@/, `${f}: no key, setting name or general mailbox`);
    }
  } finally { fs.rmSync(outDir, { recursive: true, force: true }); }
});

test('parent comments: the four comments are in word for word, shown with placeholder initials and a confirm note until real initials arrive, no names, no star ratings', () => {
  const t = JSON.parse(read(path.join(app, 'src/data/testimonials.json')));
  assert.equal(t.quotes.length, 4);
  for (const q of t.quotes) {
    assert.ok(Object.keys(q).every((k) => ['text', 'approvedBy', 'initials', 'service'].includes(k)), 'no name or other field');
    assert.match(q.approvedBy, /^[A-Z][a-z]+ \(CASS\), by email, \d{1,2} [A-Z][a-z]+ \d{4}$/, 'the approver is a first name only, with how and when, so no surname is in the public repository');
    if (q.initials) assert.match(q.initials, /^[A-Z]\.?( ?[A-Z]\.?){0,3}$/);
    assert.doesNotMatch(q.text, /[★⭐]|out of 5/);
  }
  assert.deepEqual(t.quotes.map((q) => q.text.slice(0, 20)), ['My daughter loves ti', 'CASS at Carlibar has', 'I really like the us', 'Our child is enjoyin']);
  assert.ok(t.quotes[0].text.includes("I'm very happy and I would recommend to everyone"), 'kept exactly as sent');
  assert.ok(t.quotes[3].text.endsWith('for the activity to be completed.'), 'kept exactly as sent');
  assert.ok(!JSON.stringify(t.quotes).match(/better than|previous provider|previous nursery/i), 'the comparison with a previous provider is not used');
  for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    assert.deepEqual([...html.matchAll(/<figcaption><span data-placeholder-initials[^>]*>([^<]*)<\/span><\/figcaption>/g)].map((m) => m[1]), ['A.B.', 'C.D.', 'E.F.', 'G.H.'], `${v}: each of the four comments shows its obviously fake placeholder initials`);
    assert.equal((html.match(/Placeholder initials: confirm with CASS before publishing live\./g) || []).length >= 1 && html.includes('data-placeholder-note'), true, `${v}: the confirm note is on the page`);
    assert.doesNotMatch(html, /initials to be confirmed/, `${v}: the old mark is gone`);
    assert.doesNotMatch(html, /A parent/, `${v}: no "A parent"`);
    assert.doesNotMatch(html, /data-testimonials-empty/);
    assert.ok(!html.includes('Thank you CASS, you guys are fantastic'), `${v}: the parked comments are not shown`);
  }
});

test('the default build is still a simulation: the form and the "simulated for now" hint are there on the site address and all three versions', { skip: !fs.existsSync(dist) }, () => {
  for (const f of ['index.html', 'plain.html', 'designed.html', 'mix.html', 'plain/contact-us.html']) {
    const html = read(path.join(dist, f));
    assert.match(html, /data-simulated-enquiry/, `${f}: simulated form`);
    assert.match(html, /Enquiries are simulated for now/, `${f}: the hint stays while it is a simulation`);
  }
});

test('turnstile build switch: the check appears only in a live build that has the public site key, and no setting name reaches a built file', () => {
  const KEY = '1x00000000000000000000AA'; // Cloudflare's published test site key
  const build = (env) => {
    const outDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'cass-ts-'));
    const r = spawnSync('pnpm', ['exec', 'astro', 'build', '--outDir', outDir], { cwd: app, env: { ...process.env, ...env }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return outDir;
  };
  const all = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).filter((x) => /\.(html|js|css)$/.test(x)).map((x) => [x, read(path.join(dir, x))]);
  const dirs = [];
  try {
    const withKey = build({ CASS_ENQUIRY_LIVE: '1', CASS_TURNSTILE_SITE_KEY: KEY }); dirs.push(withKey);
    for (const f of ['plain/contact-us.html', 'designed/contact-us.html', 'mix/contact-us.html', 'index.html']) assert.ok(read(path.join(withKey, f)).includes(KEY), `${f}: the site key is passed to the form`);
    for (const [f, t] of all(withKey)) assert.doesNotMatch(t, /CASS_TURNSTILE|SECRET_KEY|RESEND/, `${f}: no setting name`);
    assert.ok(all(withKey).some(([, t]) => t.includes('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit')), 'only Cloudflare\'s own script is loaded, with explicit render');
    const liveNoKey = build({ CASS_ENQUIRY_LIVE: '1' }); dirs.push(liveNoKey);
    const simWithKey = build({ CASS_TURNSTILE_SITE_KEY: KEY }); dirs.push(simWithKey);
    for (const dir of [liveNoKey, simWithKey]) for (const [f, t] of all(dir).filter(([x]) => x.endsWith('.html'))) assert.ok(!t.includes(KEY), `${f}: no check without a live build and a key`);
  } finally { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); }
});

test('holiday club: closed on public holidays and for two weeks over Christmas and New Year, on the home page, the holiday club page and the service sections of every version', { skip: !fs.existsSync(dist) }, () => {
  const strip = (f) => read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
  for (const v of ['plain', 'designed', 'mix']) {
    assert.match(strip(path.join(dist, `${v}.html`)), /We do take a little break to ourselves on public holidays and during the Christmas and New Year school holidays\./, `${v} home (Rhys's wording)`);
    assert.match(strip(path.join(dist, `${v}.html`)), /Closed on public holidays and for two weeks over Christmas and New Year/, `${v} home service section`);
    assert.match(strip(path.join(dist, v, 'holiday-club.html')), /Closed on public holidays and for two weeks over Christmas and New Year/, `${v} holiday club page`);
    assert.match(strip(path.join(dist, v, 'our-services.html')), /Closed on public holidays and for two weeks over Christmas and New Year/, `${v} Our services`);
  }
});

test('Life at CASS: the eight real photographs, each approved, uncropped, no camera data (GPS) left in the files, no "a look at our settings" text', () => {
  const photos = JSON.parse(read(path.join(app, 'src/data/photos.json')));
  const real = photos.slots.filter((s) => s.src);
  for (const s of real) {
    assert.ok(s.alt && s.caption && s.approvedBy, `${s.id}: alt text, caption and approver`);
    const file = path.join(app, 'public', s.src.replace(/^\//, ''));
    assert.ok(fs.existsSync(file), `${s.id}: ${s.src} exists`);
    const bytes = fs.readFileSync(file);
    assert.ok(!bytes.includes(Buffer.from('Exif')) && !bytes.includes(Buffer.from('GPS')), `${s.id}: no EXIF or GPS data in the file`);
    assert.ok(bytes.length < 400_000, `${s.id}: a sensible file size`);
    assert.ok(s.width && s.height, `${s.id}: its real size is recorded, so the page does not jump`);
  }
  assert.doesNotMatch(read(path.join(app, 'src/data/local-facts.json')), /look at our settings/i);
  if (fs.existsSync(dist)) for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    assert.doesNotMatch(html, /A look at our settings/i, `${v}: the intro text is gone`);
    const shown = (html.match(/data-photo="life-[a-z-]+"[^>]*data-approved="true"/g) || []).length;
    if (v === 'plain') assert.equal(shown, 0, 'plain keeps its marked placeholders');
    else assert.equal(shown, 8, `${v}: all eight gallery photographs show`);
  }
});

test('voice: no stock phrases, no em dashes and at most one exclamation mark on any page (seven on the home pages, for the approved copy) (the comments are the parents\' own words and have none)', { skip: !fs.existsSync(dist) }, () => {
  const stock = /\b(journey|nurtur\w*|tapestry|foster\w*|vibrant|thriv\w*|empower\w*|cherish\w*|embark\w*|bespoke|holistic)\b/i;
  for (const f of files(dist, ['.html'])) {
    // The parents' comments are their own words, so they are left out of this check (they use exclamation marks and one says "thrive").
    const text = read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<blockquote[\s\S]*?<\/blockquote>/g, '').replace(/<[^>]+>/g, ' ');
    const name = path.relative(dist, f);
    assert.doesNotMatch(text, stock, `${name}: stock phrase`);
    assert.ok(!text.includes('—'), `${name}: em dash`);
    // Rhys's home page copy has seven exclamation marks, so the three home pages may have seven. Every other page keeps to one.
    const limit = /^(plain|designed|mix|index)\.html$/.test(name) ? 7 : /contact-us\.html$/.test(name) ? 2 : 1; // the Contact us pages share Rhys's "We'd love to hear from you!" block, which has two
    assert.ok((text.match(/!/g) || []).length <= limit, `${name}: more than ${limit} exclamation mark(s)`);
  }
});

// Rhys's latest home page copy, character for character. Nothing here may be tidied, shortened, reordered or corrected (not even obvious typos):
// if the wording looks wrong, tell Rhys instead of changing it.
const HOME_COPY = [
  'Out of school care for families across East Renfrewshire',
  'Hello and welcome to Clarkston After School Service!',
  "We've been looking after primary school children across East Renfrewshire for over a decade, starting all the way back in 2014.",
  "Just like your children, we've grown over the years! We now manage six services covering ten local primary schools in the area, and we've had the pleasure of getting to know so many children and their families along the way.",
  "We know from our own experiences how busy family life can be, and this is where we come in to lend a helping hand, giving you one less thing to worry about and your children somewhere they can look forward to coming before and after school.",
  'From the first school bell to the last',
  'Mornings are an important start to the day, which is why our breakfast club opens at 7.30am and runs until 9am, giving your children time to enjoy a healthy breakfast and have a bit of fun with their friends before heading off to school.',
  "And once that last school bell rings for the day, we're there to welcome them back!",
  'Our after school care runs from the end of the school day until 6pm, giving you a little bit more flexibility around your working day while your children enjoy their time with their friends.',
  "Of course, the school holidays can be a bit of a juggling act too! And once again, we are here to lend a helping hand during the East Renfrewshire Council school holidays, offering full days of childcare and plenty for the children to get up to so it is a fun packed holiday period for them",
  'We do take a little break to ourselves on public holidays and during the Christmas and New Year school holidays.',
  'So, what do we get up to at CASS?',
  'We provide a range of healthy breakfast options and afternoon snacks, and we love encouraging good health and physical activity through plenty of outdoor play opportunities, where children can get out and about and explore the natural environment',
  'Our activities are very much led by the children themselves, and we offer a broad range of games, arts and crafts, with lots of opportunities for physical, creative and imaginative play!',
  "After spending most of their day at school, we think it's important that children have a bit of time to themselves and can choose what they fancy getting up to.",
  "And for those who'd like to get their homework out of the way before heading home, we're more than happy to provide a bit of support and supervision during our after school sessions too.",
  "There's a place for everyone at CASS",
  'One of the most rewarding parts of working with children is getting to know their individual personalities, finding out what makes them tick and watching them grow over the years and seeing their little personalities grow.',
  'Clarkston After School Service is an entirely secular and inclusive organisation, and we want every child who comes through our doors to feel welcome and comfortable being themselves.',
  'Meet the people behind CASS',
  "We know how important it is for you to feel comfortable with the people looking after your children, and we'd love for you to get to know a bit more about us and the people behind our services.",
  'All of our services are registered with the Care Inspectorate, and every member of our staff team is subject to thorough vetting and enhanced PVG Disclosure Scotland checks, as well as being registered with the Scottish Social Services Council (SSSC).',
  'Find your local CASS service',
  'We operate six separate services covering ten local primary schools:',
  "Have a look through our services to find out a bit more about the childcare we offer at your child's school and how to get in touch with your local team.",
  "If you're not quite sure which service you need, just give us a shout and we'll help you work it out.",
  "We'd love to hear from you!",
  "Whether you're looking for childcare for the first time or you're simply looking for a bit of extra help around your family's busy routine, we'd love to hear from you.",
  "If you'd like to enquire about a place for your child or have a chat with us about what we offer, please complete our contact form and one of the team will be in touch!",
  'We look forward to getting to know you and your family.',
];
const TEN_SCHOOLS = ['Braidbar Primary School', 'Carlibar Primary School', 'Carolside Primary School', 'Busby Primary School', 'Eaglesham Primary School', 'Giffnock Primary School', 'Netherlee Primary School', "St Clare's Primary School", "St John's Primary School", 'Calderwood Lodge Primary School'];

test('home copy: Rhys\'s latest wording is on all three home pages exactly as he wrote it, in his order, with the ten schools one per line', { skip: !fs.existsSync(dist) }, () => {
  const decode = (t) => t.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    const text = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'));
    let at = 0;
    for (const line of HOME_COPY) {
      const i = text.indexOf(line, at);
      assert.ok(i >= 0, `${v}: missing or reworded, or out of order: "${line.slice(0, 70)}"`);
      at = i + line.length;
    }
    // the exact endings that must not get a full stop added, and the repeated ending that must stay
    assert.doesNotMatch(text, /explore the natural environment\./);
    assert.doesNotMatch(text, /fun packed holiday period for them\./);
    assert.match(text, /watching them grow over the years and seeing their little personalities grow\./);
    const list = [...html.matchAll(/<ul class="school-list"[^>]*>([\s\S]*?)<\/ul>/g)][0][1];
    assert.deepEqual([...list.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => decode(m[1])), TEN_SCHOOLS, `${v}: the ten schools, one per line, in his order`);
    assert.ok(html.indexOf('id="team"') < html.indexOf('id="services"'), `${v}: Meet the people behind CASS comes before Find your local CASS service, as in his copy`);
  }
  // each of the ten schools is a school the register says a service covers (the factual check)
  const covered = new Set(SIX.flatMap((id) => data.services[id].schools.value).map((n) => n.replace(/’/g, "'")));
  for (const s of TEN_SCHOOLS) assert.ok(covered.has(s), `${s} is not covered by any service in the register`);
});


test('Our services: every service is a collapsed click-down panel (a native details, so it works by keyboard, on phones and without scripting), with all its content inside, on every version', { skip: !fs.existsSync(dist) }, () => {
  for (const v of ['plain', 'designed', 'mix']) for (const f of [`${v}.html`, path.join(v, 'our-services.html')]) {
    const html = read(path.join(dist, f));
    const panels = [...html.matchAll(/<details class="svc[^"]*" data-service="([a-z-]+)"([^>]*)>([\s\S]*?)<\/details>/g)];
    assert.equal(panels.length, 7, `${f}: six services and holiday club`);
    for (const [, id, attrs, inner] of panels) {
      assert.doesNotMatch(attrs, /\bopen\b/, `${f}: ${id} is collapsed by default`);
      assert.match(inner, /<summary>[\s\S]*?<span class="s-name">/, `${f}: ${id} has a summary with its name`);
      assert.doesNotMatch(inner.match(/<summary>[\s\S]*?<\/summary>/)[0], /<h[1-6]/, `${f}: no heading inside a summary`);
      assert.ok(inner.includes(`id="${id}"`), `${f}: the panel carries the id, so a link to #${id} opens it`);
      assert.match(inner, /Enquire about/, `${f}: ${id} keeps its Enquire button`);
      if (id !== 'holiday-club') for (const need of ['Schools', 'What we run', 'Where', 'Phone', 'Email', 'Care Inspectorate', 'CS20', 'Call ']) assert.ok(inner.includes(need), `${f}: ${id} keeps "${need}"`);
    }
  }
});

test('What parents say: initials show by default (placeholders until real ones arrive), one confirm note, and no switch', { skip: !fs.existsSync(dist) }, () => {
  const t = JSON.parse(read(path.join(app, 'src/data/testimonials.json')));
  for (const q of t.quotes) if (q.initials) assert.match(q.initials, /^[A-Z]\.?( ?[A-Z]\.?){0,3}$/, 'real initials are capital letters');
  for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    assert.ok(!html.includes('data-quote-switch') && !html.includes('?quotes=') && !html.includes('data-quotes-option'), `${v}: the Without/With initials switch is gone`);
    assert.equal((html.match(/<figure class="quote">/g) || []).length, t.quotes.length, `${v}: every comment is on the page`);
    assert.equal((html.match(/<p class="placeholder-note"/g) || []).length, 1, `${v}: one note`);
  }
  const css = read(path.join(app, 'src/styles/system.css'));
  assert.doesNotMatch(css, /data-quotes|quote-switch/, 'no switch rules left');
  assert.doesNotMatch(read(path.join(app, 'src/scripts/enhance.ts')), /quotes/, 'no switch script left');
});

test('dropdowns: only Our services has them. What we do (Breakfast club, After school care, a place for everyone), the opening, the FAQs and the holiday club page have none', { skip: !fs.existsSync(dist) }, () => {
  for (const f of ['plain.html', 'designed.html', 'mix.html', 'plain/our-services.html', 'designed/our-services.html', 'mix/our-services.html', 'plain/holiday-club.html', 'designed/holiday-club.html', 'mix/holiday-club.html']) {
    const html = read(path.join(dist, f));
    const all = (html.match(/<details/g) || []).length;
    const inServices = ((html.match(/<section[^>]*id="services"[\s\S]*?<\/section>/) || [''])[0].match(/<details/g) || []).length;
    assert.equal(all, inServices, `${f}: every dropdown is in Our services`);
    const what = (html.match(/<section[^>]*id="what-we-do"[\s\S]*?<\/section>/) || [''])[0];
    assert.doesNotMatch(what, /<details|<summary|aria-expanded/, `${f}: What we do has nothing to open`);
  }
});

test('Lesley\'s FAQ wording (3 Dec 2026): school travel, what the children eat, how to book, and the registration and amendment fees under cost instead of booking, on every version', { skip: !fs.existsSync(dist) }, () => {
  for (const v of ['plain', 'designed', 'mix']) {
    const html = read(path.join(dist, `${v}.html`));
    const faq = html.match(/<section[^>]*id="faq"[\s\S]*?<\/section>/)[0];
    const text = faq.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const answer = (q) => { const i = text.indexOf(q); const rest = text.slice(i + q.length); const j = rest.search(/ (What|How|Do|Can|Are) [^?]*\?/); return (j < 0 ? rest : rest.slice(0, j)).trim(); };
    assert.match(answer('How do children get to and from school?'), /^Where a service is not based within the school, we operate a walking bus to and from school\. We ask that all children \(and staff\) wear hi viz vests or sashes on our walking bus\.$/, `${v}: school travel`);
    const eat = answer('What do the children eat?');
    assert.ok(eat.includes('We follow Healthy Eating in Schools and Setting the Table guidance. We cater to food allergies and specialist dietary requirements, as advised by parents and families.'), `${v}: what the children eat`);
    const book = answer('How do I book a place?');
    assert.match(book, /^Click on this link for general enquiries, or contact your preferred service directly\.$/, `${v}: how to book`);
    assert.doesNotMatch(book, /fee/i, `${v}: no fees under booking`);
    assert.match(faq, /<a class="in-text" href="[^"]*contact-us\?service=cass-general#enquire"[^>]*data-route="cass-general"/, `${v}: the link goes to general enquiries`);
    assert.match(answer('What does it cost?'), /no registration or amendment fees/i, `${v}: the fees line is under cost`);
    assert.doesNotMatch(faq, /Menus and allergy arrangements/, `${v}: the allergy placeholder is gone, answered by Lesley`);
  }
});

test('emails: the public service addresses are not in the page source (no mailto, no plain address), each has a no-script link to the form, and the script puts them together', { skip: !fs.existsSync(dist) }, () => {
  for (const f of files(dist, ['.html', '.js', '.xml', '.txt', '.json'])) {
    const t = read(f);
    if (f.endsWith('.html')) assert.doesNotMatch(t, /mailto:/i, `${path.relative(dist, f)}: no mailto: link in the page source`);
    assert.doesNotMatch(t, /[A-Za-z0-9._-]+@(?:clarkstonafterschool|growchildcare)\.[a-z.]+/i, `${path.relative(dist, f)}: no plain email address in the source`);
  }
  for (const v of HOMES) for (const page of ['contact-us', 'our-services']) {
    const html = read(path.join(dist, v, `${page}.html`));
    const slots = html.match(/<span class="email-slot"[^>]*>.*?<\/span>/g) || [];
    assert.equal(slots.length, 6, `${v}/${page}: six service email slots`);
    for (const sl of slots) assert.match(sl, /<a class="in-text" href="[^"]*\/contact-us\?service=[a-z-]+#enquire" data-email-fallback>Email us through the enquiry form<\/a>/, `${v}/${page}: a plain link to the form without scripting`);
  }
  const js = read(path.join(app, 'src/scripts/enhance.ts'));
  assert.match(js, /data-email-slot/);
});

test('Rhys 8 Dec: heading, curly quotes, What we do columns, holiday photo strip, scenic frame and the stronger banners are in the build', { skip: !fs.existsSync(dist) }, () => {
  for (const v of ['designed', 'mix']) {
    const home = read(path.join(dist, `${v}.html`));
    assert.match(home, /<h2 id="say-h">What our parents have to say about us<\/h2>/, `${v}: new parents heading`);
    assert.ok(!home.includes('>What parents say<'), `${v}: the old heading is gone, nav included`);
    assert.equal((home.match(/<blockquote><p>\u201c[^<]+\u201d<\/p><\/blockquote>/g) || []).length, 4, `${v}: every comment is in curly quotes`);
    assert.ok(home.includes('class="scenic-frame"'), `${v}: the fountain photo has its frame`);
    const holiday = read(path.join(dist, v, 'holiday-club.html'));
    assert.match(holiday, /<ul class="photo-row" role="list">/, `${v}: holiday photos in one row`);
  }
  const css = read(path.join(app, 'src/styles/system.css'));
  assert.match(css, /\.do-grid[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/, 'three columns on a wide screen');
  assert.doesNotMatch(css, /\.do \{[^}]*border: var\(--bw\)/, 'What we do has no boxes');
  assert.doesNotMatch(read(path.join(app, 'src/styles/simple.css')), /^\.svc \{/m, 'the old .svc rules that clipped the first service box are gone');
});
