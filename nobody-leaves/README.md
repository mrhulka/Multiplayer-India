# Nobody Leaves

Co-operative murder mysteries for one screen and a room full of friends. Live at https://nobodyleaves.inmyopinion.in

- Play it here: `python3 -m http.server 3990 -d public`, then open http://localhost:3990
- Publish it: `npx wrangler deploy` from this folder (`build.js` packs `public/` into the Worker)
- Cases live in `public/cases/*.js` (clues, people, questions, the fill-in-the-gaps claim for each part). `public/art/spots.json` records where each clue sits in its room picture

Answers are in the page's own code, so a determined cheat can read them. They'd only be cheating their friends.
