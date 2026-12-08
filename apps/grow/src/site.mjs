// Site key and the list of indexable pages (drives sitemap.xml). Owned by the Grow builder.
export const SITE_KEY = 'grow';
const PAGES = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
// One design is shown (Designed), so only its pages are listed. /plain and /mix are still built but not listed, linked or indexable.
export const INDEXABLE_PAGES = PAGES.map((p) => `/designed${p}`);
