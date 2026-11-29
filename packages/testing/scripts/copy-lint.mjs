// Copy lint for everything a visitor can read: app source text and built HTML.
// Fails on em dashes, American spellings and banned filler. Flags long sentences (warning only).
import fs from 'node:fs';
import path from 'node:path';
import { REPO, walk, visibleText, APPS } from './lib.mjs';

export const AMERICAN = ['color', 'colors', 'colorful', 'favorite', 'favorites', 'organize', 'organized', 'organization', 'organizations', 'center', 'centers', 'centered', 'behavior', 'behaviors', 'program', 'programs', 'enroll', 'enrollment', 'license', 'practice', 'mom', 'moms', 'diaper', 'diapers', 'daycare', 'kindergarten', 'vacation', 'recognize', 'apologize', 'customize', 'personalized', 'traveling', 'canceled', 'jewelry', 'gray', 'catalog', 'analyze'];
// "license" and "practice" are fine as British nouns; they are listed for review rather than failure.
const REVIEW_ONLY = new Set(['license', 'practice', 'program', 'programs']);
export const FILLER = ['world-class', 'world class', 'unparalleled', 'cutting-edge', 'cutting edge', 'one-stop', 'one stop shop', 'best-in-class', 'second to none', 'state-of-the-art', 'state of the art', 'synergy', 'leverage', 'seamless', 'seamlessly', 'game-changer', 'game changer', 'top-notch', 'unrivalled', 'unrivaled', 'next level', 'elevate your', 'look no further', 'in today\'s fast-paced', 'we pride ourselves', 'passionate about', 'nestled', 'bespoke solutions'];

export function lintText(text, where) {
  const errors = [], warnings = [];
  if (text.includes('—')) errors.push(`${where}: em dash found`);
  const lower = text.toLowerCase();
  for (const w of AMERICAN) {
    const re = new RegExp(`(^|[^a-z-])${w}([^a-z-]|$)`, 'i');
    if (re.test(lower)) (REVIEW_ONLY.has(w) ? warnings : errors).push(`${where}: American spelling or term "${w}"`);
  }
  for (const f of FILLER) if (lower.includes(f)) errors.push(`${where}: filler phrase "${f}"`);
  for (const s of text.split(/(?<=[.!?])\s+|\n+/)) if (s.split(/\s+/).filter(Boolean).length > 25) warnings.push(`${where}: long sentence (${s.split(/\s+/).length} words): "${s.slice(0, 70)}..."`);
  return { errors, warnings };
}

// Strings in code that aren't prose: SVG path data, numbers, colours, class lists, identifiers, URLs.
// Prose needs at least two words of two or more letters and mostly letters overall.
export function isProse(literal) {
  const t = literal.slice(1, -1).trim();
  if (!t) return false;
  if (!/\s/.test(t)) return false; // a single token: identifier, event name, key or class
  if (/^[\sMmLlHhVvCcSsQqTtAaZz0-9.,+\-eE]+$/.test(t)) return false; // SVG path or number list
  if (/^(#|rgb|hsl|oklch|var\(|https?:|\/|\.\/|@)/.test(t)) return false;
  const words = t.match(/[A-Za-z\u00C0-\u024F']{2,}/g) || [];
  if (words.length < 2) return false;
  const letters = (t.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
  return letters / t.replace(/\s/g, '').length > 0.6;
}

function stripCode(src, ext) {
  // Only lint human-readable strings: drop frontmatter/code fences, CSS and import lines.
  let s = src.replace(/^---[\s\S]*?---/, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ');
  if (ext === '.css') return '';
  if (['.ts', '.tsx', '.mjs', '.js'].includes(ext)) s = (s.match(/(["'`])(?:(?!\1)[^\\]|\\.)*\1/g) || []).filter(isProse).join('\n');
  return visibleText(s.replace(/class(Name)?="[^"]*"/g, ' '));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let errors = [], warnings = [];
  for (const app of APPS) {
    for (const f of walk(path.join(REPO, 'apps', app, 'src'), ['.astro', '.md', '.mdx', '.tsx', '.ts', '.mjs', '.json'])) {
      const r = lintText(stripCode(fs.readFileSync(f, 'utf8'), path.extname(f)), path.relative(REPO, f));
      errors.push(...r.errors); warnings.push(...r.warnings);
    }
    for (const f of walk(path.join(REPO, 'apps', app, 'dist'), ['.html'])) {
      const r = lintText(visibleText(fs.readFileSync(f, 'utf8')), path.relative(REPO, f));
      errors.push(...r.errors); warnings.push(...r.warnings);
    }
  }
  for (const w of warnings) console.log('warn  ' + w);
  for (const e of errors) console.log('FAIL  ' + e);
  console.log(`copy lint: ${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
