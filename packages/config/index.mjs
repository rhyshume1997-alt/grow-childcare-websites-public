// Site registry and shared constants. Owner: technical lead.
// Origins are where each site will live in production. They are used for canonicals and cross-site links.
// A `.invalid` origin is a placeholder: the domain is not confirmed yet.

export const SITES = Object.freeze({
  'wedding-creche': Object.freeze({
    key: 'wedding-creche',
    name: 'Wedding Crèche Scotland',
    origin: 'https://wedding-creche-scotland.invalid',
    originStatus: 'missing', // exact domain outstanding (owner, 2026-11-28)
    branchPrefix: 'wedding',
    appDir: 'apps/wedding-creche',
    previewPort: 4301,
  }),
  cass: Object.freeze({
    key: 'cass',
    name: 'Clarkston After School Service',
    origin: 'https://clarkstonafterschool.com',
    originStatus: 'unverified',
    branchPrefix: 'cass',
    appDir: 'apps/cass',
    previewPort: 4302,
  }),
  grow: Object.freeze({
    key: 'grow',
    name: 'Grow Childcare',
    origin: 'https://growchildcare.co.uk',
    originStatus: 'unverified', // domain ownership still requires confirmation
    branchPrefix: 'grow',
    appDir: 'apps/grow',
    previewPort: 4303,
  }),
});

// Agreed test viewports (owner, 2026-11-28). Widths are fixed; heights are typical for each class of device.
export const VIEWPORTS = Object.freeze([
  { name: 'w360', width: 360, height: 800 },
  { name: 'w390', width: 390, height: 844 },
  { name: 'w768', width: 768, height: 1024 },
  { name: 'w1440', width: 1440, height: 900 },
  { name: 'w1920', width: 1920, height: 1080 },
]);

export const IMPECCABLE_LIMITS = Object.freeze({ maxFindingsPerPageViewport: 7, maxErrorFindings: 0 });

export function siteEnv(env = process.env) {
  return env.SITE_ENV === 'production' ? 'production' : 'preview';
}

export function getSite(key) {
  const site = SITES[key];
  if (!site) throw new Error(`Unknown site "${key}". Known: ${Object.keys(SITES).join(', ')}`);
  return site;
}

export function absoluteUrl(key, path = '/') {
  const { origin } = getSite(key);
  if (!path.startsWith('/')) throw new Error(`Path must start with "/": ${path}`);
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path; // no trailing slash, matching existing CASS URLs
  return origin + clean;
}

// Cross-site links. Grow links to both children; each child links back to Grow.
export function crossSiteLinks(fromKey) {
  const links = {
    grow: ['cass', 'wedding-creche'],
    cass: ['grow'],
    'wedding-creche': ['grow'],
  }[fromKey];
  if (!links) throw new Error(`Unknown site "${fromKey}"`);
  return links.map((k) => ({ key: k, name: SITES[k].name, href: SITES[k].origin + '/', placeholder: SITES[k].originStatus === 'missing' }));
}
