// node test.js: plays every game to the end thousands of times, and checks that the questions fit on a phone
import assert from 'node:assert'; import * as C from './public/content.js'; import { fresh, reduce, needs, verdict, ROUNDS, okArt } from './public/engine.js';
const R = n => Math.floor(Math.random() * n), pick = a => a[R(a.length)];
const choices = S => { const g = S.g, k = `${S.game}.${g.phase}`, who = needs(S)[0]; return { 'brain.pick': [{ t: 'pick', who, v: R(2) }, { t: 'late' }], 'read.set': [{ t: 'dial', who, v: R(101) }], 'liar.tell': [{ t: 'told' }, { t: 'swap', v: R(3) }], 'liar.guess': [{ t: 'call', v: R(3) }], 'draw.draw': [{ t: 'art', who, art: [[1, 2, 3, 4]] }], 'hold.ready': [{ t: 'thumb', who: R(2), on: Math.random() < .8 }], 'hold.on': [{ t: 'thumb', who: R(2), on: false }, { t: 'held' }], 'burn.heat': [{ t: 'heat', who, v: R(3) }], 'burn.bet': [{ t: 'bet', v: R(3) }, { t: 'cool' }], 'burn.act': [{ t: 'did', v: R(3) }] }[k] || (S.game === 'draw' && g.vote === null ? [{ t: 'hang', v: R(3) - 1 }] : [{ t: 'next' }]); };
for (let n = 0; n < 500; n++) {
  let S = fresh(), log = []; const go = m => { m = { ...m, step: S.step, seed: R(2 ** 31) }; const B = JSON.stringify(S); const N = reduce(S, m); assert.equal(JSON.stringify(S), B, 'reduce changed its input'); log.push(m); S = N; };
  go({ t: 'name', who: 0, name: 'Asha' }); go({ t: 'name', who: 1, name: 'Dev' });
  for (const { id } of C.GAMES) { go({ t: 'start', game: id }); assert.equal(S.game, id); assert.equal(needs(S).length, 0); go({ t: 'go' }); let guard = 0;
    while (S.g.phase !== 'end') { assert(guard++ < 400, id + ' never ends'); const before = S.step; go(pick(choices(S))); assert(S.g.cards?.every(c => c !== undefined) ?? true);
      if (id === 'burn' && S.g.card) assert(S.g.card[0] <= Math.min(...S.g.heat), 'a card hotter than the cooler of the two picks'); if (S.step > before) assert.equal(reduce(S, log.at(-1)), S, 'a doubled tap counted twice'); }
    assert.equal(S.g.round, ROUNDS[id]); assert.equal(verdict(S).length, 2); go({ t: 'menu' }); }
  go({ t: 'bye' }); assert(S.bye); assert.equal(S.score[0] + S.score[1], S.log.reduce((a, l) => a + (l.pts ? l.pts[0] + l.pts[1] : 0), 0));
  let T = fresh(); for (const m of log) T = reduce(T, m); assert.deepEqual(T, S, 'two phones disagree');
}
for (const [game, a, b] of [['brain', { t: 'pick', v: 0 }, { t: 'pick', v: 1 }], ['read', { t: 'dial', v: 9 }, { t: 'dial', v: 90 }], ['draw', { t: 'art', art: [[1, 2]] }, { t: 'art', art: [[3, 4]] }], ['burn', { t: 'heat', v: 2 }, { t: 'heat', v: 1 }]]) for (const flip of [0, 1]) { // both phones answer in the same instant, in either order
  const S = [{ t: 'start', game, seed: 1, step: 0 }, { t: 'go', step: 1 }].reduce(reduce, fresh()), one = { ...a, who: flip, step: S.step, seed: 1 }, T = reduce(S, one); assert.equal(reduce(T, one), T, 'a doubled tap counted twice'); assert.equal(needs(T).length, 1); const both = reduce(T, { ...b, who: 1 - flip, step: S.step, seed: 1 }); assert.notEqual(both.g.phase, T.g.phase, game + ' lost an answer'); }
for (const bad of [null, {}, { t: 'constructor' }, { t: 'dial', who: 0, v: 1e9, step: 0 }, { t: 'start', game: '__proto__', step: 0 }, { t: 'name', who: 7, name: 'x' }]) { const S = fresh(); assert.equal(reduce(S, bad), S); }
assert(!okArt([[300]]) && !okArt('x') && okArt([[0, 255]]));
const fits = (list, max, what) => list.forEach(s => assert(s.length <= max && !/[—–]/.test(s), `${what} is too long or has a dash: ${s}`)), uniq = (l, w) => assert.equal(new Set(l.map(String)).size, l.length, w + ' repeats itself');
fits(C.BRAIN.flat(), 30, 'a choice'); fits(C.READ.map(r => r[0]), 58, 'a dial card'); fits(C.READ.flatMap(r => r.slice(1)), 34, 'a dial end'); fits(C.LIAR.map(l => l[0]), 36, 'a topic'); fits(C.HOLD.flat(), 64, 'a hold line'); fits(C.FORFEIT, 80, 'a forfeit'); fits(C.BURN.flat(2), 84, 'a spicy card');
[[C.BRAIN, 'brain'], [C.READ, 'read'], [C.LIAR, 'liar'], [C.FORFEIT, 'forfeits'], [C.BURN.flat(), 'burn']].forEach(a => uniq(...a));
console.log(`all six games finish, both phones agree. ${C.BRAIN.length} pairs, ${C.READ.length} dial cards, ${C.LIAR.length} topics, ${C.BURN.flat().length * 2} spicy cards`);
