// Packs public/ into one Cloudflare Worker (run by wrangler before every deploy). ponytail: fine up to about 3 MB zipped; switch to Workers static assets past that
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const files = fs.readdirSync('public', { recursive: true }).filter(f => fs.statSync('public/' + f).isFile()).sort();
const rows = files.map((f, i) => { const type = TYPE[f.split('.').pop()]; if (!type) throw Error('no content type for ' + f); return `  ${JSON.stringify('/' + (f === 'index.html' ? '' : f))}: [f${i}, '${type}', '"${createHash('sha256').update(fs.readFileSync('public/' + f)).digest('hex').slice(0, 16)}"'],`; });
fs.mkdirSync('.wrangler', { recursive: true });
fs.writeFileSync('.wrangler/worker.js', files.map((f, i) => `import f${i} from '../public/${f}';`).join('\n') + `
import { join } from '../room.js'; export { Room } from '../room.js';
const FILES = {\n${rows.join('\n')}\n};
export default { fetch(req, env) {
  if (new URL(req.url).pathname.startsWith('/ws/')) return join(req, env);
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
  const f = Object.hasOwn(FILES, new URL(req.url).pathname) && FILES[new URL(req.url).pathname];
  if (!f) return new Response('Not found', { status: 404 });
  const headers = { 'content-type': f[1], etag: f[2], 'cache-control': /webp|woff2/.test(f[1]) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff' };
  return (req.headers.get('if-none-match') || '').includes(f[2]) ? new Response(null, { status: 304, headers }) : new Response(f[0], { headers });
} };\n`);
