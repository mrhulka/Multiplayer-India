// The rules. reduce(state, move) is pure: both phones apply the same moves in the same order and always agree.
// Every move names the step it was made on, so a late or doubled tap is ignored.
import { BRAIN, EXPLAIN, READ, LIAR, DRAW, HOLD, FORFEIT, BURN, GAMES } from './content.js';

export const ROUNDS = { brain: 8, read: 6, liar: 4, draw: 2, hold: 3, burn: 8 };
export const CUES = HOLD.length;
export const fresh = () => ({ step: 0, names: ['', ''], score: [0, 0], game: null, g: null, log: [], used: {}, facts: { read: [], lies: [], clash: [], wall: [] }, bye: false });

// a small seeded random (mulberry32): the seed travels inside the move
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const deal = (S, key, size, n, r) => { // n fresh cards from a pile; the pile is reshuffled once it runs out
  let used = S.used[key] || [], left = [...Array(size).keys()].filter(i => !used.includes(i)); if (left.length < n) { used = []; left = [...Array(size).keys()]; }
  const out = Array.from({ length: n }, () => left.splice(Math.floor(r() * left.length), 1)[0]); S.used[key] = [...used, ...out]; return out; };

// whose hands the phone should be in: [0], [1], [0, 1] when both have something secret to do, [] when it's for both to look at
export const needs = S => { const g = S.g; if (!g || g.intro) return [];
  const open = list => list.flatMap((v, i) => v === null ? [i] : []);
  return { 'brain.pick': () => open(g.pick), 'read.set': () => open(g.dial), 'liar.tell': () => [g.star], 'liar.guess': () => [1 - g.star], 'draw.draw': () => open(g.art), 'burn.heat': () => open(g.heat), 'burn.bet': () => [1 - g.star], 'burn.act': () => [1 - g.star] }[`${S.game}.${g.phase}`]?.() || []; };

const setup = {
  brain: (S, r) => ({ phase: 'pick', round: 0, cards: deal(S, 'brain', BRAIN.length, ROUNDS.brain, r), chat: deal(S, 'chat', EXPLAIN.length, 1, r)[0], pick: [null, null], hits: 0 }),
  read: (S, r) => ({ phase: 'set', round: 0, cards: deal(S, 'read', READ.length, ROUNDS.read, r), star: 0, dial: [null, null], pts: [0, 0] }),
  liar: (S, r) => ({ phase: 'tell', round: 0, star: 0, cards: deal(S, 'liar', LIAR.length, 3, r), lie: Math.floor(r() * 3), guess: null, pts: [0, 0] }),
  draw: (S, r) => ({ phase: 'draw', round: 0, twist: deal(S, 'draw', DRAW.length, 1, r)[0], art: [null, null], vote: null, pts: [0, 0] }),
  hold: (S, r) => ({ phase: 'ready', round: 0, down: [false, false], cues: HOLD.map(l => Math.floor(r() * l.length)), ask: deal(S, 'ask', FORFEIT.length, ROUNDS.hold, r), loser: null, pts: [0, 0] }),
  burn: () => ({ phase: 'heat', round: 0, heat: [null, null], level: 0, star: 0, card: null, bet: null, did: null, pts: [0, 0], ducks: 0 }),
};
const give = (S, who, n) => { S.g.pts[who] += n; S.score[who] += n; };
const finish = S => { const g = S.g; S.log.push(S.game === 'brain' ? { game: 'brain', hits: g.hits } : { game: S.game, pts: g.pts }); g.phase = 'end'; };
const burnCard = (S, r) => { const g = S.g, lv = g.level && r() < .3 ? g.level - 1 : g.level; g.card = [lv, deal(S, 'burn' + lv, BURN[lv].length, 1, r)[0]]; g.phase = 'bet'; g.bet = g.did = null; };
export const gap = g => Math.abs(g.dial[0] - g.dial[1]);
export const mark = d => d <= 5 ? 5 : d <= 11 ? 4 : d <= 19 ? 3 : d <= 30 ? 2 : d <= 45 ? 1 : 0; // how well they were read, as an index into READ_LINES
const POINTS = [0, 0, 1, 2, 3, 4];

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, seat = v => v === 0 || v === 1;
export const okArt = a => Array.isArray(a) && a.length <= 60 && a.every(s => Array.isArray(s) && s.length <= 900 && s.every(n => int(n, 0, 255)));

const moves = {
  name: (S, m) => { if (!seat(m.who) || typeof m.name !== 'string') return; S.names[m.who] = m.name.trim().slice(0, 12); return true; },
  start: (S, m, r) => { if (S.bye || S.g && S.g.phase !== 'end' || !Object.hasOwn(setup, m.game)) return; S.game = m.game; S.g = { ...setup[m.game](S, r), intro: true }; return true; },
  go: S => { if (!S.g?.intro) return; delete S.g.intro; return true; },
  menu: S => { S.game = S.g = null; S.bye = false; return true; },
  bye: S => { if (S.g && S.g.phase !== 'end') return; S.game = S.g = null; S.bye = true; return true; },

  pick: (S, m) => { const g = S.g; if (S.game !== 'brain' || g.phase !== 'pick' || !seat(m.who) || g.pick[m.who] !== null || !int(m.v, 0, 1)) return;
    g.pick[m.who] = m.v; if (g.pick.every(v => v !== null)) show(S); return true; },
  late: S => { const g = S.g; if (S.game !== 'brain' || g.phase !== 'pick') return; g.pick = g.pick.map(v => v ?? -1); show(S); return true; },

  dial: (S, m) => { const g = S.g; if (S.game !== 'read' || g.phase !== 'set' || !seat(m.who) || g.dial[m.who] !== null || !int(m.v, 0, 100)) return; g.dial[m.who] = m.v; if (g.dial.includes(null)) return true;
    const d = gap(g); g.phase = 'show'; give(S, 1 - g.star, POINTS[mark(d)]); S.facts.read.push({ card: g.cards[g.round], star: g.star, truth: g.dial[g.star], guess: g.dial[1 - g.star] }); return true; },

  swap: (S, m, r) => { const g = S.g; if (S.game !== 'liar' || g.phase !== 'tell' || !int(m.v, 0, 2)) return; g.cards[m.v] = deal(S, 'liar', LIAR.length, 1, r)[0]; return true; },
  told: S => { if (S.game !== 'liar' || S.g.phase !== 'tell') return; S.g.phase = 'guess'; return true; },
  call: (S, m) => { const g = S.g; if (S.game !== 'liar' || g.phase !== 'guess' || !int(m.v, 0, 2)) return; g.guess = m.v; g.phase = 'show'; const won = m.v === g.lie; give(S, won ? 1 - g.star : g.star, 2); if (!won) S.facts.lies.push({ star: g.star, topic: g.cards[g.lie] }); return true; },

  art: (S, m) => { const g = S.g; if (S.game !== 'draw' || g.phase !== 'draw' || !seat(m.who) || g.art[m.who] || !okArt(m.art)) return; g.art[m.who] = m.art; if (!g.art.includes(null)) g.phase = 'show'; return true; },
  hang: (S, m) => { const g = S.g; if (S.game !== 'draw' || g.phase !== 'show' || g.vote !== null || !int(m.v, -1, 1)) return; g.vote = m.v; if (m.v >= 0) { give(S, m.v, 3); S.facts.wall.push({ by: m.v, art: g.art[m.v], as: g.round ? g.twist : -1 }); } return true; },

  thumb: (S, m) => { const g = S.g; if (S.game !== 'hold' || !seat(m.who)) return; if (g.phase === 'ready') { g.down[m.who] = !!m.on; if (g.down[0] && g.down[1]) g.phase = 'on'; return 'quiet'; }
    if (g.phase === 'on' && !m.on) { g.phase = 'show'; g.loser = m.who; give(S, 1 - m.who, 2); return true; } },
  held: S => { if (S.game !== 'hold' || S.g.phase !== 'on') return; S.g.phase = 'show'; S.g.loser = null; give(S, 0, 1); give(S, 1, 1); return true; },

  heat: (S, m, r) => { const g = S.g; if (S.game !== 'burn' || g.phase !== 'heat' || !seat(m.who) || g.heat[m.who] !== null || !int(m.v, 0, 2)) return; g.heat[m.who] = m.v; if (!g.heat.includes(null)) { g.level = Math.min(...g.heat); burnCard(S, r); } return true; },
  bet: (S, m) => { if (S.game !== 'burn' || S.g.phase !== 'bet' || !int(m.v, 0, 2)) return; S.g.bet = m.v; S.g.phase = 'act'; return true; },
  did: (S, m) => { const g = S.g; if (S.game !== 'burn' || g.phase !== 'act' || !int(m.v, 0, 2)) return; g.did = m.v; g.phase = 'show'; if (m.v === 2) g.ducks++; give(S, g.did === g.bet ? 1 - g.star : g.star, 2); return true; }, // ducking never costs anything by itself
  cool: S => { const g = S.g; if (S.game !== 'burn' || !g.level || g.phase === 'heat') return; g.level--; return 'quiet'; },

  next: (S, m, r) => { const g = S.g; if (!g || g.phase !== 'show' || S.game === 'draw' && g.vote === null) return; if (++g.round >= ROUNDS[S.game]) { finish(S); return true; }
    if (S.game === 'brain') { g.phase = 'pick'; g.pick = [null, null]; g.chat = deal(S, 'chat', EXPLAIN.length, 1, r)[0]; }
    if (S.game === 'read') { g.phase = 'set'; g.dial = [null, null]; g.star = 1 - g.star; }
    if (S.game === 'liar') { g.phase = 'tell'; g.star = 1 - g.star; g.cards = deal(S, 'liar', LIAR.length, 3, r); g.lie = Math.floor(r() * 3); g.guess = null; }
    if (S.game === 'draw') { g.phase = 'draw'; g.art = [null, null]; g.vote = null; }
    if (S.game === 'hold') { g.phase = 'ready'; g.down = [false, false]; g.loser = null; g.cues = HOLD.map((l, i) => (g.cues[i] + 1) % l.length); }
    if (S.game === 'burn') { g.star = 1 - g.star; burnCard(S, r); } return true; },
};
const show = S => { const g = S.g, c = g.cards[g.round]; g.phase = 'show'; if (g.pick[0] < 0 || g.pick[1] < 0) return; if (g.pick[0] === g.pick[1]) g.hits++; else S.facts.clash.push({ card: c, pick: [...g.pick] }); };

const TOGETHER = ['pick', 'dial', 'art', 'heat']; // both people do these at once, so the step waits for the second one. Otherwise answers sent in the same instant would cancel each other
export const reduce = (S, m) => { if (!m || !Object.hasOwn(moves, m.t) || (m.t !== 'name' && m.step !== S.step) || S.g?.intro && !['go', 'menu', 'name'].includes(m.t)) return S;
  const N = structuredClone(S), done = moves[m.t](N, m, rng(m.seed | 0)); if (!done) return S; if (done !== 'quiet' && m.t !== 'name' && !(TOGETHER.includes(m.t) && N.g.phase === S.g.phase)) N.step++; return N; };

// ---- what to say when a game ends ----
export const leader = p => p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1;
export const verdict = (S, e = S.log.at(-1)) => { const w = e.pts ? leader(e.pts) : -1, A = S.names[w], B = S.names[1 - w];
  if (e.game === 'brain') return e.hits >= 7 ? ['One brain, two chairs.', 'Unsettling. Do you even need to talk?'] : e.hits >= 5 ? ['Annoyingly in sync.', 'The bits you disagree on are where it gets good.'] : e.hits >= 3 ? ['Half a brain each.', 'It’s enough to order food. Probably.'] : ['Total strangers.', 'Opposites attract. I’m told.'];
  return { read: w < 0 ? ['A dead heat.', 'You read each other exactly as well. Or as badly.'] : [`${A} was listening.`, `${B}, ask more questions.`],
    liar: w < 0 ? ['Nobody can be trusted.', 'You’re equally good at this. Worrying.'] : [`${A} is a menace.`, `${B}, check your pockets.`],
    draw: w < 0 ? ['Art is hard.', 'Neither of you should give up the day job.'] : [`${A} has a gift.`, `${B} has other qualities.`],
    hold: w < 0 ? ['Nerves of steel.', 'Or neither of you wanted to let go. Interesting.'] : [`${A} didn’t flinch.`, `${B} cracked. It was sweet, honestly.`],
    burn: w < 0 ? ['Too close to call.', 'Is it warm in here?'] : [`${A} knows what they’re doing.`, `${B}, you’re in trouble.`] }[e.game]; };
export const nextGame = S => { const done = S.log.map(l => l.game); return GAMES.find(g => !done.includes(g.id))?.id || GAMES[0].id; };
