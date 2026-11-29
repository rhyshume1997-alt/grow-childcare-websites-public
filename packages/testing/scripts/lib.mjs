import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts)); else if (!exts || exts.includes(path.extname(e.name))) out.push(p);
  }
  return out;
}
export function visibleText(html) {
  return html.replace(/<\/(p|li|dt|dd|h[1-6]|div|section|header|footer|nav|main|label|button|option|title|a)>/gi, '\n').replace(/<(br|hr)\b[^>]*>/gi, '\n').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/\n\s*/g, '\n');
}
export const APPS = ['wedding-creche', 'cass', 'grow'];
