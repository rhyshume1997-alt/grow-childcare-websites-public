// The three versions of the site that share one set of facts and code: plain, designed (the current design) and mix.
// Every page lives under /plain, /designed or /mix. The site address itself shows a choose-a-version page.
// PREVIEW ONLY: the switcher bar and the choose-a-version page exist so the client can compare the versions on one link.
// At launch set VERSION_SWITCHER to false (or build with SITE_ENV=production, which turns it off by itself), keep one version, and see OPTIONS.md.
export const VERSIONS = ['plain', 'designed', 'mix'] as const;
export type Version = (typeof VERSIONS)[number];
export type VersionOrRoot = Version | 'root';

export const VERSION_LABELS: Record<Version, string> = { plain: 'Plain', designed: 'Designed', mix: 'Mix' };
export const VERSION_BLURBS: Record<Version, string> = {
  plain: 'The straight-to-the-point version. Big plain text, everything laid out in order on the page, nothing that moves.',
  designed: 'The current design. The colours and type as they are on the preview now.',
  mix: 'Plain layout and clarity, with the colours and type from the designed version.',
};

export const VERSION_SWITCHER = true;
// Rhys chose one design (the designed version) to send Lesley, so the bar shows no links to the other versions. Plain and Mix are still built under
// /plain and /mix, unlinked. Set this to true to bring the Version row and the "About these versions" link back.
export const SHOW_VERSION_LINKS = false;
export const switcherOn = () => VERSION_SWITCHER && process.env.SITE_ENV !== 'production';

// A link inside a version. Pass the path as it would be in a single version site, for example "/contact-us?service=riverside#enquire".
export function vlink(version: VersionOrRoot, path: string): string {
  if (version === 'root') return path;
  if (path === '/') return `/${version}`;
  if (path.startsWith('/#') || path.startsWith('/?')) return `/${version}${path.slice(1)}`;
  return `/${version}${path}`;
}

// The same page in another version: /plain/prices -> /designed/prices.
export function switchTo(current: VersionOrRoot, target: Version, logicalPath: string): string {
  void current;
  return vlink(target, logicalPath);
}
