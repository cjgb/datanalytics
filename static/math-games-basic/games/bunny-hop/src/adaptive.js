/**
 * Adaptive difficulty: the child's skill, choosing the next puzzle, and learning from
 * how it went. No DOM access.
 *
 * Skill and puzzle difficulty share one scale, 0 to 100 (see src/puzzles.js). The child has
 * two skills, one for adding and one for taking away (STRANDS), so the game can practise
 * exactly what they need: each puzzle is an addition or a subtraction (the weaker one a bit
 * more often), picked near that skill (a little easier or harder, for variety), with help
 * that depends on how far it is above the skill. After each puzzle that skill moves,
 * chess-rating style: up when a puzzle goes better than expected, down when it goes worse.
 * The growing meter shows the two skills together.
 *
 * Plain browser script: exposes the global `NumberLineAdaptive`; loadable with require().
 */
(function (root) {
  "use strict";

  const TUNING = {
    targetSuccess: 0.8,       // a puzzle right at the child's skill is solved cleanly 80% of the time
    spread: 5,                // how fast that chance changes with difficulty (points per "e")
    variety: 6,               // next puzzle: skill ± up to this many points
    speed: 14,                // how far a skill moves after a puzzle (times "surprise")
    placementSpeed: 28,       // ...for the first few puzzles after choosing a start
    placementPuzzles: 5,
    helpBonus: [6, 3, 0],     // guided / less help / on my own make a puzzle this much easier
    candidatesPerFamily: 12,  // puzzles considered from each family when choosing
    recent: 8,                // don't repeat any of the last few puzzles
    weakerStrandShare: 0.65,  // how often the weaker of adding / taking away is practised...
    strandGap: 4,             // ...once the two skills are this many points apart
    missingShare: 0.25,       // about 1 puzzle in 4 is a missing-number one ("3 + ? = 7")...
    missingFrom: 12,          // ...once the skill is at least this
  };

  /** The separate skills: adding and taking away. */
  const STRANDS = ["add", "sub"];
  const strandOf = (p) => (p.op === "+" ? "add" : "sub");
  const OP_OF = { add: "+", sub: "-" };

  /** The two skills together: what the growing meter shows. */
  const overall = (skills) => (skills.add + skills.sub) / 2;

  /** How well a puzzle went, from 1 (clean) to 0. */
  const OUTCOME = { clean: 1, oneSlip: 0.6, help: 0.3, struggle: 0.2 };

  /** Starting points: a first skill value, at the start of a family. */
  const STARTS = [
    { id: "basic", familyId: "to10", icon: "🥕", name: "Basic", about: "Numbers up to 10", example: "4 + 3" },
    { id: "intermediate", familyId: "tens", icon: "🐸", name: "Intermediate", about: "Numbers up to 100", example: "30 + 40" },
    { id: "advanced", familyId: "hundreds", icon: "🦘", name: "Advanced", about: "Hundreds", example: "300 + 400" },
  ];

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const keyOf = (p) => p.a + p.op + p.b + (p.kind === "missing" ? "?" : "");

  /** Chance of a clean solve for a child of `skill` on a puzzle of (effective) difficulty `d`. */
  function expectedSuccess(skill, d) {
    const odds = (1 - TUNING.targetSuccess) / TUNING.targetSuccess;
    return 1 / (1 + odds * Math.exp((d - skill) / TUNING.spread));
  }

  /**
   * How much help for a puzzle `gap` points above the child's skill: guided (0), less help
   * (1) or on my own (2). The bar rises with skill, so help fades as the child grows: at
   * the top even the harder puzzles come with little help.
   */
  function supportFor(gap, skill) {
    const need = gap - skill / 15;
    if (need > 0) return 0;
    if (need > -4) return 1;
    return 2;
  }

  function outcomeOf({ wrongTries, hintUsed }) {
    if (hintUsed) return OUTCOME.help;
    if (wrongTries >= 2) return OUTCOME.struggle;
    if (wrongTries === 1) return OUTCOME.oneSlip;
    return OUTCOME.clean;
  }

  // Small seeded random numbers, so the same state always deals the same puzzle.
  function rngFor(seq) {
    let t = (seq * 2654435761) >>> 0;
    return () => {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Choose puzzle number `seq` for a child with `skills` ({ add, sub }):
   *   1. adding or taking away: the weaker one more often (when they're apart);
   *   2. plain ("3 + 4 = ?") or, now and then, missing-number ("3 + ? = 7");
   *   3. aim at that skill ± variety and take the closest of a handful of candidates from
   *      every family, skipping recent puzzles;
   *   4. pick the help from how far it is above the skill.
   * `P` is src/puzzles.js.
   */
  function choosePuzzle(skills, seq, recent, P) {
    const rng = rngFor(seq);
    const weaker = skills.add <= skills.sub ? "add" : "sub";
    const apart = Math.abs(skills.add - skills.sub) >= TUNING.strandGap;
    const roll = rng();
    const strand = apart ? (roll < TUNING.weakerStrandShare ? weaker : STRANDS.find((s) => s !== weaker))
                         : (roll < 0.5 ? "add" : "sub");
    const skill = skills[strand];
    const kind = skill >= TUNING.missingFrom && rng() < TUNING.missingShare ? "missing" : "plain";
    const target = skill + (rng() * 2 - 1) * TUNING.variety;
    let best = null;
    for (const family of P.FAMILIES) {
      for (let i = 0; i < TUNING.candidatesPerFamily; i++) {
        const made = P.puzzleFor(family, seq * TUNING.candidatesPerFamily + i, OP_OF[strand]);
        const p = kind === "missing" ? { ...made, kind } : made;
        if (recent.includes(keyOf(p))) continue;
        const d = P.difficultyOf(p, family);
        const off = Math.abs(d - target);
        if (!best || off < best.off) best = { off, p, family, d };
      }
    }
    if (!best) return recent.length ? choosePuzzle(skills, seq, [], P) : null;   // everything was recent: allow repeats
    const support = supportFor(best.d - skill, skill);
    const effective = best.d - TUNING.helpBonus[support];
    return {
      a: best.p.a, b: best.p.b, op: best.p.op, kind: best.p.kind || "plain", family: best.family.id, support,
      strand, difficulty: Math.round(best.d * 10) / 10,
      target: Math.round(target * 10) / 10,
      expected: Math.round(expectedSuccess(skill, effective) * 1000) / 1000,
    };
  }

  /** Begin (or begin again) at a starting point. Stars and the puzzle counter are kept. */
  function startAt(progress, startId, P) {
    const start = STARTS.find((s) => s.id === startId);
    if (!start) throw new Error("unknown start: " + startId);
    progress.start = start.id;
    const base = P.familyById(start.familyId).base;
    progress.skills = { add: base, sub: base };
    progress.placement = TUNING.placementPuzzles;   // the meter waits until the first puzzles have placed the child
    progress.current = null;
  }

  /** The puzzle to play now: the saved one (a reload shows the same puzzle), or a new one. */
  function currentPuzzle(progress, P) {
    if (progress.current) return progress.current;
    const c = choosePuzzle(progress.skills, progress.seq++, progress.recent, P);
    progress.current = c;
    progress.recent = [...progress.recent, keyOf(c)].slice(-TUNING.recent);
    if (!progress.seen.includes(c.family)) { progress.seen = [...progress.seen, c.family]; c.firstOfFamily = true; }
    return c;
  }

  /**
   * Where a skill sits on the growing meter, from 0 to 1. The family icons are evenly
   * spaced (family i at i / families); the skill moves linearly between their bases.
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

  /**
   * The current puzzle was solved. Moves the skill it practised (adding or taking away),
   * and the meter (`best`, the two skills together), which only grows, and only once the
   * first few puzzles after choosing a start have placed the child (so a too-high start
   * doesn't leave the meter stuck).
   * Returns { points, outcome, delta, reached: [families newly reached], champion }.
   */
  function recordSolve(progress, how, P, pointsFor) {
    const c = progress.current;
    const points = pointsFor(how);
    const outcome = outcomeOf(how);
    const speed = progress.placement > 0 ? TUNING.placementSpeed : TUNING.speed;
    const expected = c && typeof c.expected === "number" ? c.expected : TUNING.targetSuccess;
    const strand = c && c.op === "-" ? "sub" : "add";
    const before = progress.skills[strand];
    const after = clamp(before + speed * (outcome - expected), 0, 100);
    progress.skills = { ...progress.skills, [strand]: after };
    if (progress.placement > 0) progress.placement -= 1;
    const bestBefore = progress.best;
    if (progress.placement === 0) progress.best = Math.max(progress.best, overall(progress.skills));
    const reached = P.FAMILIES.filter((f) => f.base > bestBefore && f.base <= progress.best).map((f) => f.id);
    const champion = bestBefore < 100 && progress.best >= 100;
    progress.points += points;
    progress.solved += 1;
    progress.current = null;
    progress.last = { outcome, strand, delta: Math.round((after - before) * 10) / 10 };
    return { points, outcome, strand, delta: after - before, reached, champion };
  }

  const api = {
    TUNING, OUTCOME, STARTS, STRANDS,
    expectedSuccess, supportFor, outcomeOf, choosePuzzle, startAt, currentPuzzle, meterPosition, recordSolve,
    overall, strandOf,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NumberLineAdaptive = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
