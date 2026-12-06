/**
 * Bead-level model of a school abacus, used by the browser game (src/app.js).
 *
 * Each rod has 10 beads. Beads pushed to the LEFT are counted, so a rod's
 * count is 0–10. Rods are ordered most significant first ([tens, ones]).
 * A count of 10 is allowed on purpose: it is the moment to swap "10 ones
 * for 1 ten", which is what children learn on a real abacus.
 *
 * Also holds the rod geometry (where beads rest, how a dragged bead pushes
 * its neighbours, which side a released bead snaps to) as pure functions,
 * so it can be unit-tested without a browser.
 *
 * Plain JavaScript, no build step: a classic <script> in the browser (global
 * `AbacusBeads`) and a CommonJS module in Node/Jest. Types are JSDoc comments.
 */
/**
 * Horizontal layout of one rod. Units are up to the caller (SVG units in the page).
 * @typedef {object} RodGeometry
 * @property {number} left   inner left end of the rod
 * @property {number} right  inner right end of the rod
 * @property {number} size   width one bead takes up on the rod
 */

(() => {
  "use strict";

  const BEADS_PER_ROD = 10;

  class BeadFrame {
    /** @param {number} [rods] number of rods (1–6) */
    constructor(rods = 2) {
      if (!Number.isInteger(rods) || rods < 1 || rods > 6) {
        throw new Error("rods must be an integer between 1 and 6");
      }
      /** @readonly */
      this.rods = rods;
      /** Beads counted (pushed left) on each rod, most significant rod first. @type {number[]} */
      this.counts = new Array(rods).fill(0);
    }

    /** The number the abacus shows, e.g. [2, 10] -> 30. */
    value() {
      return this.counts.reduce((acc, c) => acc * 10 + c, 0);
    }

    /**
     * Show `n` the usual way: one digit per rod.
     * @param {number} n integer in [0, 10^rods - 1]
     */
    setValue(n) {
      const max = 10 ** this.rods - 1;
      if (!Number.isInteger(n) || n < 0 || n > max) {
        throw new Error(`value must be an integer in [0, ${max}]`);
      }
      this.counts = String(n).padStart(this.rods, "0").split("").map(Number);
      return this.value();
    }

    /**
     * Set how many beads are counted on a rod (clamped to 0–10).
     * @param {number} rod
     * @param {number} count
     */
    setCount(rod, count) {
      this.assertRod(rod);
      if (!Number.isInteger(count)) throw new Error("count must be an integer");
      this.counts[rod] = Math.min(BEADS_PER_ROD, Math.max(0, count));
      return this.counts[rod];
    }

    /**
     * Tapping a bead pushes it across, together with the beads in its way:
     * an uncounted bead (and those left of it) slides left, a counted bead
     * (and those right of it) slides back right. Returns the rod's new count.
     * @param {number} rod
     * @param {number} bead 0-based, from the left
     */
    tap(rod, bead) {
      this.assertRod(rod);
      if (!Number.isInteger(bead) || bead < 0 || bead >= BEADS_PER_ROD) {
        throw new Error(`bead must be an integer in [0, ${BEADS_PER_ROD - 1}]`);
      }
      return this.setCount(rod, bead < this.counts[rod] ? bead : bead + 1);
    }

    /**
     * Can the 10 counted beads on `rod` be swapped for 1 bead on the rod to its left?
     * @param {number} rod
     */
    canTradeUp(rod) {
      this.assertRod(rod);
      return rod > 0 && this.counts[rod] === BEADS_PER_ROD && this.counts[rod - 1] < BEADS_PER_ROD;
    }

    /**
     * Swap 10 counted beads on `rod` for 1 bead on the next higher rod (value unchanged).
     * @param {number} rod
     */
    tradeUp(rod) {
      if (!this.canTradeUp(rod)) throw new Error("cannot trade up here");
      this.counts[rod] = 0;
      this.counts[rod - 1] += 1;
    }

    /**
     * Can 1 counted bead on `rod` be swapped for 10 beads on the (empty) rod to its right?
     * @param {number} rod
     */
    canTradeDown(rod) {
      this.assertRod(rod);
      return rod < this.rods - 1 && this.counts[rod] > 0 && this.counts[rod + 1] === 0;
    }

    /**
     * Swap 1 counted bead on `rod` for 10 beads on the next lower rod (value unchanged).
     * @param {number} rod
     */
    tradeDown(rod) {
      if (!this.canTradeDown(rod)) throw new Error("cannot trade down here");
      this.counts[rod] -= 1;
      this.counts[rod + 1] = BEADS_PER_ROD;
    }

    /**
     * @private
     * @param {number} rod
     */
    assertRod(rod) {
      if (!Number.isInteger(rod) || rod < 0 || rod >= this.rods) {
        throw new Error(`rod must be an integer in [0, ${this.rods - 1}]`);
      }
    }
  }

  /**
   * @param {RodGeometry} geom
   */
  function assertGeometry(geom) {
    if (!(geom.size > 0) || geom.right - geom.left < BEADS_PER_ROD * geom.size) {
      throw new Error("rod too short for its beads");
    }
  }

  /**
   * Centre of `bead` when it rests against the left end (counted) or right end.
   * @param {RodGeometry} geom
   * @param {number} bead
   * @param {boolean} counted
   */
  function slotX(geom, bead, counted) {
    return counted
      ? geom.left + geom.size * (bead + 0.5)
      : geom.right - geom.size * (BEADS_PER_ROD - bead - 0.5);
  }

  /**
   * Bead centres for a rod at rest with `count` beads counted.
   * @param {RodGeometry} geom
   * @param {number} count
   * @returns {number[]}
   */
  function restPositions(geom, count) {
    assertGeometry(geom);
    /** @type {number[]} */
    const xs = [];
    for (let i = 0; i < BEADS_PER_ROD; i++) xs.push(slotX(geom, i, i < count));
    return xs;
  }

  /**
   * Move `bead` towards `x` like a real bead: it stops at the rod ends and
   * pushes the beads in its way (they stay where they were pushed).
   * Returns new centres; the input array is not changed.
   * @param {RodGeometry} geom
   * @param {number[]} positions current bead centres, left to right
   * @param {number} bead index of the dragged bead
   * @param {number} x wanted centre of the dragged bead
   * @returns {number[]}
   */
  function dragBead(geom, positions, bead, x) {
    assertGeometry(geom);
    const xs = positions.slice();
    xs[bead] = Math.min(slotX(geom, bead, false), Math.max(slotX(geom, bead, true), x));
    for (let i = bead - 1; i >= 0; i--) xs[i] = Math.min(xs[i], xs[i + 1] - geom.size);
    for (let i = bead + 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + geom.size);
    return xs;
  }

  /**
   * How many beads count if the rod is let go now: each bead snaps to the end
   * it is nearer to. Beads never pass each other, so the counted ones are
   * always the leftmost ones.
   * @param {RodGeometry} geom
   * @param {number[]} positions
   */
  function countFromPositions(geom, positions) {
    let count = 0;
    positions.forEach((x, i) => {
      if (x - slotX(geom, i, true) < slotX(geom, i, false) - x) count++;
    });
    return count;
  }

  /** Singular and plural name of each place, ones first. */
  const PLACE_NAMES = [
    ["one", "ones"], ["ten", "tens"], ["hundred", "hundreds"],
    ["thousand", "thousands"], ["ten thousand", "ten thousands"], ["hundred thousand", "hundred thousands"],
  ];

  /**
   * Name of the place a rod stands for, e.g. rod 0 of 3 -> "hundreds".
   * @param {number} rod index, most significant first
   * @param {number} rods number of rods
   * @param {number} [count] pick singular when count is 1 (default: plural)
   */
  function placeName(rod, rods, count = 2) {
    const names = PLACE_NAMES[rods - 1 - rod];
    if (!names) throw new Error("unsupported place");
    return count === 1 ? names[0] : names[1];
  }

  /**
   * Words for bead counts per rod (most significant first), e.g.
   * [1, 2, 6] -> "1 hundred, 2 tens and 6 ones", [0, 4] -> "4 ones".
   * Zero places are left out unless `always` is set ([2, 0] -> "2 tens and 0 ones").
   * @param {number[]} counts
   * @param {boolean} [always]
   */
  function placeWords(counts, always = false) {
    const parts = counts
      .map((c, rod) => ({ c, text: `${c} ${placeName(rod, counts.length, c)}` }))
      .filter((part, i) => always || part.c !== 0 || (i === counts.length - 1 && counts.every((c) => c === 0)))
      .map((part) => part.text);
    return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  }

  const api = {
    BEADS_PER_ROD,
    BeadFrame,
    slotX,
    restPositions,
    dragBead,
    countFromPositions,
    placeName,
    placeWords,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.AbacusBeads = api; // browser: read by src/app.js
  }
})();
