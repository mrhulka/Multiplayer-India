const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const game = require('./game');
const SEEN = process.env.SEEN_FILE || path.join(__dirname, 'seen.json');
let seen = {}; try { seen = JSON.parse(fs.readFileSync(SEEN)); } catch {}
game.useSeen(seen, s => fs.writeFile(SEEN, JSON.stringify(s), () => {}));
const USAGE = process.env.USAGE_FILE || path.join(__dirname, 'usage.jsonl'); // admin dashboard log, one event per line
game.useLog(e => fs.appendFile(USAGE, JSON.stringify(e) + '\n', () => {}));
const USERS = process.env.USERS_FILE || path.join(__dirname, 'users.json'); // usernames: { key: { key, name, hash, t } }
let users = {}; try { users = JSON.parse(fs.readFileSync(USERS)); } catch {}
game.useUsers({ get: k => users[k], put: u => { users[u.key] = u; fs.writeFile(USERS, JSON.stringify(users), () => {}); } });

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), json = (c, o) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/api/events') {
    const r = game.getRoom(u.searchParams.get('room')); if (!r) return json(404, { error: 'no room' });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' });
    res.pid = u.searchParams.get('id'); r.clients.add(res); req.on('close', () => r.clients.delete(res)); res.write(game.snapshot(r)); return;
  }
  if (u.pathname === '/api/user' && req.method === 'POST') {
    let body = ''; req.on('data', d => body += d);
    return req.on('end', () => { let b = {}; try { b = JSON.parse(body); } catch {} game.claimUser(b).then(r => json(200, r), e => json(400, { error: String(e) })); });
  }
  if (u.pathname === '/api/me') {
    const name = game.userOf({ user: u.searchParams.get('user'), utoken: u.searchParams.get('token') }); if (!name) return json(401, { error: 'sign in' });
    let ev = []; try { ev = fs.readFileSync(USAGE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(e => (e.user || '').toLowerCase() === name.toLowerCase()); } catch {}
    return json(200, game.myStats(ev));
  }
  if (u.pathname.startsWith('/api/admin')) { // ADMIN_USER + ADMIN_PASS_HASH (sha256 hex of the password) in the environment
    let body = ''; req.on('data', d => body += d);
    return req.on('end', async () => {
      const b = (() => { try { return JSON.parse(body || '{}'); } catch { return {}; } })(), token = req.headers['x-admin-token'];
      if (u.pathname === '/api/admin/login') return game.adminLogin(b, { user: process.env.ADMIN_USER, hash: process.env.ADMIN_PASS_HASH }).then(r => json(200, r), e => json(e === 'too many tries' ? 429 : 401, { error: String(e) }));
      if (!game.adminOk(token)) return json(401, { error: 'sign in' });
      if (u.pathname === '/api/admin/logout') { game.adminLogout(token); return json(200, {}); }
      let ev = []; try { ev = fs.readFileSync(USAGE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch {}
      if (u.pathname === '/api/admin/forget') { fs.writeFileSync(USAGE, ev.filter(e => e.device !== String(b.device || '')).map(e => JSON.stringify(e) + '\n').join('')); return json(200, {}); }
      if (u.pathname === '/api/admin/clear') { fs.writeFileSync(USAGE, ev.filter(e => e.t > (+b.before || 0)).map(e => JSON.stringify(e) + '\n').join('')); return json(200, {}); }
      json(200, game.stats(ev));
    });
  }
  if (u.pathname.startsWith('/api/') && req.method === 'POST') {
    let body = ''; req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
    return req.on('end', () => { try { json(200, game.call(u.pathname.slice(5), JSON.parse(body || '{}'))); } catch (e) { json(400, { error: String(e) }); } });
  }
  if (u.pathname === '/intro/list.json') return fs.readdir(path.join(__dirname, 'public/intro'), (e, l) => json(200, (l || []).filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4))));
  const pub = u.pathname.startsWith('/photos/') ? __dirname : path.join(__dirname, 'public');
  const file = path.join(pub, ['/', '/play'].includes(u.pathname) ? 'index.html' : u.pathname === '/admin' ? 'admin.html' : u.pathname === '/tv' ? 'lock-it-tv.apk' : path.normalize(u.pathname));
  if (!file.startsWith(pub)) return json(403, {});
  fs.readFile(file, (e, d) => e ? json(404, {}) : (res.writeHead(200, { 'content-type': { html: 'text/html', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', js: 'application/javascript', apk: 'application/vnd.android.package-archive', mp4: 'video/mp4' }[file.split('.').pop()] || 'text/plain' }), res.end(d)));
});
setInterval(game.ping, 10000).unref();

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    const ips = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
    console.log(`Open the HOST screen at one of:\n${ips.map(ip => `  http://${ip}:${port}`).join('\n') || `  http://localhost:${port}`}\n(use the LAN address so phones can reach the QR link)`);
  });
}
