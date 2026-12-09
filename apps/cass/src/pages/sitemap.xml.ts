import { sitemapXml } from '@grow/seo';
import { SITE_KEY, INDEXABLE_PAGES } from '../site.mjs';
import { PRICES_READY } from '../lib/prices';
export function GET() { return new Response(sitemapXml(SITE_KEY, INDEXABLE_PAGES.filter((p) => PRICES_READY || !p.endsWith('/prices'))), { headers: { 'Content-Type': 'application/xml' } }); }
