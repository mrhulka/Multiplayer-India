// Game rules and room state, shared by the Node server (server.js) and the Cloudflare Worker (worker/index.js).
const randInt = n => crypto.getRandomValues(new Uint32Array(1))[0] % n; // Web Crypto: same in Node and Workers
const Q = require('./questions');
// photos are served by the game itself (photos/<slug>.jpg); questions.js keeps the Wikimedia source URL
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Brand Baaja logos are photos/l-<hid(logo)>.png (lettering erased); full = the untouched logo, shown on the reveal
const hid = s => { let h = 2166136261; for (const c of s + ':lockit') h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }; // file names that don't spell the brand
const photo = (q, full) => q?.logo ? `/photos/l-${hid(q.logo)}${full && q.full ? '-full' : ''}.png` : q?.img ? `/photos/${slug(q.name)}.jpg` : undefined;
const BRIEF = 20000, READY = 6000, INTRO_CAP = 180000; // before round 1: AtaaPataa's how-to-play (20s), the other games a short get-ready screen;
// a first-timer's intro video holds it until they finish or skip, up to 3 min (the host can always skip)
const ROUNDS = 8, MIN_ROUNDS = 3, MAX_ROUNDS = 20, EXACT_BONUS = 200, MIN_R = 25, MAX_R = 1000;
// per game: ms to answer, ms the results stay up before the next question
const LEAD = 1500; // the round card plays before the clock starts, so nobody loses answering time to it
const CFG = { map: { ask: 25000, reveal: 9000 }, num: { ask: 25000, reveal: 7500 }, face: { ask: 25000, reveal: 7000 }, dahi: { ask: 30000, reveal: 7500 }, kbq: { ask: 30000, reveal: 7500 }, logo: { ask: 25000, reveal: 7000 }, word: { ask: 75000, reveal: 10000 }, rang: { ask: 25000, reveal: 7500 } }; // reveal: suspense, answer, points, then the leaderboard moves; the host can skip ahead
const mcq = g => g === 'dahi' || g === 'kbq'; // four-option rounds: Dimaag Ka Dahi and Kaun Banega QuizPati
const typed = g => g === 'face' || g === 'logo'; // spelled answers: Pehchaan Kaun and Brand Baaja
const blanks = name => name.replace(/[\p{L}\p{N}]/gu, '_'); // Brand Baaja clue: one box per letter, spaces and & ' - kept
const GRACE = 1500; // answers sent right at the buzzer still count (network delay)
const rooms = {};
// No-repeat: remember every question asked (across rooms and restarts) and only deal unseen ones until the bank runs out.
// ponytail: one history per server, which suits a household; key it per room or group if many groups share a server
let seen = {}, saveSeen = () => {};
const useSeen = (s, save) => { seen = s || {}; saveSeen = save; };
// usage log for the admin dashboard: the host (Node file / Durable Object SQL) plugs storage in
let record = () => {}; const useLog = fn => record = fn;
const log = (kind, b, extra) => record({ t: Date.now(), kind, device: String(b.device || '').slice(0, 64), name: String(b.name || '').trim().slice(0, 16), ...extra });
// usernames: unique (case-insensitive), with a 4-digit PIN so the same person can sign in on another device.
// The host plugs in storage (Durable Object SQL / a JSON file); this in-memory default serves tests.
const mem = new Map(); let users = { get: k => mem.get(k), put: u => mem.set(u.key, u) };
const useUsers = u => users = u;
const ukey = u => String(u || '').trim().toLowerCase(), ufails = new Map();
async function claimUser(b) { // create a username, or sign in to an existing one with its PIN; returns the token the device keeps
  const name = String(b.user || '').trim(), pin = String(b.pin || ''), k = ukey(name), now = Date.now();
  if (!/^[A-Za-z0-9_.]{3,16}$/.test(name)) throw 'Usernames are 3–16 letters, numbers, dots or underscores';
  if (!/^\d{4}$/.test(pin)) throw 'The PIN must be 4 digits';
  const tries = (ufails.get(k) || []).filter(t => t > now - 15 * 60e3);
  if (tries.length >= 10) throw 'Too many wrong PINs. Try again in 15 minutes.';
  const hash = await sha256(`lockit:${k}:${pin}`), u = users.get(k);
  if (!u) { users.put({ key: k, name, hash, t: now }); return { user: name, token: hash, created: true }; }
  if (u.hash !== hash) { ufails.set(k, [...tries, now]); throw 'That username is taken. If it’s yours, check your PIN.'; }
  return { user: u.name, token: hash };
}
const userOf = b => { const u = b.user && users.get(ukey(b.user)); return u && u.hash === b.utoken ? u.name : null; }; // verified username or null // the host (Node file / Durable Object storage) plugs persistence in
const keyOf = (game, q) => q.name ?? (game === 'face' ? q[1] : q[0]); // Pehchaan Kaun: one star can have several clues, so the clue is the key
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Shabdkhoj: a jumbled rack of letters, make as many words as you can. Racks grow from 4 letters to 12 over the game.
const W = require('./words'); let DICT, SEEDS;
const dict = () => DICT ||= new Set(W.dict.split(' '));
const fits = (w, rack) => { const left = [...rack]; return [...w].every(c => { const i = left.indexOf(c); return i >= 0 && left.splice(i, 1); }); };
const wordPoints = (w, rack) => (w.length - 2) * 100 + (w.length === rack.length ? 300 : 0); // 3 letters 100, each extra letter +100, all letters +300
const TEAMS = ['Team Chai', 'Team Samosa', 'Team Jalebi', 'Team Pakoda', 'Team Lassi', 'Team Kulfi', 'Team Chutney', 'Team Masala', 'Team Tadka', 'Team Achaar'];
function dealWords(n) {
  SEEDS ||= W.seeds.split(' '); const used = new Set(seen.word ||= []);
  return Array.from({ length: n }, (_, i) => { const len = 4 + Math.round(8 * i / Math.max(1, n - 1));
    const all = SEEDS.filter(w => w.length === len), fresh = all.filter(w => !used.has(w)), pool = fresh.length ? fresh : all;
    const w = pool[randInt(pool.length)]; used.add(w); return [w]; });
}
// Asli Rang Dikhao: tap every tile of one colour. Grids grow 4x4 -> 8x8 and decoys creep closer to the target shade.
const HUES = { Red: 0, Orange: 30, Yellow: 52, Green: 130, Teal: 175, Blue: 215, Purple: 270, Pink: 330 };
const hsl = (h, s, l) => `hsl(${Math.round((h + 360) % 360)} ${s}% ${l}%)`;
function dealRang(n) {
  const names = Object.keys(HUES);
  return Array.from({ length: n }, (_, i) => {
    const d = i / Math.max(1, n - 1), cols = 4 + Math.round(4 * d), N = cols * cols, name = names[randInt(names.length)], h = HUES[name];
    const T = Math.max(3, Math.round(N * .2) + randInt(3) - 1), spots = new Set(shuffle([...Array(N).keys()]).slice(0, T));
    const gap = x => Math.min(Math.abs(HUES[x] - h), 360 - Math.abs(HUES[x] - h)), others = names.filter(x => gap(x) >= 60), near = 50 - 22 * d; // near-shade gap: 50° on round 1, 28° on the last
    const tiles = Array.from({ length: N }, (_, k) => spots.has(k) ? hsl(h + randInt(9) - 4, 72 + randInt(10), 46 + randInt(9))
      : Math.random() < .6 * d ? hsl(h + (Math.random() < .5 ? -1 : 1) * (near + randInt(8)), 65 + randInt(20), 42 + randInt(16))
      : hsl(HUES[others[randInt(others.length)]] + randInt(9) - 4, 70 + randInt(12), 46 + randInt(9)));
    return { name, cols, tiles, targets: [...spots].sort((a, b) => a - b) };
  });
}
function deal(game, n = ROUNDS) {
  if (game === 'word') return dealWords(n);
  if (game === 'rang') return dealRang(n);
  const used = new Set(seen[game] ||= []);
  let fresh = Q[game].filter(q => !used.has(keyOf(game, q)));
  const want = game === 'face' ? Math.round(n * 0.8) : 0; // Pehchaan Kaun: ~80% new-age (q.recent), ~20% older
  if (fresh.length < n || fresh.filter(q => q.recent).length < want) { seen[game] = []; fresh = [...Q[game]]; } // bank (or new-age pool) used up: new cycle
  if (want) {
    const nu = shuffle(fresh.filter(q => q.recent)), old = shuffle(fresh.filter(q => !q.recent));
    const k = Math.min(nu.length, Math.max(n - old.length, want));
    return shuffle([...nu.slice(0, k), ...old.slice(0, n - k)]);
  }
  return shuffle(fresh).slice(0, n);
}
const markSeen = (game, q) => { seen[game].push(keyOf(game, q)); saveSeen(seen); }; // ponytail: in-memory rooms, lost on restart; add a store if games must survive deploys

const km = (a, b) => { // haversine
  const r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
// closest 1000, farthest 100, linear in between by rank; ties share
function rankPoints(errs) {
  const d = [...new Set(Object.values(errs))].sort((a, b) => a - b);
  return Object.fromEntries(Object.entries(errs).map(([id, e]) => [id, d.length < 2 ? 1000 : Math.round(1000 - 900 * d.indexOf(e) / (d.length - 1))]));
}
// circle mode: answer inside your circle scores 1000 - radius(km), min 100; outside scores 0
const circlePoints = (dist, radius) => dist <= radius ? Math.max(100, Math.round(1000 - radius)) : 0;
// Pehchaan Kaun: typed names. Case, spaces and punctuation don't matter. Exact spelling = 1000;
// otherwise points fall with the share of letters you'd have to fix (edit distance / length), reaching 0 at half wrong.
const norm = t => String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
function edits(a, b) { // Levenshtein distance
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
// Dimaag Ka Dahi: right answer scores 1000 if instant, sliding to 500 at the buzzer; wrong scores 0
const quizPoints = (right, ms, askMs) => right ? Math.round(500 + 500 * Math.max(0, 1 - ms / askMs)) : 0;
function spellPoints(typed, answers) {
  const t = norm(typed); if (!t) return { points: 0, exact: false };
  const best = Math.min(...answers.map(a => edits(t, norm(a)) / Math.max(t.length, norm(a).length)));
  return { points: best === 0 ? 1000 : Math.max(0, Math.round(800 * (1 - best * 2))), exact: best === 0 };
}

const cfg = r => CFG[r.game] || CFG.map;
const pub = r => ({ v: r.v = (r.v || 0) + 1, now: Date.now(), code: r.code, play: r.play, host: r.host, secs: cfg(r).ask / 1000, phase: r.phase, game: r.game, mode: r.mode, round: r.round, total: r.rounds || ROUNDS, endsAt: r.endsAt,
  prompt: r.q && (r.game === 'rang' ? `Tap every ${r.q.name.toLowerCase()} tile` : r.game === 'word' ? 'Make words from these letters' : r.game === 'logo' ? 'Whose logo is this?' : r.game === 'face' ? r.q[1] : r.q.name ?? r.q[0]), blanks: r.game === 'logo' && r.q ? blanks(r.q.name) : undefined, letters: r.game === 'word' && r.q ? r.rack : undefined, tiles: r.game === 'rang' && r.q ? r.q.tiles : undefined, cols: r.q?.cols, count: r.q?.targets?.length, options: mcq(r.game) && r.phase === 'question' ? r.opts : undefined,
  img: photo(r.q), photoOnly: !!(r.q?.wiki && r.q?.img), next: r.phase === 'reveal' ? photo(r.deck?.[r.round]) : undefined, unit: r.game === 'num' ? r.q?.[2] : undefined,
  due: r.phase === 'brief' && r.briefDue || undefined, players: Object.entries(r.players).map(([id, p]) => ({ id, name: p.name, score: p.score, answered: id in r.answers, streak: p.st?.run > 1 ? p.st.run : undefined, watching: r.phase === 'brief' && p.watching || undefined, team: r.teams ? TEAMS[p.team] || `Team ${p.team + 1}` : undefined })),
  reveal: r.reveal, awards: r.phase === 'final' ? awards(r) : undefined });
const send = r => { const d = `data: ${JSON.stringify(pub(r))}\n\n`; r.clients.forEach(c => c.write(d)); };

// per-game tallies behind the winner-screen awards and the streak flames
const newStats = () => ({ run: 0, best: 0, exact: 0, top: 0, ms: 0, n: 0 });
function tally(r) {
  for (const [id, p] of Object.entries(r.players)) { const x = r.reveal.results.find(x => x.id === id), s = p.st ||= newStats(), pts = x?.points || 0;
    s.run = pts >= 500 ? s.run + 1 : 0; s.best = Math.max(s.best, s.run); s.top = Math.max(s.top, pts); if (x?.exact) s.exact++; if (id in r.at) { s.ms += r.at[id]; s.n++; } }
}
// who truly holds each title; skipped when nobody earned it or more than two people tie for it
function awards(r) {
  const ps = Object.values(r.players).filter(p => p.st), pace = p => p.st.ms / p.st.n, often = p => p.st.n * 2 >= r.rounds;
  const best = (k, f, ok) => { const l = ps.filter(ok), v = Math.max(...l.map(f)), who = l.filter(p => f(p) === v).map(p => p.name); return who.length && who.length < 3 ? [{ k, who, v: Math.abs(v) }] : []; };
  return [...best('exact', p => p.st.exact, p => p.st.exact > 0), ...best('fast', p => -pace(p), often), ...best('streak', p => p.st.best, p => p.st.best > 1), ...best('top', p => p.st.top, p => p.st.top > 0), ...(ps.length > 2 ? best('slow', pace, often) : [])].slice(0, 4);
}

// one 'played' event per player when a game finishes; n = 1 for the winner(s) (top score, ties all win)
function logResults(r) {
  const ps = Object.values(r.players), top = Math.max(0, ...ps.map(p => p.score));
  for (const p of ps) record({ t: Date.now(), kind: 'played', device: p.device || '', name: p.name, user: p.name, room: r.code, game: r.game, n: top > 0 && p.score === top ? 1 : 0 });
}
// a player's own totals for their home screen
const myStats = events => ({ played: events.filter(e => e.kind === 'played').length, won: events.filter(e => e.kind === 'played' && e.n).length, rooms: events.filter(e => e.kind === 'room').length });
// get-ready time is up: start, unless someone is still watching their intro (then wait for them, up to the cap)
function briefDone(r) {
  if (r.phase !== 'brief') return;
  if (Date.now() < r.briefCap && Object.values(r.players).some(p => p.watching)) { r.briefDue = true; r.timer = setTimeout(() => briefDone(r), r.briefCap - Date.now()); return send(r); }
  ask(r);
}
function ask(r) {
  if (r.round >= r.rounds) { r.phase = 'final'; r.q = null; logResults(r); return send(r); }
  r.q = r.deck[r.round++]; if (r.game !== 'rang') markSeen(r.game, r.q); r.answers = {}; r.at = {}; r.reveal = null; r.phase = 'question'; r.askedAt = Date.now() + LEAD; r.endsAt = r.askedAt + cfg(r).ask;
  r.mode = r.game === 'map' && r.round % 2 === 0 ? 'circle' : 'pin'; // alternate pin / circle rounds
  if (mcq(r.game)) r.opts = shuffle([r.q[1], ...r.q[2]]);
  if (r.game === 'word') do r.rack = shuffle([...r.q[0].toUpperCase()]); while (r.rack.join('') === r.q[0].toUpperCase()); // never hand over the word unjumbled
  clearTimeout(r.timer); r.timer = setTimeout(() => reveal(r), LEAD + cfg(r).ask + GRACE); send(r);
}
function reveal(r) {
  clearTimeout(r.timer);
  const game = r.game, ids = Object.keys(r.answers);
  let pts, errs = {}, ans, extra = {};
  if (mcq(game)) {
    const right = r.opts.indexOf(r.q[1]); ans = r.q[1];
    pts = Object.fromEntries(ids.map(id => [id, quizPoints(r.answers[id].pick === right, r.answers[id].ms, cfg(r).ask)]));
    extra = { options: r.opts, right, picks: r.opts.map((_, i) => ids.filter(id => r.answers[id].pick === i).map(id => r.players[id].name)) };
  } else if (game === 'word') { // a word counts once per player (solo) or once per team; everyone in a team gets the team's points
    const unit = id => r.teams ? 't' + r.players[id].team : id, rack = r.rack.join('').toLowerCase(), found = {};
    for (const id of ids) for (const w of r.answers[id].words) (found[unit(id)] ||= new Set()).add(w);
    const sum = s => [...s].reduce((t, w) => t + wordPoints(w, rack), 0);
    pts = Object.fromEntries(Object.keys(r.players).filter(id => found[unit(id)]).map(id => [id, sum(found[unit(id)])]));
    const all = new Set(Object.values(found).flatMap(s => [...s]));
    const missed = [...dict()].filter(w => !all.has(w) && w !== r.q[0] && fits(w, rack)).sort((a, b) => b.length - a.length).slice(0, 8);
    ans = r.q[0]; extra = { who: Object.keys(pts), missed };
  } else if (game === 'rang') { // speed score (1000 -> 500) scaled by accuracy: each wrong tap cancels a right one
    const T = r.q.targets.length, hit = id => r.answers[id].pick.filter(k => r.q.targets.includes(k)).length;
    pts = Object.fromEntries(ids.map(id => { const c = hit(id), acc = Math.max(0, (2 * c - r.answers[id].pick.length) / T); return [id, Math.round(quizPoints(acc > 0, r.answers[id].ms, cfg(r).ask) * acc)]; }));
    ans = r.q.name; extra = { exactIds: ids.filter(id => hit(id) === T && r.answers[id].pick.length === T) };
  } else if (typed(game)) {
    ans = game === 'face' ? r.q[0] : r.q.name;
    const sp = Object.fromEntries(ids.map(id => [id, spellPoints(r.answers[id].text, game === 'face' ? [r.q[0], ...(r.q[2] || [])] : [ans])]));
    pts = Object.fromEntries(ids.map(id => [id, sp[id].points])); extra = { clue: r.q[1], exactIds: ids.filter(id => sp[id].exact) };
  } else {
    const map = game === 'map'; ans = map ? { lat: r.q.lat, lng: r.q.lng } : r.q[1];
    errs = Object.fromEntries(ids.map(id => [id, map ? Math.round(km(r.answers[id], ans)) : Math.abs(r.answers[id] - ans)]));
    pts = r.mode === 'circle' ? Object.fromEntries(ids.map(id => [id, circlePoints(errs[id], r.answers[id].radius)])) : rankPoints(errs);
    if (!map) for (const id of ids) if (errs[id] === 0) pts[id] += EXACT_BONUS;
  }
  for (const id in pts) r.players[id].score += pts[id];
  r.reveal = { answer: ans, unit: game === 'map' ? 'km' : game === 'num' ? r.q[2] : undefined, img: photo(r.q, true), name: game === 'map' ? r.q.name : typed(game) || game === 'word' || game === 'rang' ? ans : undefined, missed: extra.missed, tiles: game === 'rang' ? r.q.tiles : undefined, cols: r.q.cols, targets: r.q.targets,
    fact: game === 'face' ? extra.clue : mcq(game) ? r.q[3] : r.q.fact, options: extra.options, right: extra.right, picks: extra.picks,
    results: (extra.who || ids).map(id => ({ id, name: r.players[id].name, points: pts[id], err: errs[id],
      guess: game === 'word' ? r.answers[id]?.words || [] : game === 'rang' ? r.answers[id].pick : typed(game) ? r.answers[id].text : mcq(game) ? r.opts[r.answers[id].pick] : r.answers[id], ms: r.answers[id]?.ms, team: r.teams ? TEAMS[r.players[id].team] || `Team ${r.players[id].team + 1}` : undefined,
      exact: game === 'num' ? errs[id] === 0 : typed(game) || game === 'rang' ? extra.exactIds.includes(id) : mcq(game) ? r.answers[id].pick === extra.right : false })).sort((a, b) => b.points - a.points) };
  tally(r); r.phase = 'reveal'; r.endsAt = Date.now() + cfg(r).reveal; send(r); r.timer = setTimeout(() => ask(r), cfg(r).reveal);
}

const host = (r, b) => { if (b.token !== r.token) throw 'not host'; };
// a player is "live" while a device of theirs holds an open update stream (clients carry the player id they connected with)
const live = (r, id) => [...r.clients].some(c => c.pid === id);
// reveal early once every connected player has answered (someone who dropped off doesn't hold the round up)
const allIn = r => Object.keys(r.players).every(id => id in r.answers || !live(r, id)) && Object.keys(r.answers).length > 0;
const api = {
  // play 'tv': this device is the big screen; 'online': no shared screen, the host plays from their own device too
  room(_, b) { const uname = userOf(b); if (!uname && !(b.play === 'tv' && b.tvapp)) throw 'sign in'; // only the TV app hosts without a username
    if (uname) b = { ...b, name: uname };
    let code; do code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randInt(24)]).join(''); while (rooms[code]);
    const r = rooms[code] = { code, play: b.play === 'online' ? 'online' : 'tv', host: String(b.name || '').trim().slice(0, 16), token: crypto.randomUUID(), phase: 'lobby', players: {}, answers: {}, clients: new Set(), round: 0 };
    log('room', b, { room: code, game: r.play, user: uname || null }); r.hostDevice = b.device;
    return { code, token: r.token, play: r.play, ...(r.play === 'online' ? api.join(r, b) : {}) }; },
  // someone opened the site (once per page load); no room needed
  hit(_, b) { if (b.device) log('visit', b); return {}; },
  // usernames are unique, so joining again with the same username always puts you back in your own seat
  join(r, b) { const name = userOf(b), device = String(b.device || '').slice(0, 64); if (!name) throw 'sign in';
    if (r.banned?.has(ukey(name))) throw 'kicked';
    const seat = Object.entries(r.players).find(([, p]) => ukey(p.name) === ukey(name));
    if (seat) { const [id, p] = seat; p.device = device || p.device; send(r); return { id, secret: p.secret }; }
    const id = crypto.randomUUID(), secret = crypto.randomUUID(); r.players[id] = { name, score: 0, secret, device }; log('join', { ...b, name }, { room: r.code, user: name }); send(r); return { id, secret }; },
  start(r, b) { host(r, b); if (!Object.hasOwn(CFG, b.game)) throw 'bad game';
    if (Object.keys(r.players).length < 2) throw 'need 2 players';
    const ps = shuffle(Object.values(r.players)), nTeams = Math.floor(ps.length / 2); // Shabdkhoj teams: pairs (an odd one out joins a pair)
    if (b.game === 'word' && b.teams && ps.length < 4) throw 'need 4 players for teams';
    r.teams = b.game === 'word' && !!b.teams; ps.forEach((p, i) => p.team = r.teams ? i % nTeams : undefined);
    r.rounds = Math.min(MAX_ROUNDS, Math.max(MIN_ROUNDS, Math.round(+b.rounds) || ROUNDS));
    r.game = b.game; r.round = 0; r.deck = deal(b.game, r.rounds);
    for (const p of Object.values(r.players)) { p.score = 0; p.st = newStats(); }
    const wait = r.game === 'map' ? BRIEF : READY; clearTimeout(r.timer); for (const p of Object.values(r.players)) p.watching = false;
    Object.assign(r, { phase: 'brief', q: null, reveal: null, endsAt: Date.now() + wait, briefCap: Date.now() + INTRO_CAP, briefDue: false }); send(r); r.timer = setTimeout(() => briefDone(r), wait);
    record({ t: Date.now(), kind: 'game', device: r.hostDevice || '', name: r.host, room: r.code, game: r.game, n: Object.keys(r.players).length }); return {}; },
  // host removes a player: their screens are told, and that username can't rejoin this room
  kick(r, b) { host(r, b); const p = r.players[b.pid]; if (!p) throw 'no player'; if (r.play === 'online' && ukey(p.name) === ukey(r.host)) throw 'not yourself';
    (r.banned ||= new Set()).add(ukey(p.name)); delete r.players[b.pid]; delete r.answers[b.pid];
    r.clients.forEach(c => { if (c.pid === b.pid) { c.write('event: kicked\ndata: {}\n\n'); r.clients.delete(c); } });
    if (r.phase === 'question' && r.game !== 'word' && allIn(r)) reveal(r); else if (r.phase === 'brief' && r.briefDue) { clearTimeout(r.timer); briefDone(r); } else send(r); return {}; },
  // host closes the room: every screen is told, then the room is gone (rejoining it finds nothing)
  end(r, b) { host(r, b); clearTimeout(r.timer); r.clients.forEach(c => c.write('event: end\ndata: {}\n\n')); delete rooms[r.code]; return {}; },
  // intro video: a phone says it started/stopped watching; the TV (host token) says it finished playing it for the whole room
  intro(r, b) { if (r.phase !== 'brief') return {};
    if (b.token) { host(r, b); if (!b.on) for (const p of Object.values(r.players)) if (p.watching === 'tv') p.watching = false; }
    else { const p = r.players[b.id]; if (!p || p.secret !== b.secret) throw 'not now'; p.watching = b.on === 'tv' ? 'tv' : !!b.on; } // 'tv': same-room first-timer, the big screen plays it for them
    if (r.briefDue) { clearTimeout(r.timer); briefDone(r); } else send(r); return {}; },
  go(r, b) { host(r, b); if (r.phase === 'brief' || r.phase === 'reveal') { clearTimeout(r.timer); ask(r); } return {}; }, // skip the briefing, or go straight to the next question
  // an emoji thrown at the big screen (or, online, at everyone); never touches the game state
  react(r, b) { const p = r.players[b.id], now = Date.now(); if (!p || p.secret !== b.secret) throw 'not now';
    if (!Number.isInteger(b.e) || b.e < 0 || b.e > 5) throw 'bad emoji'; if (now - (p.reacted || 0) < 200) return {}; p.reacted = now;
    const d = `event: react\ndata: ${JSON.stringify({ e: b.e, id: b.id, name: p.name })}\n\n`; r.clients.forEach(c => c.write(d)); return {}; },
  lobby(r, b) { host(r, b); clearTimeout(r.timer); Object.assign(r, { phase: 'lobby', q: null, reveal: null, answers: {}, round: 0 }); send(r); return {}; },
  answer(r, b) { if (r.phase !== 'question' || r.players[b.id]?.secret !== b.secret) throw 'not now';
    let g; const ms = Math.max(0, Date.now() - r.askedAt);
    if (r.game === 'word') { // one word at a time, checked on the spot; the round runs to the buzzer
      const w = String(b.guess ?? '').toLowerCase().replace(/[^a-z]/g, ''), rack = r.rack.join('').toLowerCase(), me = r.players[b.id];
      if (w.length < 3) throw 'too short'; if (!fits(w, rack)) throw 'letters'; if (!dict().has(w)) throw 'not a word';
      const mine = r.answers[b.id] ||= { words: [] }; if (mine.words.includes(w)) throw 'already';
      if (r.teams && Object.entries(r.answers).some(([id, a]) => r.players[id].team === me.team && a.words.includes(w))) throw 'team has it';
      mine.words.push(w); send(r); return { word: w, points: wordPoints(w, rack) }; }
    if (r.game === 'rang') { const pick = [...new Set(Array.isArray(b.guess) ? b.guess.map(Number) : [])];
      if (!pick.length || pick.length > r.q.tiles.length || !pick.every(k => Number.isInteger(k) && k >= 0 && k < r.q.tiles.length)) throw 'bad guess'; g = { pick, ms }; }
    else if (mcq(r.game)) { const pick = +b.guess; if (!Number.isInteger(pick) || pick < 0 || pick >= r.opts.length) throw 'bad guess'; g = { pick, ms }; }
    else if (typed(r.game)) { const text = String(b.guess ?? '').trim().slice(0, 60); if (!norm(text)) throw 'bad guess'; g = { text }; }
    else {
      g = r.game === 'map' ? { lat: +b.guess?.lat, lng: +b.guess?.lng } : +b.guess;
      if (r.mode === 'circle') g.radius = Math.min(MAX_R, Math.max(MIN_R, +b.guess?.radius));
      if (!(r.game === 'map' ? Object.values(g) : [g]).every(Number.isFinite)) throw 'bad guess';
    }
    r.answers[b.id] = g; r.at[b.id] = ms; if (allIn(r)) reveal(r); else send(r); return {}; },
};

const getRoom = code => rooms[String(code || '').toUpperCase()];
// stream preamble: reconnect after 1s if dropped; 2 KB of padding pushes through proxies that buffer small chunks
const preamble = `retry: 1000\n:${' '.repeat(2048)}\n\n`;
const snapshot = r => preamble + `data: ${JSON.stringify(pub(r))}\n\n`;
// run an API call by name; throws a string on bad input
function call(name, b) {
  const fn = Object.hasOwn(api, name) && api[name], r = getRoom(b.room);
  if (!fn) throw 'unknown';
  if (fn !== api.room && fn !== api.hit && !r) throw 'no room';
  return fn(r, b);
}
// admin dashboard numbers from the usage log (days are India time)
const IST = 5.5 * 3600e3, dayOf = t => new Date(t + IST).toISOString().slice(0, 10);
function stats(events, now = Date.now()) {
  const days = {}, people = {}, firstDay = {}, games = {};
  for (const e of events) {
    const d = dayOf(e.t), x = days[d] ||= { visitors: new Set(), fresh: new Set(), players: new Set(), rooms: 0, games: 0 };
    if (e.device) { firstDay[e.device] ??= d; if (firstDay[e.device] === d) x.fresh.add(e.device); x.visitors.add(e.device); }
    if (e.kind === 'join' && e.device) x.players.add(e.device);
    if (e.kind === 'room') x.rooms++;
    if (e.kind === 'game') { x.games++; games[e.game] = (games[e.game] || 0) + 1; }
    if (e.device) { const p = people[e.device] ||= { device: e.device, name: e.name, first: e.t, last: e.t, days: new Set(), joins: 0, hosted: 0 };
      if (e.name) p.name = e.name; p.last = Math.max(p.last, e.t); p.days.add(d); if (e.kind === 'join') p.joins++; if (e.kind === 'room') p.hosted++; }
  }
  const list = [];
  for (let i = 29; i >= 0; i--) { const d = dayOf(now - i * 864e5), x = days[d];
    list.push({ day: d, visitors: x?.visitors.size || 0, newVisitors: x?.fresh.size || 0, players: x?.players.size || 0, rooms: x?.rooms || 0, games: x?.games || 0 }); }
  const live = Object.values(rooms).map(r => ({ code: r.code, play: r.play, host: r.host, phase: r.phase, game: r.game || null, players: Object.values(r.players).map(p => p.name), online: [...r.clients].length }));
  return { now, today: list.at(-1), days: list, games,
    totals: { visitors: Object.keys(people).length, players: Object.values(people).filter(p => p.joins).length, rooms: events.filter(e => e.kind === 'room').length, games: events.filter(e => e.kind === 'game').length },
    people: Object.values(people).sort((a, b) => b.last - a.last).slice(0, 300).map(p => ({ ...p, days: p.days.size })), live };
}
// admin sign-in: username + password checked against the host's settings (only a SHA-256 hash of the password is stored)
// ponytail: sessions live in memory, so a server restart signs the admin out; store them if that gets annoying
const sessions = new Map(), fails = [];
const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
async function adminLogin(b, cfg) {
  const now = Date.now(); while (fails.length && fails[0] < now - 15 * 60e3) fails.shift();
  if (fails.length >= 5) throw 'too many tries'; // 5 wrong passwords: locked for 15 minutes
  const ok = cfg.user && cfg.hash && String(b.user || '').trim().toLowerCase() === cfg.user.toLowerCase() && await sha256(String(b.pass || '')) === cfg.hash;
  if (!ok) { fails.push(now); throw 'wrong login'; }
  const token = crypto.randomUUID(); sessions.set(token, now + 30 * 864e5); return { token };
}
const adminOk = t => (sessions.get(t) || 0) > Date.now();
const adminLogout = t => sessions.delete(t);
// heartbeat: keeps idle streams open through proxies, and lets devices notice a dead stream and reconnect
const ping = () => Object.values(rooms).forEach(r => r.clients.forEach(c => c.write(`event: ping\ndata: ${Date.now()}\n\n`)));

module.exports = { briefDone, reveal, photo, claimUser, userOf, useUsers, logResults, myStats, stats, useLog, adminLogin, adminOk, adminLogout, sha256, api, live, quizPoints, spellPoints, slug, call, getRoom, snapshot, ping, useSeen, km, rankPoints, circlePoints, deal, markSeen, ROUNDS };
