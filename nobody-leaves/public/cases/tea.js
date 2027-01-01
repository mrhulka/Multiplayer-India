// The practice call. TRUTH: Zoya came in from the snow, sat in Bhola's chair and drank his tea.
export default {
  id: 'tea', art: 'nine', title: 'Bhola’s Tea', theme: 'Practice call', amb: 'wind',
  blurb: 'A hotel in the snow, a night porter, and a cup that was full four minutes ago.',
  people: {
    bhola: { n: 'Bhola', r: 'Night porter. The victim', shrug: 'I only know that it was full, sahib.' },
    leela: { n: 'Leela Negi', r: 'Housekeeper', shrug: 'Why are you showing me this? I have beds to make.' },
    sonam: { n: 'Sonam Negi', r: 'Stove man', shrug: 'Don’t hand it to me, I’ll only get soot on it.' },
    zoya: { n: 'Zoya Khan', r: 'Films ghosts for a living', shrug: 'Ooh. Is that evidence? Can I film it?' },
  },
  places: { lobby: { n: 'Reception', spots: { cup: 1, chair: 1, book: 1 } } },
  ev: {
    cup: { n: 'Bhola’s cup', k: 'photo', b: '<h3>Empty, and still warm</h3><p>There’s a bit of ginger at the bottom.</p><p>Bhola polishes this cup every evening. It’s <b>spotless</b>, handle and all. Not a mark on it.</p>' },
    chair: { n: 'Bhola’s chair', k: 'photo', b: '<h3>Soaking wet</h3><p>There’s a puddle on the seat, with a small lump of <b>snow</b> still melting in the middle of it.</p><p>Somebody came in from outside and sat down.</p>' },
    book: { n: 'The night book', k: 'log', b: '<h3>Reception, 9 January 2019</h3><table><tr><th>Time</th><th>What happened</th></tr><tr><td>9:00</td><td>Made tea.</td></tr><tr><td>9:01</td><td>Went for the milk.</td></tr><tr><td>9:05</td><td><b>No tea.</b></td></tr></table><p>The last two words have been underlined three times.</p>' },
  },
  talk: {
    bhola: [
      [1, 'What happened?', 'I made it at nine. Ginger, two sugars. I put it by my chair and went for the milk. Four minutes, sahib. I came back to an empty cup.'],
      [1, 'Who was about?', 'Leela was upstairs. Sonam was doing the stoves. And the film madam was outside, talking to her telephone.'],
    ],
    leela: [[1, 'Where were you at nine?', 'Upstairs, with eleven beds. And I take salt in my tea, like a sensible person. Two sugars! I’d have spat it out.']],
    sonam: [[1, 'Did you drink it?', 'With these hands? I’ve been inside chimneys since six o’clock. Everything I touch goes black. Look at that door.']],
    zoya: [
      [1, 'Where were you at nine?', 'Outside! I’ve been filming icicles for an hour. I only came in this minute. I haven’t even sat down.'],
      [1, 'About this chair…', 'Oh no. That’s me, isn’t it? That’s the shape of me. It was minus nine out there and the whole room smelled of ginger. I sat down for one second. Is he very upset?', { needs: ['chair'] }],
    ],
  },
  banks: { who: ['Zoya', 'Sonam', 'Leela', 'Bhola himself'], cup: ['the cup is spotless', 'he was upstairs', 'he hates ginger'], chair: ['the chair is wet', 'the lamp is on', 'the book is open'] },
  acts: [{
    n: 'The empty cup', at: '9:06 pm', img: 'lobby',
    open: [['', 'The Snowline Hotel, 9 January 2019. A quiet night.'], ['', 'Once a winter, Control asks every house on the line to make a practice call, to be sure that somebody picks up.', 'phone'], ['', 'Bhola, the night porter, takes this very seriously. He’s found a crime to report.'], ['bhola', 'You can see me? Good. Somebody has drunk my tea.'], ['', 'Open the glowing rings to see what’s there. Ask people about it, and show them what you’ve found. When you all agree, choose “Say what happened”.']],
    board: { t: '{0} drank the tea. It can’t have been Sonam, because {1}. And we know somebody had just come in from the snow, because {2}.', s: [['who', 'Zoya', 'chair'], ['cup', 'the cup is spotless', 'cup'], ['chair', 'the chair is wet', 'chair']] },
    hints: ['Everything Sonam touches goes black. Have another look at the cup.', 'Somebody says they haven’t sat down all evening. Open the chair, then show it to them.'],
    close: [['zoya', 'It was really good tea, if that helps.'], ['bhola', 'It was my tea.'], ['', 'And that’s all there is to it. Look round, ask, catch them out, agree. The real calls take longer, and nobody can put the kettle on and start again.']],
  }],
  end: { ask: 'Bhola is putting the kettle back on. He looks at the screen, and then at Zoya, who is dripping on his carpet. How many cups should he make?', opts: [
    ['Two', [['', 'He makes two. Hers has no sugar in it. She drinks it all and says thank you.']]],
    ['One', [['', 'He makes one. He drinks it slowly, standing up, looking at her the whole time.']]]] },
};
