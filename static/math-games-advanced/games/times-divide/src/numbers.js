/**
 * Times & Divide's numbers: the shared ones (../../shared/numbers.js: seeded randomness,
 * writing "4,586" and "€24.99", reading what the child types, including a decimal like "3.25",
 * which a calculator shows for 130 ÷ 40 but which can't be a number of buses), and how many
 * carries a written multiplication needs.
 *
 * Pure logic, no page code. A classic <script> in the browser (global `TDNumbers`, which has
 * the shared numbers too) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/numbers.js").Unit} Unit */
/** @typedef {import("../../../shared/numbers.js").Rng} Rng */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/numbers.js")} */
  const Shared = typeof module === "object" && module.exports ? require("../../../shared/numbers.js") : globalThis.MA.numbers;

  // ---------------------------------------------------------------- written multiplication

  /** Digits, ones first: 472 -> [2, 7, 4]. @param {number} n */
  const digits = (n) => String(Math.abs(n)).split("").reverse().map(Number);

  /** How many carries x × d needs, written out (23 × 4: none; 27 × 4: one). @param {number} x @param {number} d a single digit */
  function productCarries(x, d) {
    let carry = 0, count = 0;
    for (const digit of digits(x)) {
      const v = digit * d + carry;
      carry = Math.floor(v / 10);
      if (carry) count++;
    }
    return count;
  }

  const api = { ...Shared, digits, productCarries };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDNumbers = api; // browser
  }
})();
