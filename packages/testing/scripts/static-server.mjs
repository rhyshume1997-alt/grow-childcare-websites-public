// Minimal static server for tests: clean URLs (/our-services -> our-services.html), 404.html, and POST to
// /enquiry-simulated answered like GET (a stand-in for the no-JavaScript form fallback). Local only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [, , dirArg, portArg] = process.argv;
const root = path.resolve(dirArg);
const port = Number(portArg);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.avif': 'image/avif' };
function resolve(urlPath) {
  const p = decodeURIComponent(urlPath.split('?')[0]).replace(/\/+$/, '') || '/';
  const cands = p === '/' ? ['index.html'] : [p.slice(1), `${p.slice(1)}.html`, path.join(p.slice(1), 'index.html')];
  for (const c of cands) { const f = path.join(root, c); if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) return f; }
  return null;
}
http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && req.url.startsWith('/enquiry-simulated'))) { res.writeHead(405); return res.end(); }
  const f = resolve(req.url);
  const headers = { 'X-Robots-Tag': 'noindex, nofollow' };
  if (!f) { const nf = path.join(root, '404.html'); res.writeHead(404, { ...headers, 'Content-Type': types['.html'] }); return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found'); }
  res.writeHead(200, { ...headers, 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
