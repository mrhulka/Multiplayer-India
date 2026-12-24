const assert = require('assert'), fs = require('fs'), os = require('os');
const { km, rankPoints, circlePoints, deal, markSeen, ROUNDS } = require('./game'), Q = require('./questions'); // seen history stays in memory here

// scoring
assert(Math.abs(km({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 }) - 1150) < 20); // Delhi–Mumbai ≈ 1150 km
assert.deepStrictEqual(rankPoints({ a: 5, b: 0, c: 5, d: 99, e: 200 }), { b: 1000, a: 700, c: 700, d: 400, e: 100 });
assert.deepStrictEqual(rankPoints({ solo: 42 }), { solo: 1000 });
assert.strictEqual(circlePoints(40, 50), 950);   // inside a small circle
assert.strictEqual(circlePoints(40, 950), 100);  // inside a huge circle: floor
assert.strictEqual(circlePoints(60, 50), 0);     // missed

// Pehchaan Kaun spelling: exact (ignoring case/spaces/punctuation) = 1000, small slips score less, way off = 0
const { spellPoints } = require('./game'), sp = (t, a) => spellPoints(t, a).points;
assert.strictEqual(sp('Shah Rukh Khan', ['Shah Rukh Khan']), 1000);
assert.strictEqual(sp('shahrukh khan', ['Shah Rukh Khan']), 1000);
assert.strictEqual(sp('A R Rahman', ['A. R. Rahman']), 1000);
const one = sp('Amitabh Bachan', ['Amitabh Bachchan']), two = sp('Amitab Bachan', ['Amitabh Bachchan']);
assert(one < 1000 && one > two && two > 0, `one slip ${one} > two slips ${two} > 0`);
assert.strictEqual(sp('Salman Khan', ['Shah Rukh Khan']), 0);
assert.strictEqual(sp('', ['Kajol']), 0);
assert.strictEqual(sp('Kareena Kapoor', ['Kareena Kapoor Khan', 'Kareena Kapoor']), 1000); // accepted alternate
for (const q of Q.face) assert(q[0] && q[1] && (!q[2] || Array.isArray(q[2])), 'bad clue ' + q[0]);

// Dimaag Ka Dahi: right + instant = 1000, right at the buzzer = 500, wrong = 0; every puzzle has 4 distinct options
const { quizPoints } = require('./game');
assert.strictEqual(quizPoints(true, 0, 30000), 1000); assert.strictEqual(quizPoints(true, 30000, 30000), 500);
assert.strictEqual(quizPoints(true, 15000, 30000), 750); assert.strictEqual(quizPoints(false, 10, 30000), 0);
for (const q of Q.dahi) assert(q[3] && new Set([q[1], ...q[2]]).size === 4, 'bad puzzle: ' + q[0]);

// usernames: test accounts straight into the store (claimUser itself is checked at the end)
const { api, getRoom } = require('./game'), T = new Map();
require('./game').useUsers({ get: k => T.get(k), put: u => T.set(u.key, u) });
const U = (n, device = n) => { T.set(n.toLowerCase(), { key: n.toLowerCase(), name: n, hash: 'h' + n }); return { user: n, utoken: 'h' + n, device }; };

// joining needs a signed-in username; the same username always gets its own seat back
{ const { code } = api.room(null, { play: 'tv', tvapp: true, name: 'Lock It TV' }), r = getRoom(code);
  assert.throws(() => api.join(r, { name: 'Priya', device: 'x' }), /sign in/, 'no username, no entry');
  assert.throws(() => api.join(r, { user: 'Priya', utoken: 'wrong' }), /sign in/, 'a wrong token is refused');
  const a = api.join(r, U('Priya', 'dev-1'));
  assert.strictEqual(api.join(r, U('Priya', 'dev-2')).id, a.id, 'same username on another device rejoins its seat');
  api.join(r, U('Arjun')); assert.strictEqual(Object.keys(r.players).length, 2);
  assert.throws(() => api.room(null, { play: 'online', name: 'X' }), /sign in/, 'hosting on the web needs a username too'); }

// a game needs 2 players; AtaaPataa opens with the briefing, which the host can skip
{ const { call } = require('./game');
  const { code, token } = call('room', { play: 'tv', ...U('H') });
  assert.throws(() => call('start', { room: code, token, game: 'num' }), /need 2 players/);
  call('join', { room: code, ...U('A') }); call('join', { room: code, ...U('B') });
  call('start', { room: code, token, game: 'map' }); const r = require('./game').getRoom(code);
  assert.strictEqual(r.phase, 'brief'); call('go', { room: code, token }); assert.strictEqual(r.phase, 'question'); assert.strictEqual(r.mode, 'pin');
  call('lobby', { room: code, token }); }

// Brand Baaja: every logo has its picture(s) and a unique name; phones get blanks, never the name; typing the name scores like Pehchaan Kaun
{ const g = require('./game'), names = new Set();
  for (const q of Q.logo) { assert(!names.has(q.name.toLowerCase()), 'repeat brand: ' + q.name); names.add(q.name.toLowerCase());
    for (const full of q.full ? [false, true] : [false]) assert(fs.existsSync(__dirname + g.photo(q, full)), 'missing picture for ' + q.name); }
  const { code, token } = g.call('room', { play: 'tv', ...U('LH') }), a = g.call('join', { room: code, ...U('LA') }), b = g.call('join', { room: code, ...U('LB') });
  const r = getRoom(code); let snap; r.clients.add({ write: d => { if (d.startsWith('data:')) snap = JSON.parse(d.slice(5)); } }); for (const p of [a, b]) r.clients.add({ pid: p.id, write() {} }); // both phones connected
  g.call('start', { room: code, token, game: 'logo' }); g.call('go', { room: code, token }); const name = r.q.name, letters = name.replace(/[^\p{L}\p{N}]/gu, '').length;
  assert.strictEqual(snap.blanks.split('_').length - 1, letters); assert(!JSON.stringify(snap).toLowerCase().includes(name.toLowerCase().replace(/[^a-z0-9]+/g, '')), 'the name leaks before the reveal');
  g.call('answer', { room: code, id: a.id, secret: a.secret, guess: name.toUpperCase() }); g.call('answer', { room: code, id: b.id, secret: b.secret, guess: 'qqqq' });
  assert.strictEqual(snap.phase, 'reveal'); assert.strictEqual(snap.reveal.name, name);
  assert.deepStrictEqual(snap.reveal.results.map(x => [x.name, x.points, x.exact]), [['LA', 1000, true], ['LB', 0, false]]);
  g.call('end', { room: code, token }); }

// Shabdkhoj: racks grow 4 → 12 letters; words must fit the rack and be real; teams share words and points
{ const g = require('./game'); assert.deepStrictEqual(g.deal('word', 3).map(q => q[0].length), [4, 8, 12]);
  const play = (names, teams) => { const { code, token } = g.call('room', { play: 'tv', ...U('W' + names[0]) }), ps = names.map(n => g.call('join', { room: code, ...U(n) }));
    const r = getRoom(code); let snap; r.clients.add({ write: d => { if (d.startsWith('data:')) snap = JSON.parse(d.slice(5)); } });
    if (teams && names.length < 4) return assert.throws(() => g.call('start', { room: code, token, game: 'word', teams }), /4 players/);
    g.call('start', { room: code, token, game: 'word', rounds: 3, teams }); g.call('go', { room: code, token }); const word = r.q[0], say = (p, w) => g.call('answer', { room: code, id: p.id, secret: p.secret, guess: w });
    assert.strictEqual(snap.letters.length, 4); assert.notStrictEqual(snap.letters.join('').toLowerCase(), word); assert(!JSON.stringify(snap).toLowerCase().includes(word), 'the word leaks');
    assert.deepStrictEqual(say(ps[0], word.toUpperCase()), { word, points: 500 }, 'all 4 letters: 200 + 300');
    assert.throws(() => say(ps[0], word), /already/); assert.throws(() => say(ps[0], 'zzzz'), /letters/); assert.throws(() => say(ps[0], 'ab'), /too short/);
    return { r, ps, say, word, code, token, snap: () => snap }; };
  play(['S1', 'S2', 'S3'], true); // teams need 4
  const solo = play(['P1', 'P2']); solo.say(solo.ps[1], solo.word); g.reveal(solo.r); clearTimeout(solo.r.timer);
  assert.deepStrictEqual(solo.snap().reveal.results.map(x => x.points), [500, 500]); assert.strictEqual(solo.snap().reveal.name, solo.word);
  const t = play(['T1', 'T2', 'T3', 'T4'], true), team = p => t.r.players[p.id].team, mate = t.ps.find((p, i) => i && team(p) === team(t.ps[0])), other = t.ps.find(p => team(p) !== team(t.ps[0]));
  assert.throws(() => t.say(mate, t.word), /team has it/); t.say(other, t.word); g.reveal(t.r); clearTimeout(t.r.timer);
  const res = t.snap().reveal.results; assert.strictEqual(res.length, 4, 'every team member is scored'); assert(res.every(x => x.points === 500 && x.team));
  assert.strictEqual(new Set(t.snap().players.map(p => p.team)).size, 2); }

// Asli Rang Dikhao: grids grow 4x4 -> 8x8; all right and nothing wrong is exact; each wrong tap cancels a right one
{ const g = require('./game'), d = g.deal('rang', 5); assert.deepStrictEqual(d.map(q => q.cols), [4, 5, 6, 7, 8]); assert(d.every(q => q.tiles.length === q.cols ** 2 && q.targets.length >= 3));
  const { code, token } = g.call('room', { play: 'tv', ...U('RHost') }), ps = ['R1', 'R2', 'R3'].map(n => g.call('join', { room: code, ...U(n) })), r = getRoom(code);
  let snap; r.clients.add({ write: x => { if (x.startsWith('data:')) snap = JSON.parse(x.slice(5)); } }); ps.forEach(p => r.clients.add({ pid: p.id, write() {} }));
  g.call('start', { room: code, token, game: 'rang', rounds: 3 }); g.call('go', { room: code, token }); const T = r.q.targets, wrong = r.q.tiles.findIndex((_, k) => !T.includes(k)), say = (p, guess) => g.call('answer', { room: code, id: p.id, secret: p.secret, guess });
  assert.strictEqual(snap.tiles.length, 16); assert.strictEqual(snap.count, T.length); assert(!('targets' in snap) && !snap.reveal, 'targets leak');
  assert.throws(() => say(ps[0], []), /bad guess/); assert.throws(() => say(ps[0], [99]), /bad guess/);
  say(ps[0], T); say(ps[1], [...T.slice(1), wrong]); say(ps[2], [wrong]); clearTimeout(r.timer);
  const pts = Object.fromEntries(snap.reveal.results.map(x => [x.name, [x.points, x.exact]]));
  assert(pts.R1[0] > 900 && pts.R1[1]); assert.strictEqual(pts.R2[1], false); assert(pts.R2[0] > 0 && pts.R2[0] < pts.R1[0] * (T.length - 2) / T.length + 2); assert.deepStrictEqual(pts.R3, [0, false]); }

// the host can remove a player: their screen is told, others can't kick, and that username can't rejoin
{ const g = require('./game'), { code, token } = g.call('room', { play: 'tv', ...U('KHost') }), [a, b] = ['K1', 'K2'].map(n => g.call('join', { room: code, ...U(n) })), r = getRoom(code), got = [];
  r.clients.add({ pid: a.id, write: d => got.push(d) });
  assert.throws(() => g.call('kick', { room: code, token: 'nope', pid: a.id }), /not host/);
  g.call('kick', { room: code, token, pid: a.id }); assert(!r.players[a.id] && r.players[b.id]); assert(got.some(d => d.startsWith('event: kicked')));
  assert.throws(() => g.call('join', { room: code, ...U('K1') }), /kicked/); }

// every game opens with a get-ready screen; a first-timer watching the intro holds round 1 until they finish or skip
{ const g = require('./game'), { code, token } = g.call('room', { play: 'online', ...U('IH') }), [a, b] = ['I1', 'I2'].map(n => g.call('join', { room: code, ...U(n) })), r = getRoom(code);
  g.call('start', { room: code, token, game: 'rang' }); assert.strictEqual(r.phase, 'brief');
  assert.throws(() => g.call('intro', { room: code, id: a.id, secret: 'nope', on: true }), /not now/);
  g.call('intro', { room: code, id: a.id, secret: a.secret, on: true }); g.call('intro', { room: code, id: b.id, secret: b.secret, on: true });
  clearTimeout(r.timer); g.briefDone(r); assert.strictEqual(r.phase, 'brief', 'time is up but two are still watching'); clearTimeout(r.timer);
  g.call('intro', { room: code, id: a.id, secret: a.secret, on: false }); assert.strictEqual(r.phase, 'brief'); clearTimeout(r.timer);
  g.call('intro', { room: code, id: b.id, secret: b.secret, on: false }); assert.strictEqual(r.phase, 'question', 'last one skips: round 1 starts'); clearTimeout(r.timer);
  g.call('start', { room: code, token, game: 'rang' }); g.call('intro', { room: code, id: a.id, secret: a.secret, on: true }); clearTimeout(r.timer); g.briefDone(r); clearTimeout(r.timer);
  g.call('kick', { room: code, token, pid: a.id }); assert.strictEqual(r.phase, 'question', 'kicking the only watcher starts the game'); clearTimeout(r.timer);
  g.call('start', { room: code, token, game: 'rang' }); g.call('intro', { room: code, id: b.id, secret: b.secret, on: 'tv' }); clearTimeout(r.timer); g.briefDone(r); clearTimeout(r.timer);
  g.call('intro', { room: code, token, on: false }); assert.strictEqual(r.phase, 'question', 'the TV finished the intro for everyone'); clearTimeout(r.timer); }


// finishing a game logs who played and who won (ties at the top all win); a player's totals add up
{ const g = require('./game'), seen = []; g.useLog(e => seen.push(e));
  g.logResults({ code: 'X', game: 'num', players: { a: { name: 'A', device: 'a', score: 500 }, b: { name: 'B', device: 'b', score: 100 }, c: { name: 'C', device: 'c', score: 500 } } });
  assert.deepStrictEqual(seen.map(e => [e.device, e.kind, e.n]), [['a', 'played', 1], ['b', 'played', 0], ['c', 'played', 1]]);
  assert.deepStrictEqual(g.myStats([...seen.filter(e => e.device === 'b'), { kind: 'room', device: 'b' }]), { played: 1, won: 0, rooms: 1 });
  g.useLog(() => {}); }

// start-up: every kind of visitor reaches a screen (a stray // once commented out the signed-in branches)
{ const start = fs.readFileSync(__dirname + '/public/index.html', 'utf8').split('// ---------- start ----------')[1].split('</script>')[0];
  for (const branch of ['nameScreen()', 'connect(true)', 'join(linkRoom)', 'home()']) {
    const line = start.split('\n').find(l => l.includes(branch)); assert(line && line.indexOf('//') === -1 || line.indexOf(branch) < line.indexOf('//'), 'start-up branch is commented out: ' + branch); } }

// question bank sanity
const dup = a => a.filter((x, i) => a.indexOf(x) !== i);
assert.deepStrictEqual(dup(Q.map.map(p => p.name)), []);
assert.deepStrictEqual(dup(Q.num.map(q => q[0])), []);
assert.deepStrictEqual(dup(Q.face.map(q => q[1])), []);
assert.deepStrictEqual(dup(Q.dahi.map(q => q[0])), []);
for (const g of ['dahi', 'kbq']) { assert.deepStrictEqual(dup(Q[g].map(q => q[0])), []); for (const q of Q[g]) assert(q[3] && q[2].length === 3 && new Set([q[1], ...q[2]]).size === 4, 'bad options: ' + q[0]); }
for (const p of Q.map) assert(p.lat > 6 && p.lat < 37.5 && p.lng > 68 && p.lng < 97.5 && p.fact, 'bad place: ' + p.name);
for (const q of Q.num) assert(Number.isFinite(q[1]) && typeof q[2] === 'string', 'bad question: ' + q[0]);

// every place with a photo has its self-hosted file (photos/<slug>.jpg), so no photo depends on Wikimedia at game time
const { slug } = require('./game');
const missing = Q.map.filter(p => p.img && !fs.existsSync(`${__dirname}/photos/${slug(p.name)}.jpg`)).map(p => p.name);
assert.deepStrictEqual(missing, [], 'photos missing: ' + missing.join(', '));

// no repeats until the whole bank has been dealt, then it cycles
for (const [game, key] of [['map', q => q.name], ['num', q => q[0]], ['face', q => q[1]], ['dahi', q => q[0]], ['kbq', q => q[0]]]) {
  const asked = new Set(), games = game === 'face' ? Math.floor(Q.face.filter(q => q.recent).length / Math.round(ROUNDS * 0.8)) : Math.floor(Q[game].length / ROUNDS);
  for (let g = 0; g < games; g++) for (const q of deal(game)) { assert(!asked.has(key(q)), 'repeat: ' + key(q)); asked.add(key(q)); markSeen(game, q); }
  assert.strictEqual(deal(game).length, ROUNDS); // exhausted → fresh cycle
}
// streaks, awards, reactions and the host's skip
{ const g = require('./game'), { code, token } = g.call('room', { play: 'tv', ...U('FHost') }), ps = ['F1', 'F2', 'F3'].map(n => g.call('join', { room: code, ...U(n) })), r = getRoom(code), got = [];
  g.call('start', { room: code, token, game: 'kbq', rounds: 3 }); g.call('go', { room: code, token }); ps.forEach((p, i) => r.clients.add({ pid: p.id, write: d => i || got.push(d) }));
  for (let n = 1; n <= 3; n++) { assert.strictEqual(r.round, n); assert(r.askedAt > Date.now(), 'the clock waits for the round card'); const ok = r.opts.indexOf(r.q[1]);
    ps.forEach((p, i) => g.call('answer', { room: code, id: p.id, secret: p.secret, guess: i ? (ok + 1) % 4 : ok }));
    assert.strictEqual(r.phase, 'reveal'); assert(r.endsAt > Date.now()); g.call('go', { room: code, token }); }
  assert.strictEqual(r.phase, 'final'); clearTimeout(r.timer); const snap = JSON.parse(g.snapshot(r).split('data: ')[1]), aw = Object.fromEntries(snap.awards.map(a => [a.k, a]));
  assert.deepStrictEqual([aw.exact.who, aw.exact.v, aw.streak.v], [['F1'], 3, 3]); assert.strictEqual(snap.players.find(p => p.name === 'F1').streak, 3); assert(!snap.players.find(p => p.name === 'F2').streak);
  assert(!('fast' in aw), 'a three-way tie is nobody’s award');
  const me = { room: code, id: ps[0].id, secret: ps[0].secret }; got.length = 0; g.call('react', { ...me, e: 2 }); g.call('react', { ...me, e: 2 }); assert.strictEqual(got.length, 1, 'reactions are rate limited');
  assert(got[0].startsWith('event: react')); assert.throws(() => g.call('react', { ...me, e: '<b>' }), /bad emoji/); assert.throws(() => g.call('react', { ...me, secret: 'x', e: 1 }), /not now/); }
console.log(`ok · ${Q.map.length} places · ${Q.num.length} Andaaza · ${Q.face.length} celebrities · ${Q.dahi.length} puzzles · ${Q.kbq.length} quiz (at 8 rounds: ${[Q.map, Q.num, Q.dahi].map(b => Math.floor(b.length / ROUNDS)).join(' / ')} / ${Math.floor(Q.face.filter(q => q.recent).length / Math.round(ROUNDS * 0.8))} games with no repeats; AtaaPataa / Andaaza / Dahi / Pehchaan Kaun)`);

// creating a username, signing in again with the PIN, wrong PIN and taken names
(async () => { const { claimUser } = require('./game');
  const made = await claimUser({ user: 'Meera_K', pin: '4321' }); assert(made.created && made.token);
  assert.strictEqual((await claimUser({ user: 'meera_k', pin: '4321' })).token, made.token, 'same username + PIN signs in (any letter case)');
  await assert.rejects(claimUser({ user: 'MEERA_K', pin: '0000' }), /taken/);
  await assert.rejects(claimUser({ user: 'a b', pin: '1234' }), /letters/); await assert.rejects(claimUser({ user: 'Zed', pin: '12' }), /4 digits/);
})().catch(e => { console.error(e); process.exit(1); });
