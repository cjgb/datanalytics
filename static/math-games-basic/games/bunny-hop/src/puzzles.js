/**
 * The puzzles: families of puzzle, their difficulty score, and the stages of help.
 *
 * FAMILIES are the kinds of puzzle, from "within 10" up to the hundreds. Each says which
 * hop sizes the bunny has (1, 5, 10, 50, 100), how to make a puzzle, and which stretch
 * of the number line to show. Puzzle number `seq` of a family is generated from a seed
 * (family id + seq), so the same puzzle comes back.
 *
 * Puzzles are { a, b, op } ("a + b = ?") or, with kind "missing", "a + ? = c": the child
 * hops from a to c and says how far it was (b).
 *
 * difficultyOf() gives every puzzle a score from 0 to 100 (see DIFFICULTY). The child has
 * a skill on the same scale, and src/adaptive.js picks puzzles near it.
 *
 * SUPPORT are the stages of help (guided, less help, on my own); hintsFor() says what each
 * stage shows.
 *
 * Plain browser script: exposes the global `NumberLinePuzzles`; loadable with require().
 */
(function (root) {
  "use strict";

  const { planHops } = typeof module === "object" && module.exports ? require("./numberLine") : root.NumberLineMath;

  // ---- seeded randomness ----------------------------------------------------------------
  function hashString(str) {               // FNV-1a
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

  /** Random integer in [lo, hi] that is not a multiple of `m`. */
  function intNotMultiple(rng, lo, hi, m) {
    for (;;) { const v = int(rng, lo, hi); if (v % m !== 0) return v; }
  }

  // ---- the levels -----------------------------------------------------------------------
  // make(rng, op) returns one puzzle { a, b, op }. `line` is a fixed line; without it the
  // line is zoomed in on each puzzle (see lineFor).
  const FAMILIES = [
    {
      id: "to10", base: 0, icon: "🥕", name: "Little hops", about: "Numbers up to 10",
      sizes: [1], line: { min: 0, max: 10 },
      make(rng, op) {
        if (op === "+") { const a = int(rng, 0, 8); return { a, b: int(rng, 1, Math.min(5, 10 - a)), op }; }
        const a = int(rng, 2, 10);
        return { a, b: int(rng, 1, Math.min(5, a)), op };
      },
    },
    {
      id: "to20", base: 10, icon: "🐰", name: "Up to 20", about: "Hopping over 10",
      sizes: [1], line: { min: 0, max: 20 },
      make(rng, op) {
        const crossTen = rng() < 0.7;
        if (op === "+") {
          if (crossTen) { const a = int(rng, 4, 9); return { a, b: int(rng, 11 - a, 9), op }; }
          const a = int(rng, 10, 16);
          return { a, b: int(rng, 2, Math.min(9, 20 - a)), op };
        }
        if (crossTen) { const a = int(rng, 11, 18); return { a, b: int(rng, a - 9, 9), op }; }
        const a = int(rng, 13, 20);
        return { a, b: int(rng, 2, Math.min(9, a - 10)), op };
      },
    },
    {
      id: "fives", base: 22, icon: "🐿️", name: "Jumps of 5", about: "Like 23 + 14",
      sizes: [5, 1], cap: 50,
      make(rng, op) {
        const b = 5 * int(rng, 1, 3) + int(rng, 1, 4);          // 6..19: some fives and some ones
        const a = op === "+" ? int(rng, 5, 50 - b) : int(rng, b + 1, 50);
        return { a, b, op };
      },
    },
    {
      id: "tens", base: 26, icon: "🐸", name: "Jumps of 10", about: "Tens up to 100",
      sizes: [10], line: { min: 0, max: 100 },
      make(rng, op) {
        if (op === "+") { const k = int(rng, 0, 8); return { a: 10 * k, b: 10 * int(rng, 1, Math.min(5, 10 - k)), op }; }
        const k = int(rng, 2, 10);
        return { a: 10 * k, b: 10 * int(rng, 1, Math.min(5, k)), op };
      },
    },
    {
      id: "tensOnes", base: 36, icon: "🦊", name: "Tens and ones", about: "Like 34 + 25",
      sizes: [10, 1], cap: 100,
      make(rng, op) {
        const b = 10 * int(rng, 1, 3) + int(rng, 1, 6);
        const a = op === "+" ? intNotMultiple(rng, 11, 99 - b, 10) : intNotMultiple(rng, b + 1, 98, 10);
        return { a, b, op };
      },
    },
    {
      id: "hundreds", base: 44, icon: "🦘", name: "Jumps of 100", about: "Hundreds up to 1000",
      sizes: [100], line: { min: 0, max: 1000 },
      make(rng, op) {
        if (op === "+") { const k = int(rng, 0, 8); return { a: 100 * k, b: 100 * int(rng, 1, Math.min(5, 10 - k)), op }; }
        const k = int(rng, 2, 10);
        return { a: 100 * k, b: 100 * int(rng, 1, Math.min(5, k)), op };
      },
    },
    {
      id: "tensFives", base: 50, icon: "🐆", name: "Tens, fives and ones", about: "Like 37 + 48",
      sizes: [10, 5, 1], cap: 100,
      make(rng, op) {
        // 21..49, never a round ten or five: 2-4 tens, maybe a five, 1-4 ones
        const b = 10 * int(rng, 2, 4) + 5 * int(rng, 0, 1) + int(rng, 1, 4);
        const a = op === "+" ? intNotMultiple(rng, 11, 99 - b, 10) : intNotMultiple(rng, b + 1, 98, 10);
        return { a, b, op };
      },
    },
    {
      id: "hundredsTens", base: 58, icon: "🦉", name: "Hundreds and tens", about: "Like 240 + 130",
      sizes: [100, 10], cap: 1000,
      make(rng, op) {
        const b = 100 * int(rng, 1, 2) + 10 * int(rng, 1, 5);
        const a = op === "+"
          ? 10 * intNotMultiple(rng, 11, 99 - b / 10, 10)
          : 10 * intNotMultiple(rng, b / 10 + 1, 98, 10);
        return { a, b, op };
      },
    },
    {
      id: "bigJumps", base: 68, icon: "🦅", name: "Big jumps", about: "Like 240 + 370",
      sizes: [100, 50, 10], cap: 1000,
      make(rng, op) {
        // 110..490: 1-4 hundreds, maybe a fifty, 1-4 tens
        const b = 100 * int(rng, 1, 4) + 50 * int(rng, 0, 1) + 10 * int(rng, 1, 4);
        const a = op === "+"
          ? 10 * intNotMultiple(rng, 11, 99 - b / 10, 10)
          : 10 * intNotMultiple(rng, b / 10 + 1, 98, 10);
        return { a, b, op };
      },
    },
    {
      id: "big", base: 76, icon: "🏆", name: "Big challenge", about: "Like 386 + 47",
      sizes: [10, 5, 1], cap: 1000,
      make(rng, op) {
        const overHundred = rng() < 0.5;          // half of them cross a hundred, like 196 + 27
        if (op === "+") {
          if (overHundred) {
            const a = 100 * int(rng, 1, 8) + int(rng, 75, 97);
            return { a, b: int(rng, Math.max(6, 101 - (a % 100)), 49), op };
          }
          const a = int(rng, 101, 940);
          return { a, b: int(rng, 11, 49), op };
        }
        if (overHundred) {
          const a = 100 * int(rng, 2, 9) + int(rng, 1, 25);
          return { a, b: int(rng, Math.max(6, (a % 100) + 1), 49), op };
        }
        const a = int(rng, 160, 999);
        return { a, b: int(rng, 11, 49), op };
      },
    },
  ];

  /** Stages of help, from most to least. */
  const SUPPORT = [
    { id: "guided", icon: "🤝", name: "Guided" },
    { id: "less", icon: "👋", name: "Less help" },
    { id: "own", icon: "💪", name: "On my own" },
  ];

  /**
   * Which helps are on at a support stage:
   *   plan       the bubble spells out the hops ("2 tens and 5 ones to the right")
   *   direction  the bubble says which way to hop and how far
   *   tally      after each hop, the bubble adds up the hops so far
   *   feedback   wrong answers: "detailed" (how far off), "direction" (too far / not far
   *              enough / wrong way) or "plain" ("not quite")
   *   helpButton the "Help me" button (dotted hops, costs a star)
   *   arcLabels  numbers on the hop arcs (1, 2, 3 or +10, −1)
   *   readNumber the bunny's number is hidden: after landing, the child says which
   *              number it is (reading the line is part of the puzzle)
   */
  function hintsFor(support) {
    return {
      plan: support === 0,
      direction: support <= 1,
      tally: support === 0,
      feedback: ["detailed", "direction", "plain"][support],
      helpButton: support <= 1,
      arcLabels: support <= 1,
      readNumber: support === 2,
    };
  }

  /**
   * How hard a puzzle is, from 0 to 100. Each family starts at its `base` (bigger numbers,
   * new kinds of hop); then, inside the family:
   */
  const DIFFICULTY = {
    subtraction: 4,     // taking away is harder than adding
    perHop: 0.8,        // every hop after the first (more to count)
    mixedSizes: 3,      // per extra kind of hop used (e.g. tens AND ones)
    regroup: 4,         // the small hops cross a ten (8 + 5, 34 + 27, 52 − 18)
    regroupTens: 4,     // the tens cross a hundred (370 + 250, 430 − 160)
    crossHundred: 4,    // small hops cross a hundred (197 + 12, 603 − 29)
    missing: 8,         // "3 + ? = 7": find how far, not where
  };

  const answerOf = (p) => (p.op === "+" ? p.a + p.b : p.a - p.b);
  /** Do the numbers from a to the answer pass a multiple of m (landing on it counts)? */
  const crosses = (p, m) => Math.floor(p.a / m) !== Math.floor(answerOf(p) / m);

  /** The score and what it's made of (the parent view shows the parts). */
  function difficultyParts(p, family) {
    const plan = planHops(p.b, family.sizes);
    const small = Math.min(...family.sizes);
    const parts = { base: family.base };
    if (p.kind === "missing") parts.missing = DIFFICULTY.missing;
    if (p.op === "-") parts.subtraction = DIFFICULTY.subtraction;
    if (plan.length > 1) parts.hops = DIFFICULTY.perHop * (plan.length - 1);
    const kinds = new Set(plan).size;
    if (kinds > 1) parts.mixedSizes = DIFFICULTY.mixedSizes * (kinds - 1);
    // carrying / borrowing in the place of the smallest hop
    if (small < 10 && p.b % 10 !== 0) {
      const ones = p.op === "+" ? (p.a % 10) + (p.b % 10) >= 10 : p.a % 10 < p.b % 10;
      if (ones && !(family.line && family.line.max <= 10)) parts.regroup = DIFFICULTY.regroup;
    }
    if (small === 10 && family.sizes.includes(100) && (p.b % 100) !== 0) {
      const tens = p.op === "+" ? (p.a % 100) + (p.b % 100) >= 100 : p.a % 100 < p.b % 100;
      if (tens) parts.regroupTens = DIFFICULTY.regroupTens;
    }
    if (small < 10 && Math.max(p.a, answerOf(p)) >= 100 && crosses(p, 100)) parts.crossHundred = DIFFICULTY.crossHundred;
    parts.total = Math.min(100, Object.keys(parts).reduce((t, k) => t + parts[k], 0));
    return parts;
  }

  const difficultyOf = (p, family) => difficultyParts(p, family).total;

  /**
   * Can this puzzle be played in this family? (Used to check puzzles loaded from a save,
   * which could be damaged: a puzzle that fails here is dropped and a new one dealt.)
   * Whole numbers, answer not below 0, start and answer on the ticks of a readable line,
   * and the distance made of the family's hop sizes.
   */
  function isPlayable(p, family) {
    if (!p || !family || !Number.isInteger(p.a) || !Number.isInteger(p.b) || p.b <= 0) return false;
    if (p.op !== "+" && p.op !== "-") return false;
    const answer = answerOf(p);
    if (p.a < 0 || answer < 0) return false;
    const { min, max, unit } = lineFor(family, p);
    const onLine = (n) => n >= min && n <= max && (n - min) % unit === 0;
    if (!onLine(p.a) || !onLine(answer) || (max - min) / unit > 100) return false;
    try { planHops(p.b, family.sizes); } catch (e) { return false; }
    return true;
  }
  const familyById = (id) => FAMILIES.find((f) => f.id === id);

  /**
   * Puzzle number `seq` of a family, always the same for the same seq: an addition or a
   * subtraction, or the one asked for (`op` "+" or "-").
   */
  function puzzleFor(family, seq, op) {
    const rng = mulberry32(hashString(family.id + ":" + seq));
    const coin = rng() < 0.5 ? "+" : "-";
    return family.make(rng, op || coin);
  }

  /**
   * Three answers to pick from, smallest first: the right one and two near misses that
   * children really make (one hop off, or mixing up the number with another on screen).
   * `near`: the usual slip (e.g. the smallest hop); `others`: other tempting numbers.
   */
  function choicesFor(correct, near, others, seq) {
    const pool = [correct + near, correct - near, ...others, correct + 2 * near, correct - 2 * near]
      .filter((v, i, all) => v >= 0 && v !== correct && all.indexOf(v) === i);
    const rng = mulberry32(hashString("choices:" + seq));
    const first = pool.splice(Math.floor(rng() * Math.min(2, pool.length)), 1)[0];   // always one "one hop off"
    const second = pool.splice(Math.floor(rng() * Math.min(3, pool.length)), 1)[0];
    return [correct, first, second].sort((x, y) => x - y);
  }

  const floorTo = (v, m) => Math.floor(v / m) * m;
  const ceilTo = (v, m) => Math.ceil(v / m) * m;

  /**
   * Which stretch of number line to draw for a puzzle: { min, max, unit } where `unit` is
   * the distance between two ticks (the smallest hop). Fixed for levels with a `line`;
   * otherwise zoomed in around the start and the answer, with room to spare, but never
   * past the family's `cap` (e.g. 1000).
   */
  function lineFor(family, problem) {
    const unit = Math.min(...family.sizes);
    if (family.line) return { min: family.line.min, max: family.line.max, unit };
    const answer = problem.op === "+" ? problem.a + problem.b : problem.a - problem.b;
    const step = 5 * unit;
    const cap = family.cap !== undefined ? family.cap : Infinity;   // never draw past e.g. 100 or 1000
    let min = Math.max(0, floorTo(Math.min(problem.a, answer) - 3 * unit, step));
    let max = Math.min(cap, ceilTo(Math.max(problem.a, answer) + 3 * unit, step));
    for (let grow = 0; (max - min) / unit < 20; grow++) {   // at least 20 ticks
      if ((grow % 2 === 0 || max + step > cap) && min - step >= 0) min -= step; else max += step;
    }
    return { min, max, unit };
  }

  const api = { FAMILIES, SUPPORT, DIFFICULTY, hintsFor, familyById, puzzleFor, lineFor, difficultyOf, difficultyParts,
                choicesFor, answerOf, isPlayable };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NumberLinePuzzles = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
