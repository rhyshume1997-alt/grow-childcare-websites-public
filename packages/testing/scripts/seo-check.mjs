// Checks built output of each app: titles, descriptions, canonicals, h1, lang, robots, sitemap, JSON-LD.
import fs from 'node:fs';
import path from 'node:path';
import { SITES, absoluteUrl } from '@grow/config';
import { REPO, walk, APPS } from './lib.mjs';

const only = process.argv[2];
let failures = 0;
const fail = (m) => { failures++; console.log('FAIL  ' + m); };
for (const app of APPS.filter((a) => !only || a === only)) {
  const dist = path.join(REPO, 'apps', app, 'dist');
  if (!fs.existsSync(dist)) {
    if (process.env.CI || only) { fail(`${app}: no dist, run the build first`); continue; }
    console.log(`skip  ${app}: no dist here (run its build to check it; CI checks all three)`); continue;
  }
  const titles = new Map(), descs = new Map(), indexable = [];
  for (const file of walk(dist, ['.html'])) {
    const rel = path.relative(dist, file);
    const html = fs.readFileSync(file, 'utf8');
    const where = `${app}/${rel}`;
    const route = rel === 'index.html' ? '/' : '/' + rel.replace(/(\/index)?\.html$/, '');
    if (!/<html[^>]*\slang="en-GB"/.test(html)) fail(`${where}: html lang must be en-GB`);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    const canon = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1];
    if (!title) fail(`${where}: missing title`); else if (titles.has(title)) fail(`${where}: duplicate title with ${titles.get(title)}`); else titles.set(title, rel);
    if (!desc) fail(`${where}: missing meta description`); else if (descs.has(desc)) fail(`${where}: duplicate description`); else descs.set(desc, rel);
    if (!robots) fail(`${where}: missing meta robots`);
    else if (process.env.SITE_ENV !== 'production' && !robots.includes('noindex')) fail(`${where}: preview build must be noindex`);
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) fail(`${where}: expected one h1, found ${h1s}`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try { const j = JSON.parse(m[1]); if (!j['@context'] || !j['@type']) fail(`${where}: JSON-LD missing @context or @type`); } catch { fail(`${where}: JSON-LD does not parse`); }
    }
    const isSpecial = rel === '404.html' || html.includes('data-page-indexable="false"');
    if (!isSpecial) {
      if (canon !== absoluteUrl(app, route)) fail(`${where}: canonical ${canon} should be ${absoluteUrl(app, route)}`);
      indexable.push(absoluteUrl(app, route));
    }
  }
  const sm = path.join(dist, 'sitemap.xml');
  if (!fs.existsSync(sm)) fail(`${app}: no sitemap.xml`); else {
    const locs = [...fs.readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    const want = [...indexable].sort();
    if (JSON.stringify(locs) !== JSON.stringify(want)) fail(`${app}: sitemap lists [${locs}] but indexable pages are [${want}]`);
  }
  const rb = path.join(dist, 'robots.txt');
  if (!fs.existsSync(rb)) fail(`${app}: no robots.txt`);
  else if (process.env.SITE_ENV !== 'production' && !/Disallow: \/\s*$/m.test(fs.readFileSync(rb, 'utf8'))) fail(`${app}: preview robots.txt must disallow /`);
  const vj = path.join(REPO, 'apps', app, 'vercel.json');
  if (!fs.existsSync(vj) || !fs.readFileSync(vj, 'utf8').includes('noindex')) fail(`${app}: vercel.json must send X-Robots-Tag noindex at prototype stage`);
  console.log(`${app}: checked ${titles.size} pages, ${indexable.length} indexable (${SITES[app].origin})`);
}
console.log(`seo check: ${failures} failures`);
process.exit(failures ? 1 : 0);
