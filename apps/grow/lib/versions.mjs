// The three versions of Grow served from one site (preview only): /plain, /designed and /mix. Everything else (facts, data,
// pages' words) is shared; a version only changes how it looks. REMOVING THE OPTIONS AT LAUNCH is described in OPTIONS.md.
export const VERSIONS = [
  { key: 'plain', label: 'Plain', blurb: 'Straight to the point, big readable text. What Grow is, the two businesses and how to get in touch, straight away.' },
  { key: 'designed', label: 'Designed', blurb: 'The current design: dark green, the growing plant and the values words in the leaves.' },
  { key: 'mix', label: 'Mix', blurb: 'Plain layout and clarity, with some of the Grow colours, type and a small leaf touch with the values words.' },
];
export const KEYS = VERSIONS.map((v) => v.key);
// Rhys chose Designed as Grow's one design. The site address shows it; Plain and Mix are still built under /plain and /mix, unlinked, noindex and unlisted.
export const SHOWN = 'designed';
// Markers (To confirm, Unverified, To follow, fact flags, the preview note) and the bar that switches them are off by default: everyone sees the Clean page.
// Build with GROW_MARKERS=on to bring the markers and the View bar (Annotated | Clean | Notes) back for the team. See OPTIONS.md.
export const MARKERS_ON = globalThis.process?.env?.GROW_MARKERS === 'on';
// During the static build the page path ends in .html (format: 'file'); strip it so '/plain.html' is '/plain' and '/plain/about.html' is '/plain/about'.
const clean = (p) => p.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
export const versionOfPath = (p) => { p = clean(p); return KEYS.find((k) => p === `/${k}` || p.startsWith(`/${k}/`)) ?? null; };
// The version a page is shown as: the site address (/) shows Designed.
export const shownVersion = (p) => versionOfPath(p) ?? (clean(p) === '/' ? SHOWN : null);
// L('/about') -> '/designed/about' on a Designed page; L('/') -> '/designed'. Links to other sites and files are left alone.
export const linker = (Astro) => {
  const v = shownVersion(Astro.url.pathname);
  const atRoot = clean(Astro.url.pathname) === '/';
  return (href) => {
    if (atRoot && href === '/enquiry-simulated') return href; // the form's no-JavaScript fallback at the site address
    if (!v || typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return href;
    if (href === '/') return `/${v}`;
    if (href.startsWith('/?') || href.startsWith('/#')) return `/${v}${href.slice(1)}`;
    return `/${v}${href}`;
  };
};
