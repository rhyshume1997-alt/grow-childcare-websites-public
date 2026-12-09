// The default build is the clean one: no review markers anywhere in the page. These tests need the DEFAULT build (pnpm build:cass) and skip themselves on a
// build made with CASS_MARKERS=1 (the internal review build, which the other suites test). Run: pnpm build:cass && node --test apps/cass/test/clean.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(app, 'dist');
const built = fs.existsSync(path.join(dist, 'designed.html'));
const read = (f) => fs.readFileSync(path.join(dist, f), 'utf8');
const markersBuild = built && read('designed.html').includes('data-markers-set');
const skip = !built || markersBuild;
const PAGES = ['index.html', 'designed.html', 'designed/our-services.html', 'designed/holiday-club.html', 'designed/prices.html', 'designed/contact-us.html', '404.html'];
const PLAIN_AND_MIX = ['plain.html', 'mix.html', 'plain/our-services.html', 'mix/our-services.html', 'plain/prices.html', 'mix/holiday-club.html'];

test('clean build: no markers bar, no Private prototype strip, no key, no fact flags, no marker words, on every page', { skip }, () => {
  for (const f of [...PAGES, ...PLAIN_AND_MIX]) {
    const html = read(f);
    assert.doesNotMatch(html, /data-markers-set|data-markers-bar|class="vbar/, `${f}: no markers bar`);
    assert.doesNotMatch(html, /review-strip|Private prototype\. Details/, `${f}: no review strip`);
    assert.doesNotMatch(html, /Reading the marks|class="legend"/, `${f}: no key`);
    assert.doesNotMatch(html, /fact-flag|data-fact-status|data-note=|placeholder-note|data-placeholder-note/, `${f}: no markers or notes`);
    assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ''), />[^<]*(to be supplied|to be confirmed|to be decided|Unverified|unconfirmed|Photograph to take|Photo to follow|To be approved|Placeholder initials|confirm with CASS)[^<]*</i, `${f}: no marker wording in the text`);
    assert.match(html, /<html lang="en-GB" data-markers="clean">/, `${f}: built in the clean state`);
  }
});

test('clean build: content stays (placeholder initials, photo boxes without text, no empty rows)', { skip }, () => {
  const home = read('designed.html');
  for (const i of ['A.B.', 'C.D.', 'E.F.', 'G.H.']) assert.ok(home.includes(i), `initials ${i} kept`);
  for (const f of ['designed.html', 'designed/our-services.html', 'designed/holiday-club.html', 'designed/prices.html']) {
    const html = read(f);
    assert.doesNotMatch(html, /<photo-ph|class="photo-ph"[^>]*>[^<]+</, `${f}: photo boxes hold no text`);
    assert.doesNotMatch(html, /<(dd|li|p|td)[^>]*>\s*<\/\1>/, `${f}: no empty rows, items or cells`);
  }
  assert.match(home, /What our parents have to say about us/);
});

test('clean build: every page stays out of search (robots.txt disallows all, every page noindex)', { skip }, () => {
  assert.match(read('robots.txt'), /Disallow: \//);
  for (const f of [...PAGES, ...PLAIN_AND_MIX]) assert.match(read(f), /<meta name="robots" content="noindex, nofollow">/, `${f}: noindex`);
});

test('clean build: the markers still exist in the code and a CASS_MARKERS=1 build brings them back', () => {
  assert.match(fs.readFileSync(path.join(app, 'src/lib/markers.ts'), 'utf8'), /CASS_MARKERS === '1'/);
  assert.ok(fs.existsSync(path.join(app, 'FACTS-NEEDED.md')), 'FACTS-NEEDED.md is kept');
});

test('clean build: no draft, prototype or preview wording and no empty photo slot anywhere visitors can look', { skip }, () => {
  for (const f of [...PAGES, ...PLAIN_AND_MIX]) {
    const html = read(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
    assert.doesNotMatch(html, /Private prototype|Not for publication|protected preview|Draft wording|for your approval|will be added here once|Simulated enquiry|>[^<]*\bplaceholder\b|photo-ph|data-approved="false"/i, `${f}: no draft or prototype signal`);
  }
  const home = read('designed.html');
  assert.doesNotMatch(home, /data-photo="team-photo"/, 'no empty team photograph slot');
  assert.match(home, /Meet the people behind CASS/, 'the section itself stays');
  assert.match(home, /team-grid team-grid--solo/, 'and reads as one column of text');
  assert.match(home, /id="life-at-cass"/, 'Life at CASS keeps its approved photographs');
});

test('clean build: prices stay out until an amount is supplied (no table, no links, no sitemap entry, page noindex)', { skip }, () => {
  const sitemap = read('sitemap.xml');
  assert.doesNotMatch(sitemap, /prices/, 'not in the sitemap');
  for (const v of ['plain', 'designed', 'mix']) {
    const page = read(`${v}/prices.html`);
    assert.match(page, /<meta name="robots" content="noindex, nofollow">/, `${v}: the prices page is noindex`);
    assert.doesNotMatch(page, /What we charge|price-table|January increase|class="th-sub"/, `${v}: no table, no January note, no What we charge`);
  }
  for (const f of [...PAGES, ...PLAIN_AND_MIX].filter((x) => !/prices\.html$/.test(x))) {
    const html = read(f);
    assert.doesNotMatch(html, /href="[^"]*\/prices[#"?]/, `${f}: nothing links to the prices page`);
    assert.doesNotMatch(html, />Prices</, `${f}: no Prices in the menu or footer`);
  }
  assert.doesNotMatch(read('designed/holiday-club.html'), /id="price-h"|See the prices page/, 'holiday club: no Prices section or link');
  assert.doesNotMatch(read('designed.html'), /prices page|Prices and payment/, 'home FAQ: no prices wording or link');
});

test('clean build: the Grow family links open the options previews', { skip }, () => {
  for (const f of ['designed.html', 'designed/contact-us.html', 'mix.html']) {
    const html = read(f);
    assert.ok(html.includes('href="https://gcw-grow-options.vercel.app/"'), `${f}: Grow Childcare link`);
    assert.ok(html.includes('href="https://gcw-wedding-options.vercel.app/"'), `${f}: Wedding Crèche Scotland link`);
    assert.doesNotMatch(html, /gcw-(grow|wedding)-preview/, `${f}: no old preview address`);
  }
});
