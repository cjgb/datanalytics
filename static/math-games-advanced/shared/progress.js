/**
 * Saved progress, the same in every Number Squad game (no page code): what the browser
 * remembers between visits, checked and repaired on every load, so a damaged save never
 * breaks the game.
 *
 * Each game saves under its own key in localStorage ("number-squad-<game>"; the start page
 * finds them all by that prefix, see PREFIX). Saved shape (version 1): see Progress in
 * adaptive.js. `skills` move up and down with every problem; `best` is the highest the skills
 * together have been (the meter shows `best`, so it never shrinks). The problem on screen is
 * saved as its spec (the game's src/problems.js), with its wrong tries and hint, so a reload
 * shows the same problem in the same state.
 *
 * A game makes its store with create(config): its key, its skills and starts, and how to
 * check a saved spec (see Config). Plain browser script: adds MA.progress to the global MA
 * namespace; loadable with require(). Types are JSDoc comments (checked by `npm run check`).
 */
/**
 * @template S
 * @typedef {import("./adaptive.js").Progress<S>} Progress
 */
/**
 * @template S
 * @typedef {import("./adaptive.js").Current<S>} Current
 */
/** @typedef {{ getItem(k: string): string | null }} Readable */
/** @typedef {{ setItem(k: string, v: string): void }} Writable */
/**
 * What the store needs of the game's src/problems.js and src/rewards.js.
 * @template S, Pb
 * @typedef {{ familyById(id: string): unknown, makeProblem(spec: S): Pb, difficultyOf(p: Pb): number }} Problems
 */
/** @typedef {{ ITEMS: readonly unknown[], cleanOutfit(outfit: unknown, stars: number): import("./rewards.js").Outfit }} Wardrobe */
/**
 * What a game tells the store.
 * @template S
 * @template {{ key: string, family: string }} Pb
 * @typedef {object} Config
 * @property {string} key             where it is saved in localStorage: PREFIX + the game's folder name
 * @property {string[]} strands       the skills (as in the game's src/adaptive.js)
 * @property {string[]} starts        the ids of the starting points
 * @property {(raw: Record<string, any>) => S | null} cleanSpec
 *   a saved spec, checked and rebuilt with only known fields (null: it can't make a problem);
 *   `raw.seed` is already known to be a short string
 * @property {(spec: S, p: Pb) => string} strandOf   the skill a problem practises
 * @property {(p: Pb) => string} [contextOf]  a problem's setting (default: p.context)
 */

(function (root) {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./rewards.js")} */
  const Rewards = node ? require("./rewards.js") : /** @type {any} */ (root).MA.rewards;

  /** Every Number Squad game saves under a key that starts like this. */
  const PREFIX = "number-squad-";
  /** Keep this many recent problem keys. */
  const RECENT = 12;

  /**
   * Stars for a finished problem, as in every Number Squad game: ⭐⭐ right first time with no
   * help, ⭐ after a wrong try or with the 💡 hint, none when the answer was shown.
   * @param {import("./adaptive.js").How} how
   */
  function starsFor({ wrongTries = 0, hintUsed = false, shown = false }) {
    return Rewards.starsFor({ solved: !shown, mistakes: wrongTries, helped: hintUsed });
  }

  const count = (/** @type {unknown} */ v) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);
  const score = (/** @type {unknown} */ v) => (typeof v === "number" && isFinite(v) ? Math.min(100, Math.max(0, v)) : 0);
  const strings = (/** @type {unknown} */ v, /** @type {number} */ max) =>
    (Array.isArray(v) ? v.filter((k) => typeof k === "string" && k.length <= 80).slice(-max) : []);

  /**
   * A game's store.
   * @template S
   * @template {{ key: string, family: string }} Pb
   * @param {Config<S, Pb>} config
   */
  function create(config) {
    const STORAGE_KEY = config.key;
    const STARTS = [...config.starts];
    const contextOf = config.contextOf || ((/** @type {Pb} */ p) => /** @type {{ context: string }} */ (/** @type {unknown} */ (p)).context);
    /** The skills together, as the meter counts them. @param {Record<string, number>} s */
    const overall = (s) => config.strands.reduce((sum, k) => sum + s[k], 0) / config.strands.length;

    /** @returns {Progress<S>} */
    function emptyProgress() {
      return {
        version: 1, start: null, skills: Object.fromEntries(config.strands.map((s) => [s, 0])), best: 0, placement: 0, seq: 0, current: null,
        recent: [], contexts: [], seen: [], stars: 0, solved: 0, legend: false, last: null,
        outfit: Rewards.emptyOutfit(), seenPrizes: 0,
      };
    }

    /**
     * The saved problem, if it still makes a problem (a damaged one is dropped: a new problem
     * is dealt instead).
     * @param {unknown} raw @param {Problems<S, Pb>} P @returns {Current<S> | null}
     */
    function cleanCurrent(raw, P) {
      if (!raw || typeof raw !== "object") return null;
      const c = /** @type {Record<string, any>} */ (raw);
      const s = c.spec;
      if (!s || typeof s !== "object" || typeof s.seed !== "string" || s.seed.length > 80) return null;
      const spec = config.cleanSpec(s);
      if (!spec) return null;
      let p;
      try { p = P.makeProblem(spec); } catch { return null; }
      const support = c.support === 0 || c.support === 1 || c.support === 2 ? c.support : 2;
      return {
        spec, key: p.key, context: contextOf(p), family: p.family,
        strand: config.strandOf(spec, p),
        support,
        difficulty: score(c.difficulty) || P.difficultyOf(p),
        target: score(c.target),
        expected: typeof c.expected === "number" && c.expected >= 0 && c.expected <= 1 ? c.expected : 0.8,
        firstOfFamily: c.firstOfFamily === true ? true : undefined,
        tries: Math.min(count(c.tries), 20),
        helped: c.helped === true,
      };
    }

    /**
     * Turn whatever was stored into valid progress. `P` is the game's src/problems.js, `R` its
     * src/rewards.js.
     * @param {unknown} data @param {Problems<S, Pb>} P @param {Wardrobe} R
     * @returns {Progress<S>}
     */
    function sanitize(data, P, R) {
      const out = emptyProgress();
      if (!data || typeof data !== "object") return out;
      const d = /** @type {Record<string, any>} */ (data);
      if (d.version !== 1) return out;
      out.start = STARTS.includes(d.start) ? d.start : null;
      const sk = d.skills && typeof d.skills === "object" ? d.skills : {};
      out.skills = Object.fromEntries(config.strands.map((s) => [s, score(sk[s])]));
      out.placement = Math.min(count(d.placement), 10);
      // the meter never sits below the skills, except while a new start is being placed
      out.best = out.placement > 0 ? score(d.best) : Math.max(score(d.best), overall(out.skills));
      out.seq = count(d.seq);
      out.current = out.start ? cleanCurrent(d.current, P) : null;
      out.recent = strings(d.recent, RECENT);
      out.contexts = strings(d.contexts, 4);
      out.seen = strings(d.seen, 50).filter((id) => P.familyById(id));
      out.stars = Math.min(count(d.stars), 1e6);
      out.solved = Math.min(count(d.solved), 1e7);
      out.legend = d.legend === true || out.best >= 100;
      out.last = null;
      out.outfit = R.cleanOutfit(d.outfit, out.stars);
      out.seenPrizes = Math.min(count(d.seenPrizes), R.ITEMS.length);
      return out;
    }

    /**
     * `storage` is anything with getItem/setItem (e.g. localStorage), or undefined.
     * @param {Readable | undefined} storage @param {Problems<S, Pb>} P @param {Wardrobe} R
     */
    function load(storage, P, R) {
      try {
        const raw = storage ? storage.getItem(STORAGE_KEY) : null;
        return sanitize(raw !== null ? JSON.parse(raw) : null, P, R);
      } catch {
        return emptyProgress();
      }
    }

    /** @param {Writable | undefined} storage @param {Progress<S>} progress */
    function save(storage, progress) {
      if (!storage) return;
      try { storage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* quota / privacy mode */ }
    }

    return { STORAGE_KEY, STARTS, starsFor, emptyProgress, sanitize, load, save };
  }

  const api = { PREFIX, starsFor, create };

  if (node) module.exports = api;
  else {
    const g = /** @type {{ MA?: Record<string, unknown> }} */ (/** @type {unknown} */ (root));
    (g.MA || (g.MA = {})).progress = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
