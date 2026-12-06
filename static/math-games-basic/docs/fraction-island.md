# 🏝️ Fraction Island

A fraction adventure for kids (about 6 to 9 years old). **Captain Pi**, a talking
parrot, takes your child around an island: they slice pizzas, cut cakes with a magic
machine, race sailboats and brew potions, then beat **Captain Pinch** the pirate crab
and win back the treasure.

One of the games of **Math Adventures** (see the [README](../README.md)): pick Fraction
Island on the app's start page. Its look is the house style of the whole app. The style,
the cast (Captain Pi, and Bear and Bunny as customers at the Pizza Parlor), the sound and
music, the voice, the star counter and the prize box come from the app's shared layer
([`shared.md`](shared.md)). The game's own code is in `games/fraction-island/`. Progress is
saved in the browser (`localStorage`). Turn the sound on: Captain Pi reads everything out
loud, so children who are still learning to read can play on their own.

## Captain Pi's voice

The narration uses your browser's built-in speech (no files, nothing online), so the
voice quality depends on your computer. The game picks a natural-sounding voice when
there is one, and otherwise uses your system's default voice. Grown-ups can choose and
test a voice in ⚙️; the choice is used by all the Math Adventures games.

* **Best free voices:** Microsoft Edge ("… Online (Natural)"), or on a Mac a downloaded
  "Premium" / "Enhanced" voice.
* **Linux:** voices come from speech-dispatcher (the same voice as `spd-say`). Firefox
  works out of the box. **Brave and Chromium need to be started with
  `--enable-speech-dispatcher`**, otherwise they have no voices at all. The game then
  shows a ⚠️ on the 🗣️ button with help.

## The island

| Place | Mini-game | What it teaches |
|---|---|---|
| 🍕 **Pizza Parlor** | Animals order pizzas: *cut* it into the right number of slices, then add toppings. Read pizzas. Spot the fairly cut pizza. | What a fraction means: **equal** parts, bottom number = how many parts, top number = how many we take |
| 🍰 **Cake Factory** | The Magic Cutter 3000 cuts every piece smaller: watch 1/2 become 2/4, then 4/8. Find the cake with the same amount of frosting. | Equivalent fractions |
| ⛵ **Windy Harbor** | Boat races to Treasure Rock: each boat sails its fraction of the way, so the race is a number line. Pick the winner, or the sign: `<`, `>` or `=`. | Comparing fractions; fractions as numbers |
| 🧪 **Potion Tower** | Scoop exactly 5/8 of a bottle of Dragon Tears. Pour cups together and say how full the bottle is. | Adding fractions with the same bottom number |
| 🦀 **Pirate Cove** | Boss battle: every right answer fires a cream pie at Captain Pinch. His health bar is a fraction too. | Everything together |

Each visit has 6 puzzles that get harder. Only answers that are right on the **first
try** count: 3 right = ★, 4 = ★★, all 6 = ★★★. One star opens the next place.

Every solved puzzle also earns stars for the ⭐ counter at the top, as in all the Math
Adventures games: ⭐⭐ right first time, ⭐ after a mistake, none when Captain Pi showed the
answer. They win **things for Captain Pi to wear** (🎁): a flower necklace at 5 stars, then
sunglasses, a telescope, a sun hat, a scarf, a treasure map, glasses, a top hat, a medal
and a crown at 300 stars. The first thing won for each part of Pi goes on by itself. In the
prize box the child puts things on and takes them off, and Pi wears them everywhere.

## How it teaches

* **Pictures and actions first, numbers second.** Kids cut, pour and race before
  they compute. The pictures never lie: bottles have straight sides and sails are
  rectangles, so equal fractions always *look* equal.
* **Feedback that targets the actual mistake.** Every wrong option stands for a
  real misconception, with its own explanation. For example:
  * counting the slices *without* the topping;
  * "1/8 is bigger than 1/4 because 8 > 4";
  * adding the bottom numbers (2/8 + 3/8 = 5/16).
* **No guessing your way through.** After two mistakes Captain Pi offers to *show*
  the answer and demonstrates it. The round then counts as practice, not as a star.
* **Read aloud.** All instructions are spoken with natural fraction words
  ("three quarters"), and 🔊 repeats them.

Grown-ups: the ⚙️ button (top right) has sound settings (shared by all the games), the
voice, what each place teaches, "open every place", and "reset progress" (Fraction Island's
stars and prizes only).

The music is the soft island tune every Math Adventures game plays, quieter than before and
quieter still while Captain Pi talks. Pirate Cove used to have a pirate jig of its own; it
now plays the same tune, so the music is the same everywhere.

## Project structure

In `games/fraction-island/`:

```
index.html                 loads the shared CSS and scripts (../../shared), then its own, in order
css/                       (the house style itself is ../../shared/house.css)
  base.css                 page layout, fractions, the results overlay
  mascot.css               Captain Pi's sizes, the bubble text, Captain Pinch
  screens.css              title, island map, results, grown-ups panel
  games.css                the mini-games and their themes
src/
  core/                    no DOM: unit-tested in Node
    config.js                URL options (?seed, ?fast, ?debug)
    rng.js                   seedable random numbers
    fractions.js             Fraction math
    words.js                 messages + speech text ("3/4" -> "three quarters")
    progress.js              stars, unlocking, saving (never crashes on bad data)
    prizes.js                Captain Pi's prizes (the shared milestones and wardrobe rules)
    audio.js                 sounds + music: the shared engine (../../shared/audio.js)
    speech.js                Captain Pi's voice: Fraction Island's words ("three quarters")
                             read by the shared engine (../../shared/speech.js), which picks
                             the voice and detects browsers without voices
  games/
    generators.js            the puzzles: pure functions, with the misconception
                             and explanation behind every wrong option
    places.js                the 5 places: names, intros, praise
    pizza.js cake.js harbor.js potion.js pirate.js   the mini-games
    common.js                shared pieces (answer cards, customers...)
  ui/                      DOM helpers, SVG art, Captain Pi (from the shared cast) and
                           Captain Pinch, effects (the shared ones, with 🍕 confetti)
  screens/                 title, map, game engine (rounds, scoring), grown-ups
  app.js                   top bar, navigation, settings
```

The scripts are plain `<script>` files rather than ES modules. Browsers block modules
on `file://` pages, so this is what keeps "double-click to play" working. Every file
adds itself to one global namespace, `FI`. The shared scripts use `MA`.

## Tests

Fraction Island's tests are part of the app's tests (see the [README](../README.md#tests))
and run from the app's folder.

* **Unit tests** (`tests/unit/fraction-island/`, Jest, part of `npm test`): math, words,
  progress, stars and prizes, the voice choice (tested against real-world voice lists), and
  property tests that check 90,000 generated puzzles. `load.js` loads the game's own scripts
  into a sandbox, so the tests run exactly the code the browser runs.
* **Browser tests** (`tests/e2e/fraction-island/`, Playwright; `npm run test:e2e`, or just
  this game with `npx playwright test --project=fraction-island`). They play every place
  through the real UI: perfect runs, mistakes, and "Show me". They also check:

  * unlocking, saving and settings;
  * stars round by round, and Captain Pi's prizes;
  * narration;
  * that nothing on screen is cut off at 1280×800, 1366×768 and 1024×700;
  * that the game makes no network requests and logs no errors.

Handy URL options: `index.html?seed=42` replays the same puzzles, `?fast` speeds up
animations, and `?debug` exposes the current puzzle as `FI.debug`.
