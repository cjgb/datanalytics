/**
 * Adaptive difficulty, the same engine in every Number Squad game: the child's skill,
 * choosing the next problem, and learning from how it went. No page code.
 *
 * Skill and problem difficulty share one scale, 0 to 100 (each game's src/problems.js says
 * how hard a problem is). The child has one skill per STRAND (a game has one or two: adding
 * and taking away, multiplying and dividing…), so a game can practise exactly what the child
 * needs. Each problem is picked near one of the skills (the weaker one more often), a little
 * easier or harder for variety, with help that depends on how far it is above the skill.
 * After each problem that skill moves, chess-rating style: up when it went better than
 * expected, down when it went worse.
 *
 * The meter shows how far the child has come: the best the skills together have been. It
 * never shrinks; when it is full (100), the child has reached the top: Legend.
 *
 * A game makes its engine with create(config): its strands, its starting points, any tuning
 * of its own, and how to make a candidate problem from a level (see Config). Everything else
 * is here. Plain browser script: adds MA.adaptive to the global MA namespace; loadable with
 * require(). Types are JSDoc comments (checked by `npm run check`).
 */
/** @typedef {import("./numbers.js").Rng} Rng */
/**
 * @template S
 * @typedef {object} Current  the problem on screen, and how it is going
 * @property {S} spec          what makes the problem (the game's src/problems.js)
 * @property {string} key      its numbers (not repeated soon)
 * @property {string} context  its setting (varied)
 * @property {string} family   its level
 * @property {string} strand   the skill it practises
 * @property {0 | 1 | 2} support  help: guided, hints, on my own
 * @property {number} difficulty
 * @property {number} target
 * @property {number} expected   chance of a clean solve, when it was chosen
 * @property {boolean} [firstOfFamily]
 * @property {number} tries      wrong answers so far
 * @property {boolean} helped    the 💡 hint was used
 */
/**
 * @template S
 * @typedef {object} Progress  what the browser remembers (see progress.js)
 * @property {1} version
 * @property {string | null} start
 * @property {Record<string, number>} skills  one per strand
 * @property {number} best
 * @property {number} placement  problems left before the meter starts to move
 * @property {number} seq
 * @property {Current<S> | null} current
 * @property {string[]} recent     keys of the last problems (not repeated)
 * @property {string[]} contexts   contexts of the last problems (varied)
 * @property {string[]} seen       families met so far
 * @property {number} stars
 * @property {number} solved
 * @property {boolean} legend      the meter has been full
 * @property {{ outcome: number, strand: string, delta: number } | null} last
 * @property {import("./rewards.js").Outfit} outfit
 * @property {number} seenPrizes
 */
/** @typedef {{ wrongTries: number, hintUsed: boolean, shown: boolean }} How */
/** @typedef {{ id: string, base: number }} Family  a level of a game (the game's families have more) */
/** @typedef {{ id: string, familyId: string, icon: string, name: string, example: string }} Start */
/**
 * @template S
 * @typedef {{ spec: S, key: string, family: string }} ProblemBase  what the engine reads of a problem
 */
/**
 * The game's src/problems.js, as far as the engine needs it.
 * @template S, Pb
 * @typedef {object} ProblemSet
 * @property {readonly Family[]} FAMILIES   the levels, easiest first (their `base` is the skill they start at)
 * @property {(id: string) => Family | undefined} familyById
 * @property {(spec: S) => Pb} makeProblem   may throw: that candidate is skipped
 * @property {(p: Pb) => number} difficultyOf
 */
/**
 * @typedef {object} Tuning
 * @property {number} targetSuccess      a problem right at the child's skill is solved cleanly this often
 * @property {number} spread             how fast that chance changes with difficulty (points per "e")
 * @property {number} variety            next problem: skill ± up to this many points
 * @property {number} speed              how far a skill moves after a problem (times "surprise")
 * @property {number} placementSpeed     ...for the first few problems after choosing a start
 * @property {number} placementProblems
 * @property {number[]} helpBonus        guided / hints / on my own make a problem this much easier
 * @property {number} candidatesPerFamily  problems considered from each family when choosing
 * @property {number} recent             don't repeat any of the last few problems' numbers
 * @property {number} recentContexts     ...nor the last couple of stories' settings
 * @property {number} weakerStrandShare  how often the weaker skill is practised...
 * @property {number} strandGap          ...once the skills are this many points apart
 * @property {number} trickShare         how often a problem has trick numbers (games that have them)
 * @property {number} extraShare         how often a problem has a number it doesn't need...
 * @property {number} extraFrom          ...once the skill is at least this
 */
/**
 * What a game tells the engine.
 * @template S, Pb
 * @typedef {object} Config
 * @property {string[]} strands   the skills, e.g. ["add", "sub"]; the first is the default
 * @property {Start[]} starts     where a child can start: a first skill value, at the start of a family
 * @property {Partial<Tuning>} [tuning]  the game's own tuning, on top of TUNING
 * @property {(strand: string, P: ProblemSet<S, Pb>) => readonly Family[]} [families]
 *   the families to pick from for a strand (default: all of them)
 * @property {(family: Family, seed: string, rng: Rng, o: { strand: string, skill: number, tuning: Tuning }) => S} spec
 *   one candidate problem's spec, made with `rng` (only): which story type, trick numbers, an
 *   extra number…
 * @property {(p: Pb) => string} [contextOf]  a problem's setting (default: p.context)
 */

(function (root) {
  "use strict";

  /** @type {typeof import("./numbers.js")} */
  const N = typeof module === "object" && module.exports ? require("./numbers.js") : /** @type {any} */ (root).MA.numbers;

  /** The engine's tuning; a game may change any of it (see Config.tuning). @type {Readonly<Tuning>} */
  const TUNING = Object.freeze({
    targetSuccess: 0.8,
    spread: 5,
    variety: 6,
    speed: 15,
    placementSpeed: 28,
    placementProblems: 5,
    helpBonus: [7, 3, 0],
    candidatesPerFamily: 10,
    recent: 12,
    recentContexts: 2,
    weakerStrandShare: 0.65,
    strandGap: 4,
    trickShare: 0.35,
    extraShare: 0.3,
    extraFrom: 18,
  });

  /** How well a problem went, from 1 (clean) to 0 (the answer was shown). */
  const OUTCOME = Object.freeze({ clean: 1, oneSlip: 0.6, help: 0.35, struggle: 0.2, shown: 0 });

  /** Hero ranks along the meter (0 to 1), the same in every game. */
  const RANKS = Object.freeze([
    { at: 0, name: "Rookie", icon: "🔰" },
    { at: 0.2, name: "Cadet", icon: "⚡" },
    { at: 0.4, name: "Agent", icon: "🛡️" },
    { at: 0.6, name: "Hero", icon: "🦸" },
    { at: 0.8, name: "Super Hero", icon: "🌟" },
    { at: 1, name: "Legend", icon: "👑" },
  ]);

  /** Stages of help, from most to least (a problem's `support`). */
  const SUPPORT = Object.freeze([
    { id: "guided", icon: "🤝", name: "Guided" },
    { id: "hints", icon: "💡", name: "Hints on request" },
    { id: "own", icon: "💪", name: "On my own" },
  ]);

  const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
  const round1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;

  /**
   * Where a skill sits on the meter, from 0 to 1. The family marks are evenly spaced (family
   * i at i / families); the skill moves linearly between their bases.
   * @param {number} skill @param {readonly { base: number }[]} families
   */
  function meterPosition(skill, families) {
    const stops = families.map((f, i) => [f.base, i / families.length]).concat([[100, 1]]);
    if (skill <= stops[0][0]) return 0;
    for (let i = 1; i < stops.length; i++) {
      const [s0, p0] = stops[i - 1], [s1, p1] = stops[i];
      if (skill <= s1) return p0 + (p1 - p0) * (skill - s0) / (s1 - s0);
    }
    return 1;
  }

  /** The hero rank at a meter position (0 to 1). @param {number} position */
  function rankAt(position) {
    let rank = RANKS[0];
    for (const r of RANKS) if (position >= r.at - 1e-9) rank = r;
    return rank;
  }

  /** @param {How} how */
  function outcomeOf({ wrongTries, hintUsed, shown }) {
    if (shown) return OUTCOME.shown;
    if (hintUsed) return OUTCOME.help;
    if (wrongTries >= 2) return OUTCOME.struggle;
    if (wrongTries === 1) return OUTCOME.oneSlip;
    return OUTCOME.clean;
  }

  /**
   * A game's engine.
   * @template S
   * @template {ProblemBase<S>} Pb
   * @param {Config<S, Pb>} config
   */
  function create(config) {
    const STRANDS = [...config.strands];
    const STARTS = config.starts;
    /** @type {Tuning} */
    const tuning = { ...TUNING, ...(config.tuning || {}) };
    const familiesFor = config.families || ((/** @type {string} */ _strand, /** @type {ProblemSet<S, Pb>} */ P) => P.FAMILIES);
    const contextOf = config.contextOf || ((/** @type {Pb} */ p) => /** @type {{ context: string }} */ (/** @type {unknown} */ (p)).context);

    /** The skills together: what the meter shows. @param {Record<string, number>} s */
    const overall = (s) => STRANDS.reduce((sum, k) => sum + s[k], 0) / STRANDS.length;

    /** Chance of a clean solve for a child of `skill` on a problem of (effective) difficulty `d`. */
    function expectedSuccess(/** @type {number} */ skill, /** @type {number} */ d) {
      const odds = (1 - tuning.targetSuccess) / tuning.targetSuccess;
      return 1 / (1 + odds * Math.exp((d - skill) / tuning.spread));
    }

    /**
     * How much help for a problem `gap` points above the child's skill: guided (0), hints (1)
     * or on my own (2). The bar rises with skill, so help fades as the child grows: near the
     * top even the harder problems come with little help.
     * @returns {0 | 1 | 2}
     */
    function supportFor(/** @type {number} */ gap, /** @type {number} */ skill) {
      const need = gap - skill / 15;
      if (need > 0) return 0;
      if (need > -4) return 1;
      return 2;
    }

    /**
     * Which skill to practise: with one, that one; with more, the weakest more often once
     * they're apart, otherwise any.
     * @param {Record<string, number>} skills @param {Rng} rng
     */
    function strandFor(skills, rng) {
      if (STRANDS.length === 1) return STRANDS[0];
      let weaker = STRANDS[0];
      for (const s of STRANDS) if (skills[s] < skills[weaker]) weaker = s;
      const values = STRANDS.map((s) => skills[s]);
      const apart = Math.max(...values) - Math.min(...values) >= tuning.strandGap;
      const roll = rng();
      if (!apart) return STRANDS[Math.floor(roll * STRANDS.length)];
      if (roll < tuning.weakerStrandShare) return weaker;
      const others = STRANDS.filter((s) => s !== weaker);
      return others[Math.floor(((roll - tuning.weakerStrandShare) / (1 - tuning.weakerStrandShare)) * others.length)];
    }

    /**
     * Choose problem number `seq` for a child with `skills`:
     *   1. which skill: the weaker one more often (when they're apart);
     *   2. aim at that skill ± variety; from every family of that skill, make a handful of
     *      candidates (the game's `spec`) and take the closest, skipping recent numbers and
     *      settings;
     *   3. pick the help from how far it is above the skill.
     * `P` is the game's src/problems.js.
     * @param {Record<string, number>} skills @param {number} seq
     * @param {{ recent: string[], contexts: string[] }} avoid
     * @param {ProblemSet<S, Pb>} P
     * @returns {Current<S>}
     */
    function choose(skills, seq, avoid, P) {
      const rng = N.rngFrom(`choose:${seq}`);
      const strand = strandFor(skills, rng);
      const skill = skills[strand];
      const target = skill + (rng() * 2 - 1) * tuning.variety;
      /** @type {{ off: number, p: Pb, d: number } | null} */
      let best = null;
      for (const family of familiesFor(strand, P)) {
        for (let i = 0; i < tuning.candidatesPerFamily; i++) {
          const seed = `${family.id}:${seq}:${i}`;
          const spec = config.spec(family, seed, N.rngFrom(seed), { strand, skill, tuning });
          let p;
          try { p = P.makeProblem(spec); } catch { continue; }
          if (avoid.recent.includes(p.key) || avoid.contexts.includes(contextOf(p))) continue;
          const d = P.difficultyOf(p);
          const off = Math.abs(d - target);
          if (!best || off < best.off) best = { off, p, d };
        }
      }
      if (!best) {
        if (avoid.recent.length || avoid.contexts.length) return choose(skills, seq, { recent: [], contexts: [] }, P);
        throw new Error("no problem could be made");
      }
      const support = supportFor(best.d - skill, skill);
      const effective = best.d - tuning.helpBonus[support];
      return {
        spec: best.p.spec, key: best.p.key, context: contextOf(best.p), family: best.p.family, strand, support,
        difficulty: round1(best.d), target: round1(target),
        expected: Math.round(expectedSuccess(skill, effective) * 1000) / 1000,
        tries: 0, helped: false,
      };
    }

    /**
     * Begin (or begin again) at a starting point. Stars, prizes and the problem counter are kept.
     * @param {Progress<S>} progress @param {string} startId @param {ProblemSet<S, Pb>} P
     */
    function startAt(progress, startId, P) {
      const start = STARTS.find((s) => s.id === startId);
      if (!start) throw new Error("unknown start: " + startId);
      const family = /** @type {Family} */ (P.familyById(start.familyId));
      progress.start = start.id;
      progress.skills = Object.fromEntries(STRANDS.map((s) => [s, family.base]));
      progress.placement = tuning.placementProblems; // the meter waits until the first problems have placed the child
      progress.current = null;
    }

    /**
     * The problem to play now: the saved one (a reload shows the same problem), or a new one.
     * @param {Progress<S>} progress @param {ProblemSet<S, Pb>} P @returns {Current<S>}
     */
    function currentProblem(progress, P) {
      if (progress.current) return progress.current;
      const c = choose(progress.skills, progress.seq++, { recent: progress.recent, contexts: progress.contexts }, P);
      progress.recent = [...progress.recent, c.key].slice(-tuning.recent);
      progress.contexts = [...progress.contexts, c.context].slice(-tuning.recentContexts);
      if (!progress.seen.includes(c.family)) {
        progress.seen = [...progress.seen, c.family];
        c.firstOfFamily = true;
      }
      progress.current = c;
      return c;
    }

    /**
     * The current problem is finished (solved, or its answer shown). Moves the skill it
     * practised, and the meter (`best`), which only grows, and only once the first few problems
     * after choosing a start have placed the child.
     * Returns { stars, outcome, strand, delta, reached: [families newly reached], rankUp, legend }.
     * @param {Progress<S>} progress @param {How} how @param {ProblemSet<S, Pb>} P
     * @param {(how: How) => number} starsFor
     */
    function record(progress, how, P, starsFor) {
      const c = progress.current;
      const stars = starsFor(how);
      const outcome = outcomeOf(how);
      const speed = progress.placement > 0 ? tuning.placementSpeed : tuning.speed;
      const expected = c ? c.expected : tuning.targetSuccess;
      const strand = c ? c.strand : STRANDS[0];
      const before = progress.skills[strand];
      const after = clamp(before + speed * (outcome - expected), 0, 100);
      progress.skills = { ...progress.skills, [strand]: after };
      if (progress.placement > 0) progress.placement -= 1;
      const bestBefore = progress.best;
      if (progress.placement === 0) progress.best = Math.max(progress.best, overall(progress.skills));
      const reached = P.FAMILIES.filter((f) => f.base > bestBefore && f.base <= progress.best).map((f) => f.id);
      const rankBefore = rankAt(meterPosition(bestBefore, P.FAMILIES));
      const rankNow = rankAt(meterPosition(progress.best, P.FAMILIES));
      const legend = !progress.legend && progress.best >= 100;
      if (legend) progress.legend = true;
      progress.stars += stars;
      if (!how.shown) progress.solved += 1;
      progress.current = null;
      progress.last = { outcome, strand, delta: round1(after - before) };
      return { stars, outcome, strand, delta: after - before, reached, rankUp: rankNow !== rankBefore ? rankNow : null, legend };
    }

    return {
      TUNING: tuning, OUTCOME, STARTS, STRANDS, RANKS, SUPPORT,
      expectedSuccess, supportFor, outcomeOf, choose, startAt, currentProblem, meterPosition, rankAt, record, overall,
    };
  }

  const api = { TUNING, OUTCOME, RANKS, SUPPORT, meterPosition, rankAt, outcomeOf, create };

  if (typeof module === "object" && module.exports) module.exports = api;
  else {
    const g = /** @type {{ MA?: Record<string, unknown> }} */ (/** @type {unknown} */ (root));
    (g.MA || (g.MA = {})).adaptive = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
