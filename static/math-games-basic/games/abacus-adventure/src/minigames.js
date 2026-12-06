/**
 * Mini-games: short breaks from the adventure that practise one idea each.
 * - "read":   What number is this? Read the beads, pick the number.
 * - "make10": How many more make 10 (or 100)? The beads still on the right are the answer.
 * - "free":   Free play: no sum; the number in figures and words, and fun facts.
 *
 * Pure logic (questions, choices, number words, fun facts), no page code, so
 * Jest can test it. The page side is in src/app.js.
 *
 * Plain JavaScript, no build step: a classic <script> in the browser (global
 * `AbacusGames`) and a CommonJS module in Node/Jest. Types are JSDoc comments.
 */
/**
 * @typedef {object} MiniGame
 * @property {"read" | "make10" | "free"} id
 * @property {string} name
 * @property {string} emoji
 * @property {string} blurb   one line for the game picker
 */
/**
 * @typedef {object} ReadQuestion  "What number is this?"
 * @property {number} value       shown on the abacus
 * @property {number[]} choices   three numbers, one of them `value`
 */
/**
 * @typedef {object} MakeQuestion  "How many more make 10 / 100?"
 * @property {0 | 1} place        0: ones (make 10), 1: tens (make 100)
 * @property {number} have        beads counted on that wire (1–9)
 * @property {number} target      10 or 100
 * @property {number} answer      what is missing, e.g. 3 or 30
 * @property {number[]} choices   three numbers, one of them `answer`
 */

(() => {
  "use strict";

  /** Questions in a round of "read" or "make10". */
  const ROUND = 5;
  /** Points for each right answer in a mini-game (a sum in the adventure gives 10). */
  const POINTS = 5;

  /** @type {MiniGame[]} */
  const GAMES = [
    { id: "read", name: "What number is this?", emoji: "🔍", blurb: "Read the beads and pick the number." },
    { id: "make10", name: "Make 10", emoji: "🔟", blurb: "How many more beads make 10?" },
    { id: "free", name: "Free play", emoji: "🧮", blurb: "Play with the abacus. No sums!" },
  ];

  /**
   * @param {() => number} rand
   * @param {number} min
   * @param {number} max
   */
  const ri = (rand, min, max) => Math.floor(rand() * (max - min + 1)) + min;

  /**
   * Shuffle a copy of `list`.
   * @template T
   * @param {T[]} list
   * @param {() => number} rand
   * @returns {T[]}
   */
  function shuffle(list, rand) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /**
   * The right answer plus two wrong ones picked from `tempting` (the mistakes
   * children really make), then from `fallback`, skipping repeats and anything
   * `ok` rejects. Shuffled.
   * @param {number} right
   * @param {number[]} tempting
   * @param {number[]} fallback
   * @param {(n: number) => boolean} ok
   * @param {() => number} rand
   */
  function pickChoices(right, tempting, fallback, ok, rand) {
    /** @type {number[]} */
    const wrong = [];
    for (const n of [...shuffle(tempting, rand), ...fallback]) {
      if (wrong.length === 2) break;
      if (n !== right && ok(n) && !wrong.includes(n)) wrong.push(n);
    }
    if (wrong.length < 2) throw new Error(`not enough choices for ${right}`);
    return shuffle([right, ...wrong], rand);
  }

  /**
   * "What number is this?" for an abacus with `wires` wires: 1–10 on one wire,
   * 11–99 on two, 100–999 on three.
   * @param {number} wires 1–3
   * @param {() => number} [rand]
   * @returns {ReadQuestion}
   */
  function readQuestion(wires, rand = Math.random) {
    if (wires === 1) {
      const value = ri(rand, 1, 10);
      return { value, choices: pickChoices(value, [value - 1, value + 1], [value - 2, value + 2, value + 3], (n) => n >= 0 && n <= 10, rand) };
    }
    if (wires === 2) {
      const value = ri(rand, 11, 99);
      const t = Math.floor(value / 10);
      const o = value % 10;
      const swapped = o * 10 + t; // 47 -> 74
      return {
        value,
        choices: pickChoices(value, [swapped, value + 10, value - 10, value + 1, value - 1],
          [value + 2, value - 2, value + 20], (n) => n >= 10 && n <= 99, rand),
      };
    }
    const value = ri(rand, 100, 999);
    const [h, t, o] = String(value).split("").map(Number);
    return {
      value,
      choices: pickChoices(value, [
        h * 100 + o * 10 + t, // 305 -> 350: tens and ones mixed up
        t * 100 + h * 10 + o, // 245 -> 425: hundreds and tens mixed up
        value + 100, value - 100, value + 10, value - 10,
      ], [value + 1, value - 1, value + 2], (n) => n >= 100 && n <= 999, rand),
    };
  }

  /**
   * "How many more make 10?" (ones) or, once there is a tens wire, sometimes
   * "... make 100?" (tens).
   * @param {number} wires 1–3
   * @param {() => number} [rand]
   * @returns {MakeQuestion}
   */
  function makeQuestion(wires, rand = Math.random) {
    /** @type {0 | 1} */
    const place = wires >= 2 && rand() < 0.5 ? 1 : 0;
    const unit = place === 1 ? 10 : 1;
    const have = ri(rand, 1, 9);
    const answer = (10 - have) * unit;
    const choices = pickChoices(answer, [answer - unit, answer + unit], [answer - 2 * unit, answer + 2 * unit],
      (n) => n > 0 && n < 10 * unit, rand);
    return { place, have, target: 10 * unit, answer, choices };
  }

  const SMALL = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

  /**
   * A number in words, e.g. 47 -> "forty-seven", 305 -> "three hundred and five".
   * @param {number} n integer 0–9999
   * @returns {string}
   */
  function numberWords(n) {
    if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error("numberWords: 0–9999 only");
    if (n < 20) return SMALL[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${SMALL[n % 10]}` : "");
    if (n < 1000) {
      const rest = n % 100;
      return `${SMALL[Math.floor(n / 100)]} hundred${rest ? ` and ${numberWords(rest)}` : ""}`;
    }
    const rest = n % 1000;
    const joiner = rest === 0 ? "" : rest < 100 ? " and " : " ";
    return `${SMALL[Math.floor(n / 1000)]} thousand${rest ? joiner + numberWords(rest) : ""}`;
  }

  /**
   * Something fun to say about a number in free play, or null.
   * @param {number} n
   * @returns {string | null}
   */
  function funFact(n) {
    /** @type {Record<number, string>} */
    const special = {
      0: "Empty! Slide some beads to the left.",
      7: "Lucky seven! 🍀",
      10: "Ten! A whole wire of ones. 🔟",
      50: "Fifty: half of a hundred!",
      100: "One hundred! 💯",
      123: "1, 2, 3 … easy peasy!",
      321: "3, 2, 1 … blast off! 🚀",
      500: "Five hundred: half of a thousand!",
      999: "999: the biggest number with three digits!",
      1000: "One thousand! 🎉",
    };
    if (special[n]) return special[n];
    const s = String(n);
    if (s.length >= 2 && /^(\d)\1+$/.test(s)) return `All the same: ${s}! 🎰`;
    if (s.length === 3 && s[0] === s[2]) return `Same both ways: ${s} ↔ ${s.split("").reverse().join("")}!`;
    return null;
  }

  const api = { ROUND, POINTS, GAMES, readQuestion, makeQuestion, numberWords, funFact };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.AbacusGames = api; // browser: read by src/app.js
  }
})();
