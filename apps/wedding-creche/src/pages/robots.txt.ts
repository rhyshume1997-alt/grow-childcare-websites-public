// Design Experiment Rev 1: never crawlable, on any host, whatever SITE_ENV says (src/lib/experiment.ts).
export function GET() { return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
