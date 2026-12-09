import { sitemapXml } from '@grow/seo';
import { SITE_KEY } from '../site.mjs';
// DESIGN EXPERIMENT REV 1: every page is noindex, so no page is "indexable" and the sitemap lists none (pnpm check holds the two in step).
export function GET() { return new Response(sitemapXml(SITE_KEY, []), { headers: { 'Content-Type': 'application/xml' } }); }
