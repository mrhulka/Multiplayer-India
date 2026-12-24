// The front door: the night line's story, how a case works, and the calls that are waiting.
// Control is the voice on the phone in Six Berths. Keep the two in step.
export const HERO = [
  ['farida', 'Oh, thank goodness. Can you see us?'], ['rohan', 'Nobody murdered him! It was the wine, it was off, it was something…'], ['nandini', 'We all drank the wine, Rohan.'],
  ['ponnamma', 'I have rice on the stove and a dead man in my dining room. Ask me something.'], ['thomas', 'Not my department. Ask Nandini madam.'], ['ira', 'He was going to tell me the truth tomorrow morning.'],
];
const CALLS = {
  toast: { from: 'Kodagu, 10:30 pm', cut: 'The third day of rain', you: 'You’re the screen in the corner of the dining room.', after: ['The book came out. Everybody in Kodagu has read it, and nobody will say so.', 'It’s with the court now. The estate is very quiet this year.'] },
  nine: { from: 'Above Narkanda, 9:20 pm', cut: 'The road is gone', you: 'You’re the only one who’ll be watching at midnight.', after: ['The bell hasn’t rung since. Bhola still writes it down every night: nothing.', 'The bell hasn’t rung since. I haven’t asked them about the door.'] },
  berths: { from: 'The night mail, 3:07 am', cut: 'The train can’t stop', you: 'You’re the suspects this time. Type in your own names.', after: ['They kept the tape. They let you keep the note.', 'I still have the log of your call. I haven’t shown it to anyone.'] },
};
const PLAY = [  // real screens from part one of The Last Toast (art/play-*.webp)
  ['Search the rooms', 'Every glowing ring is something you can pick up and read. More rooms open as the night goes on.'],
  ['Question everyone', 'Some of them are frightened, some are proud, and somebody is lying to you.'],
  ['Catch them out', 'Put two clues side by side and see what doesn’t fit. Show a clue to the right person and their story changes.'],
  ['Agree on what happened', 'Every case has five parts. To get to the next one, your whole room has to fill in the gaps, and be right.'],
];
const play = (i, cls = 'loading="lazy"') => `<img src="art/play-${i + 1}.webp" alt="" width="1600" height="1000" ${cls}>`;
const WORDS = ['No calls are', 'One call is', 'Two calls are', 'Three calls are'];

export const front = ({ CASES, saves, clockLen }) => {
  const real = CASES.filter(c => CALLS[c.id]), open = real.filter(c => !saves[c.id]?.solved), on = CASES.findIndex(c => saves[c.id]?.act && !saves[c.id].solved), tea = CASES.findIndex(c => c.id === 'tea');
  const go = (i, label, cls = 'go') => `<button class="btn ${cls}" data-do="case" data-v="${i}">${label}</button>`;
  const who = p => `<img src="art/who-${p}.webp" alt="" width="480" height="600">`, folk = c => Object.keys(c.people).map(who).join('');
  const room = (p, cls = '') => `<img src="art/${p}.webp" alt="" width="1920" height="1080" ${cls}>`;
  return `<div class="home">
<section class="hero" data-sky="">
  <h1>Nobody Leaves</h1>
  <div class="pitch"><p class="lede">There’s a dead man at the dinner table and the bridge is out. The six people in the house have one working screen. You’re&nbsp;on&nbsp;it.</p>
    <p>A murder mystery for two to eight friends in one room, on one TV or laptop.</p>
    <div class="foot">${on >= 0 ? go(on, `Carry on with ${CASES[on].title}`) + '<button class="btn" data-do="jump" data-v="calls">All the cases</button>' : '<button class="btn go" data-do="jump" data-v="calls">Choose a case</button><button class="btn" data-do="jump" data-v="how">How it works</button>'}</div></div>
  <div class="lineup">${HERO.map(([p], i) => `<button data-do="hear" data-v="${i}" aria-label="Listen to ${real[0].people[p].n}">${who(p)}</button>`).join('')}</div>
  <div class="heard"><p class="line"></p><p class="who"></p></div>
</section>

<section class="story"><div class="stage" aria-hidden="true">${room('toast-path', 'class="on"')}${room('nine-porch')}${room('berths-saloon')}</div>
  <div class="beat stop" tabindex="-1" data-sky="rain" data-pic="0"><p>Some nights a bridge washes out.</p></div>
  <div class="beat stop" tabindex="-1" data-sky="wind" data-pic="1"><p>Some nights the road disappears.</p></div>
  <div class="beat stop" tabindex="-1" data-sky="" data-pic="2"><p>Some nights the train can’t stop.</p></div>
</section>

<section class="control stop" tabindex="-1" data-sky=""><h2>And somebody inside is dead.</h2>
  <div class="letter"><p>I work the night line. When a place is cut off and something terrible has happened in it, the call comes to me.</p><p>I can’t send the police. They won’t get through before morning, and by morning everybody has agreed on a story.</p><p>So I look for a room with a few friends in it and a screen they can all see, and I put the call through. You’ll see the house. They’ll see you. Ask them anything.</p><p>There’s one rule, and it’s the same at both ends. <strong>Nobody leaves until you know who did it.</strong></p><p class="sign">Control</p><p>PS. There are three calls waiting. Two are from strangers. I’ve played the third one back four times now, and it came from you.</p></div>
</section>

<section class="how" id="how" data-sky=""><h2 class="stop" tabindex="-1">What you do until dawn</h2>
  <div class="steps"><div class="stage" aria-hidden="true">${PLAY.map((_, i) => play(i, i ? '' : 'class="on"')).join('')}</div>
    <div>${PLAY.map(([h, t], i) => `<article class="stop" tabindex="-1" data-sky="" data-pic="${i}">${play(i)}<h3>${h}</h3><p>${t}</p></article>`).join('')}</div></div>
  <p class="aside stop" tabindex="-1">The night doesn’t wait for you. Phones ring and lights go out while you’re still arguing. And when you know who did it, there’s one more thing to decide.</p>
</section>

<section class="try stop" tabindex="-1" data-sky="">${who('bhola')}<div><h2>“Somebody has drunk my tea.”</h2><p>Bhola is a night porter with a very small crime. Solve it in a few minutes, and you’ll know how everything works.</p>${go(tea, saves.tea?.solved ? 'Play the practice call again' : 'Take the practice call')}</div></section>

<section class="calls" id="calls" data-sky=""><h2 class="stop" tabindex="-1">${WORDS[open.length]} waiting</h2>
  ${real.map(c => { const s = saves[c.id], m = CALLS[c.id], i = CASES.indexOf(c); return `<button class="case" data-do="case" data-v="${i}" data-case="${c.id}">${room(`${c.id}-${c.acts[0].img}`, 'class="room"')}<span class="about"><strong>${c.title}</strong><span class="from">${m.from}. ${m.cut}.</span><span>${c.blurb}</span><span class="you">${m.you}</span>${s?.solved ? `<span class="after">${m.after[s.solved.end] || ''}</span>` : ''}<span class="meta"><span class="btn go">${s?.solved ? 'Play it again' : s?.act ? 'Carry on' : 'Pick up'}</span><span>${s?.solved ? `Solved in ${clockLen(s.solved.t)}` : s?.act ? `Part ${s.act} of ${c.acts.length}` : `${c.theme}${c.theme.endsWith('?') ? '' : '.'} ${c.level}.`}</span></span></span><span class="crowd">${folk(c)}</span></button>`; }).join('')}
</section>

<section class="ready" data-sky=""><h2 class="stop" tabindex="-1">Before you pick up</h2><div>${[
    ['What do we need?', 'Two to eight people, a TV or laptop that everyone can see, and a pen and paper. A laptop plugged into the TV works best. There’s nothing to install and nobody needs a phone or an account.'],
    ['How long does a case take?', 'Set aside an hour or more. It saves as you go in this browser, so you can stop and finish another night.'],
    ['Does one of us have to run it?', 'No. Nobody at your end knows the answer, and you’re all on the same side. One person looks after the remote or the mouse, and everybody else tells them what to do.'],
    ['Do we have to act?', 'No. In the first two cases you’re the detectives. In Six Berths you’re the suspects, but nobody remembers what happened, so nobody has to pretend.'],
    ['What if we get stuck?', 'Choose “We’re stuck” for a hint. A wrong answer only costs you a short wait, and you can’t lose.'],
    ['Is it frightening?', 'All three cases are about murder, and parts of them are sad. There’s no gore. The thunder and the phone will make somebody spill a drink.'],
  ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</section>

<section class="last stop" tabindex="-1" data-sky=""><p>${open.length ? 'It’s getting late, and they’re still on the line.' : 'That was the last of them. Go home, all of you. If the phone rings again tonight, it isn’t me.'}</p><div class="foot"><button class="btn go" data-do="jump" data-v="calls">${open.length ? 'Pick up' : 'See the cases again'}</button></div><div class="crowd" aria-hidden="true">${open.map(folk).join('')}</div></section>
</div>`; };
