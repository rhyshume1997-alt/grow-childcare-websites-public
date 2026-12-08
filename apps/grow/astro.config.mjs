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
const withoutMarkers = () => ({
  name: 'grow-without-markers',
  hooks: {
    'astro:build:done': ({ dir }) => {
      if (MARKERS_ON) return;
      const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
        const f = path.join(d, e.name);
        if (e.isDirectory()) return walk(f);
        if (!f.endsWith('.html')) return;
        let h = fs.readFileSync(f, 'utf8'); const before = h;
        for (const re of STRIP) h = h.replace(re, '');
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
