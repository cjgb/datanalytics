/**
 * The problems: estimating and rounding, with every operation. A close answer is the right
 * answer here: "58 ÷ 3 + 22 is about 40: closer to 40 than to 20 or 80".
 *
 * Four question types (SCHEMAS):
 *   round    round a number from a story to the nearest 10, 100, 1,000 or euro (exact answer)
 *   about    estimate a calculation: pick the best estimate, or type one
 *   enough   yes or no: is €20 enough, are there enough seats? (estimate, then compare)
 *   check    someone worked it out: is their answer about right, much too big or much too small?
 *
 * "About" answers come in MODES that get harder: options ten times apart (4, 40, 400, 4,000),
 * options twice apart (10, 20, 40, 80), neighbouring round numbers (30, 40, 50, 60), and
 * typing your own estimate (within 15%). The right option is always the one nearest the exact
 * answer, and the numbers are chosen so that it is clearly nearest, and so that Zoom's way
 * (round the numbers first, then calculate) lands on it.
 *
 * FAMILIES are the levels, on two skills (strands): rounding, adding and taking away
 * ("addsub"), and multiplying, dividing and two operations ("muldiv").
 *
 * A problem comes from a small spec ({ family, seed, schema, mode, extra, trick }): the same
 * spec always gives the same problem. Pure logic, no page code. A classic <script> in the
 * browser (global `ESProblems`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("./stories.js").Part} Part */
/** @typedef {import("./stories.js").Shape} Shape */
/** @typedef {import("./stories.js").Story} Story */
/** @typedef {"far" | "double" | "near" | "type" | "choose"} Mode */
/** @typedef {{ shape: Shape, terms: number[], place?: number }} Made */
/**
 * @typedef {object} Family
 * @property {string} id
 * @property {number} base
 * @property {"addsub" | "muldiv"} strand
 * @property {string} icon
 * @property {string} name
 * @property {string} about
 * @property {"whole" | "money"} kind
 * @property {string[]} schemas
 * @property {(rng: Rng, schema: string, trick: boolean) => Made} make
 */
/**
 * @typedef {object} Spec
 * @property {string} family
 * @property {string} seed
 * @property {string} schema
 * @property {Mode} mode
 * @property {boolean} extra
 * @property {boolean} trick    round: halfway and 9s numbers; money: prices like €4.99
 */
/** @typedef {{ key: string, label: Part[], value?: number }} Option */
/**
 * @typedef {object} Problem
 * @property {Spec} spec
 * @property {string} key
 * @property {string} family
 * @property {string} schema
 * @property {Mode} mode
 * @property {Shape} shape
 * @property {number[]} terms
 * @property {Unit} unit
 * @property {number} exact          the exact value of the calculation (may have decimals)
 * @property {{ terms: number[], value: number }} plan   Zoom's way: the numbers rounded, and what they make
 * @property {{ kind: "number", value: number, tolerance: number, also: number[] } | { kind: "choice", key: string }} answer
 * @property {Option[]} options      the answers to pick from (none when typed)
 * @property {number} [place]        round: the place
 * @property {number} [budget]       enough: the limit
 * @property {number} [claim]        check: the answer someone got
 * @property {{ halfway?: boolean, nines?: boolean, tight?: boolean }} flags
 * @property {{ n: number, unit: Unit, about: string } | null} extra
 * @property {string} context
 * @property {Story} story
 */
/**
 * @typedef {{ from: number, to: number, unit: Unit, ticks: { value: number, label: string, major: boolean }[],
 *   marks: { value: number, label: string, kind: "given" | "answer" | "exact" | "limit" | "total" }[], halfway: number | null }} LineModel
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.ESNumbers;
  /** @type {typeof import("./stories.js")} */
  const St = node ? require("./stories.js") : globalThis.ESStories;
  const { int, pick } = N;

  /** A whole number in [lo, hi] that isn't a multiple of 10 (round numbers make estimating pointless). */
  function notRound(/** @type {Rng} */ rng, /** @type {number} */ lo, /** @type {number} */ hi) {
    for (let i = 0; i < 100; i++) { const v = int(rng, lo, hi); if (v % 10 !== 0) return v; }
    return int(rng, lo, hi) | 1;
  }

  /** A price in cents: often just under a euro (€4.99, €7.95) with tricks, any cents otherwise. */
  function price(/** @type {Rng} */ rng, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {boolean} */ trick) {
    const euros = int(rng, Math.ceil(lo / 100) + 1, Math.max(Math.ceil(lo / 100) + 1, Math.floor(hi / 100)));
    const cents = trick || rng() < 0.4 ? pick(rng, [1, 5, 51, 55, 10]) : pick(rng, [85, 80, 65, 60, 40, 35, 20, 15, 90, 70]);
    return Math.max(lo, euros * 100 - cents);
  }

  /** A number to round with a trap: exactly halfway (350), or 9s that carry (3,962 -> 4,000). */
  function trickyRound(/** @type {Rng} */ rng, /** @type {number} */ place, /** @type {number} */ lo, /** @type {number} */ hi) {
    const base = place * int(rng, Math.ceil(lo / place), Math.floor(hi / place) - 1);
    if (rng() < 0.5) return base + place / 2; // halfway
    // just under the next bigger round number: the digits to the left change too
    const big = place * 10;
    const v = Math.ceil(base / big) * big - int(rng, 1, Math.max(1, place / 2 - 1));
    return v >= lo && v <= hi ? v : base + place / 2;
  }

  // ---------------------------------------------------------------- the levels

  /** @type {Family[]} */
  const FAMILIES = [
    {
      id: "round10", base: 0, strand: "addsub", icon: "🎯", name: "Rounding to 10", about: "Like 47 → 50", kind: "whole", schemas: ["round"],
      make(rng, _s, trick) {
        const v = trick ? trickyRound(rng, 10, 12, 995) : notRound(rng, 12, 995);
        return { shape: "n", terms: [v], place: 10 };
      },
    },
    {
      id: "products", base: 8, strand: "muldiv", icon: "✖️", name: "Estimating products", about: "Like 19 × 4 ≈ 80", kind: "whole", schemas: ["about", "check"],
      make(rng) {
        const big = notRound(rng, 12, 98), small = int(rng, 3, 9);
        return { shape: "a×b", terms: rng() < 0.5 ? [big, small] : [small, big] };
      },
    },
    {
      id: "round100", base: 14, strand: "addsub", icon: "🎯", name: "Rounding to 100 and 1,000", about: "Like 3,486 → 3,500", kind: "whole", schemas: ["round"],
      make(rng, _s, trick) {
        const four = rng() < 0.5;
        const place = four && rng() < 0.5 ? 1000 : 100;
        const [lo, hi] = four ? [1001, 9999] : [101, 999];
        const v = trick ? trickyRound(rng, place, lo, hi) : (() => { for (;;) { const x = notRound(rng, lo, hi); if (x % place !== 0) return x; } })();
        return { shape: "n", terms: [v], place };
      },
    },
    {
      id: "sums", base: 22, strand: "addsub", icon: "➕", name: "Estimating sums and differences", about: "Like 487 + 312 ≈ 800", kind: "whole", schemas: ["about", "enough", "check"],
      make(rng, schema) {
        const shape = /** @type {Shape} */ (schema === "enough" ? pick(rng, ["a+b", "a+b+c"]) : pick(rng, ["a+b", "a+b+c", "a-b"]));
        // "enough seats?": classes of 16 to 34 children, sometimes
        if (schema === "enough" && rng() < 0.4) return { shape, terms: Array.from({ length: shape === "a+b" ? 2 : 3 }, () => notRound(rng, 16, 34)) };
        if (shape === "a+b") return { shape, terms: [notRound(rng, 112, 899), notRound(rng, 112, 899)] };
        if (shape === "a+b+c") return { shape, terms: [notRound(rng, 23, 499), notRound(rng, 23, 499), notRound(rng, 23, 499)] };
        const a = notRound(rng, 300, 999);
        return { shape, terms: [a, notRound(rng, 101, a - 60)] };
      },
    },
    {
      id: "quotients", base: 30, strand: "muldiv", icon: "➗", name: "Estimating quotients", about: "Like 58 ÷ 3 ≈ 20", kind: "whole", schemas: ["about", "check"],
      make(rng) {
        const b = int(rng, 3, 9);
        return { shape: "a÷b", terms: [notRound(rng, b * 11, b * 99), b] };
      },
    },
    {
      id: "money", base: 40, strand: "addsub", icon: "💶", name: "Estimating money", about: "Like €4.95 + €7.80 ≈ €13", kind: "money", schemas: ["about", "enough", "round"],
      make(rng, schema, trick) {
        if (schema === "round") {
          const v = trick ? 100 * int(rng, 3, 90) + pick(rng, [50, 95, 99]) : int(rng, 250, 9999);
          return { shape: "n", terms: [v], place: v >= 2000 && rng() < 0.4 ? 1000 : 100 };
        }
        const shape = /** @type {Shape} */ (schema === "enough" ? pick(rng, ["a+b", "a+b+c"]) : pick(rng, ["a+b", "a+b+c", "a-b"]));
        if (shape === "a-b") {
          const a = pick(rng, [1000, 2000, 5000]);
          return { shape, terms: [a, price(rng, 210, a - 150, trick)] };
        }
        const k = shape === "a+b" ? 2 : 3;
        return { shape, terms: Array.from({ length: k }, () => price(rng, 150, 2500, trick)) };
      },
    },
    {
      id: "bigProducts", base: 50, strand: "muldiv", icon: "🚀", name: "Big products and quotients", about: "Like 48 × 21 ≈ 1,000", kind: "whole", schemas: ["about", "check"],
      make(rng) {
        if (rng() < 0.5) {
          if (rng() < 0.5) return { shape: "a×b", terms: [notRound(rng, 12, 99), notRound(rng, 12, 99)] };
          const d = int(rng, 3, 9), big = notRound(rng, 101, 999);
          return { shape: "a×b", terms: rng() < 0.5 ? [d, big] : [big, d] };
        }
        if (rng() < 0.5) { const b = int(rng, 3, 9); return { shape: "a÷b", terms: [notRound(rng, 1001, 9999), b] }; }
        const b = notRound(rng, 11, 49);
        return { shape: "a÷b", terms: [notRound(rng, b * 8, 999), b] };
      },
    },
    {
      id: "big", base: 64, strand: "addsub", icon: "🏙️", name: "Estimating big numbers", about: "Like 4,586 + 2,739 ≈ 7,000", kind: "whole", schemas: ["about", "enough", "check", "round"],
      make(rng, schema, trick) {
        if (schema === "round") {
          const v = trick ? trickyRound(rng, 1000, 10001, 99999) : notRound(rng, 10001, 99999);
          return { shape: "n", terms: [v], place: 1000 };
        }
        const shape = /** @type {Shape} */ (schema === "enough" ? pick(rng, ["a+b", "a+b+c"]) : pick(rng, ["a+b", "a+b+c", "a-b"]));
        if (shape === "a+b") return { shape, terms: [notRound(rng, 1001, 9999), notRound(rng, 1001, 9999)] };
        if (shape === "a+b+c") return { shape, terms: [notRound(rng, 1001, 9999), notRound(rng, 1001, 9999), notRound(rng, 1001, 9999)] };
        const a = notRound(rng, 3001, 9999);
        return { shape, terms: [a, notRound(rng, 1001, a - 600)] };
      },
    },
    {
      id: "mixed", base: 72, strand: "muldiv", icon: "🧠", name: "Two operations", about: "Like 58 ÷ 3 + 22 ≈ 40", kind: "whole", schemas: ["about", "check"],
      make(rng) {
        const shape = pick(rng, /** @type {Shape[]} */ (["a÷b+c", "a×b+c", "a×b-c", "(a+b)÷c"]));
        if (shape === "a÷b+c") { const b = int(rng, 3, 9); return { shape, terms: [notRound(rng, b * 11, b * 99), b, notRound(rng, 12, 89)] }; }
        if (shape === "a×b+c") return { shape, terms: [int(rng, 3, 30), notRound(rng, 21, 69), notRound(rng, 12, 999)] };
        if (shape === "a×b-c") { const a = int(rng, 6, 40), b = notRound(rng, 11, 59); return { shape, terms: [a, b, notRound(rng, 12, Math.floor(a * b / 2))] }; }
        return { shape, terms: [notRound(rng, 101, 999), notRound(rng, 101, 999), int(rng, 3, 9)] };
      },
    },
  ];

  const familyById = (/** @type {string} */ id) => FAMILIES.find((f) => f.id === id);

  /** @type {Record<string, { add: number, name: string, modes: Mode[] }>} */
  const SCHEMAS = {
    round: { add: 0, name: "Round a number", modes: ["choose", "type"] },
    about: { add: 2, name: "About how many?", modes: ["far", "double", "near", "type"] },
    enough: { add: 6, name: "Is there enough?", modes: ["choose"] },
    check: { add: 8, name: "Is the answer about right?", modes: ["choose"] },
  };

  /** How much a mode adds to the difficulty. */
  const MODE_ADD = { far: 0, double: 5, near: 10, type: 16, choose: 0 };

  // ---------------------------------------------------------------- calculations

  /** The exact value of a shape. @param {Shape} shape @param {number[]} t */
  function evaluate(shape, t) {
    const [a, b, c] = t;
    switch (shape) {
      case "n": return a;
      case "a+b": return a + b;
      case "a+b+c": return a + b + c;
      case "a-b": return a - b;
      case "a×b": return a * b;
      case "a÷b": return a / b;
      case "a÷b+c": return a / b + c;
      case "a×b+c": return a * b + c;
      case "a×b-c": return a * b - c;
      case "(a+b)÷c": return (a + b) / c;
      default: throw new Error(`unknown shape ${shape}`);
    }
  }

  /** The calculation as parts: "58 ÷ 3 + 22". @param {Shape} shape @param {number[]} terms @param {Unit} unit @returns {Part[]} */
  function expression(shape, terms, unit) {
    const u = (/** @type {number} */ i) => St.numberUnit(shape, i, unit === "km" ? "count" : unit);
    const n = (/** @type {number} */ i) => ({ n: terms[i], unit: u(i) });
    switch (shape) {
      case "n": return [n(0)];
      case "a+b": return [n(0), " + ", n(1)];
      case "a+b+c": return [n(0), " + ", n(1), " + ", n(2)];
      case "a-b": return [n(0), " − ", n(1)];
      case "a×b": return [n(0), " × ", n(1)];
      case "a÷b": return [n(0), " ÷ ", n(1)];
      case "a÷b+c": return [n(0), " ÷ ", n(1), " + ", n(2)];
      case "a×b+c": return [n(0), " × ", n(1), " + ", n(2)];
      case "a×b-c": return [n(0), " × ", n(1), " − ", n(2)];
      case "(a+b)÷c": return ["(", n(0), " + ", n(1), ") ÷ ", n(2)];
      default: return [];
    }
  }

  /** Round to `sf` significant figures (numbers under 10 stay). @param {number} n @param {number} sf */
  function roundSf(n, sf) {
    if (n < 10) return n;
    const unit = Math.max(1, N.leadingUnit(n) / Math.pow(10, sf - 1));
    return N.roundTo(n, unit);
  }

  /**
   * Zoom's way: round the numbers to friendly ones (to `sf` significant figures; money to
   * euros), then calculate. Divisions use compatible numbers: 58 ÷ 3 -> 60 ÷ 3.
   * @param {Shape} shape @param {number[]} t @param {Unit} unit @param {number} sf
   * @returns {{ terms: number[], value: number }}
   */
  function planFor(shape, t, unit, sf) {
    const r = (/** @type {number} */ v, /** @type {number} */ i) => {
      const u = St.numberUnit(shape, i, unit);
      if (u === "money") return sf === 1 ? roundSf(v, 1) : N.roundTo(v, 100); // money: to the euro
      return roundSf(v, sf);
    };
    /** divide compatibly: the divisor rounded (if big), the dividend to a nearby multiple of it */
    const compatible = (/** @type {number} */ a, /** @type {number} */ d) => {
      const dd = d <= 12 ? d : roundSf(d, 1);
      const q = a / dd;
      const qq = q < 10 ? Math.max(1, Math.round(q)) : roundSf(q, sf);
      return [qq * dd, dd];
    };
    let terms;
    switch (shape) {
      case "a÷b": terms = compatible(t[0], t[1]); break;
      case "a÷b+c": terms = [...compatible(t[0], t[1]), r(t[2], 2)]; break;
      case "(a+b)÷c": {
        const s = r(t[0], 0) + r(t[1], 1);
        const [ss, c] = compatible(s, t[2]);
        // show the two rounded numbers, adjusted so they make the compatible total
        const a = r(t[0], 0);
        terms = [a, ss - a, c];
        break;
      }
      default: terms = t.map(r);
    }
    return { terms, value: evaluate(shape, terms) };
  }

  /** The option nearest a value (by distance). @param {number[]} values @param {number} v */
  const nearest = (values, v) => values.reduce((best, o) => (Math.abs(o - v) < Math.abs(best - v) ? o : best), values[0]);

  /**
   * Is `v` clearly nearest to `target` among `values`? (the next best is at least 1.6 times as far)
   * @param {number[]} values @param {number} target @param {number} v
   */
  function clearlyNearest(values, target, v) {
    const d = values.map((o) => Math.abs(o - v)).sort((a, b) => a - b);
    return nearest(values, v) === target && d[1] >= 1.6 * d[0] + 1e-9;
  }

  /**
   * The options for an "about" question, with the right one, or null if these numbers make a
   * muddled question (the exact answer nearly halfway between two options).
   * @param {number} exact @param {Mode} mode @param {Rng} rng @returns {{ options: number[], right: number } | null}
   */
  function aboutOptions(exact, mode, rng) {
    const right = N.roundLeading(exact);
    const u = N.leadingUnit(exact);
    let options;
    if (mode === "far") options = right >= 10 ? [right / 10, right, right * 10, right * 100] : [right, right * 10, right * 100, right * 1000];
    else if (mode === "double") options = [right / 2, right, right * 2, right * 4];
    else if (mode === "near") {
      const at = pick(rng, [1, 2]);
      options = [right - at * u, right - (at - 1) * u, right + (2 - at) * u, right + (3 - at) * u].map((o) => Math.max(o, 0));
      if (!options.includes(right)) options = [right - u, right, right + u, right + 2 * u];
    } else return { options: [], right };
    options = options.filter((o) => o > 0 && Number.isInteger(o));
    if (new Set(options).size !== options.length || options.length < (mode === "near" ? 3 : 4)) return null;
    if (!clearlyNearest(options, right, exact)) return null;
    return { options: options.sort((a, b) => a - b), right };
  }

  // ---------------------------------------------------------------- making a problem

  /**
   * Contexts that can tell this problem with these numbers.
   * @param {string} schema @param {Shape} shape @param {Family} fam @param {number[]} terms @param {number} result
   */
  function contextsFor(schema, shape, fam, terms, result) {
    return St.CONTEXTS.filter((c) => {
      if (!c.shapes.includes(shape) || !St.templateFor(c, schema, shape)) return false;
      if ((fam.kind === "money") !== (c.unit === "money")) return false;
      const values = [...terms, Math.round(result)];
      if (Math.max(...values) > c.max || Math.min(...terms) < (c.min || 0)) return false;
      const ranges = (c.ranges && c.ranges[shape]) || {};
      return ["a", "b", "c"].every((k, i) => {
        const r = ranges[/** @type {"a" | "b" | "c"} */ (k)];
        return !r || i >= terms.length || (terms[i] >= r[0] && terms[i] <= r[1]);
      });
    });
  }

  /**
   * The problem for a spec (always the same for the same spec).
   * @param {Spec} spec @returns {Problem}
   */
  function makeProblem(spec) {
    const fam = familyById(spec.family);
    const schema = SCHEMAS[spec.schema];
    if (!fam) throw new Error(`unknown family ${spec.family}`);
    if (!schema || !fam.schemas.includes(spec.schema)) throw new Error(`${spec.family} has no ${spec.schema} problems`);
    if (!schema.modes.includes(spec.mode)) throw new Error(`${spec.schema} has no mode ${spec.mode}`);
    const rng = N.rngFrom(spec.seed);
    const unit0 = fam.kind === "money" ? "money" : "count";

    for (let attempt = 0; attempt < 80; attempt++) {
      const made = fam.make(rng, spec.schema, spec.trick);
      const { shape, terms } = made;
      const exact = evaluate(shape, terms);
      if (!(exact > 1)) continue;
      /** @type {Problem["answer"]} */
      let answer;
      /** @type {number[]} */
      let optionValues = [];
      /** @type {Problem["flags"]} */
      const flags = {};
      let budget, claim, plan = planFor(shape, terms, unit0, 1);
      let result = exact;

      if (spec.schema === "round") {
        const place = /** @type {number} */ (made.place);
        const v = terms[0];
        const r = N.roundTo(v, place);
        if (r === v || r === 0) continue;
        flags.halfway = v % place === place / 2;
        flags.nines = Math.floor(v / (place * 10)) !== Math.floor(r / (place * 10));
        plan = { terms: [r], value: r };
        answer = { kind: "number", value: r, tolerance: 0, also: [] };
        if (spec.mode === "choose") {
          const other = r > v ? r - place : r + place;
          const pool = [other, N.roundTo(v, place / 10), N.roundTo(v, place * 10), r + 2 * place, r - 2 * place, Math.floor(v / place) * place]
            .filter((o) => o > 0 && o !== r && o !== v);
          optionValues = [r, ...[...new Set(pool)].slice(0, 3)];
          if (optionValues.length < 4) continue;
        }
      } else if (spec.schema === "about" || spec.schema === "check") {
        // Zoom's way must land where the exact answer does
        const opts = aboutOptions(exact, spec.schema === "check" ? "far" : spec.mode, rng);
        if (!opts) continue;
        let ok = false;
        // one significant figure, or two when every number is big enough for that to still
        // be rounding (48 stays 48 at two figures: no help)
        const sfs = terms.every((t) => t >= 100 || t < 10) ? [1, 2] : [1];
        for (const sf of sfs) {
          const p = planFor(shape, terms, unit0, sf);
          const fine = spec.mode === "type" || spec.schema === "check"
            ? N.off(p.value, exact) <= 0.15
            : nearest(opts.options, p.value) === opts.right;
          if (fine) { plan = p; ok = true; break; }
        }
        if (!ok) continue;
        // a tip that rounds nothing teaches nothing (108 ÷ 9 is exact: not an estimating problem)
        if (plan.terms.every((t, k) => t === terms[k])) continue;
        if (spec.schema === "about") {
          // typed: any estimate within 15% (Zoom's own estimate always counts)
          answer = spec.mode === "type"
            ? { kind: "number", value: Math.round(plan.value), tolerance: 0.15, also: [Math.round(plan.value)] }
            : { kind: "number", value: opts.right, tolerance: 0, also: [] };
          optionValues = opts.options;
        } else {
          const verdict = pick(rng, ["right", "big", "small"]);
          claim = verdict === "right" ? Math.round(exact) : verdict === "big" ? Math.round(exact * 10) : Math.round(exact / 10);
          if (verdict === "small" && claim < 2) continue;
          answer = { kind: "choice", key: verdict };
        }
      } else {
        // enough: a limit a little above or below the total
        const yes = rng() < 0.5;
        const m = spec.trick ? 0.03 + rng() * 0.05 : 0.06 + rng() * 0.2;
        const rough = exact * (yes ? 1 + m : 1 - m);
        budget = N.roundTo(rough, Math.max(1, N.leadingUnit(rough) / 10));
        if (fam.kind === "money") budget = N.roundTo(rough, rough >= 2000 ? 500 : 100);
        if (budget === exact) continue;
        const margin = N.off(exact, budget);
        if (margin < 0.02) continue;
        // rounding each amount must tell the same story
        const p = planFor(shape, terms, unit0, 2);
        if ((p.value <= budget) !== (exact <= budget) || N.off(p.value, budget) < 0.01) continue;
        plan = p;
        flags.tight = margin < 0.08;
        answer = { kind: "choice", key: exact <= budget ? "yes" : "no" };
        result = Math.max(exact, budget);
      }

      const contexts = contextsFor(spec.schema, shape, fam, terms, result);
      if (!contexts.length) continue;
      const ctx = pick(rng, contexts);

      /** @type {{ at: number, n: number } | null} */
      let extra = null;
      if (spec.extra) {
        const at = int(rng, 0, ctx.extras.length - 1);
        const ex = ctx.extras[at];
        const used = new Set([...terms, budget, claim, Math.round(exact)]);
        for (let i = 0; i < 50 && !extra; i++) {
          let v = int(rng, ex.range[0], ex.range[1]);
          if (ex.unit === "money") v = Math.max(5, Math.round(v / 5) * 5);
          if (!used.has(v) && v > 1) extra = { at, n: v };
        }
      }
      const story = St.tell({ schema: spec.schema, shape, context: ctx, terms, budget, place: made.place, claim, extra, rng });
      const unit = ctx.unit;
      const label = (/** @type {number} */ v) => [{ n: v, unit }];
      /** @type {Option[]} */
      let options = [];
      if (spec.schema === "enough") {
        const [yesL, noL] = story.yesNo || ["Yes", "No"];
        options = [{ key: "yes", label: [yesL] }, { key: "no", label: [noL] }];
      } else if (spec.schema === "check") {
        options = [{ key: "right", label: ["Yes, about right"] }, { key: "big", label: ["No, much too big"] }, { key: "small", label: ["No, much too small"] }];
      } else if (optionValues.length && spec.mode !== "type") {
        options = [...optionValues].sort((a, b) => a - b).map((v) => ({ key: String(v), label: label(v), value: v }));
      }
      return {
        spec: { ...spec },
        key: `${fam.id}:${shape}:${terms.join(",")}`,
        family: fam.id,
        schema: spec.schema,
        mode: spec.mode,
        shape, terms, unit, exact, plan,
        answer: /** @type {Problem["answer"]} */ (answer),
        options,
        place: made.place,
        budget, claim, flags,
        extra: extra ? { n: extra.n, unit: ctx.extras[extra.at].unit, about: story.extraAbout || "that number" } : null,
        context: ctx.id,
        story,
      };
    }
    throw new Error(`no ${spec.schema} problem for ${spec.family}`);
  }

  // ---------------------------------------------------------------- answers

  /**
   * Is this answer right? A number (typed or picked) or a choice key.
   * @param {Problem} p @param {number | string} given
   */
  function isRight(p, given) {
    const a = p.answer;
    if (a.kind === "choice") return given === a.key;
    const g = typeof given === "string" ? Number(given) : given;
    if (!isFinite(g)) return false;
    if (a.tolerance > 0) return a.also.includes(g) || N.off(g, p.exact) <= a.tolerance;
    return g === a.value;
  }

  // ---------------------------------------------------------------- difficulty

  const DIFFICULTY = { threeNumbers: 3, takeAway: 2, tricky: 3, tight: 5, extra: 6 };

  /** @param {Problem} p @returns {Record<string, number>} */
  function difficultyParts(p) {
    const fam = /** @type {Family} */ (familyById(p.family));
    /** @type {Record<string, number>} */
    const parts = { base: fam.base };
    const story = SCHEMAS[p.schema].add;
    if (story) parts.story = story;
    const mode = p.schema === "round" ? (p.mode === "type" ? 5 : 0) : MODE_ADD[p.mode];
    if (mode) parts.mode = mode;
    if (p.terms.length === 3) parts.numbers = DIFFICULTY.threeNumbers;
    if (p.shape === "a-b") parts.takeAway = DIFFICULTY.takeAway;
    if (p.flags.halfway || p.flags.nines) parts.tricky = DIFFICULTY.tricky;
    if (p.flags.tight) parts.tight = DIFFICULTY.tight;
    if (p.extra) parts.extra = DIFFICULTY.extra;
    parts.total = Math.min(100, Object.values(parts).reduce((t, v) => t + v, 0));
    return parts;
  }
  const difficultyOf = (/** @type {Problem} */ p) => difficultyParts(p).total;

  // ---------------------------------------------------------------- words

  const u = (/** @type {Problem} */ p) => (p.unit === "km" ? "count" : p.unit);
  /** A number with the problem's unit (km without "km"). @param {Problem} p @param {number} v @returns {Part} */
  const num = (p, v) => ({ n: v, unit: u(p) });

  /**
   * The exact value as the child would write it: money to the cent, a whole number as it is,
   * otherwise to one decimal place (58 ÷ 3 + 22 = 41.3). @param {Problem} p @returns {Part}
   */
  function exactPart(p) {
    if (p.unit === "money") return num(p, Math.round(p.exact));
    if (Number.isInteger(p.exact)) return num(p, p.exact);
    const tenths = Math.round(p.exact * 10);
    return tenths % 10 === 0 ? num(p, tenths / 10) : `${N.grouped(Math.floor(tenths / 10))}.${tenths % 10}`;
  }

  const PLACE_DIGIT = { 10: "ones", 100: "tens", 1000: "hundreds" };

  /**
   * Zoom's tip for the problem (the way, not the answer).
   * @param {Problem} p @returns {Part[]}
   */
  function tip(p) {
    if (p.schema === "round") {
      const place = /** @type {number} */ (p.place);
      const lo = Math.floor(p.terms[0] / place) * place;
      return ["Zoom's trick: ", num(p, p.terms[0]), " is between ", num(p, lo), " and ", num(p, lo + place), ". The halfway point is ",
        num(p, lo + place / 2), ". Which round number is nearer?"];
    }
    const rounded = expression(p.shape, p.plan.terms, p.unit);
    if (p.schema === "enough") return ["Zoom's trick: round each number, then add them up: ", ...rounded, ". Is that more or less than ", num(p, /** @type {number} */ (p.budget)), "?"];
    if (p.schema === "check") return ["Zoom's trick: estimate it yourself first. Round the numbers: ", ...rounded, "."];
    return ["Zoom's trick: round the numbers first: ", ...rounded, ". That's easy to work out!"];
  }

  /**
   * The whole answer, explained (after "Show me", and under the story once solved).
   * @param {Problem} p @returns {Part[]}
   */
  function explain(p) {
    if (p.schema === "round") {
      const place = /** @type {number} */ (p.place);
      const v = p.terms[0];
      const lo = Math.floor(v / place) * place;
      const r = /** @type {{ value: number }} */ (p.answer).value;
      if (p.flags.halfway) return [num(p, v), " is exactly halfway between ", num(p, lo), " and ", num(p, lo + place), ", and halfway rounds up: ", num(p, r), "."];
      return [num(p, v), " is between ", num(p, lo), " and ", num(p, lo + place), ". It is nearer to ", num(p, r), "."];
    }
    const rounded = expression(p.shape, p.plan.terms, p.unit);
    const planValue = num(p, Math.round(p.plan.value));
    if (p.schema === "about") {
      return [...rounded, " = ", planValue, ", so about ", num(p, /** @type {{ value: number }} */ (p.answer).value), ". (Exactly: ",
        ...expression(p.shape, p.terms, p.unit), " = ", exactPart(p), ")"];
    }
    if (p.schema === "enough") {
      const b = num(p, /** @type {number} */ (p.budget));
      const yes = /** @type {{ key: string }} */ (p.answer).key === "yes";
      return ["About ", ...rounded, " = ", planValue, ". That's ", yes ? "less" : "more", " than ", b, ", so ", yes ? "yes, there is enough." : "no, there isn't enough."];
    }
    const key = /** @type {{ key: string }} */ (p.answer).key;
    return ["About ", ...rounded, " = ", planValue, ". ", num(p, /** @type {number} */ (p.claim)), key === "right" ? " is about right." : key === "big" ? " is about ten times too big." : " is about ten times too small."];
  }

  /**
   * What a wrong answer most likely means, with a sentence for the child.
   * @param {Problem} p @param {number | string} given @param {{ detailed?: boolean }} [opts]
   * @returns {{ id: string, why: Part[] }}
   */
  function diagnose(p, given, { detailed = true } = {}) {
    if (p.schema === "enough") return { id: "enough", why: ["Not this time. ", ...explain(p)] };
    if (p.schema === "check") {
      return { id: "check", why: ["Hmm, look again. ", ...tip(p), " Then compare it with ", num(p, /** @type {number} */ (p.claim)), "."] };
    }
    const g = Number(given);
    if (p.schema === "round") {
      const place = /** @type {number} */ (p.place);
      const v = p.terms[0];
      const r = /** @type {{ value: number }} */ (p.answer).value;
      const other = r > v ? r - place : r + place;
      if (g === v) return { id: "exact", why: ["That's the exact number! Rounding makes it a round number, easier to remember."] };
      if (g === other) {
        if (p.flags.halfway) return { id: "halfway", why: [num(p, v), " is exactly halfway, and halfway numbers round up."] };
        const digit = Math.floor((v % place) / (place / 10));
        const name = p.unit === "money" ? (place === 100 ? "ten-cents" : "euros") : /** @type {Record<number, string>} */ (PLACE_DIGIT)[place];
        return { id: "direction", why: [`Look at the ${name} digit: ${digit}. `, digit >= 5 ? "That's 5 or more, so round up." : "That's less than 5, so round down."] };
      }
      if (g === N.roundTo(v, place / 10) || g === N.roundTo(v, place * 10)) {
        return { id: "place", why: [`That's rounded to a different place. The question asks for the nearest ${St.placeWord(place, p.unit)}.`] };
      }
      return { id: "other", why: detailed ? ["Not quite. ", ...tip(p)] : ["Not quite! Which round number is it nearest to?"] };
    }
    // about: the wrong operation (or half the job) first, it says the most
    const wrong = wrongOps(p).find((w) => N.off(g, w.value) <= 0.1 && N.off(g, p.exact) > 0.15);
    if (wrong) return { id: wrong.id, why: [wrong.why, " ", ...(detailed ? tip(p) : [])] };
    const ratio = g / p.exact;
    if (ratio >= 5 && ratio <= 20) return { id: "tooBig", why: ["Count the zeros! Your estimate is about ten times too big."] };
    if (ratio >= 0.05 && ratio <= 0.2) return { id: "tooSmall", why: ["Count the zeros! Your estimate is about ten times too small."] };
    if (ratio >= 1.7 && ratio <= 2.6) return { id: "twice", why: ["That's about twice as much as it should be. ", ...(detailed ? tip(p) : [])] };
    if (ratio >= 0.38 && ratio <= 0.6) return { id: "half", why: ["That's only about half of it. ", ...(detailed ? tip(p) : [])] };
    if (N.off(g, p.exact) <= 0.6) {
      return { id: "close", why: ["Close, but not close enough. ", ...(detailed ? tip(p) : ["Round the numbers a little more carefully."])] };
    }
    return { id: "other", why: detailed ? ["Not quite. ", ...tip(p)] : ["Not quite! Round the numbers first, then work it out."] };
  }

  /**
   * Answers you'd get with the wrong operation, or by stopping halfway (for the feedback).
   * @param {Problem} p @returns {{ id: string, value: number, why: string }[]}
   */
  function wrongOps(p) {
    const [a, b, c] = p.terms;
    switch (p.shape) {
      case "a+b": return [{ id: "wrongOp", value: Math.abs(a - b), why: "It looks like you took away. The story puts things together: add." }];
      case "a+b+c": return [{ id: "missed", value: a + b, why: "It looks like you left one number out. Add all three!" }, { id: "missed", value: b + c, why: "It looks like you left one number out. Add all three!" }];
      case "a-b": return [{ id: "wrongOp", value: a + b, why: "It looks like you added. The story takes away." }];
      case "a×b": return [{ id: "wrongOp", value: a + b, why: "It looks like you added. Equal groups: multiply." }];
      case "a÷b": return [{ id: "wrongOp", value: a * b, why: "It looks like you multiplied. Sharing out: divide." }, { id: "wrongOp", value: a - b, why: "It looks like you took away. Sharing out: divide." }];
      case "a÷b+c": return [{ id: "half", value: a / b, why: "That's only the first part! Now add the rest." }];
      case "a×b+c": return [{ id: "half", value: a * b, why: "That's only the first part! Now add the rest." }];
      case "a×b-c": return [{ id: "half", value: a * b, why: "That's only the first part! Now take away the rest." }];
      case "(a+b)÷c": return [{ id: "half", value: a + b, why: "That's only the first part! Now share it out." }];
      default: return [];
    }
  }

  // ---------------------------------------------------------------- the number line

  /**
   * The number line for a problem: where a number sits between two round numbers (round),
   * where the exact answer sits among the options (about, once shown), or the total against
   * the limit (enough, once shown). null when a line wouldn't help (options ten times apart).
   * @param {Problem} p @param {boolean} reveal @returns {LineModel | null}
   */
  function numberLine(p, reveal) {
    const fmt = (/** @type {number} */ v) => N.format(v, p.unit);
    if (p.schema === "round") {
      const place = /** @type {number} */ (p.place);
      const v = p.terms[0];
      const lo = Math.floor(v / place) * place;
      const ticks = [];
      for (let i = 0; i <= 10; i++) {
        const value = lo + (i * place) / 10;
        ticks.push({ value, label: i === 0 || i === 10 ? fmt(value) : "", major: i === 0 || i === 10 || i === 5 });
      }
      /** @type {LineModel["marks"]} */
      const marks = [{ value: v, label: fmt(v), kind: "given" }];
      if (reveal) marks.push({ value: /** @type {{ value: number }} */ (p.answer).value, label: fmt(/** @type {{ value: number }} */ (p.answer).value), kind: "answer" });
      return { from: lo, to: lo + place, unit: p.unit, ticks, marks, halfway: lo + place / 2 };
    }
    if (!reveal) return null;
    if (p.schema === "enough") {
      const budget = /** @type {number} */ (p.budget);
      const top = Math.max(budget, p.exact) * 1.15;
      const step = N.leadingUnit(top);
      const ticks = [];
      for (let v = 0; v <= top; v += step) ticks.push({ value: v, label: fmt(v), major: true });
      return {
        from: 0, to: top, unit: p.unit, ticks, halfway: null,
        marks: [{ value: budget, label: `limit ${fmt(budget)}`, kind: "limit" }, { value: p.exact, label: `total ${fmt(p.exact)}`, kind: "total" }],
      };
    }
    if (p.schema !== "about" || p.mode === "far") return null;
    const values = p.options.length ? p.options.map((o) => /** @type {number} */ (o.value)) : [/** @type {{ value: number }} */ (p.answer).value];
    const lo = Math.min(...values, p.exact), hi = Math.max(...values, p.exact);
    const pad = (hi - lo) * 0.12 || hi * 0.1;
    return {
      from: Math.max(0, lo - pad), to: hi + pad, unit: p.unit, halfway: null,
      ticks: values.map((v) => ({ value: v, label: fmt(v), major: true })),
      marks: [{ value: p.exact, label: `exactly ${St.plain([exactPart(p)])}`, kind: "exact" }],
    };
  }

  // ---------------------------------------------------------------- stages of help

  /**
   * What a stage of help (SUPPORT in ../../shared/adaptive.js) shows: Zoom's trick from the
   * start (guided), on 💡 (hints), or not at all (on my own). The answer itself is picked or
   * typed as the problem's mode says.
   * @param {number} support
   */
  function hintsFor(support) {
    return { tip: support === 0 ? "shown" : support === 1 ? "button" : "none", detailed: support <= 1 };
  }

  const api = {
    FAMILIES, SCHEMAS, MODE_ADD, DIFFICULTY,
    familyById, evaluate, expression, planFor, roundSf, aboutOptions, makeProblem, isRight,
    difficultyParts, difficultyOf, tip, explain, diagnose, wrongOps, numberLine, hintsFor, nearest,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESProblems = api; // browser
  }
})();
