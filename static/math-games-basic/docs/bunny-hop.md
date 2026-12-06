# 🥕 Bunny Hop (Addition Game — Number Line)

Small browser teaching game for young kids: Bunny solves additions and
subtractions by hopping along a number line (start at `a`, take `b` hops
right for `+`, left for `-`).

One of the games of **Math Adventures** (see the [README](../README.md)): pick Bunny Hop
on the app's start page. Bunny, Bear, the house style, the sounds and music, read-aloud,
the star counter and the prize box come from the app's shared layer
([`shared.md`](shared.md)), the same in every game. The game's own code is in
`games/bunny-hop/`.

### Where to start, and how the difficulty adapts

On the first visit the child picks where to start:

| Start | Puzzles like |
|---|---|
| 🥕 Basic | 4 + 3 (numbers up to 10) |
| 🐸 Intermediate | 30 + 40 (numbers up to 100) |
| 🦘 Advanced | 300 + 400 (hundreds) |

From then on the game chooses every puzzle for the child:

- **Every puzzle has a difficulty score** from 0 to 100: its kind of puzzle
  (number sizes and hop sizes) sets a base, and taking away, more hops,
  mixing hop sizes, and crossing a ten or a hundred (carrying/borrowing) add
  to it (`DIFFICULTY` in `src/puzzles.js`).
- **The child has two skills** on the same scale: adding and taking away.
  Each puzzle practises one of them (the weaker one about two times in three
  once they're apart) and is picked close to that skill, a little easier or
  harder for variety. About one puzzle in four (once past the very
  beginning) is a missing-number puzzle, which scores 8 points harder.
- **Help follows the gap.** A puzzle above the child's skill comes with more
  help, one below it with less, and the bar rises with the skill — so new
  kinds of puzzle arrive with help, lose it as the child gets better, and
  near the top it's mostly "on my own".
- **After each puzzle the skill it practised moves**, chess-rating style: up
  after a clean solve, down after a slip, a hint, or several wrong tries —
  more when the result was a surprise. The first 5 puzzles after choosing a
  start move it twice as fast, to find the right level quickly. A child who
  never slips fills the meter from Basic in about 100 puzzles; simulated
  children settle near what they can really do, separately for adding and
  taking away.

The ten kinds of puzzle (bigger numbers bring bigger jumps):

| Kind | Puzzles like | Number line | Hops |
|---|---|---|---|
| 🥕 Little hops | 4 + 3, 9 − 5 | 0–10 | 1 |
| 🐰 Up to 20 | 8 + 5, 13 − 6 (mostly over 10) | 0–20 | 1 |
| 🐿️ Jumps of 5 | 23 + 14, 39 − 12 (up to 50) | zoomed in | 5 and 1 |
| 🐸 Jumps of 10 | 30 + 40, 90 − 60 | 0–100 | 10 |
| 🦊 Tens and ones | 34 + 25, 68 − 23 | zoomed in, e.g. 30–65 | 10 and 1 |
| 🦘 Jumps of 100 | 300 + 400, 800 − 500 | 0–1000 | 100 |
| 🐆 Tens, fives and ones | 37 + 48, 91 − 32 | zoomed in | 10, 5 and 1 |
| 🦉 Hundreds and tens | 240 + 130, 670 − 230 | zoomed in, e.g. 400–700 | 100 and 10 |
| 🦅 Big jumps | 240 + 370, 530 − 490 | zoomed in | 100, 50 and 10 |
| 🏆 Big challenge | 386 + 47, 603 − 29 (often over a hundred) | zoomed in | 10, 5 and 1 |

The three stages of help:

| | 🤝 Guided | 👋 Less help | 💪 On my own |
|---|---|---|---|
| Bubble at the start | "Start on 34 🚩. Hop 2 tens and 5 ones to the right →" | "Start on 34 🚩 and hop 25 to the right →" | "Your turn! Hop to the answer 💪" |
| After each hop | "I hopped +20 so far · I'm on 54" | "I'm on 54" | — |
| Wrong answer | "I hopped 20 so far, we need 25. Keep going!" | "Not quite: not far enough, keep going!" | "Not quite. Try again!" |
| 💡 Help me (dotted hops, costs a star) | ✓ | ✓ | — |
| Numbers on the hop arcs | ✓ | ✓ | — |
| The bunny's number under the line | ✓ | ✓ | "?" — after landing, pick the number from 3 |

**The growing meter** at the top of the game shows how far the child has
come: it fills up to the best the two skills together have been so far and lights up the icon of each
kind of puzzle reached (🥕 → … → 🏆, then 👑 when it's full). It never
shrinks — when the child struggles, the puzzles get easier quietly. It waits
for the first 5 puzzles after choosing a start, so a start that was too hard
doesn't leave it stuck. The first puzzle of a new kind says "New!" and
introduces its hop buttons.

**Parents:** open `index.html?debug` to see both skills, the meter, each
puzzle's difficulty (part by part), the help chosen and why, and how the last
puzzle moved the skill. All the knobs are in `TUNING` in `src/adaptive.js`
(how often a puzzle at the child's level should go cleanly — 80% —, how fast
the skill moves, how much variety, how often missing-number puzzles come up,
how much more the weaker skill is practised) and `DIFFICULTY` in
`src/puzzles.js`.

Every puzzle is new (none of the last 8 repeats), about half additions and
half subtractions. The puzzle on screen is saved, so a reload shows the same
one. 🏁 (top right) goes back to "Where shall we start?" — to keep playing,
or to pick a different start; stars and the meter are always kept.

### How it plays

- A real number line. The bunny stands on the first number of the puzzle,
  next to a 🚩. For big numbers the line zooms in on the part that matters.
- Hop with the big ◀ ▶ buttons (one pair per hop size, e.g. ◀10 ◀5 ◀1
  1▶ 5▶ 10▶), the ← → keys (Shift + ← → for the biggest hop, Alt + ← → for
  the middle one), or by tapping a number on the line (she hops there,
  biggest hops first). Each hop leaves an arc, just
  like number-line jumps at school: numbered 1, 2, 3… for single steps,
  labelled +10, −1… for bigger ones. Hopping straight back rubs the last arc
  out. Hops to the right are orange, to the left purple.
- "✔ I'm there!" (or Enter) checks the answer. The bunny's speech bubble
  guides the child: wrong direction, not enough hops, too far…
- **Missing-number puzzles** ("23 + ? = 37"): a 🥕 marks 37 on the line; the
  child hops from 23 to the carrot, then says how far it was by picking one
  of three big answer buttons (or the keys 1, 2, 3).
- **On my own**, the bunny's number under the line shows "?": after landing,
  the child picks which number it is, reading it off the line.
- Correct: the answer fills in, Bunny cheers, sparkles and a little tune, the
  stars fly up to the ⭐ counter, and Bear pops up in the sky to cheer too (on
  the side the hops are not using). "Next ▶" (or Enter) deals the next puzzle.
- "💡 Help me" draws dotted arcs showing the way (e.g. 2 tens and 5 ones),
  but costs a star. It's not there when the child plays "on my own".
- Stars, as in every Math Adventures game: ⭐⭐ for a puzzle right first time
  with no help, ⭐ after a wrong try or with 💡 help. They are saved in the
  browser together with the current difficulty. Saves from earlier versions of
  the game keep their stars (the child just picks a start again).
- Sounds are synthesized in the browser (no audio files); the pitch follows
  Bunny along the line, so hopping right climbs a scale. A soft tune plays in
  the background (the same in every game). 🔔 turns the sounds off and 🎵 the
  music, in every game at once.
- **Read-aloud** 🗣️: Bunny says the sum and everything in her bubble out
  loud with the browser's built-in voice (for children who can't read yet), and
  her mouth moves while she talks. Tap the bubble or Bunny to hear it again; 🗣️
  turns it off. Browsers only allow speech after the first tap, so the very
  first greeting after opening the page is shown but not spoken.
- **Bunny's prizes** 🎁: stars win things for Bunny to wear: a carrot,
  bow, glasses, cap, scarf, sunglasses, balloon, top hat, medal and crown
  (5 to 300 stars, the milestones every game's prizes use). A new prize is
  announced at the top of the screen and the 🎁 button gets a red dot. The
  first thing for each part of her (head, face, neck, hand) goes on straight
  away; in the prize box the child puts things on and takes them off. Bunny
  wears them everywhere, on the number line too.
- Respects the system "reduce motion" setting (no jump animations or
  confetti).

Works on computers and tablets; on a phone it's best held sideways.

## Layout

In `games/bunny-hop/`:

- `index.html` — the page; loads the shared stylesheets and scripts
  (`../../shared/`), then the ones below, in order
- `css/bunny-hop.css` — Bunny Hop's own look on top of the house style: the
  number line, hop buttons, meter and start cards
- `src/numberLine.js` — the math: `NumberLine` class plus `solve`,
  `generateProblem`, `checkAnswer`, `describeSteps`
- `src/puzzles.js` — the ten kinds of puzzle (rules, hop sizes, which
  stretch of number line to draw), the difficulty score, and the three help
  stages
- `src/adaptive.js` — the child's skill: starting points, choosing each
  puzzle and its help, learning from each result, the growing meter
- `src/progress.js` — stars and saved progress (and upgrading saves from
  older versions of the game)
- `src/rewards.js` — Bunny's prizes: what can be won, with how many stars
  (the rules are the shared ones, `shared/rewards.js`)
- `src/lineView.js` — draws the number line and animates Bunny on it (SVG,
  Bunny from `shared/cast.js`); never decides whether an answer is right
- `src/app.js` — the game flow: wires everything above to the page
- `src/game.js` — tiny console demo (Node.js only; not used by the page)

Sound (`MA.audio`), read-aloud (`MA.speech`, which also turns "3 + ? = 7 🥕" into
"3 plus what equals 7"), the settings, Bunny and Bear, the effects, the star counter and the
prize box are the shared ones; see [`shared.md`](shared.md).

The scripts are plain `<script src>` files rather than ES modules, because
browsers refuse to load `type="module"` scripts from pages opened as local
files. Each file puts its functions on a global (`NumberLineMath`,
`NumberLinePuzzles`, `NumberLineAdaptive`, `NumberLineProgress`,
`NumberLineRewards`, `NumberLineView`); the logic files also export them with `module.exports`,
so the tests use the exact same files as the game.

## Tests

Bunny Hop's tests are part of the app's tests (see the [README](../README.md#tests)) and
run from the app's folder.

**Unit tests** (`tests/unit/bunny-hop/`, Jest, part of `npm test`):

- `numberLine.test.js` — moving and clamping on the line, solving hop by
  hop, an exhaustive check of all 462 sums and differences on 0–20 against
  plain arithmetic, splitting distances into hops of 100, 10, 5 and 1.
- `puzzles.test.js` — 2000 puzzles of every kind: correct, never-negative
  answers on a readable line, hops that add up, each kind's style; the
  difficulty score; missing-number puzzles and answer choices; help stages.
- `adaptive.test.js` — puzzles chosen near the skill, help that follows the
  gap and fades as the child grows, separate adding / taking-away skills,
  the meter, and simulated children (their skills settle near what they can
  really do; the weaker skill gets more practice; a too-hard start is
  corrected within a few puzzles).
- `progress.test.js` — stars and saving, upgrading saves from every older
  version of the game.
- `rewards.test.js`, `speech.test.js` — Bunny's prizes; the words read aloud.
- `robustness.test.js` — 3 × 3000 puzzles of random play (saved and reloaded
  along the way) and 500 randomly damaged saves: the game always stays in a
  sound state and can always carry on.
- `page.test.js` — the page: every file it loads exists (its own and the
  shared ones), scripts in the right order, no duplicate ids, nothing loaded
  from the internet, no audio or video files.

**Browser tests** (`tests/e2e/bunny-hop/`, Playwright; `npm run test:e2e`, or just this
game with `npx playwright test --project=bunny-hop`). They open the real page as a local
file in a headless browser and play it like a child would: starting, the meter, the help
shown at each stage, hopping (buttons, keys, tapping the line, the end of the line), wrong
answers, 💡 Help, missing-number puzzles, reading the number, the two skills, the stars and
prizes, read-aloud, reload, older and damaged saves, a child who never slips playing all
the way to a full meter, regression tests for every bug fixed so far (`game.spec.js`), and
a *monkey test* (`monkey.spec.js`): hundreds of random taps, clicks and keys, checking after
each one that nothing broke. `MONKEY_ACTIONS=1000` makes it longer (default 150 random
actions per run). `helpers.js` opens the game and plays it.

## Console demo

```bash
npm run demo:bunny-hop   # from the app's folder (node games/bunny-hop/src/game.js)
```

```
Solve: 4 + 3 = ?
Start at 4 on the number line.
  Hop 1: move one step right -> 5
  Hop 2: move one step right -> 6
  Hop 3: move one step right -> 7
You land on 7. Answer: 7
```
