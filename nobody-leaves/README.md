# Nobody Leaves

Co-operative murder mysteries for one screen and a room full of friends. Live at https://nobodyleaves.inmyopinion.in

- Play it here: `python3 -m http.server 3990 -d public`, then open http://localhost:3990
- Check it: `node test.js` proves every case can be solved
- The home page and its story are in `public/front.js` (styled by `public/front.css`). `public/cases/tea.js` is the short practice case
- Publish it: `npx wrangler deploy` from this folder (`build.js` packs `public/` into the Worker)
- Add a game: write `public/cases/<id>.js` (copy an existing one, including its `front` entry for the home page), add its pictures to `public/art/`, then add the id to the list at the top of `public/game.js` and in `test.js`. The home page sorts it onto the shelf by level by itself
- Cases live in `public/cases/*.js` (clues, people, questions, the fill-in-the-gaps claim for each part). `public/art/spots.json` records where each clue sits in its room picture

Answers are in the page's own code, so a determined cheat can read them. They'd only be cheating their friends.
