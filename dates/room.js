// One Durable Object per date. It only keeps the ordered list of moves and hands it to both phones; the rules live in public/engine.js.
import { DurableObject } from 'cloudflare:workers';
const KEEP = 12 * 3600e3, MAX_MOVE = 30000, MAX_MOVES = 3000;
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.table(); }
  table() { this.sql.exec('CREATE TABLE IF NOT EXISTS seat (n INTEGER PRIMARY KEY, key TEXT)'); this.sql.exec('CREATE TABLE IF NOT EXISTS move (i INTEGER PRIMARY KEY, a TEXT)'); }
  async fetch(req) {
    const u = new URL(req.url), key = u.searchParams.get('key'), create = u.searchParams.has('new'), seats = this.sql.exec('SELECT * FROM seat ORDER BY n').toArray(), [client, server] = Object.values(new WebSocketPair());
    const refuse = why => { server.accept(); server.send(JSON.stringify({ no: why })); server.close(1000, why); return new Response(null, { status: 101, webSocket: client }); };
    if (!/^[\w-]{16,40}$/.test(key || '')) return refuse('key');
    let n = seats.findIndex(s => s.key === key);
    if (n < 0) { if (create ? seats.length : !seats.length) return refuse(create ? 'taken' : 'none'); if (seats.length >= 2) return refuse('full'); n = seats.length; this.sql.exec('INSERT INTO seat VALUES (?, ?)', n, key); }
    for (const w of this.ctx.getWebSockets(String(n))) w.close(4000, 'opened somewhere else');
    this.ctx.acceptWebSocket(server, [String(n)]); await this.ctx.storage.setAlarm(Date.now() + KEEP);
    server.send(JSON.stringify({ you: n, moves: this.sql.exec('SELECT a FROM move ORDER BY i').toArray().map(r => JSON.parse(r.a)) })); this.here();
    return new Response(null, { status: 101, webSocket: client });
  }
  here(gone) { const on = [0, 1].map(n => this.ctx.getWebSockets(String(n)).some(w => w !== gone && w.readyState === 1)); this.tell(JSON.stringify({ on })); }
  tell(s) { for (const w of this.ctx.getWebSockets()) try { w.send(s); } catch {} }
  webSocketMessage(ws, s) {
    if (s === 'ping') return ws.send('pong'); if (typeof s !== 'string' || s.length > MAX_MOVE) return; let a; try { a = JSON.parse(s); } catch { return; } if (!a || typeof a !== 'object' || Array.isArray(a)) return;
    const i = this.sql.exec('SELECT COUNT(*) AS c FROM move').one().c; if (i >= MAX_MOVES) return;
    const m = JSON.stringify({ ...a, from: +this.ctx.getTags(ws)[0] }); this.sql.exec('INSERT INTO move VALUES (?, ?)', i, m); this.tell(`{"i":${i},"move":${m}}`);
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch {} this.here(ws); }
  webSocketError(ws) { this.here(ws); }
  async alarm() { if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + KEEP); await this.ctx.storage.deleteAll(); this.table(); }
}
export const join = (req, env) => { const u = new URL(req.url), code = u.pathname.slice(4); if (!/^[A-Z]{5}$/.test(code)) return new Response('Not found', { status: 404 }); if (req.headers.get('upgrade') !== 'websocket') return new Response('Expected a websocket', { status: 426 });
  const from = req.headers.get('origin'); if (from && new URL(from).host !== u.host) return new Response(null, { status: 403 }); return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req); };
