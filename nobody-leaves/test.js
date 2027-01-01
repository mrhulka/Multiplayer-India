// node test.js: proves every case can be solved, that every answer rests on a clue you can have by then, and that every clue, person and picture it mentions exists
import fs from 'node:fs'; import assert from 'node:assert';
const spots = JSON.parse(fs.readFileSync('public/art/spots.json')), art = f => assert(fs.existsSync(`public/art/${f}.webp`), 'no picture ' + f);
// Enter in the names form presses the form's first submit button, so Back must not be one
assert.match(fs.readFileSync('public/game.js', 'utf8'), /<button type="button"[^>]*data-do="back"/);
for (const id of ['tea', 'toast', 'nine', 'berths']) {
  const C = (await import(`./public/cases/${id}.js`)).default, all = { ...C.ev, ...C.extra }, have = new Set(), heard = new Set();
  const give = e => { assert(all[e], `${id}: no clue called ${e}`); if (have.has(e)) return; have.add(e); (all[e].also || []).forEach(give); all[e].lock?.opens.forEach(give); };
  assert.equal(C.id, id); for (const p in C.people) { art('who-' + p); assert(C.talk[p], `${id}: ${p} has nothing to say`); }
  if (id !== 'tea') { const f = C.front; assert([1, 2, 3].includes(f?.level) && C.people[f.lead] && f.pitch && f.note && f.says.length === 2 && f.after.length === C.end.opts.length, id + ': its home page entry is incomplete'); assert(fs.readFileSync('public/front.css', 'utf8').includes(`--${f.ground}: `), `${id}: no colour called ${f.ground}`); }
  for (const p in C.places) { const key = `${C.art || id}-${p}`; art(key); const at = Object.keys(C.places[p].spots).map(e => { const s = spots[key]?.[e]; assert(s && s[0] > 3 && s[0] < 97 && s[1] > 8 && s[1] < 87, `${key}: bad place for ${e}`); return [e, ...s]; }); for (const a of at) for (const b of at) assert(a === b || Math.hypot(a[1] - b[1], a[2] - b[2]) > 4, `${key}: ${a[0]} is on top of ${b[0]}`); }
  for (const e in all) if (all[e].lock) assert.match(all[e].lock.ans, /^\d{4}$/);
  C.acts.forEach((a, i) => { const n = i + 1; assert(C.places[a.img], `${id}: part ${n} starts nowhere`);
    for (const p of Object.values(C.places)) if ((p.act || 1) <= n) for (const [e, from] of Object.entries(p.spots)) if (from <= n) give(e);
    (a.event?.gives || []).forEach(give);
    for (let size = -1; size !== have.size + heard.size;) { size = have.size + heard.size; for (const p in C.talk) C.talk[p].forEach(([from, , , o = {}], q) => { (o.needs || []).forEach(e => assert(all[e], `${id}: ${p} needs missing ${e}`)); if (from <= n && (o.needs || []).every(e => have.has(e))) { heard.add(p + q); (o.gives || []).forEach(give); } }); }
    for (const [bank, right, proof] of a.board.s) { assert(C.banks[bank]?.includes(right), `${id} part ${n}: “${right}” isn’t on offer`); assert(proof, `${id} part ${n}: nothing proves “${right}”`); for (const e of proof.split(' ')) assert(have.has(e), `${id} part ${n}: “${right}” rests on ${e}, which nobody can have yet`); } assert.equal(new Set(a.board.t.match(/\{\d+\}/g)).size, a.board.s.length); assert(a.hints.length && a.close.length && a.open.length); });
  const talks = Object.entries(C.talk).flatMap(([p, q]) => q.map((_, i) => p + i)); assert.deepEqual(talks.filter(t => !heard.has(t)), [], id + ': lines nobody can hear'); assert.deepEqual(Object.keys(all).filter(e => !have.has(e)), [], id + ': clues nobody can find'); assert(C.end.opts.length > 1);
  console.log(`${id}: solvable. ${have.size} clues, ${talks.length} conversations, ${C.acts.length} part${C.acts.length > 1 ? 's' : ''}`);
}
