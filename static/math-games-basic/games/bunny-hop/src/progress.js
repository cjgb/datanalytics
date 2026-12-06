/**
 * Saved progress and stars (no DOM access). The adaptive rules live in src/adaptive.js.
 *
 * Saved shape (version 6):
 *   { version: 6, start: "basic" | null, skills: { add: 0, sub: 0 }, best: 0, placement: 0,
 *     seq: 0, current: { a, b, op, kind, family, support, strand, difficulty, target,
 *     expected } | null, recent: ["3+2", ...], seen: ["to10", ...], points: 0, solved: 0,
 *     last: null, outfit: { head, face, neck, hand }, seenPrizes: 0 }
 * `skills` move up and down with every puzzle; `best` is the highest the two together have
 * been (the growing meter shows `best`, so it never shrinks). Stars are kept as points, 5 a
 * star; `seenPrizes` is how many won prizes the child has looked at (the 🎁 dot).
 *
 * Plain browser script: exposes the global `NumberLineProgress`; loadable with require().
 */
(function (root) {
  "use strict";

  // The star rule is the same in every game (../../shared/rewards.js).
  const Rewards = typeof module === "object" && module.exports ? require("../../../shared/rewards.js") : root.MA.rewards;

  /** Key used in localStorage; older versions stored there are upgraded on load. */
  const STORAGE_KEY = "numberline-progress";
  const RECENT = 8;

  /** Family order of the step ladders of versions 3 and 4 (to upgrade those saves). */
  const V3_LEVEL_IDS = ["to10", "to20", "tens", "tensOnes", "hundreds", "hundredsTens", "big"];
  const V4_LEVEL_IDS = ["to10", "to20", "fives", "tens", "tensOnes", "tensFives", "hundreds", "hundredsTens", "bigJumps", "big"];
  const STARTS = ["basic", "intermediate", "advanced"];

  /**
   * Points for a solved puzzle (5 a star), as in every game: ⭐⭐ right first time with no
   * help, ⭐ after a wrong try or with the 💡 hint.
   */
  function pointsFor({ wrongTries = 0, hintUsed = false } = {}) {
    return 5 * Rewards.starsFor({ mistakes: wrongTries, helped: hintUsed });
  }

  /** Stars for a score: 10 pts = 2 stars, 5 pts = 1. */
  function starsFor(points) {
    return points === undefined ? 0 : Math.round(points / 5);
  }

  const emptyOutfit = () => ({ head: null, face: null, neck: null, hand: null });

  function emptyProgress() {
    return { version: 6, start: null, skills: { add: 0, sub: 0 }, best: 0, placement: 0, seq: 0, current: null,
             recent: [], seen: [], points: 0, solved: 0, last: null, outfit: emptyOutfit(), seenPrizes: 0 };
  }

  const totalStars = (progress) => progress.points / 5;

  const count = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  /** Points always come in 5s (a star each). */
  const pointsOf = (v) => count(v) - (count(v) % 5);
  const score = (v) => (typeof v === "number" && isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);
  const isPuzzle = (p) => !!p && Number.isInteger(p.a) && Number.isInteger(p.b) && p.b > 0 && (p.op === "+" || p.op === "-");

  /**
   * Turn whatever was stored into version-6 progress. `P` is src/puzzles.js, `R`
   * src/rewards.js.
   *   v5/v6: checked and repaired (v5 had one skill: it becomes both);  v3/v4 (step
   *   ladders): the step becomes a skill value, and the puzzle on screen stays;  v1/v2: the
   *   stars are kept, the child picks a start again.
   */
  function upgrade(data, P, R) {
    const out = upgradeSkills(data, P);
    out.outfit = R ? R.cleanOutfit(data && data.outfit, out.points / 5) : emptyOutfit();
    out.seenPrizes = Math.min(count(data && data.seenPrizes), 100);
    return out;
  }

  function upgradeSkills(data, P) {
    const out = emptyProgress();
    if (!data || typeof data !== "object") return out;
    const strings = (v) => (Array.isArray(v) ? v.filter((k) => typeof k === "string") : []);
    const both = (v) => ({ add: v, sub: v });

    if (data.version === 5 || data.version === 6) {
      out.start = STARTS.includes(data.start) ? data.start : null;
      out.skills = data.version === 6 && data.skills && typeof data.skills === "object"
        ? { add: score(data.skills.add), sub: score(data.skills.sub) }
        : both(score(data.skill));
      out.placement = count(data.placement);
      // The meter never sits below the skills, except while a new start is being placed.
      const together = (out.skills.add + out.skills.sub) / 2;
      out.best = out.placement > 0 ? score(data.best) : Math.max(score(data.best), together);
      out.seq = count(data.seq);
      const c = data.current;
      const kind = c && c.kind === "missing" ? "missing" : "plain";
      out.current = isPuzzle(c) && [0, 1, 2].includes(c.support) && P.isPlayable({ ...c, kind }, P.familyById(c.family))
        ? { a: c.a, b: c.b, op: c.op, kind: c.kind === "missing" ? "missing" : "plain", family: c.family,
            support: c.support, strand: c.op === "-" ? "sub" : "add",
            difficulty: score(c.difficulty), target: score(c.target),
            expected: typeof c.expected === "number" ? c.expected : 0.8 }
        : null;
      out.recent = strings(data.recent).slice(-RECENT);
      out.seen = strings(data.seen).filter((id) => P.familyById(id));
      out.points = pointsOf(data.points);
      out.solved = count(data.solved);
      return out;
    }

    if (data.version === 3 || data.version === 4) {
      // The old step -> the family it was on (+ a little for less help) as the skill.
      const where = (v) => {
        if (data.version === 4) {
          const step = count(v);
          return { id: V4_LEVEL_IDS[Math.min(Math.floor(step / 3), V4_LEVEL_IDS.length - 1)], support: step % 3 };
        }
        return { id: V3_LEVEL_IDS[Math.min(count(v), V3_LEVEL_IDS.length - 1)], support: 0 };
      };
      const skillAt = (w) => P.familyById(w.id).base + 3 * w.support;
      const now = where(data.version === 4 ? data.step : data.level);
      out.start = STARTS.includes(data.start) ? data.start : null;
      out.skills = both(skillAt(now));
      out.best = Math.max(skillAt(now), skillAt(where(data.best)));
      out.seq = count(data.seq);
      if (isPuzzle(data.current) && P.isPlayable(data.current, P.familyById(now.id))) {
        const c = data.current;
        const family = P.familyById(now.id);
        out.current = { a: c.a, b: c.b, op: c.op, kind: "plain", family: now.id, support: now.support,
                        strand: c.op === "-" ? "sub" : "add",
                        difficulty: P.difficultyOf(c, family), target: skillAt(now), expected: 0.8 };
      }
      out.recent = strings(data.recent).slice(-RECENT);
      out.points = pointsOf(data.points);
      out.solved = count(data.solved);
      return out;
    }

    // Versions 1 and 2 (fixed puzzles / level blocks): keep the stars. Each solved puzzle
    // was worth 5 or 10 points; anything else is damage and is left out.
    const sum = (solved) => (solved && typeof solved === "object"
      ? Object.keys(solved).reduce((t, k) => t + (solved[k] === 5 || solved[k] === 10 ? solved[k] : 0), 0) : 0);
    if (data.version === 2 && data.levels && typeof data.levels === "object") {
      for (const id in data.levels) {
        const lv = data.levels[id] && typeof data.levels[id] === "object" ? data.levels[id] : {};
        out.points += sum(lv.solved) + pointsOf(lv.banked);
      }
    } else if (data.solved && typeof data.solved === "object") {
      out.points = sum(data.solved);
    }
    return out;
  }

  /** `storage` is anything with getItem/setItem (e.g. localStorage), or undefined. */
  function loadProgress(storage, P, R) {
    try {
      const raw = storage ? storage.getItem(STORAGE_KEY) : null;
      return upgrade(raw !== null ? JSON.parse(raw) : null, P, R);
    } catch (e) {
      return emptyProgress();
    }
  }

  function saveProgress(storage, progress) {
    if (!storage) return;
    try { storage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) { /* quota / privacy mode */ }
  }

  const api = { STORAGE_KEY, pointsFor, starsFor, emptyProgress, totalStars, loadProgress, saveProgress };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NumberLineProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
