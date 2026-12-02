// Rhys's home copy (src/data/home-copy.mjs), split by his own headings so the existing sections can take his words: his headings become the
// section headings, his paragraphs the section text, his button labels the button labels. Nothing here edits a word of it.
import { HOME_COPY } from '../src/data/home-copy.mjs';

const firstH2 = HOME_COPY.findIndex((b) => b.t === 'h2');
const sections = [];
for (const b of HOME_COPY.slice(firstH2)) { if (b.t === 'h2') sections.push({ h2: b.text, blocks: [] }); else sections[sections.length - 1].blocks.push(b); }
const find = (start) => { const s = sections.find((x) => x.h2.startsWith(start)); if (!s) throw new Error(`The home copy has no section starting "${start}"`); return s; };

export const HOME = {
  h1: HOME_COPY[0].text,                          // "Welcome to Grow Childcare!"
  intro: HOME_COPY.slice(1, firstH2),              // the five opening paragraphs
  about: find('A little more'),                    // the two businesses (h3, paragraphs, button)
  work: find('Come and work'),
  growing: find('Growing together'),
  meet: find('Meet the people'),
  contact: find("We'd love"),
  registration: find('Registration'),
};

// The two businesses of the "A little more about what we do" section, by service name: { h3, ps, button }.
export function businessCopy() {
  const out = {}; let cur = null;
  for (const b of HOME.about.blocks) { if (b.t === 'h3') cur = out[b.text] = { h3: b.text, ps: [], button: '' }; else if (cur && b.t === 'p') cur.ps.push(b); else if (cur && b.t === 'button') cur.button = b.text; }
  return out;
}
