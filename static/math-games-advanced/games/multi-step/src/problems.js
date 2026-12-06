/**
 * The problems: word problems that take two or three steps, with all four operations.
 *
 * A SHAPE is a chain of steps: "a×b+c" is step 1: A × B, step 2: (step 1) + C. The child
 * gives only the final answer; with help, Atlas says how to do step 1 (as you would give a
 * hint in class), and "Show me" walks through every step with its result. A wrong answer
 * that is really the answer to an earlier step, or the result of doing one step with the
 * wrong operation, gets a reply about exactly that.
 *
 * FAMILIES are the levels: adding and taking away, multiplying then adding, putting together
 * then sharing, money, "times as many" and rates, bigger numbers, three steps, and three steps
 * with bigger numbers and money. Numbers are made so that every step works out: whole numbers,
 * nothing below zero, divisions that come out exactly.
 *
 * A problem comes from a small spec ({ family, seed, extra }): the same spec always gives the
 * same problem. Pure logic, no page code. A classic <script> in the browser (global
 * `MSProblems`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/numbers.js").Unit} Unit */
/** @typedef {import("../../../shared/numbers.js").Rng} Rng */
/** @typedef {import("./stories.js").Part} Part */
/** @typedef {import("./stories.js").Story} Story */
/** @typedef {import("./stories.js").Template} Template */
/** @typedef {"+" | "-" | "×" | "÷"} Op */
/** @typedef {[string, Op, string]} StepDef  "A", "×", "B"; "$1" is the result of step 1 */
/**
 * @typedef {object} Family
 * @property {string} id
 * @property {number} base
 * @property {string} icon
 * @property {string} name
 * @property {string} about
 * @property {string[]} shapes
 * @property {1 | 2} size       1: small numbers and the tables; 2: bigger numbers
 * @property {"count" | "money" | "any"} money
 */
/**
 * @typedef {object} Spec
 * @property {string} family
 * @property {string} seed
 * @property {boolean} extra
 */
/**
 * @typedef {object} Step
 * @property {{ n: number, unit: Unit }} left
 * @property {Op} op
 * @property {{ n: number, unit: Unit }} right
 * @property {number} result
 * @property {Unit} unit
 */
/**
 * @typedef {object} Problem
 * @property {Spec} spec
 * @property {string} key
 * @property {string} family
 * @property {string} template
 * @property {string} shape
 * @property {Record<string, number>} values
 * @property {Step[]} steps
 * @property {number} answer
 * @property {Unit} unit        the answer's unit
 * @property {{ n: number, unit: Unit, about: string } | null} extra
 * @property {Story} story
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/numbers.js")} */
  const N = node ? require("../../../shared/numbers.js") : globalThis.MA.numbers;
  /** @type {typeof import("./stories.js")} */
  const St = node ? require("./stories.js") : globalThis.MSStories;
  const { int, pick } = N;

  // ---------------------------------------------------------------- the shapes

  /** @type {Record<string, { steps: StepDef[], add: number }>} */
  const SHAPES = {
    "a+b-c": { steps: [["A", "+", "B"], ["$1", "-", "C"]], add: 0 },
    "a-b-c": { steps: [["A", "-", "B"], ["$1", "-", "C"]], add: 1 },
    "a×b+c": { steps: [["A", "×", "B"], ["$1", "+", "C"]], add: 0 },
    "a×b-c": { steps: [["A", "×", "B"], ["$1", "-", "C"]], add: 2 },
    "c-a×b": { steps: [["A", "×", "B"], ["C", "-", "$1"]], add: 3 },
    "(a+b)×c": { steps: [["A", "+", "B"], ["$1", "×", "C"]], add: 2 },
    "(a+b)÷c": { steps: [["A", "+", "B"], ["$1", "÷", "C"]], add: 3 },
    "(a-b)÷c": { steps: [["A", "-", "B"], ["$1", "÷", "C"]], add: 4 },
    "(a×b)÷c": { steps: [["A", "×", "B"], ["$1", "÷", "C"]], add: 4 },
    "a÷b×c": { steps: [["A", "÷", "B"], ["$1", "×", "C"]], add: 6 },
    "a×b+c×d": { steps: [["A", "×", "B"], ["C", "×", "D"], ["$1", "+", "$2"]], add: 0 },
    "a×b-c×d": { steps: [["A", "×", "B"], ["C", "×", "D"], ["$1", "-", "$2"]], add: 3 },
    "(a×b+c)÷d": { steps: [["A", "×", "B"], ["$1", "+", "C"], ["$2", "÷", "D"]], add: 4 },
    "e-(a×b+c)": { steps: [["A", "×", "B"], ["$1", "+", "C"], ["E", "-", "$2"]], add: 3 },
  };

  /** A price in cents: whole euros, 50 or 25 cents. @param {Rng} rng @param {number} lo @param {number} hi */
  const price = (rng, lo, hi) => 25 * int(rng, Math.ceil(lo / 25), Math.floor(hi / 25));

  /**
   * Numbers for a shape, the size of the level, with money where the template has it.
   * Returns null when the numbers don't work out (try again).
   * @param {string} shape @param {Rng} rng @param {1 | 2} size @param {(letter: string) => boolean} money
   * @returns {Record<string, number> | null}
   */
  function numbersFor(shape, rng, size, money) {
    const big = size === 2;
    const groups = () => (big ? int(rng, 11, 30) : int(rng, 2, 9));
    const each = (/** @type {string} */ L) => (money(L) ? price(rng, big ? 250 : 100, big ? 2500 : 900) : big ? int(rng, 11, 40) : int(rng, 2, 10));
    switch (shape) {
      case "a+b-c": {
        const A = big ? int(rng, 120, 650) : int(rng, 12, 60), B = big ? int(rng, 110, 399) : int(rng, 11, 39);
        return { A, B, C: big ? int(rng, 100, A + B - 50) : int(rng, 11, A + B - 8) };
      }
      case "a-b-c": {
        const A = big ? int(rng, 400, 999) : int(rng, 40, 99);
        const B = big ? int(rng, 101, Math.floor(A / 2)) : int(rng, 11, Math.floor(A / 2));
        const rest = A - B - (big ? 50 : 6);
        if (rest < (big ? 101 : 11)) return null;
        return { A, B, C: big ? int(rng, 101, rest) : int(rng, 11, rest) };
      }
      case "a×b+c": case "a×b-c": {
        const A = groups(), B = each("B");
        const C = money("C") ? price(rng, 50, 600) : big ? int(rng, 12, 200) : int(rng, 2, 20);
        if (shape === "a×b-c" && C >= A * B) return null;
        return { A, B, C };
      }
      case "c-a×b": {
        const A = big ? int(rng, 3, 9) : int(rng, 2, 6), B = each("B");
        const C = money("C") ? pick(rng, [1000, 2000, 5000, 10000]) : A * B + (big ? int(rng, 12, 99) : int(rng, 2, 20));
        // something sensible left over: at least €1, or 2 things
        return C >= A * B + (money("C") ? 100 : 2) ? { A, B, C } : null;
      }
      case "(a+b)×c": {
        const A = big ? int(rng, 12, 40) : int(rng, 5, 15), B = big ? int(rng, 12, 40) : int(rng, 5, 15);
        return { A, B, C: money("C") ? price(rng, 150, big ? 1500 : 600) : big ? int(rng, 3, 9) : int(rng, 2, 6) };
      }
      case "(a+b)÷c": {
        const C = big ? int(rng, 3, 9) : int(rng, 2, 9), total = C * (big ? int(rng, 12, 99) : int(rng, 3, 12));
        const A = int(rng, Math.ceil(total / 4), Math.floor((3 * total) / 4));
        return total - A >= 2 && A >= 2 ? { A, B: total - A, C } : null;
      }
      case "(a-b)÷c": {
        const C = big ? int(rng, 3, 12) : pick(rng, [2, 3, 4, 5, 6, 10, 12]);
        const good = C * (big ? int(rng, 12, 60) : int(rng, 3, 10));
        const B = big ? int(rng, 11, 99) : int(rng, 2, 15);
        return { A: good + B, B, C };
      }
      case "(a×b)÷c": {
        const A = big ? int(rng, 3, 12) : int(rng, 2, 6), B = big ? int(rng, 12, 30) : int(rng, 6, 12);
        const P = A * B;
        const divisors = [];
        for (let d = 2; d <= 9; d++) if (P % d === 0 && d !== A && P / d >= 2) divisors.push(d);
        return divisors.length ? { A, B, C: pick(rng, divisors) } : null;
      }
      case "a÷b×c": {
        const B = int(rng, 2, 6);
        const unit = money("A") ? price(rng, 50, big ? 800 : 400) : big ? int(rng, 12, 50) : int(rng, 2, 12);
        let C = big ? int(rng, 7, 15) : int(rng, 2, 10);
        if (C === B) C += 1;
        return { A: B * unit, B, C };
      }
      case "a×b+c×d": case "a×b-c×d": {
        const A = big ? int(rng, 3, 12) : int(rng, 2, 6), C = big ? int(rng, 3, 12) : int(rng, 2, 6);
        const B = each("B"), D = each("D");
        if (shape === "a×b-c×d" && A * B <= C * D + 1) return null;
        return { A, B, C, D };
      }
      case "(a×b+c)÷d": {
        const A = big ? int(rng, 3, 9) : int(rng, 2, 6), B = big ? int(rng, 12, 30) : int(rng, 5, 12), D = int(rng, 2, big ? 9 : 6);
        const need = (D - ((A * B) % D)) % D;
        const C = need + D * int(rng, need >= 2 ? 0 : 1, big ? 8 : 3);
        return C >= 2 ? { A, B, C, D } : null;
      }
      case "e-(a×b+c)": {
        const A = big ? int(rng, 3, 8) : int(rng, 2, 4), B = each("B"), C = money("C") ? price(rng, 100, big ? 1500 : 600) : int(rng, 2, 20);
        const cost = A * B + C;
        const E = money("E") ? [1000, 2000, 5000, 10000, 20000].find((n) => n >= cost + 100) : cost + int(rng, 5, 50);
        return E ? { A, B, C, E } : null;
      }
      default: throw new Error(`unknown shape ${shape}`);
    }
  }

  // ---------------------------------------------------------------- the levels

  /** @type {Family[]} */
  const FAMILIES = [
    { id: "addsub", base: 0, icon: "➕", name: "Add and take away", about: "Like 34 + 25 − 18", shapes: ["a+b-c", "a-b-c"], size: 1, money: "count" },
    { id: "mulplus", base: 10, icon: "✖️", name: "Multiply, then add or take away", about: "Like 4 × 6 + 5", shapes: ["a×b+c", "a×b-c", "c-a×b"], size: 1, money: "count" },
    { id: "groups", base: 20, icon: "🤝", name: "Put together, then share", about: "Like (12 + 15) ÷ 3", shapes: ["(a+b)×c", "(a+b)÷c", "(a-b)÷c", "(a×b)÷c"], size: 1, money: "count" },
    { id: "money", base: 32, icon: "💶", name: "Money in two steps", about: "Like €20 − 3 × €4.50", shapes: ["a×b+c", "c-a×b", "(a+b)×c", "a÷b×c"], size: 1, money: "money" },
    { id: "rates", base: 42, icon: "⚖️", name: "Times as many, and rates", about: "Like 6 pens for €9: how much are 4?", shapes: ["a×b-c", "a÷b×c", "(a×b)÷c"], size: 1, money: "any" },
    { id: "bigger", base: 54, icon: "💪", name: "Two steps, bigger numbers", about: "Like 345 + 278 − 199", shapes: ["a+b-c", "a-b-c", "a×b+c", "(a+b)×c", "(a+b)÷c", "(a-b)÷c", "(a×b)÷c"], size: 2, money: "any" },
    { id: "three", base: 66, icon: "🪜", name: "Three steps", about: "Like 3 × 12 + 4 × 8", shapes: ["a×b+c×d", "a×b-c×d", "(a×b+c)÷d", "e-(a×b+c)"], size: 1, money: "any" },
    { id: "threeBig", base: 78, icon: "🏔️", name: "Three steps, bigger numbers", about: "Like 14 × 23 + 9 × 35", shapes: ["a×b+c×d", "a×b-c×d", "(a×b+c)÷d", "e-(a×b+c)"], size: 2, money: "any" },
  ];

  const familyById = (/** @type {string} */ id) => FAMILIES.find((f) => f.id === id);

  /** The templates a level can use. @param {Family} fam */
  function templatesFor(fam) {
    return St.TEMPLATES.filter((t) => {
      if (!fam.shapes.includes(t.shape) || !t.sizes.includes(fam.size)) return false;
      const hasMoney = !!t.units && Object.values(t.units).includes("money");
      return fam.money === "any" || (fam.money === "money") === hasMoney;
    });
  }

  // ---------------------------------------------------------------- working it out

  /** @param {number} a @param {Op} op @param {number} b */
  function apply(a, op, b) {
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "×": return a * b;
      default: return a / b;
    }
  }

  /**
   * The steps of a problem, with their results (null if one doesn't work out: below zero,
   * or a division that doesn't come out exactly).
   * @param {Template} t @param {Record<string, number>} values @param {(defs: StepDef[]) => StepDef[]} [change]
   * @returns {Step[] | null}
   */
  function work(t, values, change = (d) => d) {
    const defs = change(SHAPES[t.shape].steps);
    /** @type {Step[]} */
    const steps = [];
    /** @type {Record<string, { n: number, unit: Unit }>} */
    const known = {};
    for (const [k, v] of Object.entries(values)) known[k] = { n: v, unit: St.unitOf(t, k) };
    for (const [i, [l, op, r]] of defs.entries()) {
      const a = known[l], b = known[r];
      if (!a || !b) return null;
      const result = apply(a.n, op, b.n);
      if (!(result > 0) || !Number.isInteger(result)) return null;
      // the unit of the result: money if either side is money (× and ÷ by a count keep it)
      const unit = op === "÷" && a.unit === "money" && b.unit === "money" ? "count" : a.unit === "money" || b.unit === "money" ? "money" : "count";
      steps.push({ left: a, op, right: b, result, unit });
      known[`$${i + 1}`] = { n: result, unit };
    }
    return steps;
  }

  // ---------------------------------------------------------------- making a problem

  /**
   * The problem for a spec (always the same for the same spec).
   * @param {Spec} spec @returns {Problem}
   */
  function makeProblem(spec) {
    const fam = familyById(spec.family);
    if (!fam) throw new Error(`unknown family ${spec.family}`);
    const rng = N.rngFrom(spec.seed);
    const templates = templatesFor(fam);
    if (!templates.length) throw new Error(`no stories for ${spec.family}`);
    for (let attempt = 0; attempt < 60; attempt++) {
      const t = pick(rng, templates);
      const values = numbersFor(t.shape, rng, fam.size, (L) => St.unitOf(t, L) === "money");
      if (!values) continue;
      if (Object.values(values).some((v) => v < 2)) continue;
      const steps = work(t, values);
      if (!steps) continue;
      const answer = steps[steps.length - 1].result;
      if (Math.max(...steps.map((s) => s.result), ...Object.values(values)) > t.max) continue;
      // the extra number must not look like any number in the story or in the working
      const used = [...Object.values(values), ...steps.map((x) => x.result)];
      /** @type {{ at: number, n: number } | null} */
      let extra = null;
      if (spec.extra && t.extras.length) {
        const at = int(rng, 0, t.extras.length - 1);
        const ex = t.extras[at];
        for (let i = 0; i < 50 && !extra; i++) {
          let v = int(rng, ex.range[0], ex.range[1]);
          if (ex.unit === "money") v = Math.max(5, Math.round(v / 5) * 5);
          if (!used.includes(v) && v !== answer && v > 1) extra = { at, n: v };
        }
      }
      const story = St.tell({ template: t, values, extra, rng });
      return {
        spec: { ...spec },
        key: `${t.id}:${Object.values(values).join(",")}`,
        family: fam.id,
        template: t.id,
        shape: t.shape,
        values,
        steps,
        answer,
        unit: steps[steps.length - 1].unit,
        extra: extra ? { n: extra.n, unit: t.extras[extra.at].unit, about: story.extraAbout || "that number" } : null,
        story,
      };
    }
    throw new Error(`no problem could be made for ${spec.family}`);
  }

  // ---------------------------------------------------------------- difficulty

  const DIFFICULTY = { division: 2, money: 2, extra: 6 };

  /** @param {Problem} p @returns {Record<string, number>} */
  function difficultyParts(p) {
    const fam = /** @type {Family} */ (familyById(p.family));
    const t = /** @type {Template} */ (St.TEMPLATES.find((x) => x.id === p.template));
    /** @type {Record<string, number>} */
    const parts = { base: fam.base };
    const shape = SHAPES[p.shape].add + (t.add || 0);
    if (shape) parts.steps = shape;
    if (p.steps.some((s) => s.op === "÷")) parts.division = DIFFICULTY.division;
    if (p.unit === "money" || p.steps.some((s) => s.unit === "money")) parts.money = DIFFICULTY.money;
    if (p.extra) parts.extra = DIFFICULTY.extra;
    parts.total = Math.min(100, Object.values(parts).reduce((a, v) => a + v, 0));
    return parts;
  }
  const difficultyOf = (/** @type {Problem} */ p) => difficultyParts(p).total;

  // ---------------------------------------------------------------- words

  const SIGN = { "+": "+", "-": "−", "×": "×", "÷": "÷" };
  /** A number token without "km": calculations show bare numbers. @param {{ n: number, unit: Unit }} v @returns {Part} */
  const bare = (v) => ({ n: v.n, unit: v.unit === "km" ? "count" : v.unit });

  /**
   * A step as a calculation: "3 × €4 = €12" (or "= ?").
   * @param {Step} s @param {boolean} withResult @returns {Part[]}
   */
  const stepCalc = (s, withResult) => [bare(s.left), ` ${SIGN[s.op]} `, bare(s.right), " = ", withResult ? bare({ n: s.result, unit: s.unit }) : "?"];

  /** Atlas's hint: how to do step 1, in words and as a calculation. @param {Problem} p @returns {Part[]} */
  function hint(p) {
    return ["Atlas's plan: ", ...p.story.steps[0], " ", ...stepCalc(p.steps[0], false)];
  }

  /** Every step, worked out (after "Show me", and under the story once solved). @param {Problem} p @returns {Part[][]} */
  function walkthrough(p) {
    return p.steps.map((s, i) => [`Step ${i + 1}: `, ...stepCalc(s, true)]);
  }

  // ---------------------------------------------------------------- wrong answers

  /** Other operations a child might use by mistake. */
  const SWAPS = { "+": ["-", "×"], "-": ["+"], "×": ["+", "÷"], "÷": ["×", "-"] };

  /**
   * Answers children really get, with the mistake behind each: stopping after an earlier step,
   * doing one step with the wrong operation, or adding up every number in the story.
   * @param {Problem} p @returns {{ id: string, value: number, step: number }[]}
   */
  function mistakesFor(p) {
    const t = /** @type {Template} */ (St.TEMPLATES.find((x) => x.id === p.template));
    /** @type {{ id: string, value: number, step: number }[]} */
    const out = [];
    p.steps.slice(0, -1).forEach((s, i) => out.push({ id: "stoppedEarly", value: s.result, step: i }));
    SHAPES[p.shape].steps.forEach((def, i) => {
      for (const op of /** @type {Op[]} */ (SWAPS[def[1]])) {
        const steps = work(t, p.values, (defs) => defs.map((d, k) => (k === i ? /** @type {StepDef} */ ([d[0], op, d[2]]) : d)));
        if (steps) out.push({ id: "stepOp", value: steps[steps.length - 1].result, step: i });
      }
    });
    // adding up every number in the story (only when they are all the same kind: euros and a
    // number of comics don't add up to anything)
    const units = new Set(Object.keys(p.values).map((k) => St.unitOf(t, k)));
    if (units.size === 1) out.push({ id: "addedAll", value: Object.values(p.values).reduce((a, b) => a + b, 0), step: 0 });
    const seen = new Set([p.answer]);
    return out.filter((m) => {
      if (!(m.value > 0) || !Number.isInteger(m.value) || seen.has(m.value)) return false;
      seen.add(m.value);
      return true;
    });
  }

  /**
   * Four answers to pick from, smallest first: the right one and three real mistakes (an
   * earlier step's answer first); never a number copied from the story.
   * @param {Problem} p @returns {{ value: number, id: string }[]}
   */
  function choicesFor(p) {
    const rng = N.rngFrom(p.spec.seed + ":choices");
    const story = new Set(Object.values(p.values));
    // (a choice nobody would pick isn't a choice: keep them within a fifth to five times the answer)
    const all = mistakesFor(p).filter((m) => !story.has(m.value) && m.value <= p.answer * 5 && m.value >= p.answer / 5);
    const first = all.filter((m) => m.id === "stoppedEarly").slice(0, 1);
    const rest = N.shuffle(rng, all.filter((m) => !first.includes(m)));
    /** @type {{ value: number, id: string }[]} */
    const picked = [...first, ...rest].slice(0, 3);
    const step = p.unit === "money" ? (p.answer >= 500 ? 100 : 25) : 1;
    for (let k = 1; picked.length < 3 && k < 60; k++) {
      for (const v of [p.answer + k * step, p.answer - k * step]) {
        if (picked.length < 3 && v > 0 && !story.has(v) && !picked.some((m) => m.value === v)) picked.push({ id: "near", value: v });
      }
    }
    return [{ value: p.answer, id: "correct" }, ...picked].sort((a, b) => a.value - b.value);
  }

  /**
   * What a wrong answer most likely means, with a sentence for the child.
   * @param {Problem} p @param {number} value @param {{ detailed?: boolean }} [opts]
   * @returns {{ id: string, why: Part[] }}
   */
  function diagnose(p, value, { detailed = true } = {}) {
    if (Object.values(p.values).includes(value) || (p.extra && value === p.extra.n)) {
      return { id: "echo", why: ["That number is already in the story! The question asks for something else. Read it again."] };
    }
    const found = mistakesFor(p).find((m) => m.value === value);
    if (found && found.id === "stoppedEarly") {
      return { id: "stoppedEarly", why: [`That's the answer to step ${found.step + 1}! Keep going! `, ...p.story.steps[found.step + 1]] };
    }
    if (found && found.id === "stepOp") {
      return { id: "stepOp", why: [`Nearly! Check step ${found.step + 1}. `, ...(detailed ? p.story.steps[found.step] : ["Which operation does it need?"])] };
    }
    if (found && found.id === "addedAll") {
      return { id: "addedAll", why: ["It looks like you added all the numbers together. Each step does something different: ", ...(detailed ? p.story.steps[0] : ["read the story again."])] };
    }
    if (p.unit === "money" && value === p.answer * 100) {
      return { id: "moneyPoint", why: ["Check the euros and cents! The cents go after the point, like ", { n: 1250, unit: "money" }, "."] };
    }
    const near = p.unit === "money" ? Math.abs(value - p.answer) <= 100 : Math.abs(value - p.answer) <= 2;
    if (near) return { id: "near", why: ["So close! Check your working in each step."] };
    return { id: "other", why: detailed ? ["Not quite. ", ...hint(p)] : ["Not quite! Break it into steps: what do you need to work out first?"] };
  }

  // ---------------------------------------------------------------- the step map

  /**
   * The step map: a box for each step. `show`: how many steps are shown (the rest are "?"
   * boxes); `results`: whether the shown steps have their results.
   * @param {Problem} p @param {number} show @param {boolean} results
   * @returns {{ label: string, calc: Part[] | null }[]}
   */
  function stepMap(p, show, results) {
    return p.steps.map((s, i) => ({ label: `Step ${i + 1}`, calc: i < show ? stepCalc(s, results) : null }));
  }

  // ---------------------------------------------------------------- stages of help

  /**
   * What a stage of help (SUPPORT in ../../shared/adaptive.js) shows: guided: Atlas's step-1
   * hint and the step map, and the answer picked from four; hints: the step-1 hint on 💡 (it
   * costs a star); on my own: nothing.
   * @param {number} support
   */
  function hintsFor(support) {
    return { choices: support === 0, hint: support === 0 ? "shown" : support === 1 ? "button" : "none", detailed: support <= 1 };
  }

  const api = {
    SHAPES, FAMILIES, DIFFICULTY,
    familyById, templatesFor, numbersFor, work, makeProblem, difficultyParts, difficultyOf,
    stepCalc, hint, walkthrough, mistakesFor, choicesFor, diagnose, stepMap, hintsFor,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSProblems = api; // browser
  }
})();
