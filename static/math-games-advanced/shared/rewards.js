/**
 * Rewards work the same way in every Number Squad game (each game keeps its own stars and
 * prizes):
 *
 *   ⭐ Stars. Every solved problem earns stars:
 *        ⭐⭐  right first time, with no help
 *        ⭐   solved after a mistake, or with help
 *        —    the answer was shown
 *   🎁 Prizes. Stars open prizes at the same milestones in every game (MILESTONES): hero
 *        gear for the game's hero to wear. A game lists its gear and gets its wardrobe
 *        with wardrobe(items): what to put on, what goes on by itself, what to draw.
 *
 * Pure logic (no DOM): the games and tests/unit/shared.test.js use the very same file.
 * Types are JSDoc comments (checked by `npm run check`).
 * Plain browser script: adds MA.rewards to the global MA namespace; loadable with require().
 */
/**
 * @typedef {object} Prize
 * @property {string} id
 * @property {string} emoji
 * @property {string} name
 * @property {number} stars       the milestone that opens it (0: open from the start)
 * @property {string} [slot]      for things to wear: head, face, neck or hand
 * @property {{ dx?: number, dy?: number, s?: number }} [at]  where it sits on the character
 */
/** @typedef {{ head: string | null, face: string | null, neck: string | null, hand: string | null }} Outfit */
/** @typedef {"head" | "face" | "neck" | "hand"} Slot */

(function (root) {
  'use strict';

  /** Stars for one puzzle. */
  const STARS = Object.freeze({ perfect: 2, helped: 1, none: 0 });

  /** Star counts where prizes open, the same in every game. @type {readonly number[]} */
  const MILESTONES = Object.freeze([5, 15, 30, 50, 75, 100, 140, 180, 230, 300]);

  /**
   * Stars for a solved puzzle. `mistakes`: wrong answers before the right one;
   * `helped`: a hint or help was used; `solved: false`: skipped or shown (no stars).
   * @param {{ solved?: boolean, mistakes?: number, helped?: boolean }} [how]
   * @returns {number}
   */
  function starsFor({ solved = true, mistakes = 0, helped = false } = {}) {
    if (!solved) return STARS.none;
    return mistakes === 0 && !helped ? STARS.perfect : STARS.helped;
  }

  /** Two stars: "⭐⭐". @param {number} n */
  const starText = (n) => '⭐'.repeat(Math.max(0, n | 0));

  /**
   * Prizes open with `stars` stars.
   * @template {{ stars: number }} T
   * @param {T[]} items
   * @param {number} stars
   * @returns {T[]}
   */
  const unlocked = (items, stars) => items.filter((it) => stars >= it.stars);

  /** @param {{ stars: number } | null | undefined} item @param {number} stars */
  const isUnlocked = (item, stars) => !!item && stars >= item.stars;

  /**
   * Prizes that opened between `before` and `after` stars (for the "new prize!" moment).
   * @template {{ stars: number }} T
   * @param {T[]} items
   * @param {number} before
   * @param {number} after
   * @returns {T[]}
   */
  function newlyUnlocked(items, before, after) {
    return items.filter((it) => it.stars > before && it.stars <= after);
  }

  /**
   * The next prize to win, or null when everything is open.
   * @template {{ stars: number }} T
   * @param {T[]} items
   * @param {number} stars
   * @returns {T | null}
   */
  function nextPrize(items, stars) {
    return [...items].sort((a, b) => a.stars - b.stars).find((it) => it.stars > stars) || null;
  }

  /**
   * How far to the next prize, for a progress bar. `from` is the milestone before it (or 0),
   * so the bar fills up again for every prize.
   * @template {{ stars: number }} T
   * @param {T[]} items
   * @param {number} stars
   * @returns {{ next: T | null, from: number, to: number, have: number, left: number, fraction: number }}
   */
  function progressTo(items, stars) {
    const next = nextPrize(items, stars);
    if (!next) return { next: null, from: 0, to: stars, have: stars, left: 0, fraction: 1 };
    const before = items.filter((it) => it.stars <= stars).map((it) => it.stars);
    const from = before.length ? Math.max(...before) : 0;
    const fraction = next.stars === from ? 1 : (stars - from) / (next.stars - from);
    return { next, from, to: next.stars, have: stars, left: next.stars - stars, fraction: Math.max(0, Math.min(1, fraction)) };
  }

  /**
   * Check a prize list: ids unique, milestones from MILESTONES, in order. Returns problems (empty = fine).
   * @param {Prize[]} items
   * @returns {string[]}
   */
  function checkPrizes(items) {
    /** @type {string[]} */
    const problems = [];
    const ids = new Set();
    let last = -1;
    for (const it of items) {
      if (!it || typeof it.id !== 'string') { problems.push('a prize without an id'); continue; }
      if (ids.has(it.id)) problems.push(`${it.id}: id used twice`);
      ids.add(it.id);
      if (it.stars !== 0 && !MILESTONES.includes(it.stars)) problems.push(`${it.id}: ${it.stars} is not a milestone`);
      if (it.stars < last) problems.push(`${it.id}: out of order`);
      last = it.stars;
      if (!it.emoji || !it.name) problems.push(`${it.id}: needs an emoji and a name`);
    }
    return problems;
  }

  // ---------- wardrobes: hero gear to wear ----------
  /** A character wears one thing per slot. @type {readonly Slot[]} */
  const SLOTS = Object.freeze(/** @type {Slot[]} */ (['head', 'face', 'neck', 'hand']));
  /** @returns {Outfit} */
  const emptyOutfit = () => ({ head: null, face: null, neck: null, hand: null });

  /**
   * Put a thing on (replacing whatever was in its slot) or, if it's on already, take it off.
   * @param {Prize[]} items
   * @param {Outfit} outfit
   * @param {string} id
   * @param {number} stars
   * @returns {Outfit}
   */
  function toggleOutfit(items, outfit, id, stars) {
    const item = items.find((it) => it.id === id);
    if (!item || !item.slot || !isUnlocked(item, stars)) return outfit;
    const slot = /** @type {Slot} */ (item.slot);
    return { ...outfit, [slot]: outfit[slot] === id ? null : id };
  }

  /**
   * Keep only known, unlocked things in the right slots (for loading saved progress).
   * @param {Prize[]} items
   * @param {unknown} outfit
   * @param {number} stars
   * @returns {Outfit}
   */
  function cleanOutfit(items, outfit, stars) {
    const out = emptyOutfit();
    if (!outfit || typeof outfit !== 'object') return out;
    const given = /** @type {Record<string, unknown>} */ (outfit);
    for (const slot of SLOTS) {
      const item = items.find((it) => it.id === given[slot]);
      if (item && item.slot === slot && isUnlocked(item, stars)) out[slot] = item.id;
    }
    return out;
  }

  /**
   * Newly won things go on by themselves, if nothing is worn in their slot yet.
   * @param {Prize[]} items
   * @param {Outfit} outfit
   * @param {Prize[]} won
   * @param {number} stars
   * @returns {Outfit}
   */
  function wearNew(items, outfit, won, stars) {
    let out = { ...outfit };
    for (const it of won) if (it.slot && !out[/** @type {Slot} */ (it.slot)]) out = toggleOutfit(items, out, it.id, stars);
    return out;
  }

  /**
   * The outfit as things to draw, for MA.cast: { head: { emoji, dx, dy, s }, ... }.
   * @param {Prize[]} items
   * @param {Partial<Outfit> | null | undefined} outfit
   * @returns {Record<string, { emoji: string, dx?: number, dy?: number, s?: number }>}
   */
  function outfitThings(items, outfit) {
    /** @type {Record<string, { emoji: string, dx?: number, dy?: number, s?: number }>} */
    const out = {};
    for (const slot of SLOTS) {
      const it = items.find((x) => x.id === (outfit && outfit[slot]));
      if (it) out[slot] = { emoji: it.emoji, ...(it.at || {}) };
    }
    return out;
  }

  /**
   * A hero's wardrobe: the game's gear (in the order it unlocks), with the wardrobe rules
   * above bound to it. What each game's src/rewards.js publishes.
   * @param {Prize[]} items
   */
  function wardrobe(items) {
    return {
      ITEMS: items,
      /** @param {string} id */
      itemById: (id) => items.find((it) => it.id === id),
      /** Gear unlocked by going from `before` to `after` stars. @param {number} before @param {number} after */
      newlyUnlocked: (before, after) => newlyUnlocked(items, before, after),
      /** Put a thing on (replacing whatever was in its slot) or, if it's on already, take it off. @param {Outfit} outfit @param {string} id @param {number} stars */
      toggle: (outfit, id, stars) => toggleOutfit(items, outfit, id, stars),
      /** Newly won gear goes on by itself, if nothing is worn in its slot yet. @param {Outfit} outfit @param {Prize[]} won @param {number} stars */
      wearNew: (outfit, won, stars) => wearNew(items, outfit, won, stars),
      /** Keep only known, unlocked things in the right slots (for loading saved progress). @param {unknown} outfit @param {number} stars */
      cleanOutfit: (outfit, stars) => cleanOutfit(items, outfit, stars),
      /** What the hero wears, for the cast to draw: { head: { emoji, dx, dy, s }, ... }. @param {Partial<Outfit> | null | undefined} outfit */
      things: (outfit) => outfitThings(items, outfit),
    };
  }

  const api = {
    STARS, MILESTONES, starsFor, starText, unlocked, isUnlocked, newlyUnlocked, nextPrize, progressTo, checkPrizes,
    SLOTS, emptyOutfit, toggleOutfit, cleanOutfit, wearNew, outfitThings, wardrobe,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    const g = /** @type {{ MA?: Record<string, unknown> }} */ (/** @type {unknown} */ (root));
    const ns = g.MA || (g.MA = {});
    ns.rewards = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
