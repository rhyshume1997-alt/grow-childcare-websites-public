// Site key and the list of indexable pages (drives sitemap.xml). Owned by the CASS builder.
// The five existing live URLs are kept exactly, with no trailing slash (docs/discovery/cass/url-inventory.csv).
// In the preview they exist once per version (/plain, /designed, /mix) and the site address shows the choose-a-version page.
// At launch keep one version and move its pages back to the root: see OPTIONS.md.
export const SITE_KEY = 'cass';
export const VERSION_KEYS = ['plain', 'designed', 'mix'];
const PAGES = ['', '/our-services', '/holiday-club', '/prices', '/contact-us'];
export const INDEXABLE_PAGES = ['/', ...VERSION_KEYS.flatMap((v) => PAGES.map((p) => `/${v}${p}`))];
