# The shared layer (`shared/`)

Everything the Math Adventures games have in common lives here, so the games look, sound
and reward the same way. Each game loads these files straight from `../../shared/`. There is
no copy and no build step.

| File | Global | What it is |
|---|---|---|
| `fonts.css` | | The house font, Fredoka, embedded as a data URL (see below) |
| `house.css` | | The house style: design tokens and the shared pieces of screen |
| `cast.css` | | The characters' moods (idle, happy, cheer, oops, think, talking) |
| `settings.js` | `MA.settings` | Sound effects, music and read-aloud on/off, plus the chosen voice. Shared by all games and all tabs |
| `audio.js` | `MA.audio` | All sound, synthesized with WebAudio (no audio files), and the one background tune |
| `speech.js` | `MA.speech` | Read-aloud: picks a natural voice, turns screen text into words ("3 + ? = 7" → "3 plus what equals 7") |
| `rewards.js` | `MA.rewards` | The star rule, the prize milestones and the wardrobe rules (pure logic) |
| `effects.js` | `MA.fx` | Confetti, sparkles, floating text, banners, and stars that fly to the counter |
| `cast.js` | `MA.cast` | Bunny, Bear and Captain Pi, drawn in SVG, with moods and things to wear |
| `ui.js` | `MA.ui` | The 🗣️ 🎵 🔔 toggles, the ⭐ counter, the 🎁 button and prize box, toasts, pop-ups |
| `ma.d.ts` | | Types of `MA`, for games that type-check their JavaScript |
| `fonts/` | | The Fredoka font file (its licence, SIL OFL 1.1, is `OFL.txt` at the root) |

## Using it in a game

Load the stylesheets first, then the game's own. Load the scripts first, in this order, then
the game's own:

```html
<link rel="stylesheet" href="../../shared/fonts.css">
<link rel="stylesheet" href="../../shared/house.css">
<link rel="stylesheet" href="../../shared/cast.css">
<link rel="stylesheet" href="css/my-game.css">
…
<script src="../../shared/settings.js"></script>
<script src="../../shared/audio.js"></script>
<script src="../../shared/speech.js"></script>
<script src="../../shared/rewards.js"></script>
<script src="../../shared/effects.js"></script>
<script src="../../shared/cast.js"></script>
<script src="../../shared/ui.js"></script>
<script src="src/my-game.js"></script>
```

All of them are classic scripts, not ES modules, because browsers block modules on pages
opened from `file://`. Each one adds itself to the global `MA`. The pure ones (`rewards.js`,
`speech.js`'s word and voice rules, `settings.js`, `cast.js`'s drawings) also work with
`require()`, so Node tests use the very same files. `tests/unit/shared.test.js` checks that every
game loads the shared files in this order.

## The rules every game follows

**Look.** Thick ink outlines (`--ink`), hard offset shadows (`--shadow`), bright flat colours
and round Fredoka letters. The top bar is white with an ink bottom border. It holds, in this
order: the ⭐ counter, the 🎁 prize button, the 🗣️ 🎵 🔔 toggles, then the game's own buttons.
Games keep colours that *mean* something. In Bunny Hop, hops right are orange and hops left
purple. On the abacus, ones are red, tens blue and hundreds green.

**Cast.** Bunny (Bunny Hop), Bear and Bunny (Abacus Adventure) and Captain Pi (Fraction
Island) are the guides. Every character has the same moving parts, so the same moods animate
all of them:

```js
const pi = MA.cast.create('pi');                  // <span class="ma-char char-pi mood-idle">
box.append(pi.el);
pi.setMood('cheer', 1800);                         // back to idle after 1.8 s
pi.talking(true);                                  // while the voice speaks
pi.setOutfit({ head: { emoji: '👑', s: 40 } });    // things to wear

const bunny = MA.cast.standing('bunny', { height: 118 });   // inside an SVG, feet at (0, 0)
```

**Sound.** The same sound means the same thing everywhere:

| Sound | Use it for |
|---|---|
| `tap` | any button |
| `correct` | a right answer |
| `wrong` | not quite (a gentle "uh-oh") |
| `star` | a star arriving at the counter |
| `unlock` | something new |
| `fanfare` | a big moment |

The games also have their own sounds: `hop` (its pitch climbs as Bunny hops right), `click`,
`swap` and `swoosh` for the beads, and `slice` and `pour` for Fraction Island.

There is one soft background tune for every game: `MA.audio.music(true)`. It is quiet and
filtered, gets quieter while someone talks, and pauses while its tab is hidden.

**Read-aloud.** `MA.speech.say(text)` reads screen text aloud: emoji are skipped and "+" is
read as "plus". Everything a child needs to read should be spoken. Tapping the character or
its 🔊 says it again.

**Rewards.** The star rule is `MA.rewards.starsFor({ mistakes, helped })`:
- ⭐⭐ right first time with no help;
- ⭐ after a mistake, or with help;
- nothing when the puzzle was skipped or the answer shown.

The star counter is `MA.ui.starsPill()`, and stars fly to it with `MA.fx.starsTo()`. Prizes
open at `MA.rewards.MILESTONES` (5, 15, 30, 50, 75, 100, 140, 180, 230, 300 stars). They are
shown in `MA.ui.prizeBox()` and announced with `MA.ui.announcePrize()`. Each game keeps its
own stars and its own prizes.

**Settings.** Games don't keep sound settings of their own. `MA.ui.soundControls()` makes
the three toggles, and `audio.js` and `speech.js` follow `MA.settings` by themselves. A game
that had settings of its own passes them to `MA.settings.adopt(old)` once, so nobody's
"sound off" is lost.

## The font

`fonts.css` holds `fonts/fredoka-latin-wght-normal.woff2` as a base64 data URL. Some browsers
(Firefox) refuse to load font files from a parent folder when a page is opened from
`file://`, but a data URL always works. If the font file changes, regenerate `fonts.css`:

```bash
python3 -c "import base64;print(base64.b64encode(open('shared/fonts/fredoka-latin-wght-normal.woff2','rb').read()).decode())"
```

Then paste the output into the `url('data:font/woff2;base64,…')`. The unit tests (`tests/unit/shared.test.js`) check that
the two match.
