/**
 * The problems: number levels (FAMILIES), story types (SCHEMAS), "trick numbers", the
 * difficulty score, answer choices, and what a wrong answer most likely means.
 *
 * A problem is one calculation, x + y or x − y, told as a story (src/stories.js). The story
 * type decides which calculation the child has to find: "Maya had some stickers, gave 25
 * away and has 48 left: how many did she have?" is a story about taking away, solved by
 * adding (48 + 25).
 *
 * FAMILIES are the number levels, from "within 100, no carrying" up to "big money". Some
 * problems use TRICK NUMBERS on purpose (73 + 87, 298 + 456, 5,003 − 1,998, change from
 * €20): numbers that are quick to work out with the right idea (move some from one number to
 * the other, add the same to both, count up). Their tip shows the idea without the answer.
 *
 * difficultyOf() gives every problem a score from 0 to 100: the family's base, plus the story
 * type, taking away, carrying/borrowing, borrowing across a zero, and an extra number that
 * isn't needed. The child has a skill on the same scale; src/adaptive.js picks problems
 * near it.
 *
 * A problem comes from a small `spec` ({ family, seed, schema, extra, trick }): the same spec
 * always gives the same problem, so a saved game shows the same problem after a reload.
 *
 * Pure logic, no page code. A classic <script> in the browser (global `PMProblems`) and a
 * CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("./stories.js").Part} Part */
/** @typedef {import("./stories.js").Story} Story */
/** @typedef {import("./stories.js").Context} Context */
/** @typedef {"+" | "-"} Op */
/**
 * @typedef {{ id: "move", from: "x" | "y", k: number }
 *   | { id: "same", k: number }
 *   | { id: "countUp", via: number }} Trick
 *   move: move k from one number to the other (73 + 87 -> 70 + 90);
 *   same: add k to both numbers (82 − 39 -> 83 − 40);
 *   countUp: count up from y to x, via a round number (103 − 97: 97 -> 100 -> 103).
 */
/** @typedef {{ x: number, y: number, trick?: Trick | null }} Pair */
/**
 * @typedef {object} Family
 * @property {string} id
 * @property {number} base      difficulty where the family starts (0–100)
 * @property {string} icon
 * @property {string} name
 * @property {string} about     "Like 47 + 38"
 * @property {"whole" | "money"} kind   whole numbers, or euros and cents
 * @property {(rng: Rng, op: Op) => Pair} make
 * @property {((rng: Rng, op: Op) => Pair) | null} trick   trick numbers (null: none at this level)
 */
/**
 * @typedef {object} Schema
 * @property {"change" | "combine" | "compare"} kind
 * @property {Op} op        the calculation that solves it
 * @property {number} add   difficulty on top of the numbers
 * @property {string} name  for grown-ups ("Start unknown")
 */
/**
 * @typedef {object} Spec  everything needed to make a problem again
 * @property {string} family
 * @property {string} seed
 * @property {string} schema
 * @property {boolean} extra   with a number that isn't needed
 * @property {boolean} trick   with trick numbers (when the family has them)
 */
/**
 * @typedef {object} Problem
 * @property {Spec} spec
 * @property {string} key        the numbers ("to1000:456+278"): recent problems are not repeated
 * @property {string} family
 * @property {string} schema
 * @property {Op} op
 * @property {Unit} unit
 * @property {number} x          the calculation: x op y = answer
 * @property {number} y
 * @property {number} answer
 * @property {Trick | null} trick
 * @property {{ n: number, unit: Unit, about: string } | null} extra
 * @property {string} context    the story's context id
 * @property {string} [verb]     compare stories: the verb ("scored"), for the explanations
 * @property {Story} story
 * @property {Record<string, number>} values   the story's amounts by role (start, change, result…)
 */
/**
 * @typedef {object} Bar
 * @property {number} value
 * @property {string} label
 * @property {boolean} unknown   the question asks for it ("?")
 * @property {boolean} [gone]    taken away (drawn crossed out)
 */
/**
 * @typedef {{ type: "partWhole", unit: Unit, whole: Bar, parts: [Bar, Bar] }
 *   | { type: "compare", unit: Unit, big: Bar, small: Bar, diff: Bar }} BarModel
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.PMNumbers;
  /** @type {typeof import("./stories.js")} */
  const St = node ? require("./stories.js") : globalThis.PMStories;
  const { int } = N;

  /** Make numbers until `accept` likes them (the rules are cheap, the chance is high). */
  function until(/** @type {() => Pair} */ make, /** @type {(p: Pair) => boolean} */ accept) {
    for (let i = 0; i < 500; i++) {
      const p = make();
      if (accept(p)) return p;
    }
    throw new Error("no numbers found");
  }

  const multiple = (/** @type {Rng} */ rng, /** @type {number} */ step, /** @type {number} */ lo, /** @type {number} */ hi) =>
    step * int(rng, Math.ceil(lo / step), Math.floor(hi / step));

  // ---------------------------------------------------------------- trick numbers
  // Each maker works in a "round" unit u (10, 100, 1000; 100 cents = €1) and a step
  // (the smallest amount used: 1, 5 cents, 10, 100). They return null when the range
  // doesn't allow the trick; the family then makes plain numbers.

  /**
   * Addition where the remainders make a round number: 73 + 87, 375 + 425, €2.35 + €1.65.
   * Tip: move the smaller remainder over.
   * @param {Rng} rng @param {number} u @param {number} step @param {number} lo @param {number} max
   */
  function makeRoundAdd(rng, u, step, lo, max) {
    return until(() => {
      const r = multiple(rng, step, step, u - step);
      const x = u * int(rng, Math.max(0, Math.floor(lo / u)), Math.floor(max / u)) + r;
      const y = u * int(rng, Math.max(0, Math.floor(lo / u)), Math.floor(max / u)) + (u - r);
      return { x, y, trick: moveTrick(x, y, u) };
    }, (p) => p.x >= lo && p.y >= lo && p.x + p.y <= max && p.x !== p.y && !!p.trick);
  }

  /** Addition with a number just under a round one: 39 + 46, 298 + 456, €9.99 + €4.50. */
  function nearRoundAdd(/** @type {Rng} */ rng, /** @type {number} */ u, /** @type {number} */ step, /** @type {number} */ lo, /** @type {number} */ max, /** @type {number} */ kMax) {
    return until(() => {
      const k = step * int(rng, 1, kMax);
      const a = u * int(rng, Math.max(1, Math.ceil((lo + k) / u)), Math.floor(max / u)) - k;
      const b = multiple(rng, step, lo, max - a);
      const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
      return { x, y, trick: moveTrick(x, y, u) };
    }, (p) => p.x >= lo && p.y >= lo && p.x + p.y <= max && !!p.trick && (p.trick.id !== "move" || p.trick.k <= kMax * step));
  }

  /** Taking away a number just under a round one: 82 − 39, 603 − 298, €20 − €9.99. Tip: add k to both. */
  function nearRoundSub(/** @type {Rng} */ rng, /** @type {number} */ u, /** @type {number} */ step, /** @type {number} */ lo, /** @type {number} */ max, /** @type {number} */ kMax) {
    return until(() => {
      const k = step * int(rng, 1, kMax);
      const y = u * int(rng, Math.max(1, Math.ceil((lo + k) / u)), Math.max(1, Math.floor((max - 2 * lo) / u))) - k;
      const x = multiple(rng, step, y + lo, max - k);
      return { x, y, trick: { id: "same", k } };
    }, (p) => p.y >= lo && p.x - p.y >= lo && p.x + /** @type {{ k: number }} */ (p.trick).k <= max + u);
  }

  /** Taking away two numbers either side of a round one: 103 − 97, 4,002 − 3,995. Tip: count up. */
  function countUpSub(/** @type {Rng} */ rng, /** @type {number} */ u, /** @type {number} */ step, /** @type {number} */ lo, /** @type {number} */ max, /** @type {number} */ kMax) {
    return until(() => {
      const R = u * int(rng, Math.max(1, Math.ceil(lo / u)), Math.floor(max / u));
      const x = R + step * int(rng, 1, kMax);
      const y = R - step * int(rng, 1, kMax);
      return { x, y, trick: { id: "countUp", via: R } };
    }, (p) => p.y >= lo && p.x <= max && p.x - p.y >= 2);
  }

  /** Change from a note: €10 − €6.45. Tip: count up to the next euro, then to the note. */
  function changeFromNote(/** @type {Rng} */ rng, /** @type {number[]} */ notes, /** @type {number} */ step, /** @type {number} */ lo) {
    return until(() => {
      const x = N.pick(rng, notes);
      const y = multiple(rng, step, lo, x - lo);
      const via = Math.ceil(y / 100) * 100;
      return { x, y, trick: { id: "countUp", via } };
    }, (p) => p.y % 100 !== 0 && p.x - p.y >= lo);
  }

  /**
   * The easier move for x + y: take from one number what the other needs to reach a round
   * number (the smaller amount). null if neither needs anything.
   * @param {number} x @param {number} y @param {number} u @returns {Trick | null}
   */
  function moveTrick(x, y, u) {
    const needX = (u - (x % u)) % u;
    const needY = (u - (y % u)) % u;
    const options = [];
    if (needX > 0 && needX < y) options.push({ id: /** @type {"move"} */ ("move"), from: /** @type {"y"} */ ("y"), k: needX });
    if (needY > 0 && needY < x) options.push({ id: /** @type {"move"} */ ("move"), from: /** @type {"x"} */ ("x"), k: needY });
    options.sort((a, b) => a.k - b.k);
    return options[0] || null;
  }

  // ---------------------------------------------------------------- the number levels

  /** @type {Family[]} */
  const FAMILIES = [
    {
      id: "to100", base: 0, icon: "🟢", name: "Up to 100", about: "Like 34 + 25", kind: "whole",
      make(rng, op) {
        if (op === "+") {
          const xt = int(rng, 1, 7), xo = int(rng, 1, 8);
          return { x: 10 * xt + xo, y: 10 * int(rng, 1, 8 - xt) + int(rng, 0, 9 - xo) };
        }
        const xt = int(rng, 2, 9), xo = int(rng, 1, 9);
        return { x: 10 * xt + xo, y: 10 * int(rng, 1, xt - 1) + int(rng, 0, xo) };
      },
      trick: null,
    },
    {
      id: "carry", base: 8, icon: "🔁", name: "Carrying over", about: "Like 47 + 38", kind: "whole",
      make(rng, op) {
        if (op === "+") return until(() => ({ x: int(rng, 13, 89), y: int(rng, 12, 89) }), (p) => N.carries(p.x, p.y) > 0 && p.x + p.y <= 150);
        return until(() => { const x = int(rng, 31, 150); return { x, y: int(rng, 12, x - 3) }; }, (p) => N.borrows(p.x, p.y).count > 0);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 10, 1, 12, 180) : nearRoundAdd(rng, 10, 1, 12, 150, 2);
        return rng() < 0.5 ? nearRoundSub(rng, 10, 1, 12, 150, 2) : countUpSub(rng, 10, 1, 12, 150, 6);
      },
    },
    {
      id: "tens", base: 16, icon: "🔟", name: "Tens and hundreds", about: "Like 340 + 280", kind: "whole",
      make(rng, op) {
        if (op === "+") return until(() => ({ x: 10 * int(rng, 12, 89), y: 10 * int(rng, 11, 60) }), (p) => p.x + p.y <= 1000);
        return until(() => { const x = 10 * int(rng, 25, 99); return { x, y: 10 * int(rng, 11, x / 10 - 3) }; }, (p) => p.y < p.x);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 100, 10, 110, 1000) : nearRoundAdd(rng, 100, 10, 110, 1000, 2);
        return rng() < 0.5 ? nearRoundSub(rng, 100, 10, 110, 1000, 2) : countUpSub(rng, 100, 10, 110, 1000, 6);
      },
    },
    {
      id: "to1000", base: 24, icon: "💯", name: "Up to 1,000", about: "Like 456 + 278", kind: "whole",
      make(rng, op) {
        if (op === "+") {
          return until(() => {
            const x = int(rng, 101, 899);
            return { x, y: rng() < 0.4 ? int(rng, 12, 99) : int(rng, 101, Math.max(101, 999 - x)) };
          }, (p) => p.x + p.y <= 999 && N.carries(p.x, p.y) > 0);
        }
        return until(() => {
          const x = int(rng, 120, 999);
          return { x, y: rng() < 0.4 ? int(rng, 12, 99) : int(rng, 101, Math.max(101, x - 10)) };
        }, (p) => p.x - p.y >= 10 && N.borrows(p.x, p.y).count > 0);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 100, 1, 12, 999) : nearRoundAdd(rng, 100, 1, 12, 999, 3);
        return rng() < 0.5 ? nearRoundSub(rng, 100, 1, 12, 999, 3) : countUpSub(rng, 100, 1, 12, 999, 9);
      },
    },
    {
      id: "money", base: 32, icon: "💶", name: "Euros and cents", about: "Like €3.50 + €2.75", kind: "money",
      make(rng, op) {
        const hasCents = (/** @type {Pair} */ p) => p.x % 100 !== 0 || p.y % 100 !== 0;
        if (op === "+") return until(() => { const x = multiple(rng, 5, 100, 1500); return { x, y: multiple(rng, 5, 100, 2000 - x) }; }, hasCents);
        if (rng() < 0.4) return until(() => { const x = N.pick(rng, [500, 1000, 2000]); return { x, y: multiple(rng, 5, 100, x - 50) }; }, (p) => p.y % 100 !== 0);
        return until(() => { const x = multiple(rng, 5, 300, 2000); return { x, y: multiple(rng, 5, 100, x - 50) }; }, (p) => hasCents(p) && p.x - p.y >= 50);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 100, 5, 100, 2000) : nearRoundAdd(rng, 100, 5, 100, 2000, 1);
        return rng() < 0.5 ? nearRoundSub(rng, 100, 5, 100, 2000, 1) : changeFromNote(rng, [500, 1000, 2000], 5, 100);
      },
    },
    {
      id: "thousands", base: 42, icon: "🏙️", name: "Thousands", about: "Like 2,400 + 3,800", kind: "whole",
      make(rng, op) {
        if (op === "+") return until(() => { const x = 100 * int(rng, 11, 85); return { x, y: 100 * int(rng, 4, 99 - x / 100) }; }, (p) => p.x + p.y <= 9900);
        return until(() => {
          const x = rng() < 0.3 ? 1000 * int(rng, 2, 9) : 100 * int(rng, 15, 99);
          return { x, y: 100 * int(rng, 4, x / 100 - 2) };
        }, (p) => p.x - p.y >= 200);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 1000, 100, 400, 9900) : nearRoundAdd(rng, 1000, 100, 400, 9900, 2);
        return rng() < 0.5 ? nearRoundSub(rng, 1000, 100, 400, 9900, 2) : countUpSub(rng, 1000, 100, 400, 9900, 6);
      },
    },
    {
      id: "to10000", base: 52, icon: "🚀", name: "Up to 10,000", about: "Like 4,586 + 2,739", kind: "whole",
      make(rng, op) {
        if (op === "+") {
          return until(() => {
            const x = int(rng, 1001, 8899);
            return { x, y: rng() < 0.35 ? int(rng, 101, 999) : int(rng, 1001, Math.max(1001, 9999 - x)) };
          }, (p) => p.x + p.y <= 9999 && N.carries(p.x, p.y) >= 2);
        }
        return until(() => {
          const x = rng() < 0.3 ? 1000 * int(rng, 2, 9) + (rng() < 0.5 ? int(rng, 1, 9) : 10 * int(rng, 1, 9)) : int(rng, 1500, 9999);
          return { x, y: rng() < 0.35 ? int(rng, 102, 999) : int(rng, 1001, Math.max(1001, x - 100)) };
        }, (p) => p.x - p.y >= 100 && N.borrows(p.x, p.y).count > 0);
      },
      trick(rng, op) {
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, 1000, 1, 101, 9999) : nearRoundAdd(rng, 1000, 1, 101, 9999, 3);
        return rng() < 0.5 ? nearRoundSub(rng, 1000, 1, 101, 9999, 3) : countUpSub(rng, 1000, 1, 101, 9999, 9);
      },
    },
    {
      id: "bigMoney", base: 62, icon: "💰", name: "Big money", about: "Like €24.99 + €13.45", kind: "money",
      make(rng, op) {
        const hasCents = (/** @type {Pair} */ p) => p.x % 100 !== 0 && p.y % 100 !== 0;
        if (op === "+") return until(() => { const x = int(rng, 500, 8000); return { x, y: int(rng, 300, 10000 - x) }; }, hasCents);
        if (rng() < 0.4) return until(() => { const x = N.pick(rng, [2000, 5000, 10000]); return { x, y: int(rng, 300, x - 200) }; }, (p) => p.y % 100 !== 0);
        return until(() => { const x = int(rng, 2000, 10000); return { x, y: int(rng, 300, x - 200) }; }, hasCents);
      },
      trick(rng, op) {
        const u = rng() < 0.5 ? 100 : 1000; // just under a euro (€4.99) or under ten euros (€19.99)
        if (op === "+") return rng() < 0.5 ? makeRoundAdd(rng, u, 1, 300, 10000) : nearRoundAdd(rng, u, 1, 300, 10000, 2);
        return rng() < 0.5 ? nearRoundSub(rng, u, 1, 300, 10000, 2) : changeFromNote(rng, [2000, 5000, 10000], 1, 300);
      },
    },
  ];

  const familyById = (/** @type {string} */ id) => FAMILIES.find((f) => f.id === id);

  // ---------------------------------------------------------------- the story types

  /** @type {Record<string, Schema>} */
  const SCHEMAS = {
    "join-result": { kind: "change", op: "+", add: 0, name: "More came: how many now?" },
    "separate-result": { kind: "change", op: "-", add: 0, name: "Some went: how many left?" },
    "combine-whole": { kind: "combine", op: "+", add: 2, name: "Two parts: the whole" },
    "combine-part": { kind: "combine", op: "-", add: 6, name: "The whole and a part: the other part" },
    "join-change": { kind: "change", op: "-", add: 7, name: "How many came?" },
    "compare-more": { kind: "compare", op: "+", add: 7, name: "Compare: \"… more than …\"" },
    "separate-change": { kind: "change", op: "-", add: 8, name: "How many went?" },
    "compare-diff": { kind: "compare", op: "-", add: 8, name: "Compare: how many more?" },
    "compare-fewer": { kind: "compare", op: "-", add: 8, name: "Compare: \"… fewer than …\"" },
    "join-start": { kind: "change", op: "-", add: 11, name: "More came: how many at the start?" },
    "separate-start": { kind: "change", op: "+", add: 12, name: "Some went: how many at the start?" },
    "compare-more-inv": { kind: "compare", op: "-", add: 15, name: "Compare, tricky words: \"that is … more than\"" },
    "compare-fewer-inv": { kind: "compare", op: "+", add: 15, name: "Compare, tricky words: \"that is … fewer than\"" },
  };

  /** The story types solved by adding, or by taking away. @param {Op} op */
  const schemasFor = (op) => Object.keys(SCHEMAS).filter((id) => SCHEMAS[id].op === op);

  /**
   * The story's amounts for a calculation x op y = z, by role.
   * @param {string} schema @param {number} x @param {number} y @param {number} z @returns {Record<string, number>}
   */
  function rolesFor(schema, x, y, z) {
    switch (schema) {
      case "join-result": case "separate-result": return { start: x, change: y, result: z };
      case "separate-start": return { result: x, change: y, start: z };
      case "join-change": return { result: x, start: y, change: z };
      case "separate-change": return { start: x, result: y, change: z };
      case "join-start": return { result: x, change: y, start: z };
      case "combine-whole": return { a: x, b: y, whole: z };
      case "combine-part": return { whole: x, a: y, b: z };
      case "compare-more": case "compare-fewer-inv": return { small: x, diff: y, big: z };
      case "compare-diff": return { big: x, small: y, diff: z };
      case "compare-fewer": case "compare-more-inv": return { big: x, diff: y, small: z };
      default: throw new Error(`unknown story type ${schema}`);
    }
  }

  /** Which role is the unknown (what the question asks). @param {string} schema */
  function unknownRole(schema) {
    const roles = rolesFor(schema, 3, 2, 1); // the answer is the 1
    return /** @type {string} */ (Object.keys(roles).find((k) => roles[k] === 1));
  }

  // ---------------------------------------------------------------- making a problem

  /** The story's main amounts: what someone has, the parts and the whole (not changes or differences). */
  const MAIN_ROLES = ["start", "result", "a", "b", "whole", "big", "small"];

  /**
   * Contexts that can tell this story with these amounts: the right kind of story, money
   * for money, and amounts that sound right there (between the context's min and max).
   * @param {Schema} schema @param {Family} fam @param {Record<string, number>} values
   */
  function contextsFor(schema, fam, values) {
    const all = Object.values(values);
    const main = MAIN_ROLES.filter((r) => r in values).map((r) => values[r]);
    return St.CONTEXTS.filter((c) => c.kind === schema.kind
      && (fam.kind === "money" ? c.unit === "money" : c.unit !== "money")
      && c.max >= Math.max(...all)
      && (c.min || 0) <= Math.min(...main));
  }

  /**
   * The problem for a spec (always the same for the same spec).
   * @param {Spec} spec @returns {Problem}
   */
  function makeProblem(spec) {
    const fam = familyById(spec.family);
    const schema = SCHEMAS[spec.schema];
    if (!fam) throw new Error(`unknown family ${spec.family}`);
    if (!schema) throw new Error(`unknown story type ${spec.schema}`);
    const rng = N.rngFrom(spec.seed);
    const op = schema.op;
    const pair = spec.trick && fam.trick ? fam.trick(rng, op) : fam.make(rng, op);
    const { x, y } = pair;
    const answer = op === "+" ? x + y : x - y;
    if (!(x > 1 && y > 1 && answer > 1)) throw new Error(`bad numbers ${x} ${op} ${y}`);
    const values = rolesFor(spec.schema, x, y, answer);
    const contexts = contextsFor(schema, fam, values);
    if (!contexts.length) throw new Error(`no ${schema.kind} story for ${x} ${op} ${y}`);
    const context = N.pick(rng, contexts);
    const unit = context.unit;

    /** @type {{ at: number, n: number } | null} */
    let extra = null;
    if (spec.extra) {
      const at = int(rng, 0, context.extras.length - 1);
      const ex = context.extras[at];
      const used = new Set([x, y, answer]);
      for (let i = 0; i < 50 && !extra; i++) {
        let n = int(rng, ex.range[0], ex.range[1]);
        if (ex.unit === "money") n = Math.max(5, Math.round(n / 5) * 5);
        if (!used.has(n) && n > 1) extra = { at, n };
      }
    }
    const story = St.tell({ schema: spec.schema, context, values, extra, rng });
    const exUnit = extra ? context.extras[extra.at].unit : unit;
    return {
      spec: { ...spec },
      key: `${fam.id}:${x}${op}${y}`,
      family: fam.id,
      schema: spec.schema,
      op,
      unit,
      x,
      y,
      answer,
      trick: pair.trick || null,
      extra: extra ? { n: extra.n, unit: exUnit, about: story.extraAbout || "that number" } : null,
      context: context.id,
      verb: context.kind === "compare" ? context.v : undefined,
      story,
      values,
    };
  }

  // ---------------------------------------------------------------- difficulty

  /** What makes a problem harder, on top of its family's base and its story type. */
  const DIFFICULTY = {
    subtraction: 3,   // taking away is a little harder than adding
    regroup: 2.5,     // per carry or borrow (up to 3)
    acrossZero: 3,    // borrowing across a zero (7,003 − 2,568)
    trick: 2,         // trick numbers: quick with the idea, instead of the carrying
    extra: 6,         // a number that isn't needed: read carefully
  };

  /**
   * The score and what it's made of (the grown-up view shows the parts).
   * @param {{ family: string, schema: string, op: Op, x: number, y: number, trick: Trick | null, extra: unknown }} p
   * @returns {Record<string, number>}
   */
  function difficultyParts(p) {
    const fam = /** @type {Family} */ (familyById(p.family));
    /** @type {Record<string, number>} */
    const parts = { base: fam.base };
    const story = SCHEMAS[p.schema].add;
    if (story) parts.story = story;
    if (p.op === "-") parts.subtraction = DIFFICULTY.subtraction;
    if (p.trick) parts.trick = DIFFICULTY.trick;
    else {
      const b = N.borrows(p.x, p.y);
      const regroups = p.op === "+" ? N.carries(p.x, p.y) : b.count;
      if (regroups) parts.regroup = DIFFICULTY.regroup * Math.min(3, regroups);
      if (p.op === "-" && b.acrossZero) parts.acrossZero = DIFFICULTY.acrossZero;
    }
    if (p.extra) parts.extra = DIFFICULTY.extra;
    parts.total = Math.min(100, Object.values(parts).reduce((t, v) => t + v, 0));
    return parts;
  }

  const difficultyOf = (/** @type {Problem} */ p) => difficultyParts(p).total;

  // ---------------------------------------------------------------- words for explanations

  const opSign = (/** @type {Op} */ op) => (op === "+" ? "+" : "−");

  /** The calculation, as parts: "456 + 278 = ?" or with the answer. @param {Problem} p @param {boolean} [withAnswer] @returns {Part[]} */
  function calculation(p, withAnswer = false) {
    const u = p.unit === "km" ? "count" : p.unit;
    return [{ n: p.x, unit: u }, ` ${opSign(p.op)} `, { n: p.y, unit: u }, " = ", withAnswer ? { n: p.answer, unit: u } : "?"];
  }

  /**
   * Why the story needs this calculation, in words for the child (the "plan").
   * @param {Problem} p @returns {string}
   */
  function plan(p) {
    const [A, B] = p.story.names;
    const v = p.verb || "has";
    const less = p.unit === "count" ? "fewer" : "less";
    const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
    switch (p.schema) {
      case "join-result": return "More came in, so now there is more than at the start: add.";
      case "separate-result": return "Some went away, so there is less than at the start: take away.";
      case "combine-whole": return "The two parts together make the whole: add them.";
      case "combine-part": return "You know the whole and one part. Take that part away from the whole.";
      case "join-change": return "You know the start and the end. What came in is the gap between them: end − start.";
      case "separate-change": return "You know the start and what is left. What went away is the gap between them: start − left.";
      case "join-start": return "You know the end and what came in. Take away what came in to get back to the start.";
      case "separate-start": return "What is left and what went away made the start together: add them.";
      case "compare-diff": return "The difference is the gap between the two amounts: bigger − smaller.";
      case "compare-more": return `${cap(A)} ${v} more than ${B}, so add the difference to ${B}'s amount.`;
      case "compare-fewer": return `${cap(B)} ${v} ${less} than ${A}, so take the difference away from ${A}'s amount.`;
      case "compare-more-inv": return `Careful with the words! ${cap(A)} ${v} more, so ${B} ${v} ${less}: take the difference away.`;
      case "compare-fewer-inv": return `Careful with the words! ${cap(B)} ${v} ${less}, so ${A} ${v} more: add the difference.`;
      default: return "";
    }
  }

  /**
   * The trick numbers' tip, as parts (the idea, not the answer), or null.
   * @param {Problem} p @returns {Part[] | null}
   */
  function trickTip(p) {
    const t = p.trick;
    if (!t) return null;
    const u = p.unit === "km" ? "count" : p.unit;
    const n = (/** @type {number} */ v) => ({ n: v, unit: u });
    if (t.id === "move") {
      const [from, to] = t.from === "x" ? [p.x, p.y] : [p.y, p.x];
      const a = t.from === "x" ? p.x - t.k : p.x + t.k;
      const b = t.from === "x" ? p.y + t.k : p.y - t.k;
      return ["Squad trick: move ", n(t.k), " from ", n(from), " over to ", n(to), ". Then it's ", n(a), " + ", n(b), ": much easier!"];
    }
    if (t.id === "same") {
      return ["Squad trick: add ", n(t.k), " to both numbers. ", n(p.x + t.k), " − ", n(p.y + t.k), " has the same answer, and it's much easier!"];
    }
    return ["Squad trick: count up from ", n(p.y), " to ", n(t.via), ", then on to ", n(p.x), ". Add up the jumps!"];
  }

  // ---------------------------------------------------------------- wrong answers

  /** The smallest "slip" a child makes in this unit: 1, or 5 cents for prices in 5s. @param {Problem} p */
  const unitStep = (p) => (p.unit === "money" && p.x % 5 === 0 && p.y % 5 === 0 ? 5 : 1);

  /**
   * Answers children really get, with the mistake behind each, most telling first.
   * @param {Problem} p @returns {{ id: string, value: number }[]}
   */
  function mistakesFor(p) {
    const { x, y, op, answer } = p;
    const out = [];
    out.push({ id: "wrongOp", value: op === "+" ? Math.abs(x - y) : x + y });
    out.push(op === "+" ? { id: "noCarry", value: N.sumWithoutCarry(x, y) } : { id: "noBorrow", value: N.differenceSmallerFromBigger(x, y) });
    if (p.extra && p.extra.unit === p.unit) {
      out.push({ id: "usedExtra", value: answer + p.extra.n }, { id: "usedExtra", value: answer - p.extra.n });
    }
    for (const place of [10, 100, 1000]) {
      if (answer >= place * 2) out.push({ id: "placeSlip", value: answer + place }, { id: "placeSlip", value: answer - place });
    }
    const s = unitStep(p);
    out.push({ id: "offByOne", value: answer + s }, { id: "offByOne", value: answer - s });
    const seen = new Set([answer, x, y]); // never a number copied from the story
    return out.filter((m) => {
      if (!(m.value > 0) || seen.has(m.value)) return false;
      seen.add(m.value);
      return true;
    });
  }

  /**
   * Four answers to pick from, smallest first: the right one and three real mistakes (the
   * wrong operation and the column slip whenever they differ from the answer).
   * @param {Problem} p @returns {{ value: number, id: string }[]}
   */
  function choicesFor(p) {
    const rng = N.rngFrom(p.spec.seed + ":choices");
    const all = mistakesFor(p);
    const first = all.filter((m) => m.id === "wrongOp" || m.id === "noCarry" || m.id === "noBorrow");
    const rest = N.shuffle(rng, all.filter((m) => !first.includes(m)));
    const picked = [...first, ...rest].slice(0, 3);
    return [{ value: p.answer, id: "correct" }, ...picked].sort((a, b) => a.value - b.value);
  }

  const PLACES = { 10: "tens", 100: "hundreds", 1000: "thousands" };
  const MONEY_PLACES = { 1: "cents", 5: "cents", 10: "ten-cents", 100: "euros", 1000: "tens of euros" };

  /**
   * What a wrong answer most likely means, with a sentence for the child.
   * `detailed` (with help): a general slip gets the plan as a hint; without help it doesn't.
   * @param {Problem} p @param {number} value @param {{ detailed?: boolean }} [opts]
   * @returns {{ id: string, why: Part[] }}
   */
  function diagnose(p, value, { detailed = true } = {}) {
    const { x, y, answer, unit } = p;
    const diff = Math.abs(value - answer);
    const money = unit === "money";
    if (value === x || value === y || (p.extra && value === p.extra.n)) {
      return { id: "echo", why: ["That number is already in the story! The question asks for something else. Read it again."] };
    }
    const found = mistakesFor(p).find((m) => m.value === value);
    if (found && found.id === "wrongOp") {
      return { id: "wrongOp", why: [p.op === "+" ? "It looks like you took away. " : "It looks like you added. ", plan(p)] };
    }
    if (found && found.id === "usedExtra" && p.extra) {
      return { id: "usedExtra", why: [`Careful! You don't need ${p.extra.about} to answer this question. Use only the numbers the question needs.`] };
    }
    if (found && found.id === "noCarry") {
      return { id: "noCarry", why: ["Close! Did you forget to carry? When a column adds up to 10 or more, carry 1 to the next column."] };
    }
    if (found && found.id === "noBorrow") {
      return { id: "noBorrow", why: ["It looks like you took the smaller digit from the bigger one in a column. When the top digit is smaller, exchange 1 from the next column first."] };
    }
    if (money && value === answer * 100) {
      return { id: "moneyPoint", why: ["Check the euros and cents! The cents go after the point, like ", { n: 1250, unit: "money" }, "."] };
    }
    if (diff === 1 || (money && diff === unitStep(p))) {
      return { id: "offByOne", why: [money ? "Very close! Check the cents." : "Very close! Check the ones."] };
    }
    if ([10, 100, 1000].includes(diff) || (money && diff === 10000)) {
      const place = money ? /** @type {Record<number, string>} */ (MONEY_PLACES)[diff] || "euros" : /** @type {Record<number, string>} */ (PLACES)[diff];
      return { id: "placeSlip", why: [`So close! Check the ${place} again.`] };
    }
    return {
      id: "other",
      why: detailed ? ["Not quite. ", plan(p)] : ["Not quite! Read the story again and check your working."],
    };
  }

  // ---------------------------------------------------------------- the bar model


  /**
   * The bar model of a problem: a whole bar split into two parts, or two bars side by side
   * with the difference. `unknown` marks what the question asks.
   * @param {Problem} p @returns {BarModel}
   */
  function barModel(p) {
    const v = p.values;
    const L = p.story.labels;
    const ask = unknownRole(p.schema);
    /** @param {string} role @param {string} label @param {boolean} [gone] @returns {Bar} */
    const bar = (role, label, gone) => ({ value: v[role], label, unknown: role === ask, ...(gone ? { gone } : {}) });
    const kind = SCHEMAS[p.schema].kind;
    if (kind === "compare") {
      return { type: "compare", unit: p.unit, big: bar("big", L.big), small: bar("small", L.small), diff: bar("diff", L.diff) };
    }
    if (kind === "combine") {
      return { type: "partWhole", unit: p.unit, whole: bar("whole", L.whole), parts: [bar("a", L.a), bar("b", L.b)] };
    }
    if (p.schema.startsWith("join")) {
      return { type: "partWhole", unit: p.unit, whole: bar("result", L.result), parts: [bar("start", L.start), bar("change", L.change)] };
    }
    return { type: "partWhole", unit: p.unit, whole: bar("start", L.start), parts: [bar("result", L.result), bar("change", L.change, true)] };
  }

  // ---------------------------------------------------------------- stages of help

  /**
   * What a stage of help (guided, hints, on my own: SUPPORT in ../../shared/adaptive.js) shows:
   *   choices     pick the answer from four (instead of typing it)
   *   plan        Nova says how to solve it (add or take away, and why)
   *   bar         the bar model: "shown" from the start, on the 💡 "button" (costs a star), or "none"
   *   trickTip    the trick numbers' tip with the plan (guided) or the 💡 hint
   *   detailed    a wrong answer that isn't a known slip gets the plan as a hint
   * @param {number} support 0, 1 or 2
   */
  function hintsFor(support) {
    return {
      choices: support === 0,
      plan: support === 0,
      bar: support === 0 ? "shown" : support === 1 ? "button" : "none",
      trickTip: support <= 1,
      detailed: support <= 1,
    };
  }

  const api = {
    FAMILIES, SCHEMAS, DIFFICULTY,
    familyById, schemasFor, rolesFor, unknownRole, contextsFor, makeProblem, difficultyParts, difficultyOf,
    calculation, plan, trickTip, mistakesFor, choicesFor, diagnose, barModel, hintsFor, moveTrick,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMProblems = api; // browser
  }
})();
