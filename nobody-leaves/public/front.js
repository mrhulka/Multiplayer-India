// The front door: the idea, the three kinds of game, how one plays, and the questions people ask.
// Control is the voice on the phone in Six Berths. Keep the two in step.
export const HERO = [
  ['farida', 'Oh, thank goodness. Can you see us?'], ['rohan', 'Nobody murdered him! It was the wine, it was off, it was something…'], ['nandini', 'We all drank the wine, Rohan.'],
  ['ponnamma', 'I have rice on the stove and a dead man in my dining room. Ask me something.'], ['thomas', 'Not my department. Ask Nandini madam.'], ['ira', 'He was going to tell me the truth tomorrow morning.'],
];
// The three kinds of game, easiest first. `after` is Control's note once it's solved, by the ending you chose.
const KINDS = {
  toast: { lv: 'Easiest', night: 'Some nights a bridge washes out.', kind: 'Six suspects, one dinner and one dead man. Check every alibi, then name the killer.', hard: 'Your first night. You’re the detectives, and the answer is all in the house if you read it properly.', sky: 'rain', role: 'You’re the detectives.', after: ['The book came out. Everybody in Kodagu has read it, and nobody will say so.', 'It’s with the court now. The estate is very quiet this year.'] },
  nine: { lv: 'Harder', night: 'Some nights the road disappears.', kind: 'Three deaths in three winters, and a bell that rings by itself. Work out what’s haunting the hotel.', hard: 'There are three old deaths to untangle, and somebody is already asleep in the room.', sky: 'wind', role: 'You’re the detectives, and the night watch.', after: ['The bell hasn’t rung since. Bhola still writes it down every night: nothing.', 'The bell hasn’t rung since. I haven’t asked them about the door.'] },
  berths: { lv: 'Hardest', night: 'Some nights the train can’t stop.', kind: 'The suspects are you. Type in your own names, because one of your friends did it.', hard: 'Nobody remembers the last four hours, so you’re solving each other. Even the killer doesn’t know.', sky: 'train', role: 'You’re the suspects.', after: ['They kept the tape. They let you keep the note.', 'I still have the log of your call. I haven’t shown it to anyone.'] },
};
const PLAY = [  // real screens from part one of The Last Toast (art/play-*.webp)
  ['Search the rooms', 'Every glowing ring is something you can pick up and read. More rooms open as the night goes on.'],
  ['Question everyone', 'Some of them are frightened, some are proud, and somebody is lying to you.'],
  ['Catch them out', 'Put two clues side by side and see what doesn’t fit. Show a clue to the right person and their story changes.'],
  ['Agree on what happened', 'Every case has five parts. To get to the next one, your whole room has to fill in the gaps, and be right.'],
];
const play = (i, cls = 'loading="lazy"') => `<img src="art/play-${i + 1}.webp" alt="" width="1600" height="1000" ${cls}>`;

export const front = ({ CASES, saves, clockLen }) => {
  const real = Object.keys(KINDS).map(id => CASES.find(c => c.id === id)), open = real.filter(c => !saves[c.id]?.solved), on = CASES.findIndex(c => saves[c.id]?.act && !saves[c.id].solved), tea = CASES.findIndex(c => c.id === 'tea');
  const go = (i, label, cls = 'go') => `<button class="btn ${cls}" data-do="case" data-v="${i}">${label}</button>`;
  const who = p => `<img src="art/who-${p}.webp" alt="" width="480" height="600">`, folk = c => Object.keys(c.people).map(who).join('');
  const room = (c, cls = '') => `<img src="art/${c.id}-${c.acts[0].img}.webp" alt="" width="1920" height="1080" ${cls}>`;
  const level = n => `<span class="level"><i class="bars" data-n="${n + 1}"></i>${KINDS[real[n].id].lv}</span>`;
  return `<div class="home">
<section class="hero" data-sky="">
  <h1>Nobody Leaves</h1>
  <div class="pitch"><p class="lede">Get your friends in a room and put a murder on the screen. Nobody leaves until you’ve worked out who did it.</p>
    <p>Three mysteries for two to eight people, solved together on one TV or laptop.</p>
    <div class="foot">${on >= 0 ? go(on, `Carry on with ${CASES[on].title}`) + '<button class="btn" data-do="jump" data-v="kinds">All three games</button>' : '<button class="btn go" data-do="jump" data-v="kinds">See the three games</button><button class="btn" data-do="jump" data-v="how">How it works</button>'}</div></div>
  <div class="screen" aria-hidden="true">${real.map((c, i) => `<div class="${i ? '' : 'on'}">${room(c)}<div class="crowd">${folk(c)}</div></div>`).join('')}</div>
  <div class="sofa" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(n => who(`p${n}`)).join('')}</div>
</section>

<section class="control stop" tabindex="-1" data-sky=""><h2>There’s only one rule.</h2>
  <div class="letter"><p>I work the night line. When a place is cut off and somebody inside is dead, the call comes to me.</p><p>I can’t send the police before morning, and by morning everybody has agreed on a story. So I look for a few friends in a room with a screen, and I put the call through.</p><p>You’ll see them. They’ll see you. Search the place, ask them anything, and argue about it as loudly as you like. The rule is the same at both ends.</p><p><strong>Nobody leaves until you know who did it.</strong></p><p class="sign">Control</p></div>
</section>

<section class="kinds" id="kinds" data-sky=""><h2 class="stop" tabindex="-1">Three kinds of mystery, easiest first</h2>
  <div class="stairs">${real.map((c, i) => `<button class="step" data-do="jump" data-v="${c.id}" data-case="${c.id}"><span class="crowd">${folk(c)}</span><span class="riser">${level(i)}<strong>${c.theme}</strong><span class="name">${c.title}. ${KINDS[c.id].role}</span></span></button>`).join('')}</div>
</section>

${real.map((c, i) => { const s = saves[c.id], m = KINDS[c.id], n = CASES.indexOf(c); return `<section class="case" id="${c.id}" data-case="${c.id}" data-sky="${m.sky}">
  <div class="about">${level(i)}<h2>${c.theme}</h2><p class="kind">${m.kind}</p><h3>${c.title}</h3><p>${m.night} ${c.blurb}</p><p class="hard">${m.hard}</p>${s?.solved ? `<p class="after">${m.after[s.solved.end] || ''}</p>` : ''}<div class="foot">${go(n, s?.solved ? 'Play it again' : s?.act ? 'Carry on' : `Play ${c.title}`)}${s?.solved ? `<span>Solved in ${clockLen(s.solved.t)}</span>` : s?.act ? `<span>Part ${s.act} of ${c.acts.length}</span>` : ''}</div></div>
  <div class="view">${room(c, 'class="room"')}${i ? `<div class="crowd">${folk(c)}</div>` : `<div class="lineup">${HERO.map(([p], h) => `<button data-do="hear" data-v="${h}" aria-label="Listen to ${c.people[p].n}">${who(p)}</button>`).join('')}</div><div class="heard"><p class="line"></p><p class="who"></p></div>`}</div>
</section>`; }).join('\n')}

<section class="how" id="how" data-sky=""><h2 class="stop" tabindex="-1">What you do until dawn</h2>
  <div class="steps"><div class="stage" aria-hidden="true">${PLAY.map((_, i) => play(i, i ? '' : 'class="on"')).join('')}</div>
    <div>${PLAY.map(([h, t], i) => `<article class="stop" tabindex="-1" data-sky="" data-pic="${i}">${play(i)}<h3>${h}</h3><p>${t}</p></article>`).join('')}</div></div>
  <p class="aside stop" tabindex="-1">The night doesn’t wait for you. Phones ring and lights go out while you’re still arguing. And when you know who did it, there’s one more thing to decide.</p>
</section>

<section class="try stop" tabindex="-1" data-sky="">${who('bhola')}<div><h2>“Somebody has drunk my tea.”</h2><p>Bhola is a night porter with a very small crime. Solve it in a few minutes, and you’ll know how everything works.</p>${go(tea, saves.tea?.solved ? 'Play the practice call again' : 'Take the practice call')}</div></section>

<section class="ready" data-sky=""><h2 class="stop" tabindex="-1">Before you play</h2><div>${[
    ['What do we need?', 'Two to eight people, a TV or laptop that everyone can see, and a pen and paper. A laptop plugged into the TV works best. There’s nothing to install and nobody needs a phone or an account.'],
    ['How long does a case take?', 'Set aside an hour or more. It saves as you go in this browser, so you can stop and finish another night.'],
    ['Does one of us have to run it?', 'No. Nobody at your end knows the answer, and you’re all on the same side. One person looks after the remote or the mouse, and everybody else tells them what to do.'],
    ['Do we have to act?', 'No. In the first two cases you’re the detectives. In Six Berths you’re the suspects, but nobody remembers what happened, so nobody has to pretend.'],
    ['What if we get stuck?', 'Choose “We’re stuck” for a hint. A wrong answer only costs you a short wait, and you can’t lose.'],
    ['Is it frightening?', 'All three cases are about murder, and parts of them are sad. There’s no gore. The thunder and the phone will make somebody spill a drink.'],
  ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</section>

<section class="last stop" tabindex="-1" data-sky=""><p>${open.length ? 'It’s getting late, and they’re still on the line.' : 'That was the last of them. Go home, all of you. If the phone rings again tonight, it isn’t me.'}</p><div class="foot"><button class="btn go" data-do="jump" data-v="kinds">${open.length ? 'Choose a game' : 'See the games again'}</button></div><div class="crowd" aria-hidden="true">${open.map(folk).join('')}</div></section>
</div>`; };
