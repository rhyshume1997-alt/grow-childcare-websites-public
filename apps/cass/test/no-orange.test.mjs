// DESIGN EXPERIMENT REV 1: Rhys wants no orange anywhere. This scans every colour written in the source styles, the built CSS and the built HTML (inline styles,
// SVG) for orange, rust, terracotta, peach or salmon: hue 0 to 45 degrees (or 345 and up, the reds) with saturation over 25%. A pale cream (linen, paper) has the
// same hue but is nearly grey, so it is told apart by its HSV saturation: orange is above 10%, the creams are at 6% or less.
// ONE exception, by Rhys: the underline under the current menu item (the border-bottom-color of header.site nav a[aria-current="page"], #b87560). That single rule is
// removed before scanning; any other orange, and above all any orange text, still fails.
// The computed-style version (every element, hover, focus, active, errors) is e2e/no-orange.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMED = ['orange', 'darkorange', 'coral', 'lightcoral', 'tomato', 'salmon', 'darksalmon', 'lightsalmon', 'peachpuff', 'peru', 'sienna', 'chocolate', 'saddlebrown', 'sandybrown', 'orangered', 'brown', 'indianred', 'burlywood', 'rosybrown', 'terracotta', 'rust'];

export function isOrange(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d === 0) return false;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const l = (max + min) / 2, sHsl = d / (1 - Math.abs(2 * l - 1)), sHsv = d / max;
  return (h <= 45 || h >= 345) && sHsl > 0.25 && sHsv > 0.10;
}
test('the orange rule itself: terracotta, rust, peach and salmon are caught; linen, paper and the greens are not', () => {
  for (const hex of ['b87560', '8a4a37', 'f2ddd3', 'd99a92', 'd9b45a', 'c98a5e', 'b3541e', 'ff8800', 'fa8072']) assert.ok(isOrange(...hex.match(/../g).map((x) => parseInt(x, 16))), `#${hex} is orange`);
  for (const hex of ['f5f1e7', 'fbf9f4', 'dde3cb', 'e9eddc', 'c6cfac', '6c805b', '4c5f3c', '263f35', '345246', '1b2d25', '1f2d27', '46564b', 'e8eef6', '0a3a8c', 'ffffff']) assert.ok(!isOrange(...hex.match(/../g).map((x) => parseInt(x, 16))), `#${hex} is not orange`);
});

function colours(text) {
  const out = [];
  for (const m of text.matchAll(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g)) {
    let h = m[1]; if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    out.push([m[0], parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  }
  for (const m of text.matchAll(/rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/g)) out.push([m[0], +m[1], +m[2], +m[3]]);
  return out;
}
const ALLOWED_NAV_UNDERLINE = /header\.site nav a\[aria-current=("?)page\1\]\s*\{\s*border-bottom-color:\s*#b87560\s*;?\s*\}/g;
function orangeIn(text) {
  text = text.replace(ALLOWED_NAV_UNDERLINE, '');
  const hits = colours(text).filter(([, r, g, b]) => isOrange(r, g, b)).map(([s]) => s);
  for (const n of NAMED) if (new RegExp(`(?:^|[^-\\w#.])${n}(?![-\\w])`, 'i').test(text.replace(/\/\*[\s\S]*?\*\//g, ''))) hits.push(n);
  if (/\b(?:hsl|hsla|hwb|lch|oklch|oklab|lab)\(/i.test(text.replace(/\/\*[\s\S]*?\*\//g, ''))) hits.push('a colour function this scan cannot read (use hex or rgb)');
  return hits;
}
function walk(dir, exts) { return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name), exts) : exts.some((x) => e.name.endsWith(x)) ? [path.join(dir, e.name)] : []) : []; }
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('the one allowed orange is exactly the current-menu-item underline and nothing else', () => {
  const css = fs.readFileSync(path.join(app, 'src/styles/site.css'), 'utf8');
  assert.equal([...stripComments(css).matchAll(ALLOWED_NAV_UNDERLINE)].length, 1, 'the underline rule is there, as it was');
  assert.deepEqual(orangeIn('header.site nav a[aria-current="page"] { border-bottom-color: #b87560; }'), [], 'allowed');
  assert.deepEqual(orangeIn('header.site nav a[aria-current="page"] { color: #b87560; }'), ['#b87560'], 'orange text on that link is not allowed');
  assert.deepEqual(orangeIn('header.site nav a { border-bottom-color: #b87560; }'), ['#b87560'], 'the underline of any other link is not allowed');
  assert.deepEqual(orangeIn('header.site nav a[aria-current="page"] { border-bottom-color: #b87560; background: #8a4a37; }'), ['#b87560', '#8a4a37'], 'a bigger rule that adds anything else is not the exception');
});
test('no orange in the source styles, components, layouts or public SVG (comments excluded)', () => {
  const files = [...walk(path.join(app, 'src'), ['.css', '.astro', '.ts', '.tsx', '.mjs']), ...walk(path.join(app, 'public'), ['.svg', '.css', '.webmanifest'])];
  assert.ok(files.length > 20);
  const bad = files.flatMap((f) => { const hits = orangeIn(stripComments(fs.readFileSync(f, 'utf8')).replace(/<!--[\s\S]*?-->/g, '')); return hits.map((h) => `${path.relative(app, f)}: ${h}`); });
  assert.deepEqual(bad, []);
});
test('no orange in the built CSS and HTML (inline styles and SVG included)', { skip: !fs.existsSync(path.join(app, 'dist')) }, () => {
  const files = walk(path.join(app, 'dist'), ['.css', '.html', '.svg']);
  assert.ok(files.length > 5);
  // In HTML only the places a colour can be written are read (style attributes, <style> blocks, SVG paint attributes), never the words of the page ("orange" can be a fruit).
  const colourPlaces = (html) => [...html.matchAll(/\sstyle="([^"]*)"|<style[^>]*>([\s\S]*?)<\/style>|\s(?:fill|stroke|stop-color|flood-color|color)="([^"]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');
  const bad = files.flatMap((f) => { const raw = fs.readFileSync(f, 'utf8'); return orangeIn(stripComments(f.endsWith('.html') ? colourPlaces(raw) : raw)).map((h) => `${path.relative(app, f)}: ${h}`); });
  assert.deepEqual(bad, []);
});
