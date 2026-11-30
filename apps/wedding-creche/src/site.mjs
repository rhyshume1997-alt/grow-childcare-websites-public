// Site key and the list of indexable pages (drives sitemap.xml). Owned by the Wedding Crèche builder.
export const SITE_KEY = 'wedding-creche';
// Every version's indexable pages, plus the choose-a-version page (preview only; see docs/VERSIONS.md).
export const INDEXABLE_PAGES = ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`])];
