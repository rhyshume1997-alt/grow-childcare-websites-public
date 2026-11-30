// Site key and the list of indexable pages (drives sitemap.xml). Owned by the Grow builder.
export const SITE_KEY = 'grow';
const PAGES = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
// Every page of every version (preview only; see OPTIONS.md). The choose-a-version page is noindex, so it is not listed.
export const INDEXABLE_PAGES = [...['plain', 'designed', 'mix'].flatMap((v) => PAGES.map((p) => `/${v}${p}`))];
