// The home page copy, written by Rhys (2 Dec 2026), kept word for word in src/copy/home.md. Edit that file to change the words.
// This file only reads it: it never rewrites, tidies or reorders anything.
//  - "# ", "## " and "### " lines are headings. A line that is all bold (**...**) is a bold paragraph.
//  - "• " lines are the bullet list, shown with the bullet as written.
//  - "**Button:** text" is the enquiry button. "**Email:** [address](mailto:address)" is the email line.
//  - A line wholly in [square brackets] is a note to Lesley: it shows as a visible "to confirm" marker, not as copy, and a
//    production build refuses to run while one is there.
//  - {{price:id}} and {{email}} are private: this repository is public, so the prices and Lesley's address are never written
//    here. They come from private build settings (WCS_PRICES_PUBLISHED=true with WCS_PRICE_LIST, and WCS_CONTACT_EMAIL, see
//    docs/HOME-COPY.md). Until they're set, each shows a visible "to follow" marker.
import raw from '../copy/home.md?raw';
import { siteEnv } from '@grow/config';
import { priceList } from '../data/menu';
import { reviewMarkers } from './markers';

type Env = Record<string, string | undefined>;
// em: a word Rhys wants in italics, written *like this* in home.md (8 Dec: "Every wedding is a *little* bit different").
export type Part = { text: string; em?: boolean } | { slot: 'price' | 'email'; id: string; value: string | null };
export type Block =
  | { kind: 'h1' | 'h2' | 'h3' | 'p' | 'strong' | 'bullet'; parts: Part[] }
  | { kind: 'button'; label: string }
  | { kind: 'email'; label: string; parts: Part[] }
  | { kind: 'note'; text: string };
export type Section = { heading: Block | null; blocks: Block[] };

export const PRICE_SLOTS = ['starter', 'teepee', 'practitioners-day', 'practitioners-evening', 'party-bags'];
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

export function contactEmail(env: Env = process.env): string | null {
  const v = (env.WCS_CONTACT_EMAIL ?? '').trim();
  return EMAIL.test(v) ? v : null;
}

// Split a line into plain text and private slots.
function partsOf(line: string, prices: Record<string, string>, email: string | null): Part[] {
  const out: Part[] = [];
  const re = /\{\{(price:([a-z-]+)|email)\}\}/g;
  let at = 0;
  for (const m of line.matchAll(re)) {
    if (m.index! > at) out.push({ text: line.slice(at, m.index) });
    if (m[2]) {
      if (!PRICE_SLOTS.includes(m[2])) throw new Error(`home.md: unknown price slot "${m[2]}"`);
      out.push({ slot: 'price', id: m[2], value: prices[m[2]] ?? null });
    } else out.push({ slot: 'email', id: 'email', value: email });
    at = m.index! + m[0].length;
  }
  if (at < line.length) out.push({ text: line.slice(at) });
  // *word* is italics: split the plain text around it (the stars are formatting, not words)
  return out.flatMap((p) => ('text' in p ? p.text.split(/(\*[^*\n]+\*)/).filter(Boolean).map((t) => (/^\*[^*]+\*$/.test(t) ? { text: t.slice(1, -1), em: true } : { text: t })) : [p]));
}

export function parseHomeCopy(text: string = raw, env: Env = process.env): Block[] {
  const prices = priceList(env);
  const email = contactEmail(env);
  const blocks: Block[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(#{1,3}) (.*)$/))) blocks.push({ kind: (['h1', 'h2', 'h3'] as const)[m[1].length - 1], parts: partsOf(m[2], prices, email) });
    else if ((m = line.match(/^\*\*Button:\*\* (.*)$/))) blocks.push({ kind: 'button', label: m[1] });
    else if ((m = line.match(/^\*\*Email:\*\* \[(.*)\]\(mailto:(.*)\)$/))) blocks.push({ kind: 'email', label: 'Email:', parts: partsOf(m[1], prices, email) });
    else if ((m = line.match(/^\*\*(.*)\*\*$/))) blocks.push({ kind: 'strong', parts: partsOf(m[1], prices, email) });
    else if ((m = line.match(/^\[(.*)\]$/))) blocks.push({ kind: 'note', text: line });
    else if (line.startsWith('• ')) blocks.push({ kind: 'bullet', parts: partsOf(line, prices, email) });
    else blocks.push({ kind: 'p', parts: partsOf(line, prices, email) });
  }
  return blocks;
}

/** The page in sections: the opening (the h1 and what follows it), then one section per "## " heading. */
export function homeSections(env: Env = process.env): Section[] {
  const blocks = parseHomeCopy(raw, env);
  if (siteEnv(env) === 'production' && blocks.some((b) => b.kind === 'note')) {
    throw new Error('Production build blocked: the home page copy still has a note to Lesley in [square brackets] (src/copy/home.md).');
  }
  const sections: Section[] = [];
  for (const b of reviewMarkers(env) ? blocks : asIs(blocks)) {
    if (b.kind === 'h1' || b.kind === 'h2') sections.push({ heading: b, blocks: [] });
    else (sections.at(-1) ?? sections[sections.push({ heading: null, blocks: [] }) - 1]).blocks.push(b);
  }
  return sections;
}

// As is (8 Dec, src/lib/markers.ts): with the review markers off, nothing "to follow" is shown. A price or the email that isn't set
// is left out, with the " | " before it; a line that was only that slot goes; notes to Lesley aren't shown. His words are unchanged.
const unset = (p: Part) => !('text' in p) && !p.value;
function dropUnset(parts: Part[]): Part[] {
  const out: Part[] = [];
  for (const p of parts) {
    if (!unset(p)) { out.push(p); continue; }
    const prev = out.at(-1);
    if (prev && 'text' in prev) { const t = prev.text.replace(/\s*\|\s*$/, ''); if (t) out[out.length - 1] = { ...prev, text: t }; else out.pop(); }
  }
  return out;
}
const isBlank = (parts: Part[]) => parts.every((p) => unset(p) || ('text' in p && !p.text.trim()));
export function asIs(blocks: Block[]): Block[] {
  return blocks.flatMap((b): Block[] => {
    if (b.kind === 'note') return [];
    if (b.kind === 'button') return [b];
    if (isBlank(b.parts)) return [];
    return [{ ...b, parts: dropUnset(b.parts) } as Block];
  });
}

/** Rhys's sections by number: 0 is the opening (the h1 and what follows), 1 to 8 are his "## " sections, in his order. */
export function copySection(n: number, env: Env = process.env): { heading: Part[]; blocks: Block[] } {
  const s = homeSections(env)[n];
  if (!s || !s.heading || !('parts' in s.heading)) throw new Error(`home.md: there is no section ${n}`);
  return { heading: s.heading.parts, blocks: s.blocks };
}

/** The words of a heading or line, for ids and labels (private slots shown as their marker words). */
export const plain = (parts: Part[]) => parts.map((p) => ('text' in p ? p.text : p.value ?? '')).join('');
