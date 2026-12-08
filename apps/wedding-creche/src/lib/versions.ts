// Review versions for the client: the same site in three looks, served side by side under /plain, /designed and /mix.
// PREVIEW ONLY. At launch one version is chosen; see docs/VERSIONS.md for how to remove the others and the switcher.
import { siteEnv } from '@grow/config';

export type Version = 'plain' | 'designed' | 'mix';

export const VERSIONS: { key: Version; label: string; summary: string }[] = [
  { key: 'plain', label: 'Plain', summary: 'Straight to the point. Big, readable text and the essentials on screen straight away.' },
  { key: 'designed', label: 'Designed', summary: 'The current design: wedding stationery, the invitation envelope and the table plan.' },
  { key: 'mix', label: 'Mix', summary: 'The plain layout and clarity, with the colours, script headings and a few touches from the design.' },
];

// The pages every version has. Paths are written without the version prefix.
export const VERSION_PAGES = ['/', '/our-childcare', '/enquire', '/privacy'] as const;

/** The address of a page in a version: at('plain', '/enquire') is /plain/enquire, at('mix', '/') is /mix. */
export function at(v: Version, path: string): string {
  const [p, hash = ''] = path.split('#');
  const base = p === '/' || p === '' ? `/${v}` : `/${v}${p}`;
  return hash ? `${base}#${hash}` : base;
}

/** The switcher bar and the choose-a-version page exist only in previews. A production build never shows them. */
// Rhys chose one design to send Lesley (8 Dec): Mix's layout with Designed's table plan and moment cards. The site address opens
// straight onto it, and nothing a visitor can see links to the other versions. Plain and Designed are still built under /plain and
// /designed, unlinked, unlisted and not indexable (the same treatment as CASS). Set SHOW_VERSION_LINKS to true to bring back the
// version links and the choose-a-version page.
export const ONE_DESIGN: Version = 'mix';
export const SHOW_VERSION_LINKS = false;

export function showVersionSwitcher(env: Record<string, string | undefined> = process.env): boolean {
  return siteEnv(env) !== 'production';
}

/** Titles and descriptions must be unique across the site, so the Plain and Mix pages say which version they are.
 *  Designed keeps its own wording unchanged. Remove this at launch along with the other versions. */
export function versionMeta(v: Version, title: string, description: string) {
  if (v === ONE_DESIGN) return { title, description }; // the one design is just the site; the unlinked versions say which they are
  const label = VERSIONS.find((x) => x.key === v)!.label;
  // Descriptions stay within 160 characters: drop closing sentences until the version note fits.
  const sentences = description.match(/[^.!?]+[.!?]+/g) ?? [description];
  let desc = `${sentences.join('').trim()} ${label} version.`;
  while (desc.length > 160 && sentences.length > 1) { sentences.pop(); desc = `${sentences.join('').trim()} ${label} version.`; }
  // Titles stay within 70 characters: if the version note doesn't fit, it replaces the site name.
  const site = 'Wedding Crèche Scotland';
  const t = [
    `${title} (${label} version)`,
    title.endsWith(` | ${site}`) ? title.replace(` | ${site}`, ` | ${label} version`) : null,
    title.startsWith(`${site} | `) ? title.replace(`${site} | `, `${site} (${label}) | `) : null,
  ].find((c) => c && c !== title && c.length <= 70) ?? `${label} version | ${title}`.slice(0, 70);
  return { title: t, description: desc };
}
