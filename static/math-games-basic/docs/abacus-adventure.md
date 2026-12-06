# Abacus Adventure (Addition Game — Abacus)

Small JavaScript teaching game: a child solves additions and subtractions by
sliding beads on a simple school abacus (write `a` on the abacus, then slide
`b` beads on for `+` or off for `-`), while Bear and Bunny hunt for treasure
across Abacus Island.

One of the games of **Math Adventures** (see the [README](../README.md)): pick Abacus
Adventure on the app's start page. Bear and Bunny, the house style, the sounds and music,
read-aloud, the star counter and the prize box come from the app's shared layer
([`shared.md`](shared.md)), the same in every game. The game's own code is in
`games/abacus-adventure/`.

## How to play (made for children of about 6–7)

The screen shows a wooden school abacus. Each wire is one **place**: ones
(red/orange beads marked `1`), tens (blue, `10`) and, for bigger numbers,
hundreds (green, `100`). The abacus always shows one number, the running
total: you set the first number, move the second number's beads, and the
answer appears on the same wires. That is why it needs a wire per place, not
a wire per number. Each wire has 10 beads, 5 dark and 5 light, so they are
easy to count in fives. **Beads pushed to the left are counted**, and the
big badges on the left show how many.

- **Drag** a bead with the mouse or a finger. It pushes the beads in its way,
  just like a real abacus. Let go and it slides to the nearer end.
- **Tap** a bead to send it across, together with the beads in its way.
- **Keyboard:** Tab to a wire, then use ← / ↑ to count one more bead and
  → / ↓ for one less.

**Each problem has two steps.**

1. **Write the first number.** The abacus starts empty and the first number
   in the sum is highlighted ("✏️ First, write 46 on the abacus"). When it is
   on the abacus, press **✔️ I wrote it!** A wrong number gets "Hmm, the
   abacus shows 45", and **↩️ Clear** pushes all the beads back.
2. **Do the sum.** The second number is highlighted and the line under the
   sum says what to do ("Now add 27: slide 2 tens and 7 ones to the left
   ⬅️"). Press **✅ Check** when the abacus shows the answer. **↩️ Start
   again** goes back to the written number.

When the sum is solved, the answer appears in it ("46 + 27 = **73**"). The
small **🔀 Skip this one** link under the buttons gives a different sum.

**The "to go" tray.** While doing the sum, a tray under the abacus shows
what is still to move, with little beads: "Still to add: 2 tens and 7
ones". It counts down as beads are moved, says "✅ All moved! Now press
Check." at zero, and "Oops! 2 ones too many. Put them back." if too many
were moved.

**Help fades as the sums get harder**, so the child learns to read the
abacus on their own:

| Steps | Instruction | Total ("4 tens and 9 ones = 49") | Counts by the wires | "To go" tray |
|---|---|---|---|---|
| 1–3 | which beads to slide | shown | shown | shown |
| 4–7 | just "Now add 27" | hidden | shown | shown |
| 8–10 | just "Now add 27" | hidden | `?` | hidden |

When something is hidden, a **💡 Help me** button shows it all again for
that sum (`helpFor` in `src/levels.js`).

**Where to start.** On the first visit the game asks where to start:
🌱 **Basic** (numbers up to 20), 🌿 **Intermediate** (up to 100) or 🌳
**Advanced** (up to 1000). After that there is nothing to choose: the game
adapts by itself.

**Adaptive difficulty (under the hood).** There are ten difficulty steps.
The child never sees them, but grown-ups can (see below). Basic starts at
step 1, Intermediate at step 3 and Advanced at step 7.

- **3 sums in a row solved right first time** (no wrong "I wrote it!" or
  "Check"): the next sums are one step harder ("🚀 Great streak! The next
  sums are a bit trickier.").
- **One mistake** on a sum: the streak starts again, nothing else changes.
- **2 hard sums in a row** (2+ mistakes, or skipped with 🔀): one step
  easier, quietly.
- The abacus gains its tens wire and its hundreds wire when a step first
  needs them, and never loses a wire again (easier sums work fine on a bigger
  abacus).

The rules live in `adapt` in `src/levels.js`, and the numbers (3 and 2) are
the constants `STREAK_UP` and `TROUBLE_DOWN`.

| Step | Example | What is new |
|---|---|---|
| 1 | 3 + 4 | one wire, up to 10 |
| 2 | 8 + 5, 13 − 5 | the first swap (tens wire appears) |
| 3 | 34 + 5 | two-digit numbers, no swap |
| 4 | 37 + 8, 42 − 7 | two-digit ± one-digit with a swap |
| 5 | 23 + 14 | two-digit ± two-digit, no swap |
| 6 | 46 + 27, 81 − 34 | with a swap |
| 7 | 450 + 30, 800 − 300 | hundreds wire, round numbers |
| 8 | 245 + 38 | three-digit ± two-digit, at most one swap |
| 9 | 358 + 267, 524 − 187 | two swaps in one problem |
| 10 | 300 − 126, 396 + 7 | one swap leads to another (borrowing across a zero) |

Every problem is freshly made, and recent ones are not repeated.

**The adventure.** Bear and Bunny (the honey-yellow bear and the pink bunny of the Math
Adventures cast) found an old map of Abacus Island. Every solved sum takes them further along
a dotted path past ten places, from 🐚 Shell Beach to 💰 Treasure Cave,
whatever the difficulty. So there is always visible progress, even when the
sums get easier again. Every problem is a little story about the place where
they are ("Bunny collected 7 shells. A big wave washed 2 away. How many
shells are left?"), told in a speech bubble by the hero of the story: Bear or
Bunny, whoever the story is about. The celebration tells how it ended ("5 shells are
left!"). Five solved sums (★★★★★) explore a place. That adds its treasure
to the 🎒 bag (a shiny shell, a coconut, a rainbow fish, …). After the
Treasure Cave they find the golden crown 👑, and a new treasure hunt starts.
Each place tints the page in its own colours. When a place is explored, the
celebration shows Bear and Bunny walking on to the next one. The map is
below the sum: the 🗺️ button (or the stop name above the sum) scrolls to
it, and **⬆️ Back to the sum** scrolls back. The map only shows the
journey; it is not a level selector.

Bear and Bunny are drawn by the shared cast (`../../shared/cast.js`): in the story,
on the map beside the place they are at, cheering in the pop-ups, and walking on to the
next place. They look happy, cheer, say "oops" and talk, like the guides of the other
games.

**Read-aloud.** Every sum is read aloud as its story ("Bunny collected 7 shells… 7 minus
2. First, write 7 on the abacus."), and so is every message under the abacus and the
celebration. Tap the story, its hero or 🔊 to hear the sum again; 🗣️ turns reading
off (in every game).

**For grown-ups.** A folded panel at the bottom of the page shows the
starting choice, the current difficulty step and the streaks. It also has a
button to **choose a starting level again**, which resets the difficulty
but keeps the stars and the journey.

**Mini-games.** The 🎲 button opens three short games, a break from the
adventure that practises one idea each:

- 🔍 **What number is this?** The game puts a number on the abacus, with the
  wire counts hidden (beads can't be moved), and the child picks it from 3
  big bubbles. The wrong bubbles are the real mix-ups: 47 vs 74, 305 vs 350,
  ±10, ±1. A wrong pick is explained ("It's 47: 4 tens and 7 ones").
- 🔟 **Make 10** asks "How many more make 10?" The beads still on the right
  are the answer, and the child may slide beads to find out. After the
  answer, the missing beads slide in and, if there is a wire above, the 10
  beads swap into 1 ten. Once there is a tens wire, some questions are
  "make 100" with tens (70 + ? = 100).
- 🧮 **Free play**: all three wires and no sum. It shows the number in
  figures and words ("321 · three hundred and twenty-one") and fun facts
  for special numbers ("3, 2, 1 … blast off! 🚀", 💯, twin digits, numbers
  that read the same both ways).

A round is 5 questions, each right answer gives a star ⭐, and the end of a
round offers **Play again** or **Back to the adventure**. Number sizes follow
the wires already earned. Mini-games never change the difficulty or the
island journey, and going back returns to the adventure's sum exactly as it
was (same sum, same beads, same step).

**Swapping (carrying and borrowing).** When a wire is full in an addition,
a button offers e.g. **"Swap 10 ones for 1 ten"**. When a wire runs out in a
subtraction, it offers e.g. **"Swap 1 ten for 10 ones"**, or **"Swap 1
hundred for 10 tens"** when the tens are empty too. Swaps are only offered
for problems that need them.

**Swaps you can watch.** Swapping 10 ones for a ten shows the 10 beads
bundling together, flying up in an arc and shrinking into the new "10" bead,
which pops in with sparkles. Breaking a ten shows the "10" bead flying down
and bursting into 10 ones that spread along the wire. Beads also lift when
grabbed, squash a little as they land, and a full wire sparkles.

**Bead styles: the prizes.** Stars win new bead styles, at the milestones every
Math Adventures game's prizes use. They are chosen in the prize box (🎁; a red dot means a
new style is waiting): ✨ Shiny from the start, then 🌰 Wooden (15 stars), 🐞 Ladybirds (30),
🍎 Fruit (50) and 🪐 Planets (75). A new style is also announced at the top of the screen.
All styles are drawn in code, and all keep the place colours and the 1 / 10 / 100 labels,
so the abacus reads the same in any style.

**Tidy up.** 77 + 3 can be shown as "7 tens and 10 ones", which is the right
number but not how we write 80. Check then says *"Right number! Tidy up the
full wire"* and offers the swap, and the problem is finished once the abacus
is tidy. The same applies when writing the first number. A single wire
(stop 1) may hold 10.

**Stars.** As in every Math Adventures game: a sum right first time without 💡 help
earns ⭐⭐, a sum solved after a mistake or with help ⭐, a skipped sum nothing. A correct
answer opens a celebration with Bear and Bunny cheering, confetti and the stars, which fly
up to the ⭐ counter. Explored places and harder sums get a bigger one. Progress (stars,
difficulty, journey) is saved in the browser (`localStorage`, key `abacus-progress`; stars
are kept as points, 5 a star). Saves from older versions keep their stars and treasures,
and the game asks where to start. Sounds are generated in the browser (no audio files), a
soft tune plays in the background (the same in every game), and 🔔 and 🎵 turn them
off, in every game at once. On a phone, hold it sideways for bigger beads. With the system setting
"reduce motion" on, the game skips the animations (swaps happen at once, and
there are no sparkles or bounces).

## Layout

In `games/abacus-adventure/`:

- `index.html` — the game page; loads the shared stylesheets and scripts
  (`../../shared/`) first
- `css/abacus-adventure.css` — its own look, on top of the house style
- `src/abacus.js` — `Abacus` class plus `solve`, `generateProblem`,
  `checkAnswer`, `describeSteps`. Shared by the page (global `AbacusLib`),
  the console demo and the tests.
- `src/beads.js` — the bead-level abacus used by the game (global
  `AbacusBeads`): `BeadFrame` (beads per wire, taps, swaps) and the wire
  physics (`dragBead` pushes neighbours, `countFromPositions` decides where a
  released bead snaps). It has no DOM code, so Jest tests it directly.
- `src/levels.js` — the difficulty steps (global `AbacusLevels`): problem
  makers, `analyze` (how many swaps a problem needs and whether they chain),
  `swapOffer` / `tidyOffer` (which swap the game offers), `judge` (right,
  untidy or wrong), the adaptive rule (`chooseStart`, `adapt`), the island
  journey (`advanceJourney`) and saved progress.
  It has no DOM code either.
- `src/adventure.js` — the adventure (global `AbacusAdventure`): the ten
  island stops with their stories, treasures and colours, plus `story` /
  `storyAnswer`, which turn a problem into a story. It has no DOM code either.
- `src/bead-art.js` — draws the five bead styles (global `AbacusArt`): the
  game's prizes, opened with stars (`BEAD_STYLES` in `src/adventure.js`).
- `src/minigames.js` — the mini-games (global `AbacusGames`): questions and
  tempting wrong choices, `numberWords` ("three hundred and five") and
  `funFact`. It has no DOM code.
- `src/app.js` — the browser game: draws the abacus (SVG, 1–3 wires) and the
  island map, and handles the starting choice, mouse, touch and keyboard
  input, the write-then-solve steps, swap animations, checking, celebration,
  bead styles, mini-games, read-aloud and sound (the shared `MA` ones)
- `src/demo.js` — tiny non-interactive console demo (prints one random
  problem solved step by step with ASCII abacus drawings)
- `src/globals.d.ts` — type-checking only: describes the `AbacusLib`,
  `AbacusBeads`, `AbacusLevels`, `AbacusAdventure`, `AbacusArt` and
  `AbacusGames` globals for `npm run check` (and points to
  `shared/ma.d.ts` for the shared `MA`); never loaded by the browser

The page uses classic `<script src>` tags, not `type="module"`, because
browsers refuse to load ES modules from `file://`, which would break
double-clicking. Classic scripts share one global scope, so each file wraps
its code in a function and exposes only its one global. Keep the script
order in `index.html`: the shared scripts, then `abacus.js`, `beads.js`,
`levels.js`, `adventure.js`, `bead-art.js`, `minigames.js`, and `app.js` last.

## Code checks

Abacus Adventure's JavaScript carries its types in JSDoc comments (`@param`, `@typedef`, …).
`npm run check` (part of `npm test`, from the app's folder; settings in the app's
`tsconfig.json`) runs the TypeScript checker over the game, its tests and the shared
scripts they use, in strict mode, including `src/app.js` and its use of the DOM. It catches
typos in names and DOM methods, wrong argument types, invalid values such as an `op` other
than `+`/`-`, unused variables and similar mistakes. It only checks and never writes files;
the browser still runs the `.js` files directly.

## Console demo

```bash
npm run demo:abacus   # from the app's folder (node games/abacus-adventure/src/demo.js)
```

## Tests

Abacus Adventure's tests are part of the app's tests (see the [README](../README.md#tests))
and run from the app's folder.

**Unit tests** (`tests/unit/abacus-adventure/`, Jest, part of `npm test`).
`abacus.test.js` covers setting and reading values, adding and
subtracting with clamping, out-of-range rejection, rendering one row per rod,
generated problems staying in range, and answer checking.
`beads.test.js` covers the game's abacus: taps, clamping, both swaps
keeping the value, beads resting at the right ends, dragging pushing
neighbours without overlaps or leaving the wire, the half-way snap rule, and
place names. `levels.test.js` makes 400 problems per level (seeded, so
repeatable) and solves each one the way a child does on that level's abacus,
hundreds-first and ones-first, using only the swaps the game offers and
tidying up at the end. It checks the answer, the tidy final abacus and the
number of swaps the level is about. It does the same on the full 3-wire
abacus (wires never shrink). It also covers judging (right, untidy or wrong),
the adaptive rule (up after 3 right first time, one slip resets the streak,
down after 2 hard ones, limits, new wires, and simulated children who are
perfect, struggling or wobbly), fading help and the "to go" tray, the island
journey, and saved progress (including saves from older versions).
`adventure.test.js` checks that every step has a place and that the
stories read well at every place for problems of every step: both numbers
appear, nothing is left unfilled, and the grammar is right ("1 shell", never
"1 shells"). It also checks the bead styles: every style can be drawn, they
open in order at the shared prize milestones, and it knows which styles a sum just opened.
`minigames.test.js` checks the mini-games: numbers in range for each
number of wires, three different choices that always include the right one
(and the 47 vs 74 mix-up), "make 10 / 100" answers that complete the wire,
number words from "zero" to "one thousand one hundred and ten", and fun
facts.

**Browser tests** (`tests/e2e/abacus-adventure/`, Playwright; `npm run test:e2e`, or just
this game with `npx playwright test --project=abacus-adventure`; add Firefox with
`BROWSERS=chromium,firefox`). They open the game straight from disk, like a double-click,
and play it with real mouse drags on the beads, the way a child would. `helpers.js` has
`solve`, which writes the first number, confirms it, moves the beads place by place, swaps
when a wire is full or empty, and tidies up if asked. Each test starts from a chosen saved
game (e.g. "one sum away from a harder step") and fixes the random numbers, so it always
gets the same sums.

| File | What it checks |
|---|---|
| `start.spec.js` | the starting choice (step and wires), choosing again, saves from older versions |
| `play.spec.js` | writing the first number, Clear / Start again, wrong answers, solving with swaps both ways round, tidy up, stars, no double stars, saving |
| `adaptive.spec.js` | 3 right first time: harder sums and new wires; 2 hard or skipped: easier; one slip |
| `journey.spec.js` | exploring a place (treasure, walking heroes, new beads), the crown, bead styles in the prize box, the map buttons, read-aloud |
| `help.spec.js` | fading help at each step, the 💡 button, the "to go" tray |
| `visuals.spec.js` | swap animation (input waits, nothing left behind), reduce motion |
| `minigames.spec.js` | the three mini-games, rounds and stars, and coming back to the adventure exactly as it was |
| `layout.spec.js` | phone and tablet sizes: nothing cut off, no sideways scrolling (also in mini-games) |
| `regressions.spec.js` | bugs found in the final bug hunt, each pinned (each of these tests failed before its fix) |
| `monkey.spec.js` | three "monkeys" do random drags, taps, keys and button presses (including double clicks and clicks in the middle of swap animations) and check after every action that the game still makes sense: no errors, wire counts 0–10, stars never go down, animations always finish, drawn beads match the counts |
| `offline.spec.js` | no network needed; only the game's own files and the shared ones are loaded |

The monkeys do 150 actions each; for a longer bug hunt run
`MONKEY_ACTIONS=1000 npx playwright test --project=abacus-adventure monkey` (seeded, so a
failure replays exactly).

## Example

```
Solve: 14 + 3 = ?
Abacus set to:
T: ●○○○○○○○○○ (1)
O: ●●●●○○○○○○ (4)
  Set the abacus to 14.
  Slide beads to add 3.
  Read the abacus: 17.
Answer: 17
```
