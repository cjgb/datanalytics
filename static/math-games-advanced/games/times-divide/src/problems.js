/**
 * The problems: number levels (FAMILIES), story types (SCHEMAS), trick tips, the difficulty
 * score, answer choices, and what a wrong answer most likely means.
 *
 * A problem is n equal groups of s (src/stories.js): the total is n × s, and a problem with a
 * remainder adds r (less than what it is divided by). The story type decides what the child
 * is given and what they must find:
 *   multiplying: the total of equal groups, of rows, or "k times as many";
 *   dividing: a share, how many groups, the smaller amount ("that is 4 times as many as…"),
 *   how many times as many; and, with a remainder, what is left over, how many are needed
 *   (one more for the leftovers: 130 children, buses of 40 -> 4 buses) or how many full ones
 *   (€20, comics at €3.50 -> 5 comics).
 *
 * FAMILIES are the number levels, from the tables of 2, 5 and 10 up to the CALCULATOR
 * missions, where the game says to use one: at that level the skill is choosing × or ÷ and
 * making sense of the answer (a calculator says 3.25 for 130 ÷ 40; you can't hire 3.25 buses).
 * Trick numbers (× 5 is half of × 10, × 9 is × 10 minus one more, × 25, × 50…) come up often,
 * and their tip shows the idea, not the answer.
 *
 * A problem comes from a small `spec` ({ family, seed, schema, extra, trick }): the same spec
 * always gives the same problem. Pure logic, no page code. A classic <script> in the browser
 * (global `TDProblems`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("./stories.js").Part} Part */
/** @typedef {import("./stories.js").Story} Story */
/** @typedef {import("./stories.js").Context} Context */
/** @typedef {"×" | "÷"} Op */
/** @typedef {{ a: number, b: number }} Factors  two numbers to multiply (money: a is the count, b the amount) */
/**
 * @typedef {object} Family
 * @property {string} id
 * @property {number} base
 * @property {string} icon
 * @property {string} name
 * @property {string} about
 * @property {"whole" | "money"} kind
 * @property {boolean} [calculator]   the game says to use a calculator
 * @property {"b"} [divideBy]   dividing: always by the second number (96 ÷ 4, never 96 ÷ 24)
 * @property {(rng: Rng, op: Op, trick: boolean) => Factors} make
 */
/**
 * @typedef {object} Schema
 * @property {"groups" | "times"} kind
 * @property {Op} op
 * @property {number} add     difficulty on top of the numbers
 * @property {string} name
 * @property {"left" | "up" | "down"} [rem]   a story with a remainder: what the question asks
 */
/**
 * @typedef {object} Spec
 * @property {string} family
 * @property {string} seed
 * @property {string} schema
 * @property {boolean} extra
 * @property {boolean} trick   lean towards trick numbers
 */
/**
 * @typedef {object} Problem
 * @property {Spec} spec
 * @property {string} key
 * @property {string} family
 * @property {string} schema
 * @property {Op} op
 * @property {Unit} unit         the unit of the story's sizes and totals
 * @property {Unit} answerUnit   the unit of the answer (a number of boxes is a count, even in a money story)
 * @property {number} n          the number of groups (or rows, or times)
 * @property {number} s          the size of a group (or the smaller amount)
 * @property {number} t          the total (n × s, plus the remainder)
 * @property {number} r          the remainder (0: none)
 * @property {number} x          the calculation: x op y (x ÷ y = quotient r remainder)
 * @property {number} y
 * @property {number} quotient
 * @property {number} answer
 * @property {"size" | "groups" | null} by   story types with a remainder: divided by the size, or by the groups
 * @property {{ n: number, unit: Unit, about: string } | null} extra
 * @property {string} context
 * @property {boolean} calculator
 * @property {Story} story
 */
/**
 * @typedef {object} Piece  a piece of the bar model
 * @property {number} value
 * @property {boolean} asked     what the question asks (yellow)
 * @property {boolean} hidden    not given, not asked either (shown as "?" until revealed)
 */
/**
 * @typedef {{ type: "groups", unit: Unit, count: Piece, size: Piece, total: Piece, remainder: Piece | null, rows: boolean, roundUp: boolean }
 *   | { type: "times", unit: Unit, small: Piece & { label: string }, big: Piece & { label: string }, times: Piece }} BarModel
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.TDNumbers;
  /** @type {typeof import("./stories.js")} */
  const St = node ? require("./stories.js") : globalThis.TDStories;
  const { int, pick } = N;

  // ---------------------------------------------------------------- the number levels

  /** @type {Family[]} */
  const FAMILIES = [
    {
      id: "easy", base: 0, icon: "🖐️", name: "Tables of 2, 5 and 10", about: "Like 5 × 7", kind: "whole",
      make(rng, _op, trick) {
        return { a: trick ? pick(rng, [5, 5, 10]) : pick(rng, [2, 5, 10]), b: int(rng, 2, 10) };
      },
    },
    {
      id: "tables", base: 10, icon: "🔢", name: "All the tables", about: "Like 7 × 8", kind: "whole",
      make(rng, _op, trick) {
        if (trick) return { a: pick(rng, [4, 8, 9, 9]), b: int(rng, 3, 9) };
        const hard = [6, 7, 8, 9];
        return rng() < 0.7 ? { a: pick(rng, hard), b: int(rng, 3, 9) } : { a: int(rng, 3, 5), b: int(rng, 3, 9) };
      },
    },
    {
      id: "tens", base: 20, icon: "🔟", name: "Tens and hundreds", about: "Like 30 × 4", kind: "whole",
      make(rng) {
        return rng() < 0.75 ? { a: int(rng, 2, 9), b: 10 * int(rng, 2, 9) } : { a: int(rng, 2, 5), b: 100 * int(rng, 2, 4) };
      },
    },
    {
      id: "money", base: 30, icon: "💶", name: "Euros and cents", about: "Like €3.50 × 4", kind: "money",
      make(rng, _op, trick) {
        const n = trick ? pick(rng, [4, 5, 10]) : int(rng, 2, 10);
        return { a: n, b: 25 * int(rng, 2, 40) }; // €0.50 to €10, in 25 cents
      },
    },
    {
      id: "bigger", base: 40, icon: "💪", name: "Bigger times tables", about: "Like 23 × 4", kind: "whole", divideBy: "b",
      make(rng, _op, trick) {
        const d = trick ? pick(rng, [4, 5, 9]) : int(rng, 3, 9);
        return { a: int(rng, 12, Math.min(99, Math.floor(999 / d))), b: d };
      },
    },
    {
      id: "special", base: 52, icon: "✨", name: "Times 11, 12, 15, 20, 25, 50", about: "Like 14 × 20", kind: "whole", divideBy: "b",
      make(rng) {
        const f = pick(rng, [11, 12, 15, 20, 25, 50]);
        const o = f === 25 ? 4 * int(rng, 3, 15) : f === 50 ? 2 * int(rng, 6, 30) : int(rng, 12, 49);
        return { a: o, b: f };
      },
    },
    {
      id: "twoByTwo", base: 64, icon: "🧩", name: "Two-digit numbers", about: "Like 24 × 15, 672 ÷ 4", kind: "whole", divideBy: "b",
      make(rng, op, trick) {
        if (op === "÷") {
          const d = int(rng, 3, 9);
          return { a: int(rng, Math.ceil(100 / d), Math.floor(999 / d)), b: d };
        }
        if (trick) return { a: 2 * int(rng, 6, 24), b: 5 * int(rng, 3, 9) }; // halve one, double the other
        return { a: int(rng, 12, 49), b: int(rng, 11, 29) };
      },
    },
    {
      id: "calculator", base: 80, icon: "🧮", name: "Calculator missions", about: "Like 365 × 24", kind: "whole", divideBy: "b", calculator: true,
      make(rng, op) {
        if (op === "÷") return rng() < 0.5 ? { a: int(rng, 25, 999), b: int(rng, 12, 99) } : { a: int(rng, 1000, 9999), b: int(rng, 3, 9) };
        return rng() < 0.5 ? { a: int(rng, 120, 999), b: int(rng, 12, 99) } : { a: int(rng, 1200, 9999), b: int(rng, 3, 9) };
      },
    },
  ];

  const familyById = (/** @type {string} */ id) => FAMILIES.find((f) => f.id === id);

  // ---------------------------------------------------------------- the story types

  /** @type {Record<string, Schema>} */
  const SCHEMAS = {
    "groups-total": { kind: "groups", op: "×", add: 0, name: "Equal groups: the total" },
    "array-total": { kind: "groups", op: "×", add: 1, name: "Rows: the total" },
    "times-bigger": { kind: "times", op: "×", add: 6, name: "\"k times as many\"" },
    share: { kind: "groups", op: "÷", add: 3, name: "Sharing equally" },
    group: { kind: "groups", op: "÷", add: 4, name: "How many groups?" },
    "round-down": { kind: "groups", op: "÷", add: 8, rem: "down", name: "Remainder: how many full ones?" },
    "remainder-left": { kind: "groups", op: "÷", add: 9, rem: "left", name: "Remainder: how many left over?" },
    "times-factor": { kind: "times", op: "÷", add: 9, name: "How many times as many?" },
    "round-up": { kind: "groups", op: "÷", add: 10, rem: "up", name: "Remainder: how many are needed?" },
    "times-smaller": { kind: "times", op: "÷", add: 12, name: "Tricky words: \"that is k times as many as…\"" },
  };

  /** @param {Op} op */
  const schemasFor = (op) => Object.keys(SCHEMAS).filter((id) => SCHEMAS[id].op === op);

  // ---------------------------------------------------------------- making a problem

  const inRange = (/** @type {number} */ v, /** @type {[number, number]} */ [lo, hi]) => v >= lo && v <= hi;

  /** A remainder that reads well: whole euros or 50 cents when the prices are like that. @param {Rng} rng @param {number} divisor @param {Unit} unit */
  function remainderFor(rng, divisor, unit) {
    if (unit === "money") {
      for (const step of [100, 50, 25, 5]) if (divisor > step && divisor % step === 0) return step * int(rng, 1, divisor / step - 1);
      return int(rng, 1, divisor - 1);
    }
    return int(rng, 1, divisor - 1);
  }

  /**
   * What a division problem divides by: the number of shares, or the size of a group.
   * @param {string} schema @param {import("./stories.js").Template} t @param {number} n @param {number} s
   */
  function divides(schema, t, n, s) {
    if (schema === "share" || schema === "times-smaller") return n;
    if (schema === "group" || schema === "times-factor" || schema === "round-up") return s;
    return t.by === "groups" ? n : s;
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

    // numbers, and a setting they sound right in (try again with new numbers if none fits)
    /** @type {{ ctx: Context, n: number, s: number, divisor: number } | null} */
    let found = null;
    for (let attempt = 0; attempt < 40 && !found; attempt++) {
      const f = fam.make(rng, schema.op, spec.trick);
      const orders = fam.kind === "money" ? [[f.a, f.b]] : [[f.a, f.b], [f.b, f.a]];
      const options = [];
      for (const ctx of St.CONTEXTS) {
        const t = ctx.tell[spec.schema];
        if (!t || ctx.kind !== schema.kind || (fam.kind === "money") !== (ctx.unit === "money")) continue;
        for (const [n, s] of orders) {
          if (!inRange(n, ctx.groups) || !inRange(s, ctx.size)) continue;
          const divisor = schema.rem ? (t.by === "groups" ? n : s) : 0;
          if (schema.rem && divisor < 2) continue;
          // ("how many times as many" divides by the smaller amount, however big: 92 ÷ 23)
          if (fam.divideBy && schema.op === "÷" && spec.schema !== "times-factor" && divides(spec.schema, t, n, s) !== f.b) continue;
          if (n * s + (schema.rem ? divisor - 1 : 0) > ctx.max || n * s < (ctx.min || 0)) continue;
          options.push({ ctx, n, s, divisor });
        }
      }
      if (options.length) found = pick(rng, options);
    }
    if (!found) throw new Error(`no ${spec.schema} story for ${spec.family}`);
    const { ctx, n, s, divisor } = found;
    const tmpl = /** @type {import("./stories.js").Template} */ (ctx.tell[spec.schema]);
    const r = schema.rem ? remainderFor(rng, divisor, tmpl.by === "groups" ? "count" : ctx.unit) : 0;
    const t = n * s + r;

    // the calculation and the answer
    let x = 0, y = 0, quotient = 0, answer = 0;
    /** @type {Unit} */
    let answerUnit = ctx.unit;
    switch (spec.schema) {
      case "groups-total": case "array-total": case "times-bigger":
        x = n; y = s; quotient = t; answer = t; break;
      case "share": case "times-smaller":
        x = t; y = n; quotient = s; answer = s; break;
      case "group": case "times-factor":
        x = t; y = s; quotient = n; answer = n; answerUnit = "count"; break;
      case "remainder-left":
        x = t; y = divisor; quotient = tmpl.by === "groups" ? s : n; answer = r; break;
      case "round-up":
        x = t; y = s; quotient = n; answer = n + 1; answerUnit = "count"; break;
      case "round-down":
        x = t; y = divisor; quotient = tmpl.by === "groups" ? s : n; answer = quotient;
        if (tmpl.by !== "groups") answerUnit = "count";
        break;
      default:
        throw new Error(`unknown story type ${spec.schema}`);
    }

    /** @type {{ at: number, n: number } | null} */
    let extra = null;
    if (spec.extra) {
      const at = int(rng, 0, ctx.extras.length - 1);
      const ex = ctx.extras[at];
      const used = new Set([n, s, t, r, answer, x, y]);
      for (let i = 0; i < 50 && !extra; i++) {
        let v = int(rng, ex.range[0], ex.range[1]);
        if (ex.unit === "money") v = Math.max(5, Math.round(v / 5) * 5);
        if (!used.has(v) && v > 1) extra = { at, n: v };
      }
    }
    const story = St.tell({ schema: spec.schema, context: ctx, values: { n, s, t, r }, extra, rng });
    return {
      spec: { ...spec },
      key: `${fam.id}:${n}x${s}${r ? `r${r}` : ""}`,
      family: fam.id,
      schema: spec.schema,
      op: schema.op,
      unit: ctx.unit,
      answerUnit,
      n, s, t, r, x, y, quotient, answer,
      by: tmpl.by || null,
      extra: extra ? { n: extra.n, unit: ctx.extras[extra.at].unit, about: story.extraAbout || "that number" } : null,
      context: ctx.id,
      calculator: !!fam.calculator,
      story,
    };
  }

  // ---------------------------------------------------------------- difficulty

  const DIFFICULTY = {
    division: 3,    // dividing is a little harder than multiplying
    hardFact: 2,    // per factor of 6, 7, 8 or 9 in a table fact
    carry: 1.5,     // per carry in a written two-digit × one-digit (up to 2)
    extra: 6,       // a number that isn't needed: read carefully
  };

  /**
   * The score and what it is made of (the grown-up view shows the parts).
   * @param {{ family: string, schema: string, op: Op, n: number, s: number, extra: unknown }} p
   * @returns {Record<string, number>}
   */
  function difficultyParts(p) {
    const fam = /** @type {Family} */ (familyById(p.family));
    /** @type {Record<string, number>} */
    const parts = { base: fam.base };
    const story = SCHEMAS[p.schema].add;
    if (story) parts.story = story;
    if (p.op === "÷") parts.division = DIFFICULTY.division;
    if (fam.id === "easy" || fam.id === "tables") {
      const hard = [p.n, p.s].filter((v) => v >= 6 && v <= 9).length;
      if (hard) parts.facts = DIFFICULTY.hardFact * hard;
    }
    if (fam.id === "bigger") {
      const [big, small] = p.n > p.s ? [p.n, p.s] : [p.s, p.n];
      const c = Math.min(2, N.productCarries(big, small));
      if (c) parts.carries = DIFFICULTY.carry * c;
    }
    if (p.extra) parts.extra = DIFFICULTY.extra;
    parts.total = Math.min(100, Object.values(parts).reduce((t, v) => t + v, 0));
    return parts;
  }

  const difficultyOf = (/** @type {Problem} */ p) => difficultyParts(p).total;

  // ---------------------------------------------------------------- words for explanations

  /** A number token in a unit; km drop their unit inside a calculation. @param {number} n @param {Unit} unit @returns {Part} */
  const num = (n, unit) => ({ n, unit: unit === "km" ? "count" : unit });

  /** The unit of what a division divides by: a number of shares is a count; a size has the story's unit. @param {Problem} p @returns {Unit} */
  const divisorUnit = (p) => (p.schema === "share" || p.schema === "times-smaller" || p.by === "groups" ? "count" : p.unit);

  /**
   * The calculation, as parts: "6 × 8 = ?", "50 ÷ 6 = 8 r 2, so 9 buses".
   * @param {Problem} p @param {boolean} [withAnswer] @returns {Part[]}
   */
  function calculation(p, withAnswer = false) {
    if (p.op === "×") {
      return [num(p.n, "count"), " × ", num(p.s, p.unit), " = ", withAnswer ? num(p.answer, p.answerUnit) : "?"];
    }
    const dUnit = divisorUnit(p);
    const left = [num(p.x, p.unit), " ÷ ", num(p.y, dUnit), " = "];
    if (!withAnswer) return [...left, "?"];
    const quotientUnit = dUnit === "count" ? p.unit : "count";
    if (!p.r) return [...left, num(p.quotient, quotientUnit)];
    const base = [...left, num(p.quotient, quotientUnit), " r ", num(p.r, p.unit)];
    const noun = p.story.noun ? ` ${p.story.noun}` : "";
    if (p.schema === "round-up") return [...base, ", so ", num(p.answer, "count"), noun];
    if (p.schema === "round-down") return [...base, ", so ", num(p.answer, p.answerUnit), noun];
    return [...base, ", so ", num(p.answer, p.answerUnit), " left over"];
  }

  /**
   * Why the story needs this calculation, in words for the child (the "plan").
   * @param {Problem} p @returns {string}
   */
  function plan(p) {
    switch (p.schema) {
      case "groups-total": return "Equal groups: multiply how many groups there are by how many are in each.";
      case "array-total": return "Rows of the same size: multiply the number of rows by how many are in each row.";
      case "times-bigger": return `"${p.n} times as many" means multiply by ${p.n}.`;
      case "share": return "Sharing equally: divide the total by the number of shares.";
      case "group": return "How many groups fit into the total? Divide the total by the size of a group.";
      case "times-smaller": return `Careful with the words! The bigger amount is ${p.n} times the smaller one, so to find the smaller one, divide by ${p.n}.`;
      case "times-factor": return "How many times does the smaller amount fit into the bigger one? Divide the bigger one by the smaller one.";
      case "remainder-left": return "Divide, and look at what is left over: that's the answer.";
      case "round-up": return "Divide. If something is left over, you need one more!";
      case "round-down": return p.by === "groups"
        ? "Divide to share them out. What is left over can't be shared equally, so don't count it."
        : "Divide. What is left over isn't enough for one more, so don't count it.";
      default: return "";
    }
  }

  /**
   * The tip for this problem's numbers, as parts (the idea, never the answer), or null.
   * Calculator missions get the calculator tip instead.
   * @param {Problem} p @returns {Part[] | null}
   */
  function trickTip(p) {
    if (p.calculator) {
      return SCHEMAS[p.schema].rem
        ? ["🧮 Calculator mission: use a calculator for the division. If it shows a decimal (like 3.25), think what that means in the story!"]
        : ["🧮 Calculator mission: use a calculator to work it out. The hard part is choosing: × or ÷?"];
    }
    if (SCHEMAS[p.schema].rem) return null; // the plan is the tip
    const c = (/** @type {number} */ v) => num(v, "count");
    const u = (/** @type {number} */ v) => num(v, p.unit);
    if (p.op === "×") {
      if (p.unit !== "money") {
        const [round, small] = p.n % 10 === 0 && p.n >= 20 ? [p.n, p.s] : [p.s, p.n];
        if (round >= 20 && round % 10 === 0 && small < 10) {
          const k = round % 100 === 0 ? 100 : 10;
          return ["Squad trick: work out ", c(round / k), " × ", c(small), ", then make it ", k === 100 ? "a hundred" : "ten", " times bigger."];
        }
      }
      const [f, other, otherUnit] = pickFactor(p);
      if (f === null) return null;
      const o = otherUnit === "count" ? c(other) : u(other);
      const tipFor = /** @type {Record<number, Part[]>} */ ({
        2: ["Squad trick: × 2 is just doubling."],
        4: ["Squad trick: × 4 is double, then double again."],
        5: ["Squad trick: × 5 is half of × 10. Work out ", o, " × 10, then halve it."],
        8: ["Squad trick: × 8 is double, double, double."],
        9: ["Squad trick: × 9 is one less than × 10. Work out ", o, " × 10, then take away one ", o, "."],
        10: ["Squad trick: × 10 moves every digit one place to the left."],
        11: ["Squad trick: × 11 is × 10 plus one more. Work out ", o, " × 10, then add one more ", o, "."],
        12: ["Squad trick: × 12 is × 10 plus × 2. Add them together."],
        15: ["Squad trick: × 15 is × 10 plus half of that."],
        20: ["Squad trick: × 20 is × 2, then × 10."],
        25: ["Squad trick: four 25s make 100. Work out ", o, " × 100, then divide by 4."],
        50: ["Squad trick: × 50 is half of × 100. Work out ", o, " × 100, then halve it."],
      });
      if (tipFor[f]) return tipFor[f];
      return null;
    }
    // dividing
    const total = p.x, d = p.y;
    if (p.schema === "times-factor") return ["Squad trick: count up in ", u(p.s), "s, or divide. How many ", u(p.s), "s make ", u(total), "?"];
    if (p.unit !== "money" && total % 10 === 0 && d < 10 && total >= 100 && (total / 10) % d === 0) {
      return ["Squad trick: work out ", c(total / 10), " ÷ ", c(d), ", then make it ten times bigger."];
    }
    if (p.unit === "money") return null;
    if (d === 4) return ["Squad trick: ÷ 4 is halving, then halving again."];
    if (d === 5 && total % 10 === 0) return ["Squad trick: ÷ 5 is ÷ 10, then double."];
    if (d === 20) return ["Squad trick: ÷ 20 is ÷ 10, then halve."];
    if (d === 50 && total % 100 === 0) return ["Squad trick: ÷ 50 is ÷ 100, then double."];
    if (d === 25 && total % 100 === 0) return ["Squad trick: there are four 25s in every 100. Count the hundreds, then multiply by 4."];
    if (d < 10 && total >= 10 * d * 2) {
      const chunk = Math.floor(total / (10 * d)) * 10 * d;
      if (chunk < total) return ["Squad trick: split ", c(total), " into ", c(chunk), " + ", c(total - chunk), ". Both are easy to divide by ", c(d), "."];
    }
    return null;
  }

  /**
   * The factor with a trick (× 5, × 9, × 25…) and the other number, for × problems:
   * [trick factor or null, other number, other's unit]. Two-digit × one-digit numbers get split.
   * @param {Problem} p @returns {[number | null, number, Unit]}
   */
  function pickFactor(p) {
    const order = [25, 50, 20, 15, 11, 12, 9, 5, 4, 8, 10, 2];
    for (const f of order) {
      if (p.n === f) return [f, p.s, p.unit];
      if (p.unit !== "money" && p.s === f) return [f, p.n, "count"];
    }
    return [null, 0, "count"];
  }

  /**
   * A fallback tip when the numbers have no special trick: split the bigger number
   * (23 × 4 = 20 × 4 + 3 × 4), or halve one and double the other (24 × 15 = 12 × 30).
   * @param {Problem} p @returns {Part[] | null}
   */
  function splitTip(p) {
    if (p.op !== "×" || p.unit === "money" || p.calculator) return null;
    const [big, small] = p.n >= p.s ? [p.n, p.s] : [p.s, p.n];
    const c = (/** @type {number} */ v) => num(v, "count");
    // halve the even one, double the one that ends in 5 (24 × 35 = 12 × 70)
    for (const [even, five] of [[p.n, p.s], [p.s, p.n]]) {
      if (even >= 12 && five >= 11 && even % 2 === 0 && five % 5 === 0 && five % 10 !== 0) {
        return ["Squad trick: halve ", c(even), " and double ", c(five), ". ", c(even / 2), " × ", c(five * 2), " has the same answer!"];
      }
    }
    if (big >= 11 && big % 10 !== 0) {
      const tens = big - (big % 10);
      return ["Squad trick: split ", c(big), " into ", c(tens), " and ", c(big % 10), ". Work out ", c(tens), " × ", c(small), " and ", c(big % 10), " × ", c(small), ", then add."];
    }
    return null;
  }

  /** The tip to show (a trick, or a split), or null. @param {Problem} p */
  const tipFor = (p) => trickTip(p) || splitTip(p);

  // ---------------------------------------------------------------- wrong answers

  /**
   * Answers children really get, with the mistake behind each, the most telling first.
   * @param {Problem} p @returns {{ id: string, value: number }[]}
   */
  function mistakesFor(p) {
    const { n, s, t, r, x, y, answer } = p;
    /** @type {{ id: string, value: number }[]} */
    const out = [];
    const rem = SCHEMAS[p.schema].rem;
    const money = p.unit === "money";
    if (rem === "up") out.push({ id: "forgotLast", value: answer - 1 }, { id: "gaveRemainder", value: r });
    if (rem === "down") out.push({ id: "roundedUp", value: answer + 1 }, { id: "gaveRemainder", value: r });
    if (rem === "left") out.push({ id: "gaveQuotient", value: p.quotient });
    if (p.op === "×") {
      out.push({ id: "addInstead", value: money ? s + 100 * n : n + s });
      out.push({ id: "tableSlip", value: t + s }, { id: "tableSlip", value: t - s });
      if (!money) out.push({ id: "tableSlip", value: t + n }, { id: "tableSlip", value: t - n });
      if (n % 10 === 0 || s % 10 === 0) out.push({ id: "zeros", value: t * 10 }, { id: "zeros", value: t / 10 });
    } else {
      // (€20 ÷ €3.50: multiplying or subtracting two prices doesn't give a number of comics)
      const sameUnits = !(money && divisorUnit(p) === "money");
      if (p.schema === "times-factor") out.push({ id: "subInstead", value: x - y });
      if (sameUnits && x * y <= 1e7) out.push({ id: "mulInstead", value: x * y });
      if (sameUnits && p.schema !== "times-factor") out.push({ id: "subInstead", value: x - y });
      if (!rem) {
        out.push({ id: "quotientSlip", value: answer + 1 }, { id: "quotientSlip", value: answer - 1 });
        if (answer % 10 === 0 || x % 100 === 0) out.push({ id: "zeros", value: answer * 10 }, { id: "zeros", value: answer / 10 });
      }
    }
    if (p.extra && p.extra.unit === p.answerUnit) out.push({ id: "usedExtra", value: answer + p.extra.n }, { id: "usedExtra", value: answer - p.extra.n });
    const seen = new Set([answer]);
    return out.filter((m) => {
      if (!(m.value > 0) || !Number.isInteger(m.value) || seen.has(m.value)) return false;
      seen.add(m.value);
      return true;
    });
  }

  /**
   * Four answers to pick from, smallest first: the right one and three real mistakes (what
   * the remainder means, then the wrong operation, then a slip). None is a number copied from
   * the story.
   * @param {Problem} p @returns {{ value: number, id: string }[]}
   */
  function choicesFor(p) {
    const rng = N.rngFrom(p.spec.seed + ":choices");
    const story = new Set([p.x, p.y].filter((v) => v !== p.answer));
    const all = mistakesFor(p).filter((m) => !story.has(m.value));
    const first = all.filter((m) => ["forgotLast", "roundedUp", "gaveRemainder", "gaveQuotient", "addInstead", "mulInstead", "subInstead"].includes(m.id)).slice(0, 2);
    const rest = N.shuffle(rng, all.filter((m) => !first.includes(m)));
    const picked = [...first, ...rest].slice(0, 3);
    // not enough real mistakes (tiny numbers): near misses
    for (let k = 1; picked.length < 3 && k < 50; k++) {
      for (const v of [p.answer + k, p.answer - k]) {
        if (picked.length < 3 && v > 0 && v !== p.answer && !story.has(v) && !picked.some((m) => m.value === v)) picked.push({ id: "near", value: v });
      }
    }
    return [{ value: p.answer, id: "correct" }, ...picked].sort((a, b) => a.value - b.value);
  }

  /**
   * What a wrong answer most likely means, with a sentence for the child. `value` is a whole
   * number (or cents), or { decimal } when a decimal was typed for a number of things.
   * @param {Problem} p @param {number | { decimal: number }} value @param {{ detailed?: boolean }} [opts]
   * @returns {{ id: string, why: Part[] }}
   */
  function diagnose(p, value, { detailed = true } = {}) {
    const rem = SCHEMAS[p.schema].rem;
    if (typeof value !== "number") {
      const thing = p.story.noun && p.story.noun !== "times" ? p.story.noun : "of them";
      return rem
        ? { id: "decimal", why: [`You can't have ${value.decimal} ${thing}! A calculator shows what's left over as a decimal: think about what it means here. `, plan(p)] }
        : { id: "decimal", why: ["The answer is a whole number here. Check your working."] };
    }
    if (value === p.x || value === p.y || (p.extra && value === p.extra.n)) {
      return { id: "echo", why: ["That number is already in the story! The question asks for something else. Read it again."] };
    }
    const found = mistakesFor(p).find((m) => m.value === value);
    const id = found ? found.id : "";
    const c = (/** @type {number} */ v) => num(v, "count");
    switch (id) {
      case "forgotLast":
        return { id, why: ["But then ", num(p.r, p.unit), " would be left over, with nowhere to go! You need one more."] };
      case "roundedUp":
        return { id, why: [p.by === "groups" ? "Then the shares wouldn't be equal! Only count what everyone can get." : "The last one wouldn't be complete! Only count the full ones."] };
      case "gaveRemainder":
        return { id, why: ["That's what is left over. The question asks something else: read it again."] };
      case "gaveQuotient":
        return { id, why: ["That's how many fit. The question asks how many are left over."] };
      case "addInstead":
        return { id, why: ["It looks like you added. ", plan(p)] };
      case "subInstead":
        return { id, why: [p.schema === "times-factor" ? "That's how many more, not how many times as many. " : "It looks like you took away. ", plan(p)] };
      case "mulInstead":
        return { id, why: ["It looks like you multiplied. ", plan(p)] };
      case "tableSlip":
        return { id, why: [value > p.answer ? "So close! That's one group too many. " : "So close! That's one group too few. ", "Check ", c(p.n), " × ", num(p.s, p.unit), " again."] };
      case "quotientSlip":
        return { id, why: ["Nearly! Check by multiplying back: does ", num(value, p.answerUnit), " × ", num(p.y, divisorUnit(p)), " make ", num(p.x, p.unit), "?"] };
      case "zeros":
        return { id, why: ["Check the zeros! Is your answer ten times too big, or too small?"] };
      case "usedExtra":
        return { id, why: [`Careful! You don't need ${p.extra ? p.extra.about : "that number"} to answer this question.`] };
      default:
    }
    if (p.answerUnit === "money" && value === p.answer * 100) {
      return { id: "moneyPoint", why: ["Check the euros and cents! The cents go after the point, like ", { n: 1250, unit: "money" }, "."] };
    }
    return { id: "other", why: detailed ? ["Not quite. ", plan(p)] : ["Not quite! Read the story again and check your working."] };
  }

  // ---------------------------------------------------------------- the bar model

  /**
   * The bar model of a problem: equal groups along a bar (with what is left over), or a small
   * amount and a bigger one made of k copies of it. `asked` marks what the question asks;
   * `hidden` what isn't given either (a "?" until it is revealed).
   * @param {Problem} p @returns {BarModel}
   */
  function barModel(p) {
    const given = (/** @type {number} */ value) => ({ value, asked: false, hidden: false });
    const asked = (/** @type {number} */ value) => ({ value, asked: true, hidden: false });
    const hidden = (/** @type {number} */ value) => ({ value, asked: false, hidden: true });
    if (SCHEMAS[p.schema].kind === "times") {
      const [A, B] = p.story.names.length ? p.story.names : ["smaller", "bigger"];
      const is = (/** @type {string} */ sc) => (p.schema === sc ? asked : given);
      return {
        type: "times", unit: p.unit,
        small: { ...is("times-smaller")(p.s), label: A },
        big: { ...is("times-bigger")(p.t), label: B },
        times: is("times-factor")(p.n),
      };
    }
    const bar = (/** @type {Piece} */ total, /** @type {Piece} */ count, /** @type {Piece} */ size, /** @type {Piece | null} */ remainder) =>
      /** @type {BarModel} */ ({ type: "groups", unit: p.unit, total, count, size, remainder, rows: p.schema === "array-total", roundUp: p.schema === "round-up" });
    const byGroups = p.by === "groups";
    switch (p.schema) {
      case "groups-total": case "array-total": return bar(asked(p.t), given(p.n), given(p.s), null);
      case "share": return bar(given(p.t), given(p.n), asked(p.s), null);
      case "group": return bar(given(p.t), asked(p.n), given(p.s), null);
      case "remainder-left": return byGroups
        ? bar(given(p.t), given(p.n), hidden(p.s), asked(p.r))
        : bar(given(p.t), hidden(p.n), given(p.s), asked(p.r));
      case "round-up": return bar(given(p.t), asked(p.n), given(p.s), hidden(p.r));
      case "round-down": return byGroups
        ? bar(given(p.t), given(p.n), asked(p.s), hidden(p.r))
        : bar(given(p.t), asked(p.n), given(p.s), hidden(p.r));
      default: throw new Error(`no bar model for ${p.schema}`);
    }
  }

  // ---------------------------------------------------------------- stages of help

  /**
   * What a stage of help (SUPPORT in ../../shared/adaptive.js) shows, as in Plus & Minus:
   * choices (pick from four), plan, bar ("shown" | "button" | "none"), tip, detailed feedback.
   * @param {number} support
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
    familyById, schemasFor, makeProblem, difficultyParts, difficultyOf,
    calculation, plan, trickTip, splitTip, tipFor, mistakesFor, choicesFor, diagnose, barModel, hintsFor,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDProblems = api; // browser
  }
})();
