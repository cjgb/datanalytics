/**
 * The adventure around the levels: Bear and Bunny's treasure hunt on Abacus
 * Island. Each level of src/levels.js is a stop on the island map, with its
 * own story for the problems, a treasure to collect and background colours.
 *
 * Pure data and text, no page code, so Jest can check the stories (every
 * number appears, no "1 shells").
 *
 * Plain JavaScript, no build step: a classic <script> in the browser (global
 * `AbacusAdventure`) and a CommonJS module in Node/Jest. Types are JSDoc comments.
 */
/** @typedef {import("./abacus.js").Problem} Problem */
/**
 * @typedef {object} Stop
 * @property {number} id                 same as the level id
 * @property {string} name
 * @property {string} emoji
 * @property {[string, string]} item    what is counted: singular, plural
 * @property {{ emoji: string, name: string }} reward  treasure for finishing the stop
 * @property {[string, string]} theme   page background: top, bottom colour
 * @property {string} plus              story for a + problem
 * @property {string} minus             story for a - problem
 */
/**
 * @typedef {object} BeadStyle
 * @property {string} id     drawn by src/bead-art.js
 * @property {string} name
 * @property {string} emoji
 * @property {number} stars  stars needed to unlock it (a milestone shared by every game's prizes)
 */

(() => {
  "use strict";

  /** The two heroes: Bear and Bunny from the Math Adventures cast (shared/cast.js). */
  const HEROES = ["Bear", "Bunny"];

  // Story templates. {H} hero, {a} first number with its item ("12 shells"),
  // {b} second number. Past tense keeps every verb right for any number.
  /** @type {Stop[]} */
  const STOPS = [
    {
      id: 1, name: "Shell Beach", emoji: "🐚", item: ["shell", "shells"],
      reward: { emoji: "🐚", name: "a shiny shell" }, theme: ["#d0ebff", "#fff3bf"],
      plus: "{H} collected {a}. Then {H} found {b} more.",
      minus: "{H} collected {a}. A big wave washed {b} away.",
    },
    {
      id: 2, name: "Coconut Grove", emoji: "🥥", item: ["coconut", "coconuts"],
      reward: { emoji: "🥥", name: "a big coconut" }, theme: ["#d3f9d8", "#fff9db"],
      plus: "{H} picked {a}. Then {H} picked {b} more.",
      minus: "{H} picked {a}. A cheeky monkey grabbed {b}.",
    },
    {
      id: 3, name: "Coral Reef", emoji: "🐠", item: ["fish", "fish"],
      reward: { emoji: "🐠", name: "a rainbow fish" }, theme: ["#c5f6fa", "#d0ebff"],
      plus: "{H} counted {a}. Then {b} more swam by.",
      minus: "{H} counted {a}. Then {b} swam away.",
    },
    {
      id: 4, name: "Monkey Jungle", emoji: "🍌", item: ["banana", "bananas"],
      reward: { emoji: "🍌", name: "a golden banana" }, theme: ["#d8f5a2", "#fff9db"],
      plus: "The monkeys had {a}. They brought {b} more.",
      minus: "The monkeys had {a}. They ate {b}. Yum!",
    },
    {
      id: 5, name: "Butterfly Meadow", emoji: "🦋", item: ["butterfly", "butterflies"],
      reward: { emoji: "🦋", name: "a blue butterfly" }, theme: ["#ffdeeb", "#f3f0ff"],
      plus: "{H} saw {a}. Then {b} more flew in.",
      minus: "{H} saw {a}. Then {b} flew away.",
    },
    {
      id: 6, name: "Turtle Bay", emoji: "🐢", item: ["baby turtle", "baby turtles"],
      reward: { emoji: "🐢", name: "a little turtle friend" }, theme: ["#c3fae8", "#fff3bf"],
      plus: "{a} hatched on the beach. Then {b} more hatched.",
      minus: "{a} hatched on the beach. Then {b} swam out to sea.",
    },
    {
      id: 7, name: "Crystal Mountain", emoji: "💎", item: ["crystal", "crystals"],
      reward: { emoji: "💎", name: "a magic crystal" }, theme: ["#e5dbff", "#f1f3f5"],
      plus: "{H} found {a} in a cave. Then {H} found {b} more.",
      minus: "{H} found {a} in a cave. Oops! {b} rolled down the hill.",
    },
    {
      id: 8, name: "Crab Cove", emoji: "🦀", item: ["crab", "crabs"],
      reward: { emoji: "🦀", name: "a friendly crab" }, theme: ["#ffe3e3", "#fff4e6"],
      plus: "{H} counted {a}. Then {b} more scuttled in.",
      minus: "{H} counted {a}. Then {b} hid in the sand.",
    },
    {
      id: 9, name: "Starry Cliffs", emoji: "⭐", item: ["star", "stars"],
      reward: { emoji: "⭐", name: "a falling star" }, theme: ["#dbe4ff", "#e5dbff"],
      plus: "{H} counted {a} in the sky. Then {b} more came out.",
      minus: "{H} counted {a} in the sky. Then clouds hid {b}.",
    },
    {
      id: 10, name: "Treasure Cave", emoji: "💰", item: ["gold coin", "gold coins"],
      reward: { emoji: "👑", name: "the golden crown" }, theme: ["#fff3bf", "#ffe8cc"],
      plus: "{H} dug up {a}. Then {H} dug up {b} more.",
      minus: "{H} dug up {a}. A parrot flew off with {b}!",
    },
  ];

  /**
   * Bead styles: Abacus Adventure's prizes, won with stars at the milestones every game's
   * prizes use (shared/rewards.js). Drawn by src/bead-art.js.
   * @type {BeadStyle[]}
   */
  const BEAD_STYLES = [
    { id: "shiny", name: "Shiny", emoji: "✨", stars: 0 },
    { id: "wood", name: "Wooden", emoji: "🌰", stars: 15 },
    { id: "ladybird", name: "Ladybirds", emoji: "🐞", stars: 30 },
    { id: "fruit", name: "Fruit", emoji: "🍎", stars: 50 },
    { id: "planet", name: "Planets", emoji: "🪐", stars: 75 },
  ];

  /**
   * Island places explored so far, over all treasure hunts.
   * @param {{ stop: number, crowns: number }} journey
   */
  function placesExplored(journey) {
    return journey.crowns * STOPS.length + journey.stop - 1;
  }

  /**
   * Styles open with `stars` stars.
   * @param {number} stars
   */
  function unlockedStyles(stars) {
    return BEAD_STYLES.filter((st) => stars >= st.stars);
  }

  /**
   * Styles that opened between two star counts (e.g. before and after a sum).
   * @param {number} before
   * @param {number} after
   */
  function newlyUnlocked(before, after) {
    return BEAD_STYLES.filter((st) => st.stars > before && st.stars <= after);
  }

  /** @param {number} id */
  function stop(id) {
    const s = STOPS[id - 1];
    if (!s) throw new Error(`no stop ${id}`);
    return s;
  }

  /** @param {Stop} s @param {number} n e.g. "1 shell", "12 shells" */
  const count = (s, n) => `${n} ${n === 1 ? s.item[0] : s.item[1]}`;

  /**
   * Which hero stars in a problem: fixed per problem, so redrawing never swaps heroes.
   * @param {Problem} p
   */
  function heroFor(p) {
    return HEROES[(p.a * 7 + p.b * 3 + (p.op === "+" ? 1 : 0)) % HEROES.length];
  }

  /**
   * The story for a problem at a stop, e.g.
   * { text: "Bunny collected 7 shells. A big wave washed 2 away.", question: "How many shells are left?", hero: "Bunny" }
   * `hero` is null when the story is about someone else ("The monkeys had...").
   * @param {number} id stop (= level) id
   * @param {Problem} p
   */
  function story(id, p) {
    const s = stop(id);
    const template = p.op === "+" ? s.plus : s.minus;
    const hero = template.includes("{H}") ? heroFor(p) : null;
    const text = template
      .replace(/\{H\}/g, hero || "")
      .replace("{a}", count(s, p.a))
      .replace("{b}", String(p.b));
    const question = p.op === "+" ? `How many ${s.item[1]} now?` : `How many ${s.item[1]} are left?`;
    return { text: text.charAt(0).toUpperCase() + text.slice(1), question, hero };
  }

  /**
   * The end of the story once solved, e.g. "Now there are 17 shells!" / "Only 1 crab is left!".
   * @param {number} id
   * @param {Problem} p
   */
  function storyAnswer(id, p) {
    const s = stop(id);
    const n = p.op === "+" ? p.a + p.b : p.a - p.b;
    if (p.op === "-") return n === 1 ? `Only ${count(s, 1)} is left!` : `${count(s, n)} are left!`;
    return n === 1 ? `Now there is ${count(s, 1)}!` : `Now there are ${count(s, n)}!`;
  }

  const api = { HEROES, STOPS, BEAD_STYLES, stop, heroFor, story, storyAnswer, placesExplored, unlockedStyles, newlyUnlocked };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.AbacusAdventure = api; // browser: read by src/app.js
  }
})();
