// The three versions of Grow served from one site (preview only): /plain, /designed and /mix. Everything else (facts, data,
// pages' words) is shared; a version only changes how it looks. REMOVING THE OPTIONS AT LAUNCH is described in OPTIONS.md.
export const VERSIONS = [
  { key: 'plain', label: 'Plain', blurb: 'Straight to the point, big readable text. What Grow is, the two businesses and how to get in touch, straight away.' },
  { key: 'designed', label: 'Designed', blurb: 'The current design: dark green, the growing plant and the values words in the leaves.' },
  { key: 'mix', label: 'Mix', blurb: 'Plain layout and clarity, with some of the Grow colours, type and a small leaf touch with the values words.' },
];
export const KEYS = VERSIONS.map((v) => v.key);
// The switcher bar and the choose-a-version page are for the preview only. Build with GROW_SWITCHER=off to leave them out.
export const SWITCHER_ON = globalThis.process?.env?.GROW_SWITCHER !== 'off';
// During the static build the page path ends in .html (format: 'file'); strip it so '/plain.html' is '/plain' and '/plain/about.html' is '/plain/about'.
const clean = (p) => p.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
export const versionOfPath = (p) => { p = clean(p); return KEYS.find((k) => p === `/${k}` || p.startsWith(`/${k}/`)) ?? null; };
// L('/about') -> '/designed/about' on a Designed page; L('/') -> '/designed'. Links to other sites and files are left alone.
export const linker = (Astro) => {
  const v = versionOfPath(Astro.url.pathname);
  return (href) => {
    if (!v || typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return href;
    if (href === '/') return `/${v}`;
    if (href.startsWith('/?') || href.startsWith('/#')) return `/${v}${href.slice(1)}`;
    return `/${v}${href}`;
  };
};
// The same page in another version, for the switcher.
export const swapVersion = (pathname, to) => { const p = clean(pathname), v = versionOfPath(p); return v ? `/${to}${p.slice(v.length + 1)}` : `/${to}`; };
