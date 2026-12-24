// Cloudflare Worker: static files from /public, game API + live updates in one Durable Object.
import game from '../game.js';
import page from '../public/index.html';
import css from '../public/style.css';
import admin from '../public/admin.html';
import leafletJs from '../public/vendor/leaflet.js';
import leafletCss from '../public/vendor/leaflet.css';
import qrJs from '../public/vendor/qrcode.js';
import threeJs from '../public/vendor/three.js';
import cueJs from '../public/vendor/cuelume.js';
import monaSans from '../public/vendor/mona-sans.woff2';
import fx3d from '../public/fx3d.js';
const VENDOR = { 'leaflet.js': [leafletJs, 'application/javascript'], 'leaflet.css': [leafletCss, 'text/css'], 'qrcode.js': [qrJs, 'application/javascript'], 'three.js': [threeJs, 'application/javascript'], 'cuelume.js': [cueJs, 'application/javascript'], 'mona-sans.woff2': [monaSans, 'font/woff2'] };
import og from '../public/og.png';
import logo from '../public/logo.png';
import icon from '../public/icon.png';
// key art: a full scene and a square cover per game, the home page scene, and the two halves of the padlock
import mapArt from '../public/games/map.webp';
import mapCover from '../public/games/map-s.webp';
import numArt from '../public/games/num.webp';
import numCover from '../public/games/num-s.webp';
import faceArt from '../public/games/face.webp';
import faceCover from '../public/games/face-s.webp';
import dahiArt from '../public/games/dahi.webp';
import dahiCover from '../public/games/dahi-s.webp';
import kbqArt from '../public/games/kbq.webp';
import kbqCover from '../public/games/kbq-s.webp';
import logoArt from '../public/games/logo.webp';
import logoCover from '../public/games/logo-s.webp';
import wordArt from '../public/games/word.webp';
import wordCover from '../public/games/word-s.webp';
import rangArt from '../public/games/rang.webp';
import rangCover from '../public/games/rang-s.webp';
import heroArt from '../public/games/hero.webp';
import podGold from '../public/games/pod-gold.webp';
import podGoldS from '../public/games/pod-gold-s.webp';
import podSilver from '../public/games/pod-silver-s.webp';
import podBronze from '../public/games/pod-bronze-s.webp';
import podBeam from '../public/games/pod-beam.webp';
import podLock from '../public/games/pod-lock.webp';
import lockBody from '../public/games/lock-body.webp';
import lockShackle from '../public/games/lock-shackle.webp';
const ART = { 'pod-gold': podGold, 'pod-gold-s': podGoldS, 'pod-silver-s': podSilver, 'pod-bronze-s': podBronze, 'pod-lock': podLock, 'pod-beam': podBeam, map: mapArt, 'map-s': mapCover, num: numArt, 'num-s': numCover, face: faceArt, 'face-s': faceCover, dahi: dahiArt, 'dahi-s': dahiCover, kbq: kbqArt, 'kbq-s': kbqCover, logo: logoArt, 'logo-s': logoCover, word: wordArt, 'word-s': wordCover, rang: rangArt, 'rang-s': rangCover, hero: heroArt, 'lock-body': lockBody, 'lock-shackle': lockShackle };
import apk from '../public/lock-it-tv.apk';
import india from '../public/india-states.json';
const indiaJson = JSON.stringify(india);
// ponytail: the two static files are bundled into the Worker; switch to Workers static assets if public/ grows images

// ponytail: one Durable Object holds every room (same as the single Node process); shard by room code if it ever gets busy
export class Hub {
  constructor(ctx, env) {
    this.env = env; const sql = this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => game.useSeen(await ctx.storage.get('seen'), s => ctx.storage.put('seen', s)));
    // usage log for the admin dashboard
    sql.exec('CREATE TABLE IF NOT EXISTS ev (t INTEGER, kind TEXT, device TEXT, name TEXT, room TEXT, game TEXT, n INTEGER)');
    try { sql.exec('ALTER TABLE ev ADD COLUMN user TEXT'); } catch {} // stats are mapped to usernames
    game.useLog(e => sql.exec('INSERT INTO ev (t, kind, device, name, room, game, n, user) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', e.t, e.kind, e.device, e.name, e.room ?? null, e.game ?? null, e.n ?? null, e.user ?? null));
    sql.exec('CREATE TABLE IF NOT EXISTS users (key TEXT PRIMARY KEY, name TEXT, hash TEXT, t INTEGER)');
    game.useUsers({ get: k => sql.exec('SELECT * FROM users WHERE key = ?', k).toArray()[0], put: u => sql.exec('INSERT INTO users VALUES (?, ?, ?, ?)', u.key, u.name, u.hash, u.t) });
    setInterval(game.ping, 10000);
  }
  async fetch(req) {
    const u = new URL(req.url), json = (o, status = 200) => Response.json(o, { status });
    if (u.pathname === '/api/events') {
      const r = game.getRoom(u.searchParams.get('room')); if (!r) return json({ error: 'no room' }, 404);
      const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder();
      const c = { pid: u.searchParams.get('id'), write: s => w.write(enc.encode(s)).catch(() => r.clients.delete(c)) };
      r.clients.add(c); w.closed.catch(() => r.clients.delete(c)); c.write(game.snapshot(r)); // stream closed by the device -> offline right away
      return new Response(readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' } });
    }
    if (u.pathname === '/api/user' && req.method === 'POST') { // create a username or sign in with its PIN
      try { return json(await game.claimUser(await req.json())); } catch (e) { return json({ error: String(e) }, 400); }
    }
    if (u.pathname === '/api/me') { // a signed-in player's own totals
      const name = game.userOf({ user: u.searchParams.get('user'), utoken: u.searchParams.get('token') });
      if (!name) return json({ error: 'sign in' }, 401);
      return json(game.myStats(this.sql.exec("SELECT kind, n FROM ev WHERE lower(user) = lower(?) AND kind IN ('played', 'room')", name).toArray()));
    }
    if (u.pathname.startsWith('/api/admin')) {
      if (u.pathname === '/api/admin/login') {
        try { return json(await game.adminLogin(await req.json(), { user: this.env.ADMIN_USER, hash: this.env.ADMIN_PASS_HASH })); }
        catch (e) { return json({ error: String(e) }, e === 'too many tries' ? 429 : 401); }
      }
      const token = req.headers.get('x-admin-token');
      if (!game.adminOk(token)) return json({ error: 'sign in' }, 401);
      if (u.pathname === '/api/admin/logout') { game.adminLogout(token); return json({}); }
      // clear the usage log up to a moment (e.g. test data); no button for it on purpose
      if (u.pathname === '/api/admin/clear' && req.method === 'POST') { const { before } = await req.json(); this.sql.exec('DELETE FROM ev WHERE t <= ?', +before || 0); return json({}); }
      // the dashboard's Remove button: drop one device's visits, joins, rooms and games (test players)
      if (u.pathname === '/api/admin/forget' && req.method === 'POST') { const { device } = await req.json(); this.sql.exec('DELETE FROM ev WHERE device = ?', String(device || '')); return json({}); }
      // ponytail: reads the whole log each time; fine for thousands of events, add SQL aggregates if it grows to millions
      return json(game.stats(this.sql.exec('SELECT * FROM ev ORDER BY t').toArray()));
    }
    if (req.method !== 'POST') return json({ error: 'not found' }, 404);
    const body = await req.text(); if (body.length > 4096) return json({ error: 'too big' }, 413);
    try { return json(game.call(u.pathname.slice(5), JSON.parse(body || '{}'))); } catch (e) { return json({ error: String(e) }, 400); }
  }
}

// photos live in Workers KV; Cloudflare's edge cache keeps KV reads rare
async function servePhoto(req, env, ctx, key) {
  const cache = caches.default, hit = await cache.match(req);
  if (hit) return hit;
  const body = await env.PHOTOS.get(key, 'arrayBuffer');
  if (!body) return new Response('no photo', { status: 404 });
  const res = new Response(body, { headers: { 'content-type': key.endsWith('.png') ? 'image/png' : 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}
// room links (?room=ABCD&by=name): the link preview says who's inviting
function invitePage(url) {
  const code = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (!code) return page;
  const by = (url.searchParams.get('by') || '').replace(/[^A-Za-z0-9_.]/g, '').slice(0, 16);
  const title = by ? `Think you know more than ${by}?` : 'You’re invited to play Lock It';
  const desc = `Prove it on Lock It. Room ${code} is open: everyone answers at once, then the truth comes out. No app needed.`;
  return page.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${title}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${desc}`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${desc}`);
}
// game intro videos live in KV (intro/<game>.mp4, up to 25 MB each); byte ranges so phones (Safari especially) can play and seek
async function serveIntro(req, env, g) {
  const buf = await env.PHOTOS.get(`intro/${g}.mp4`, { type: 'arrayBuffer', cacheTtl: 3600 });
  if (!buf) return new Response('', { status: 404 });
  const n = buf.byteLength, h = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return new Response(buf, { headers: h });
  const a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > b) return new Response('', { status: 416, headers: { 'content-range': `bytes */${n}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${b}/${n}` } });
}
const file = (body, type) => new Response(body, { headers: { 'content-type': type, 'cache-control': 'no-cache' } });
export default {
  fetch(req, env, ctx) {
    const { pathname } = new URL(req.url);
    if (pathname.startsWith('/photos/')) return servePhoto(req, env, ctx, pathname.slice(8));
    if (pathname === '/intro/list.json') return env.PHOTOS.list({ prefix: 'intro/' }).then(l => new Response(JSON.stringify(l.keys.map(k => k.name.slice(6, -4))), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' } }));
    const intro = pathname.match(/^\/intro\/(map|num|face|dahi|kbq|logo|word|rang)\.mp4$/);
    if (intro) return serveIntro(req, env, intro[1]);
    if (pathname.startsWith('/api/')) return env.HUB.get(env.HUB.idFromName('global-apac'), { locationHint: 'apac' }).fetch(req);
    if (pathname === '/logo.png' || pathname === '/icon.png' || pathname === '/favicon.ico') return new Response(pathname === '/logo.png' ? logo : icon, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } });
    const art = ART[pathname.match(/^\/games\/([\w-]+)\.webp$/)?.[1]];
    if (art) return new Response(art, { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=3600' } });
    if (pathname === '/og.png') return new Response(og, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
    if (pathname === '/india-states.json') return new Response(indiaJson, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } });
    // the Android TV app; /tv is short enough to type with a TV remote
    if (pathname === '/tv' || pathname === '/lock-it-tv.apk') return new Response(apk, { headers: { 'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename="lock-it-tv.apk"', 'cache-control': 'no-cache' } });
    const v = VENDOR[pathname.replace('/vendor/', '')]; // self-hosted map + QR libraries, cached for a year
    if (pathname.startsWith('/vendor/') && v) return new Response(v[0], { headers: { 'content-type': v[1] + (v[1].startsWith('font') ? '' : '; charset=utf-8'), 'cache-control': 'public, max-age=31536000, immutable' } });
    if (pathname === '/fx3d.js') return file(fx3d, 'application/javascript; charset=utf-8');
    if (pathname === '/admin') return file(admin, 'text/html; charset=utf-8');
    return pathname === '/style.css' ? file(css, 'text/css; charset=utf-8') : file(invitePage(new URL(req.url)), 'text/html; charset=utf-8'); // every other path is the app
  },
};
