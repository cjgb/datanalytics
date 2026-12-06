/**
 * Difficulty levels for the browser game: from counting on one wire up to
 * adding and subtracting in the hundreds. Each level makes fresh problems of
 * its kind. The game picks the level itself (adaptive, see `adapt`): the child
 * only chooses where to start (basic, intermediate or advanced).
 *
 * Pure logic, no page code, so Jest can check that every problem a level can
 * make is solvable on that level's abacus with the swaps the game offers.
 *
 * Plain JavaScript, no build step: a classic <script> in the browser (global
 * `AbacusLevels`) and a CommonJS module in Node/Jest. Types are JSDoc comments.
 */
/** @typedef {import("./abacus.js").Problem} Problem */
/**
 * @typedef {object} Level
 * @property {number} id       1-based
 * @property {string} title    short name for the level card
 * @property {string} blurb    one line telling the child what is new
 * @property {number} rods     wires on the abacus (1–3)
 * @property {(rand: () => number) => Problem} candidate  a random problem of roughly the right shape
 * @property {(p: Problem) => boolean} accept             exactly the problems this level wants
 */
/** @typedef {"basic" | "intermediate" | "advanced"} StartLevel */
/**
 * @typedef {object} Progress  what the browser remembers (localStorage)
 * @property {3} v
 * @property {StartLevel | null} start  where the child chose to start (null: not chosen yet)
 * @property {number} points    5 points a star (⭐⭐ = 10 for a sum right first time, see shared/rewards.js)
 * @property {number} level     difficulty 1–10, chosen by the game (hidden from the child)
 * @property {number} streak    problems in a row solved right first time
 * @property {number} trouble   problems in a row that were hard (2+ mistakes, or skipped)
 * @property {number} wires     wires on the abacus; only grows (except when a start is chosen again)
 * @property {number} stop      island stop 1–10 (the adventure, see src/adventure.js)
 * @property {number} found     problems solved at this stop so far
 * @property {number} crowns    treasure hunts finished
 * @property {string} beads     bead style in use (see BEAD_STYLES in src/adventure.js)
 * @property {number} stylesSeen bead styles the child has seen in the prize box
 */
/** @typedef {{ dir: "up" | "down", rod: number }} SwapOffer */
/**
 * @typedef {object} Help  what the screen shows to help, by difficulty
 * @property {boolean} howTo   the instruction says which beads to slide ("slide 3 tens and 1 one")
 * @property {boolean} total   the line reading the whole abacus ("4 tens and 9 ones = 49")
 * @property {boolean} counts  the count badges beside the wires
 * @property {boolean} tray    the "to go" tray (what is left to add or take away)
 */

(() => {
  "use strict";

  /** Where each starting choice begins. */
  const START_LEVELS = { basic: 1, intermediate: 3, advanced: 7 };
  /** Problems in a row solved right first time before the problems get harder. */
  const STREAK_UP = 3;
  /** Hard problems in a row (2+ mistakes, or skipped) before the problems get easier. */
  const TROUBLE_DOWN = 2;
  /** Problems solved per island stop (the adventure moves on with every solved problem). */
  const STOP_GOAL = 5;

  /** @param {Problem} p */
  const answer = (p) => (p.op === "+" ? p.a + p.b : p.a - p.b);

  /**
   * How the written method would go, column by column: how many columns need a
   * swap (carry for +, borrow for -) and whether any swap is a chain, i.e. one
   * swap causes another (396 + 7: the carry fills the tens too; 300 - 126 or
   * 310 - 112: borrowing has to go through a zero).
   * @param {Problem} p
   */
  function analyze(p) {
    let a = p.a;
    let b = p.b;
    let carry = 0;
    let regroups = 0;
    let chain = false;
    while (a > 0 || b > 0) {
      const da = a % 10;
      const db = b % 10;
      if (p.op === "+") {
        if (carry && da + db === 9) chain = true;
        carry = da + db + carry >= 10 ? 1 : 0;
      } else {
        if (carry && (da === 0 || da === db)) chain = true;
        carry = da - db - carry < 0 ? 1 : 0;
      }
      regroups += carry;
      a = Math.floor(a / 10);
      b = Math.floor(b / 10);
    }
    return { regroups, chain };
  }

  /**
   * @param {() => number} rand
   * @param {number} min
   * @param {number} max
   */
  const ri = (rand, min, max) => Math.floor(rand() * (max - min + 1)) + min;
  /** @param {() => number} rand @returns {"+" | "-"} */
  const coin = (rand) => (rand() < 0.5 ? "+" : "-");

  /**
   * @param {number} lo
   * @param {number} hi
   * @returns {(p: Problem) => boolean}
   */
  const answerIn = (lo, hi) => (p) => answer(p) >= lo && answer(p) <= hi;

  /** @type {Level[]} */
  const LEVELS = [
    {
      id: 1, title: "Ones only", rods: 1,
      blurb: "Warm up: count on one wire, up to 10.",
      candidate: (r) => {
        const op = coin(r);
        if (op === "+") {
          const a = ri(r, 1, 8);
          return { a, b: ri(r, 1, 10 - a), op };
        }
        const a = ri(r, 2, 9);
        return { a, b: ri(r, 1, a - 1), op };
      },
      accept: answerIn(1, 10),
    },
    {
      id: 2, title: "Make a ten", rods: 2,
      blurb: "When the ones wire is full, swap 10 ones for 1 ten!",
      candidate: (r) => (coin(r) === "+"
        ? { a: ri(r, 2, 9), b: ri(r, 2, 9), op: "+" }
        : { a: ri(r, 11, 18), b: ri(r, 2, 9), op: "-" }),
      accept: (p) => analyze(p).regroups === 1 && answerIn(1, 19)(p) && answer(p) !== 10,
    },
    {
      id: 3, title: "Tens and ones", rods: 2,
      blurb: "Two-digit numbers, add or take away some ones.",
      candidate: (r) => ({ a: ri(r, 11, 98), b: ri(r, 1, 9), op: coin(r) }),
      accept: (p) => analyze(p).regroups === 0 && answerIn(10, 99)(p),
    },
    {
      id: 4, title: "Swap a ten", rods: 2,
      blurb: "Add or take away ones, swapping a ten when you need to.",
      candidate: (r) => ({ a: ri(r, 11, 98), b: ri(r, 2, 9), op: coin(r) }),
      accept: (p) => analyze(p).regroups === 1 && answerIn(10, 99)(p),
    },
    {
      id: 5, title: "Tens on tens", rods: 2,
      blurb: "Add or take away tens and ones.",
      candidate: (r) => ({ a: ri(r, 20, 98), b: ri(r, 10, 89), op: coin(r) }),
      accept: (p) => analyze(p).regroups === 0 && answerIn(1, 99)(p),
    },
    {
      id: 6, title: "Tens and swaps", rods: 2,
      blurb: "Tens and ones with a swap in the middle.",
      candidate: (r) => ({ a: ri(r, 20, 98), b: ri(r, 10, 89), op: coin(r) }),
      accept: (p) => analyze(p).regroups === 1 && answerIn(1, 99)(p),
    },
    {
      id: 7, title: "Hundreds!", rods: 3,
      blurb: "A new wire for hundreds! Add and take away round numbers.",
      candidate: (r) => {
        const a = 10 * ri(r, 10, 98);
        const kind = ri(r, 0, 2);
        const b = kind === 0 ? 100 * ri(r, 1, 8) : kind === 1 ? 10 * ri(r, 1, 9) : 10 * ri(r, 11, 89);
        return { a, b, op: coin(r) };
      },
      accept: (p) => analyze(p).regroups === 0 && answerIn(100, 999)(p),
    },
    {
      id: 8, title: "Hundreds and swaps", rods: 3,
      blurb: "Three-digit numbers with a two-digit number. Sometimes you swap.",
      candidate: (r) => ({ a: ri(r, 100, 899), b: ri(r, 10, 99), op: coin(r) }),
      accept: (p) => {
        const { regroups, chain } = analyze(p);
        return regroups <= 1 && !chain && answerIn(100, 999)(p);
      },
    },
    {
      id: 9, title: "Two swaps", rods: 3,
      blurb: "Big numbers that need two swaps.",
      candidate: (r) => ({ a: ri(r, 100, 899), b: ri(r, 100, 799), op: coin(r) }),
      accept: (p) => {
        const { regroups, chain } = analyze(p);
        return regroups === 2 && !chain && answerIn(100, 999)(p);
      },
    },
    {
      id: 10, title: "Swap chains", rods: 3,
      blurb: "Tricky ones: one swap leads to another!",
      candidate: (r) => (r() < 0.65
        ? { a: 100 * ri(r, 2, 9) + 10 * ri(r, 0, 1) + ri(r, 0, 9), b: ri(r, 11, 199), op: "-" }
        : { a: ri(r, 100, 898), b: ri(r, 2, 99), op: "+" }),
      accept: (p) => analyze(p).chain && answerIn(10, 999)(p),
    },
  ];

  /** @param {number} id */
  function level(id) {
    const l = LEVELS[id - 1];
    if (!l) throw new Error(`no level ${id}`);
    return l;
  }

  /**
   * A fresh problem for a level, avoiding the `recent` ones ("a+b" keys).
   * @param {number} id
   * @param {() => number} [rand]
   * @param {string[]} [recent]
   * @returns {Problem}
   */
  function makeProblem(id, rand = Math.random, recent = []) {
    const l = level(id);
    for (let tries = 0; tries < 5000; tries++) {
      const p = l.candidate(rand);
      if (l.accept(p) && !recent.includes(problemKey(p))) return p;
    }
    throw new Error(`level ${id}: could not make a problem`);
  }

  /** @param {Problem} p */
  function problemKey(p) {
    return `${p.a}${p.op}${p.b}`;
  }

  /**
   * @typedef {object} SwapFrame  the parts of a BeadFrame (src/beads.js) used here
   * @property {number} rods
   * @property {(rod: number) => boolean} canTradeUp
   * @property {(rod: number) => boolean} canTradeDown
   */

  /**
   * Which swap the game should offer right now, if any. Only for problems that
   * need swaps: "up" (10 beads -> 1 on the rod to the left) while adding,
   * "down" (1 bead -> 10 on the rod to the right) while taking away. With up to
   * three rods at most one swap is ever possible at a time.
   * @param {SwapFrame} frame
   * @param {Problem} p
   * @returns {SwapOffer | null}
   */
  function swapOffer(frame, p) {
    if (analyze(p).regroups === 0) return null;
    for (let rod = 0; rod < frame.rods; rod++) {
      if (p.op === "+" ? frame.canTradeUp(rod) : frame.canTradeDown(rod)) {
        return { dir: p.op === "+" ? "up" : "down", rod };
      }
    }
    return null;
  }

  /**
   * Is the abacus "tidy": no wire holds 10 beads that should be 1 bead on the
   * wire to its left? (7 tens and 10 ones shows 80, but we write 80 as 8 tens
   * and 0 ones.) A single wire may hold 10: there is nowhere to swap to.
   * @param {SwapFrame} frame
   */
  function isTidy(frame) {
    for (let rod = 0; rod < frame.rods; rod++) if (frame.canTradeUp(rod)) return false;
    return true;
  }

  /**
   * The swap that tidies the abacus up (any problem, adding or taking away).
   * @param {SwapFrame} frame
   * @returns {SwapOffer | null}
   */
  function tidyOffer(frame) {
    for (let rod = 0; rod < frame.rods; rod++) if (frame.canTradeUp(rod)) return { dir: "up", rod };
    return null;
  }

  /**
   * Does the abacus show `target`? Used both when the child confirms the first
   * number and when checking the answer.
   * @param {SwapFrame & { value(): number }} frame
   * @param {number} target
   * @returns {"right" | "untidy" | "wrong"} untidy: right number, but a wire still holds 10
   */
  function judge(frame, target) {
    if (frame.value() !== target) return "wrong";
    return isTidy(frame) ? "right" : "untidy";
  }

  /**
   * Help fades as the sums get harder, so the child learns to read the abacus:
   * steps 1–3 show everything; 4–7 drop the step-by-step instruction and the
   * total; 8–10 also hide the wire counts and the "to go" tray. Anything hidden
   * can still be shown for one sum with the 💡 button.
   * @param {number} lvl difficulty step 1–10
   * @returns {Help}
   */
  function helpFor(lvl) {
    if (lvl <= 3) return { howTo: true, total: true, counts: true, tray: true };
    if (lvl <= 7) return { howTo: false, total: false, counts: true, tray: true };
    return { howTo: false, total: false, counts: false, tray: false };
  }

  /**
   * What is left to move to reach the answer (the "to go" tray): positive when
   * beads still have to be moved, negative when too many were moved.
   * @param {Problem} p
   * @param {number} value what the abacus shows now
   */
  function toGo(p, value) {
    return p.op === "+" ? answer(p) - value : value - answer(p);
  }

  /**
   * Start (or start again) at a chosen place: sets the difficulty and the
   * number of wires. Points and the island journey are kept.
   * @param {Progress} progress
   * @param {StartLevel} start
   * @returns {Progress}
   */
  function chooseStart(progress, start) {
    const lvl = START_LEVELS[start];
    return { ...progress, start, level: lvl, streak: 0, trouble: 0, wires: level(lvl).rods };
  }

  /**
   * The adaptive rule, applied once per problem:
   * - solved right first time: the streak grows; after STREAK_UP in a row, one level harder;
   * - solved after one mistake: the streak starts again (nothing else changes);
   * - solved after 2+ mistakes, or skipped: counts as hard; after TROUBLE_DOWN
   *   hard problems in a row, one level easier.
   * The abacus gets more wires when a harder level needs them, and never loses any.
   * @param {Progress} progress
   * @param {{ solved: boolean, mistakes: number }} result
   * @returns {{ progress: Progress, change: "up" | "down" | null, newWire: boolean }}
   */
  function adapt(progress, result) {
    let { level: lvl, streak, trouble, wires } = progress;
    /** @type {"up" | "down" | null} */
    let change = null;
    if (result.solved && result.mistakes === 0) {
      streak += 1;
      trouble = 0;
      if (streak >= STREAK_UP && lvl < LEVELS.length) {
        lvl += 1;
        change = "up";
        streak = 0;
      }
    } else if (result.solved && result.mistakes === 1) {
      streak = 0;
      trouble = 0;
    } else {
      streak = 0;
      trouble += 1;
      if (trouble >= TROUBLE_DOWN && lvl > 1) {
        lvl -= 1;
        change = "down";
        trouble = 0;
      }
    }
    const needed = level(lvl).rods;
    const newWire = needed > wires;
    return { progress: { ...progress, level: lvl, streak, trouble, wires: Math.max(wires, needed) }, change, newWire };
  }

  /**
   * The island journey moves on with every solved problem, whatever the
   * difficulty: STOP_GOAL finds explore a stop (its treasure goes in the bag);
   * after the last stop the hunt is over (a crown) and a new round starts.
   * @param {Progress} progress
   * @returns {{ progress: Progress, explored: boolean, islandDone: boolean }}
   */
  function advanceJourney(progress) {
    const found = progress.found + 1;
    if (found < STOP_GOAL) return { progress: { ...progress, found }, explored: false, islandDone: false };
    if (progress.stop < LEVELS.length) {
      return { progress: { ...progress, stop: progress.stop + 1, found: 0 }, explored: true, islandDone: false };
    }
    return { progress: { ...progress, stop: 1, found: 0, crowns: progress.crowns + 1 }, explored: true, islandDone: true };
  }

  /**
   * Read saved progress. Older saves keep their points and treasures, and the
   * child is asked where to start (the game is adaptive now):
   * - { v: 2, points, level, levels: { id: rightAnswers } } (levels version):
   *   each finished level counts as an explored island stop;
   * - { solved: { problemIndex: points } } (12-problem version): points kept,
   *   stops 1–5 explored.
   * @param {unknown} raw parsed JSON (or anything)
   * @returns {Progress}
   */
  function loadProgress(raw) {
    /** @type {Progress} */
    const fresh = {
      v: 3, start: null, points: 0, level: 1, streak: 0, trouble: 0, wires: 1, stop: 1, found: 0, crowns: 0,
      beads: "shiny", stylesSeen: 1,
    };
    if (!raw || typeof raw !== "object") return fresh;
    const r = /** @type {Record<string, any>} */ (raw);
    const num = (/** @type {unknown} */ x) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    /** @param {number} x @param {number} lo @param {number} hi */
    const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
    if (r.v === 3) {
      const start = r.start === "basic" || r.start === "intermediate" || r.start === "advanced" ? r.start : null;
      const lvl = clamp(num(r.level) || 1, 1, LEVELS.length);
      return {
        v: 3, start, points: num(r.points), level: lvl,
        streak: clamp(num(r.streak), 0, STREAK_UP - 1), trouble: clamp(num(r.trouble), 0, TROUBLE_DOWN - 1),
        wires: clamp(Math.max(num(r.wires), level(lvl).rods), 1, 3),
        stop: clamp(num(r.stop) || 1, 1, LEVELS.length), found: clamp(num(r.found), 0, STOP_GOAL - 1), crowns: num(r.crowns),
        // which styles exist is up to src/adventure.js; the game falls back to "shiny" for unknown ones
        beads: typeof r.beads === "string" && /^[a-z]{1,20}$/.test(r.beads) ? r.beads : "shiny",
        stylesSeen: Math.max(1, num(r.stylesSeen)),
      };
    }
    if (r.v === 2) {
      fresh.points = num(r.points);
      const levels = r.levels && typeof r.levels === "object" ? r.levels : {};
      let explored = 0;
      while (explored < LEVELS.length && num(levels[explored + 1]) >= STOP_GOAL) explored++;
      if (explored === LEVELS.length) fresh.crowns = 1;
      else {
        fresh.stop = explored + 1;
        fresh.found = clamp(num(levels[explored + 1]), 0, STOP_GOAL - 1);
      }
      return fresh;
    }
    if (r.solved && typeof r.solved === "object") {
      const old = Object.values(r.solved).map(num);
      fresh.points = old.reduce((sum, n) => sum + n, 0);
      if (old.length > 0) fresh.stop = 6;
    }
    return fresh;
  }

  const api = {
    START_LEVELS, STREAK_UP, TROUBLE_DOWN, STOP_GOAL, LEVELS,
    answer, analyze, level, makeProblem, problemKey, swapOffer, isTidy, tidyOffer, judge,
    helpFor, toGo, chooseStart, adapt, advanceJourney, loadProgress,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.AbacusLevels = api; // browser: read by src/app.js
  }
})();
