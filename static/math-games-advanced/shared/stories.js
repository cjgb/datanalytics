/**
 * Building word-problem stories, the same way in every Number Squad game. A story is made of
 * sentences, and a sentence of parts: text, and number tokens ({ n: 25, unit: "count" }) that
 * the page shows in bold and the tests read back. Each game's src/stories.js has its own
 * settings and templates ("{Who} has {A} stickers."), and fills them in with these tools:
 *
 *   fill(template, vars)   "{He} got {A}" -> ["She got ", { n: 25, unit: "count" }]
 *   S(parts)               flatten, and join neighbouring text
 *   capitalise(parts)      the first letter of a sentence
 *   extraPlaces(...)       where a sentence with a number the problem doesn't need may go
 *   plain / storyText      the story as plain text (tests, the console demos)
 *   PEOPLE, PRONOUNS       the children in the stories, and their he / she words
 *
 * Pure logic (no DOM). Plain browser script: adds MA.stories to the global MA namespace;
 * loadable with require(). Types are JSDoc comments (checked by `npm run check`).
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {{ n: number, unit: Unit }} NumberToken */
/** @typedef {string | NumberToken} Part */
/** @typedef {{ name: string, pronoun: "she" | "he" }} Person */
/** @typedef {{ he: string, He: string, his: string, His: string }} PronounWords */

(function (root) {
  "use strict";

  /** @type {typeof import("./numbers.js")} */
  const N = typeof module === "object" && module.exports ? require("./numbers.js") : /** @type {any} */ (root).MA.numbers;

  /** The children in the stories: as many girls as boys, names from all over. @type {readonly Person[]} */
  const PEOPLE = Object.freeze([
    { name: "Maya", pronoun: "she" }, { name: "Leo", pronoun: "he" }, { name: "Aisha", pronoun: "she" },
    { name: "Omar", pronoun: "he" }, { name: "Sofia", pronoun: "she" }, { name: "Kenji", pronoun: "he" },
    { name: "Zara", pronoun: "she" }, { name: "Lucas", pronoun: "he" }, { name: "Nia", pronoun: "she" },
    { name: "Mateo", pronoun: "he" }, { name: "Emma", pronoun: "she" }, { name: "Arjun", pronoun: "he" },
    { name: "Lucia", pronoun: "she" }, { name: "Pablo", pronoun: "he" }, { name: "Hana", pronoun: "she" },
    { name: "Kofi", pronoun: "he" }, { name: "Chloe", pronoun: "she" }, { name: "Sam", pronoun: "he" },
  ]);

  /** The words for {he}, {He}, {his}, {His} in a template. "it": a shop, a team, a farm. */
  const PRONOUNS = Object.freeze({
    she: { he: "she", He: "She", his: "her", His: "Her" },
    he: { he: "he", He: "He", his: "his", His: "His" },
    it: { he: "it", He: "It", his: "its", His: "Its" },
  });

  /** A number token. @param {number} n @param {Unit} unit @returns {NumberToken} */
  const tok = (n, unit) => ({ n, unit });

  /** Flatten nested parts and join neighbouring strings. @param {any[]} parts @returns {Part[]} */
  function S(parts) {
    /** @type {Part[]} */
    const out = [];
    for (const p of parts.flat(Infinity)) {
      if (p === null || p === undefined || p === "") continue;
      if (typeof p === "string" && typeof out[out.length - 1] === "string") out[out.length - 1] += p;
      else out.push(p);
    }
    return out;
  }

  /**
   * Fill a template: "{He} got {A} from {his} uncle" with vars. Unknown names throw, so a
   * typo in a template never reaches a child (the tests make thousands of stories).
   * @param {string} template @param {Record<string, any>} vars @returns {Part[]}
   */
  function fill(template, vars) {
    const out = [];
    for (const [i, piece] of template.split(/\{(\w+)\}/).entries()) {
      if (i % 2 === 0) out.push(piece);
      else if (piece in vars) out.push(vars[piece]);
      else throw new Error(`unknown {${piece}} in "${template}"`);
    }
    return S(out);
  }

  /** Capitalise the first letter of a sentence. @param {Part[]} parts @returns {Part[]} */
  function capitalise(parts) {
    if (typeof parts[0] === "string") return [parts[0].charAt(0).toUpperCase() + parts[0].slice(1), ...parts.slice(1)];
    return parts;
  }

  /**
   * Where a sentence with an extra number (one the problem doesn't need) may go: anywhere
   * after the first sentence (the first one sets the scene), but never just before a sentence
   * that points back at the one before it ("That is 25 more than …", "It sold …", "Now she
   * has …"), where the extra sentence would change what "it" means. `last`: the last place
   * allowed (default: after every sentence), always allowed.
   * @param {Part[][]} sentences @param {RegExp} backReference @param {number} [last]
   * @returns {number[]} indexes to insert at
   */
  function extraPlaces(sentences, backReference, last = sentences.length) {
    const places = [];
    for (let at = 1; at <= last; at++) {
      const next = sentences[at];
      const start = next && typeof next[0] === "string" ? next[0] : "";
      if (!next || at === last || !backReference.test(start)) places.push(at);
    }
    return places;
  }

  /** Parts as plain text: "Maya has 25 stickers." @param {Part[]} parts */
  const plain = (parts) => parts.map((p) => (typeof p === "string" ? p : N.format(p.n, p.unit))).join("");

  /** The whole story as plain text (tests, the console demos). @param {{ sentences: Part[][], question: Part[] }} story */
  const storyText = (story) => [...story.sentences, story.question].map(plain).join(" ");

  const api = { PEOPLE, PRONOUNS, tok, S, fill, capitalise, extraPlaces, plain, storyText };

  if (typeof module === "object" && module.exports) module.exports = api;
  else {
    const g = /** @type {{ MA?: Record<string, unknown> }} */ (/** @type {unknown} */ (root));
    (g.MA || (g.MA = {})).stories = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
