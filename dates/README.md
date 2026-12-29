# Third Wheel

Six quick games for two people on a date: https://dates.inmyopinion.in
One phone passed around, or two phones linked with a QR code. No accounts, no sound (you're in a restaurant).

- `public/content.js`: every question and line. Change words here.
- `public/engine.js`: the rules, as one pure function. Both phones replay the same list of moves, so they always agree.
- `public/app.js`: the screens. `public/style.css`: the look.
- `room.js`: links two phones. It only stores the ordered moves, and forgets them 12 hours after the last phone connects.
- `node test.js`: plays every game to the end 500 times. Run it after changing anything.

Try it: `npx --prefix .. wrangler dev` from this folder. Publish: `npx --prefix .. wrangler deploy`.

## Add a game

1. `content.js`: an entry in `GAMES` and its questions.
2. `engine.js`: its rounds, its `setup`, its moves, what `next` does, who holds the phone (`needs`), and its `verdict`.
3. `app.js`: its rules, its stacked title, what the other phone says while waiting, and a screen for each phase (`'game.phase'`).
4. `test.js`: its choices.
5. `style.css`: a `--g-<id>` ground and the lines beside it that name the other games.
6. `public/art/<id>.webp` and `<id>-cut.webp`, both 900 x 1600: a flash-lit still life with one red thing in it, and the same picture with only the object, so the title can sit behind it.
