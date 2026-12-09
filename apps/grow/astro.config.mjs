// Grow app. Owned by the Grow builder.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { getSite } from '@grow/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKERS_ON } from './lib/versions.mjs';

// Markers (To confirm, Unverified, To follow, fact flags and the notes to Lesley) are for the team only. Unless the build is made with
// GROW_MARKERS=on, they are taken out of every built page, not just hidden: the visitor's page has no marker in it at all.
const STRIP = [
  /\s?<span class="(?:draft|fact-flag)"[^>]*>[^<]*<\/span>/g,
  /<p class="(?:pending|to-confirm)"[^>]*>(?:(?!<\/p>)[\s\S])*<\/p>/g,
];
// Anything marked data-note-only (draft notes, placeholder photo slots, "to be supplied" lines) goes too. Removal is balanced on the element's own tag.
function dropNoteOnly(html) {
  const open = /<([a-z][a-z0-9]*)\b[^>]*\bdata-note-only\b[^>]*>/i;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const tag = m[1].toLowerCase(), start = m.index; let depth = 1, i = start + m[0].length;
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = i;
    for (let t = re.exec(html); t; t = re.exec(html)) { depth += t[1] ? -1 : 1; if (depth === 0) { i = t.index + t[0].length; break; } }
    if (depth !== 0) throw new Error(`unbalanced <${tag}> in a data-note-only element`);
    html = html.slice(0, start) + html.slice(i);
  }
  return html;
}
const withoutMarkers = () => ({
  name: 'grow-without-markers',
  hooks: {
    'astro:build:done': ({ dir }) => {
      // Plain and Mix are not part of the live site: their pages are dropped (vercel.json redirects their old addresses to Designed). GROW_ALT_VERSIONS=on keeps them for the team.
      if (process.env.GROW_ALT_VERSIONS !== 'on') for (const v of ['plain', 'mix']) { const d = fileURLToPath(dir); fs.rmSync(path.join(d, v), { recursive: true, force: true }); fs.rmSync(path.join(d, v + '.html'), { force: true }); }
      if (MARKERS_ON) return;
      const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
        const f = path.join(d, e.name);
        if (e.isDirectory()) return walk(f);
        if (!f.endsWith('.html')) return;
        let h = fs.readFileSync(f, 'utf8'); const before = h;
        for (const re of STRIP) h = h.replace(re, '');
        h = dropNoteOnly(h);
        if (h !== before) fs.writeFileSync(f, h);
      });
      walk(fileURLToPath(dir));
    },
  },
});

export default defineConfig({
  site: getSite('grow').origin,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [react(), withoutMarkers()],
  vite: { ssr: { noExternal: [/^@grow\//] } },
  devToolbar: { enabled: false },
});
