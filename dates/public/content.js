// Everything the third wheel says. {a} is the person the card is about, {b} is the other one.
// Tone: cheeky, short, never explicit. Long lines don't fit a phone, and test.js checks the lengths.

export const GAMES = [
  { id: 'brain', name: 'Same Brain', kind: 'Warm-up', mins: 3, pitch: 'Two choices, eight seconds, no talking. How often do you think the same thing?' },
  { id: 'read', name: 'Read Me', kind: 'Know each other', mins: 5, pitch: 'One of you hides an answer. The other has to find it.' },
  { id: 'liar', name: 'Liar, Liar', kind: 'Know each other', mins: 6, pitch: 'Two truths and one lie. I pick the topics and I decide which one you make up.' },
  { id: 'draw', name: 'Don’t Look Down', kind: 'Silly', mins: 4, pitch: 'Draw each other without looking at the phone. Nobody comes out of this well.' },
  { id: 'hold', name: 'Hold On', kind: 'Nerve', mins: 4, pitch: 'Thumbs down, eyes locked. Laugh and you have to let go.' },
  { id: 'burn', name: 'Slow Burn', kind: 'Spicy', mins: 7, pitch: 'Say it, do it or duck it. Can you guess what they’ll choose?' },
];

export const BRAIN = [
  ['Reply in ten seconds', 'Make them wait'], ['Share a dessert', 'Get your own'], ['At the airport by dawn', 'Final call for passenger me'], ['Meet the parents', 'Meet the ex'],
  ['Dance badly', 'Sing badly'], ['Mountains, no signal', 'Beach, too many people'], ['Sort the fight out now', 'Sleep on it'], ['Wedding for six hundred', 'Sign a paper, get lunch'],
  ['Dog on the bed', 'Dog has its own bed'], ['Offer the last bite', 'Eat the last bite'], ['Phone call', 'Eleven voice notes'], ['Shower at night', 'Shower in the morning'],
  ['Talk through the film', 'Total silence'], ['Too hot', 'Too cold'], ['Cook together', 'Order in and lie about it'], ['Surprise party', 'No party, ever'],
  ['Love letter', 'The perfect meme'], ['Say sorry first', 'Make a joke first'], ['Stay till the lights come on', 'Leave without saying bye'], ['Plan it in a spreadsheet', 'Buy a ticket and see'],
  ['Kiss in the rain', 'Kiss in the kitchen'], ['Rich and unknown', 'Famous and broke'], ['Tell me about your exes', 'Tell me nothing'], ['Pani puri', 'Momos'],
  ['Window seat', 'Aisle seat'], ['Early night', 'One more place'], ['Pay the whole bill', 'Split it to the rupee'], ['Nicknames by week one', 'Use my actual name'],
  ['Read their diary', 'Let them read yours'], ['Live by the sea', 'Live above a bakery'], ['Always overdressed', 'Always underdressed'], ['Hold hands in public', 'Knees under the table'],
  ['Get caught in a lie', 'Catch them in one'], ['Ask for directions', 'Walk forty minutes wrong'], ['Know when you’ll die', 'Know how'], ['Breakfast for dinner', 'Dinner for breakfast'],
  ['Matching tattoos', 'Matching pyjamas'], ['Go back to seventeen', 'Skip ahead to seventy'], ['Tell them it’s in their teeth', 'Let the night go on'], ['Make the first move', 'Drop hints for a year'],
];
export const EXPLAIN = ['You have ten seconds each. Win the other one over.', 'Somebody is wrong. Work out who.', 'Swap sides. Argue for the other one’s answer.', 'One question each about that. Go.', 'Is this a dealbreaker? Discuss.', 'Tell the story behind your answer.'];

// what happens, what the left end means, what the right end means
export const READ = [
  ['It’s a stranger’s wedding and the dance floor is empty.', 'Hiding by the buffet', 'Already on it'], ['An ex texts “hey” at midnight.', 'Blocked', '“hey you”'], ['There’s one slice left.', '“Please, you have it”', 'It’s gone'],
  ['Lost in a new city, and the phone’s dead.', 'Crying in a doorway', 'Best day of the trip'], ['A horror film with the lights off.', 'Under the blanket', 'Laughing at it'], ['Someone lovely takes six hours to reply.', 'Didn’t notice', 'Planned the break-up speech'],
  ['A road trip, leaving in an hour.', 'Needs three weeks’ notice', 'Already in the car'], ['Karaoke, and the host calls their name.', 'Leaves the building', 'Has a signature song'], ['There’s a spider in the bathroom.', 'Moves house', 'Gives it a name'],
  ['Meeting your mother.', 'Sweating', 'Has her number by dessert'], ['Losing an argument, and knowing it.', 'Says so', 'Will die on this hill'], ['Kissing in public.', 'A firm handshake', 'Get a room'],
  ['The food comes out wrong.', 'Would eat the plate', '“Can I see the manager?”'], ['Crying at films.', 'Made of stone', 'Cried at an advert'], ['Really spicy food.', 'Curd, please', '“Is that all?”'],
  ['Getting jealous.', 'Of whom?', 'Already found their profile'], ['Reading the menu before the date.', 'Never', 'Chose the dish on Tuesday'], ['A Sunday with no plans.', 'Up and out by eight', 'Still in bed at four'],
  ['Being given a compliment.', 'Changes the subject', '“Go on…”'], ['Haggling at a market.', 'Pays double', 'They end up owing change'], ['Horoscopes.', 'Total nonsense', '“What time were you born?”'], ['Being told to calm down.', 'Calms down', 'Absolutely does not'],
  ['Sharing a phone password.', 'Never', 'It’s 1234, go ahead'], ['Texting first after tonight.', 'You’ll have to do it', 'Typing in the cab home'], ['Board games.', 'It’s only a game', 'Has ended friendships'], ['Sleeping in the middle of the bed.', 'Clings to the edge', 'Starfish'],
  ['A cold swimming pool.', 'One toe, an hour', 'Runs and jumps'], ['Keeping a secret.', 'It’s in the group chat', 'Takes it to the grave'], ['Flirting to get out of a fine.', 'Pays it twice', 'Leaves with a phone number'], ['Admitting they Googled you.', 'Would deny it in court', 'Has questions about 2016'],
];
export const READ_LINES = ['Are you two strangers?', 'Not even close. Ask about it.', 'Warm. Ask why.', 'Close. Suspiciously close.', 'You’ve been paying attention.', 'Get out of their head.'];

// topic, and a lie to borrow if your mind goes blank
export const LIAR = [
  ['a wedding you went to', 'I once caught the garland and the groom’s uncle asked for it back.'], ['something strange you’ve eaten', 'I ate a candle at a party because I thought it was dessert.'], ['getting into trouble at school', 'I was suspended for selling test answers. They were wrong ones.'],
  ['someone famous', 'I shared a lift with a film star and told them they looked tired.'], ['an injury', 'I broke a finger waving at somebody.'], ['a job you did for money', 'I was the person inside the mascot costume for a whole summer.'], ['something you stole', 'I still have a hotel’s entire dressing gown.'],
  ['a message sent to the wrong person', 'I sent “miss your face” to my landlord. He replied.'], ['a date that went badly', 'My date brought a friend, and I left with the friend’s number.'], ['an animal', 'A monkey once stole my glasses and I had to trade a mango for them.'], ['something you’re oddly good at', 'I can guess anybody’s shoe size.'],
  ['a night you barely remember', 'I woke up with somebody else’s library card. I’ve used it.'], ['a lie you told your parents', 'They thought I was in a chess club for two years.'], ['a crush', 'I learned the guitar for someone who hated music.'], ['getting lost', 'I got on the wrong train and stayed on, because I liked the snacks.'],
  ['a haircut', 'I once cut my own fringe before a passport photo. I travelled like that for ten years.'], ['a phobia', 'I can’t be in a room with a peeled banana.'], ['being caught', 'I was caught singing to a plant at work, by my boss, on a call.'], ['a gift you got', 'Somebody gave me a goat. I had it for a day.'],
  ['a talent show', 'I won a dance contest by falling over at the right moment.'], ['a neighbour', 'My neighbour and I communicated only by notes for a year. We’ve still never met.'], ['a holiday', 'I went on a honeymoon with my cousin because the bride cancelled.'], ['something you believed for too long', 'I thought “paneer” was an animal until I was nineteen.'], ['crying in public', 'I cried at a stranger’s airport reunion and they hugged me too.'],
];

export const DRAW = ['Five minutes after waking up', 'As a superhero', 'At seventy, still trouble', 'On a wanted poster', 'Waiting for food to arrive', 'As the bride’s least favourite aunt', 'Mid-sneeze', 'On the cover of their own album'];

export const HOLD = [
  ['Look at each other. No smiling.', 'Eyes only. Try to look mysterious.', 'Lock eyes. Think of something sad.'],
  ['Blink once, slowly, like a cat.', 'Do your best “I’m fine” face.', 'Raise one eyebrow. If you can’t, look like you’re trying.', 'Smoulder.'],
  ['Whisper what you had for lunch as if it’s a secret.', 'Say each other’s names in slow motion.', 'Both say your worst chat-up line. At the same time.', 'Hum the last song you had in your head.', 'Compliment their left ear.'],
  ['Lean in until one of you feels silly.', 'Make the noise your phone makes when it’s about to die.', 'Say “we need to talk” in a very small voice.', 'Look only at their nose. Say nothing.', 'Breathe in together. Hold it.'],
  ['Say something true.', 'Get as close as you can without touching.', 'Tell them they’re trouble.', 'Both of you, count down from five. Then keep looking.'],
];
export const FORFEIT = ['Tell {b} the first thing you noticed about them.', 'What did you nearly wear tonight, and why didn’t you?', 'What did you tell your friends about {b}?', 'Which of your habits should {b} know about now?', 'What’s a question you’ve been avoiding all evening?', 'When did you last feel this nervous?', 'What do people always get wrong about you?', 'What’s the kindest thing anybody’s done for you?', 'Show {b} the ninth photo on your phone.', 'What were you like at fifteen? Be honest.', 'What would your last text to {b} have said if you’d been brave?', 'What’s a small thing that makes your whole day?'];

// [say it, do it]. Level 0 is fine in a café, 1 wants a quiet corner, 2 wants a closed door. Suggestive, never explicit.
export const HEAT = [['Warm', 'Fine in a café'], ['Hot', 'A quiet corner'], ['Very hot', 'Behind a closed door']];
export const BURN = [
  [['What did you think in the first ten seconds of seeing {b}?', 'Hold eye contact until one of you smiles.'], ['When tonight did you first feel nervous?', 'Fix one thing about how {b} is sitting. Gently.'], ['What’s something {b} does that they don’t know is attractive?', 'Give {b} a compliment you’ve never given anybody.'], ['What’s the most romantic thing you’d never admit to liking?', 'Take a photo of {b} that you’d actually keep.'],
   ['What would make you say yes to a second round?', 'Order for {b}, or say what you’d order. No asking.'], ['What’s your worst flirting story?', 'Flirt with {b} using only the word “potato”.'], ['Who was your first proper crush, and what did they have?', 'Trace a word on {b}’s palm. They have to guess it.'], ['What do you do when you like somebody and don’t want them to know?', 'Do an impression of {b} arriving tonight.'],
   ['What’s a date you’ve always wanted to go on?', 'Swap one thing you’re wearing for the next three cards.'], ['Which song would you play if you wanted {b} to stay?', 'Play it. Ten seconds. Watch their face.'], ['What’s your idea of a perfect kiss? Set the scene.', 'Hold hands until the end of the next card.'], ['What have you been wanting to ask {b}?', 'Whisper something nice. Nobody else gets to know.']],
  [['Where do you like being kissed? Pointing is allowed.', 'Whisper something you’d only text at one in the morning.'], ['What’s the boldest thing you’ve done to get somebody’s attention?', 'Tuck {b}’s hair back, or pretend to.'], ['What have you noticed about {b} tonight that you haven’t said?', 'Rest your hand somewhere on {b} for the next two cards. Ask first.'], ['What’s guaranteed to make you blush?', 'Try to make {b} blush. You have twenty seconds.'],
   ['Slow and teasing, or straight to the point?', 'Come as close to kissing {b} as you can. Then stop.'], ['What’s the best kiss you’ve ever had? No names.', 'Kiss {b}’s hand as if it’s 1890.'], ['What do you wear when you want to be looked at?', 'Say {b}’s name the way you’d say it in the dark.'], ['What’s a small touch that ruins you?', 'Show {b}, on their wrist.'],
   ['Have you ever dreamt about {b}? What can you tell us?', 'Describe how tonight ends. Leave out the best part.'], ['What’s the most reckless thing you’ve done for a kiss?', 'Swap seats with {b} the slow way.'], ['What would {b} have to say to get you to leave right now?', 'Put on your best “let’s get out of here” face.'], ['Lights on or lights off?', 'Kiss {b} on the cheek. Take your time about it.']],
  [['What’s a turn-on you don’t usually own up to?', 'Kiss {b} anywhere above the shoulders that isn’t the mouth.'], ['What were you thinking about when you should have been listening tonight?', 'Slow dance for thirty seconds. No music.'], ['What’s something you’d like to try, and have never asked for?', 'Take something off. A watch counts. So does a sock.'], ['What do you want {b} to do more of?', 'Give {b} a shoulder rub until the next card.'],
   ['Who’s in charge?', 'Let {b} be in charge for one minute.'], ['What’s the most you’ve ever wanted to skip dinner?', 'Kiss {b} like you’re about to miss a train.'], ['Where’s the riskiest place you’d kiss somebody?', 'Trace a line from {b}’s ear to their collarbone. Slowly.'], ['What’s a fantasy you can describe in six words?', 'Whisper the other version. All the words.'],
   ['What do you like to hear?', 'Say it to {b}.'], ['What’s your best move? Explain it like a recipe.', 'Demonstrate step one.'], ['Early night or no sleep?', 'Close your eyes. {b} gets ten seconds.'], ['What happens if I leave the room?', 'Put the phone face down for a whole minute.']],
];

export const HELLO = ['Warm-up first, or straight to trouble?', 'Don’t mind me.', 'I’ll be over here, between you.', 'Is this going well? It looks like it’s going well.', 'Shall I pick one?', 'You two are getting louder.', 'I could leave. I won’t, but I could.'];
