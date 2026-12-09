// DESIGN EXPERIMENT REV 1: every host is told to crawl nothing, even a production build. (The shared helper would answer "Allow" when SITE_ENV=production.)
import { EXPERIMENT_ROBOTS_TXT } from '../lib/experiment';
export function GET() { return new Response(EXPERIMENT_ROBOTS_TXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
