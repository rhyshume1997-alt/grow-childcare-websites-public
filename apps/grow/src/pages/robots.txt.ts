// DESIGN EXPERIMENT REV 1: nothing is for search engines, on any host.
export function GET() { return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
