// The home page is one evening: friends round a screen, Control's call, tonight's game, how it plays, then dawn.
// Every game brings its own entry (`front` in its case file) and the shelf sorts them by level, so a new game needs nothing here.
const LEVELS = ['Easy', 'Medium', 'Hard'];
const PLAY = [  // real screens from part one of The Last Toast (art/play-*.webp)
  ['Search the rooms', 'Every glowing ring is something you can pick up and read. More rooms open as the night goes on.'],
  ['Question everyone', 'Some of them are frightened, some are proud, and somebody is lying to you.'],
  ['Catch them out', 'Put two clues side by side and see what doesn’t fit. Show a clue to the right person and their story changes.'],
  ['Agree on what happened', 'Every case has five parts. To get to the next one, your whole room has to fill in the gaps, and be right.'],
];
const play = (i, cls = 'loading="lazy"') => `<img src="art/play-${i + 1}.webp" alt="" width="1600" height="1000" ${cls}>`;

export const front = ({ CASES, saves, clockLen }) => {
  const games = CASES.filter(c => c.front).sort((a, b) => a.front.level - b.front.level), done = games.every(c => saves[c.id]?.solved), on = games.find(c => saves[c.id]?.act && !saves[c.id].solved), tea = CASES.find(c => c.id === 'tea');
  const go = (c, label) => `<button class="btn go" data-do="case" data-v="${CASES.indexOf(c)}">${label}</button>`, to = (id, label, cls = '') => `<button class="btn ${cls}" data-do="jump" data-v="${id}">${label}</button>`;
  const who = p => `<img src="art/who-${p}.webp" alt="" width="480" height="600">`, folk = c => Object.keys(c.people).slice(0, 6).map(who).join(''), room = c => `<img src="art/${c.art || c.id}-${c.acts[0].img}.webp" alt="" width="1920" height="1080">`;
  const pawns = (...n) => `<div class="pawns">${n.map(i => who('p' + i)).join('')}</div>`;
  return `<div class="home">
<section class="hero">
  <h1>Nobody Leaves</h1>
  <div class="pitch"><p>Get your friends in a room and put a murder on the screen. Nobody leaves until you’ve worked out who did it.</p>
    <div class="foot">${on ? go(on, `Carry on with ${on.title}`) + to('games', 'Choose a game') : to('games', 'Choose a game', 'go') + to('how', 'How it works')}</div></div>
  <div class="den" aria-hidden="true">${pawns(1, 2, 3)}<div class="screen">${games.slice(0, 3).map((c, i) => `<div class="${i ? '' : 'on'}">${room(c)}<div class="crowd">${folk(c)}</div></div>`).join('')}</div>${pawns(4, 5, 6)}</div>
</section>

<section class="control stop" tabindex="-1"><h2>There’s only one rule.</h2>
  <div class="letter"><p>I work the night line. When a place is cut off and somebody inside is dead, the call comes to me.</p><p>I can’t send the police before morning, so I look for a few friends in a room with a screen, and I put the call through. You’ll see them. They’ll see you. Ask them anything.</p><p>The rule is the same at both ends.</p><p><strong>Nobody leaves until you know who did it.</strong></p><p class="sign">Control</p></div>
</section>

<section class="games" id="games">
  <header><h2>Choose tonight’s game</h2><p>The easy ones come first.</p></header>
  <div class="shelf" role="tablist" aria-label="Games, easiest first">${games.map((c, i) => `<button class="tab" role="tab" id="tab-${c.id}" aria-controls="file-${c.id}" aria-selected="${!i}" data-do="choose" data-v="${c.id}" style="--ground: var(--${c.front.ground})"><span class="words"><span class="level"><i class="bars" data-n="${c.front.level}"></i>${LEVELS[c.front.level - 1]}</span><strong>${c.theme}</strong><span>${c.title}</span></span><span class="bust">${who(c.front.lead)}</span></button>`).join('')}<p class="more">More games are on the way.</p></div>
  ${games.map((c, i) => { const s = saves[c.id], m = c.front; return `<article class="file" role="tabpanel" id="file-${c.id}" aria-labelledby="tab-${c.id}" data-amb="${c.amb}" style="--ground: var(--${m.ground})" ${i ? 'hidden' : ''}>
    <div class="about"><h3>${c.title}</h3><p class="lead">${m.pitch}</p><p>${c.blurb}</p><p class="${s?.solved ? 'after' : ''}">${s?.solved && m.after[s.solved.end] || m.note}</p><div class="foot">${go(c, s?.solved ? 'Play it again' : s?.act ? 'Carry on' : 'Play this game')}${s?.solved ? `<span>Solved in ${clockLen(s.solved.t)}</span>` : s?.act ? `<span>Part ${s.act} of ${c.acts.length}</span>` : ''}</div></div>
    <figure><div class="scape">${room(c)}<div class="crowd">${folk(c)}</div></div><figcaption><span>“${m.says[0]}”</span><span>${m.says[1]}</span></figcaption></figure>
  </article>`; }).join('')}
</section>

<section class="how" id="how"><h2 class="stop" tabindex="-1">What you do until dawn</h2>
  <div class="steps"><div class="stage" aria-hidden="true">${PLAY.map((_, i) => play(i, i ? '' : 'class="on"')).join('')}</div>
    <div>${PLAY.map(([h, t], i) => `<article class="stop" tabindex="-1" data-pic="${i}">${play(i)}<h3>${h}</h3><p>${t}</p></article>`).join('')}</div></div>
  <p class="aside stop" tabindex="-1">The night doesn’t wait for you. Phones ring and lights go out while you’re still arguing. And when you know who did it, there’s one more thing to decide.</p>
</section>

<section class="try stop" tabindex="-1">${who('bhola')}<div><h2>“Somebody has drunk my tea.”</h2><p>Bhola is a night porter with a very small crime. Solve it in a few minutes, and you’ll know how everything works.</p>${go(tea, saves.tea?.solved ? 'Play the practice call again' : 'Take the practice call')}</div></section>

<section class="ready"><h2 class="stop" tabindex="-1">Before you start</h2><div>${[
    ['What do we need?', 'Two to eight people, a TV or laptop that everyone can see, and a pen and paper. A laptop plugged into the TV works best. There’s nothing to install and nobody needs a phone or an account.'],
    ['How long does a game take?', 'Set aside an hour or more. It saves as you go in this browser, so you can stop and finish another night.'],
    ['Does one of us have to run it?', 'No. Nobody at your end knows the answer, and you’re all on the same side. One person looks after the remote or the mouse, and everybody else tells them what to do.'],
    ['Do we have to act?', 'No. In most games you’re the detectives. When you’re the suspects, nobody remembers what happened, so nobody has to pretend.'],
    ['What if we get stuck?', 'Choose “We’re stuck” for a hint. A wrong answer only costs you a short wait, and you can’t lose.'],
    ['Is it frightening?', 'Every game is about murder, and parts of them are sad. There’s no gore. The thunder and the phone will make somebody spill a drink.'],
  ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</section>

<section class="last"><h2 class="stop" tabindex="-1">${done ? 'That was the last of them. Go home, all of you.' : 'It’s getting light, and nobody’s left yet.'}</h2>${to('games', done ? 'See the games again' : 'Choose a game', 'go')}<div class="den" aria-hidden="true">${done ? '' : pawns(1, 2, 3, 4, 5, 6)}</div></section>
</div>`; };
