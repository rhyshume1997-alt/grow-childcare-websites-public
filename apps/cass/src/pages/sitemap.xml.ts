import { sitemapXml } from '@grow/seo';
import { SITE_KEY, INDEXABLE_PAGES } from '../site.mjs';
export function GET() { return new Response(sitemapXml(SITE_KEY, INDEXABLE_PAGES), { headers: { 'Content-Type': 'application/xml' } }); }
