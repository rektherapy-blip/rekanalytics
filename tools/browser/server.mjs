// A small static server that follows the repo's vercel.json (rewrites and headers)
// and .vercelignore, so the browser tests run the site the way Vercel serves it.
// For testing only; the real site is plain static files on Vercel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const ignore = fs.readFileSync(path.join(ROOT, '.vercelignore'), 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.ico': 'image/x-icon' };

// Vercel's sources use path-to-regexp. This covers the forms the repo uses: literal paths and (.*) groups.
function toRegex(src) {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    if (src.startsWith('(.*)', i)) { out += '(.*)'; i += 3; continue; }
    out += src[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + out + '$');
}
const rewrites = (vercel.rewrites || []).map(r => ({ re: toRegex(r.source), dest: r.destination }));
const headerRules = (vercel.headers || []).map(r => ({ re: toRegex(r.source), headers: r.headers }));

function ignored(rel) {
  return ignore.some(p => {
    const pat = p.replace(/^\//, '');
    return rel === pat || rel.startsWith(pat + '/') || (!p.startsWith('/') && path.basename(rel) === pat);
  });
}

function fileFor(urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
  if (rel.includes('..') || ignored(rel)) return null;
  const abs = path.join(ROOT, rel);
  try {
    const st = fs.statSync(abs);
    if (st.isFile()) return abs;
    if (st.isDirectory() && fs.existsSync(path.join(abs, 'index.html'))) return path.join(abs, 'index.html');
  } catch {}
  return null;
}

export function start(port = 0) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let p = url.pathname;
    let file = fileFor(p);
    if (!file) {
      for (const r of rewrites) {
        const m = p.match(r.re);
        if (m) { file = fileFor(r.dest.replace(/\$(\d)/g, (_, n) => m[Number(n)] || '')); if (file) break; }
      }
    }
    const headers = {};
    for (const r of headerRules) if (r.re.test(p)) for (const h of r.headers) headers[h.key] = h.value;
    if (!file) {
      const nf = path.join(ROOT, '404.html');
      res.writeHead(404, { 'Content-Type': TYPES['.html'], ...headers });
      res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...headers });
    res.end(fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  start(Number(process.env.PORT || 8080)).then(({ url }) => console.log('Serving', ROOT, 'at', url));
}
