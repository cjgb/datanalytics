/**
 * Plus & Minus's numbers: the shared ones (../../shared/numbers.js: seeded randomness, writing
 * "4,586" and "€24.99", reading what the child types), and column arithmetic: how many carries
 * or borrows a sum needs, and the answers children get with the two classic column slips
 * (forgetting to carry, and taking the smaller digit from the bigger one).
 *
 * Pure logic, no page code. A classic <script> in the browser (global `PMNumbers`, which has
 * the shared numbers too) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/numbers.js").Unit} Unit */
/** @typedef {import("../../../shared/numbers.js").Rng} Rng */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/numbers.js")} */
  const Shared = typeof module === "object" && module.exports ? require("../../../shared/numbers.js") : globalThis.MA.numbers;

  // ---------------------------------------------------------------- column arithmetic

  /** Digits, ones first: 472 -> [2, 7, 4]. @param {number} n */
  const digits = (n) => String(Math.abs(n)).split("").reverse().map(Number);

  /** How many columns carry in x + y (written sum). @param {number} x @param {number} y */
  function carries(x, y) {
    const a = digits(x), b = digits(y);
    let carry = 0, count = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const s = (a[i] || 0) + (b[i] || 0) + carry;
      carry = s >= 10 ? 1 : 0;
      count += carry;
    }
    return count;
  }

  /**
   * Borrows in x − y (written, x ≥ y): how many columns exchange, and how many of those pass
   * through a zero (7,003 − 2,568: the exchange travels across the zeros, a classic trap).
   * @param {number} x @param {number} y
   */
  function borrows(x, y) {
    const a = digits(x), b = digits(y);
    let borrow = 0, count = 0, acrossZero = 0;
    for (let i = 0; i < a.length; i++) {
      const top = a[i] - borrow;
      const need = (b[i] || 0);
      if (top < need) {
        count++;
        if (a[i] === 0 && borrow === 1) acrossZero++;
        borrow = 1;
      } else borrow = 0;
    }
    return { count, acrossZero };
  }

  /** x + y worked out forgetting every carry (47 + 38 -> 75). @param {number} x @param {number} y */
  function sumWithoutCarry(x, y) {
    const a = digits(x), b = digits(y);
    let out = 0;
    for (let i = Math.max(a.length, b.length) - 1; i >= 0; i--) out = out * 10 + (((a[i] || 0) + (b[i] || 0)) % 10);
    return out;
  }

  /**
   * x − y worked out taking the smaller digit from the bigger one in every column
   * (82 − 57 -> 35: "2 take away 7 can't be done, so 7 take away 2").
   * @param {number} x @param {number} y
   */
  function differenceSmallerFromBigger(x, y) {
    const a = digits(x), b = digits(y);
    let out = 0;
    for (let i = a.length - 1; i >= 0; i--) out = out * 10 + Math.abs((a[i] || 0) - (b[i] || 0));
    return out;
  }

  const api = { ...Shared, digits, carries, borrows, sumWithoutCarry, differenceSmallerFromBigger };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMNumbers = api; // browser
  }
})();
