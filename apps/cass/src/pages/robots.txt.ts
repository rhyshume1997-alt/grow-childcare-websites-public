import { robotsTxt } from '@grow/seo';
import { SITE_KEY } from '../site.mjs';
export function GET() { return new Response(robotsTxt(SITE_KEY), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
