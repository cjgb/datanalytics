/**
 * Estimate!'s numbers: the shared ones (../../shared/numbers.js: seeded randomness, writing
 * "4,586" and "€24.99", reading what the child types), and rounding: to the nearest 10, 100
 * or 1,000 (halfway rounds up), to the leading place (7,545 -> 8,000), and how close one
 * number is to another.
 *
 * Pure logic, no page code. A classic <script> in the browser (global `ESNumbers`, which has
 * the shared numbers too) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/numbers.js").Unit} Unit */
/** @typedef {import("../../../shared/numbers.js").Rng} Rng */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/numbers.js")} */
  const Shared = typeof module === "object" && module.exports ? require("../../../shared/numbers.js") : globalThis.MA.numbers;

  // ---------------------------------------------------------------- rounding

  /** Round to the nearest multiple of `unit` (halfway rounds up: 350 -> 400). @param {number} n @param {number} unit */
  const roundTo = (n, unit) => Math.round(n / unit + 1e-9) * unit;

  /** The value of a number's leading place: 7,545 -> 1,000; 58 -> 10; 7 -> 1. @param {number} n */
  const leadingUnit = (n) => Math.pow(10, Math.floor(Math.log10(Math.max(1, Math.abs(n)) + 1e-9)));

  /** Round to one significant figure: 7,545 -> 8,000; 41.3 -> 40; 958 -> 1,000. @param {number} n */
  const roundLeading = (n) => roundTo(n, leadingUnit(n));

  /** How far apart two amounts are, as a share of the second: 0.1 is 10%. @param {number} a @param {number} b */
  const off = (a, b) => Math.abs(a - b) / Math.max(1e-9, Math.abs(b));

  const api = { ...Shared, roundTo, leadingUnit, roundLeading, off };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESNumbers = api; // browser
  }
})();
