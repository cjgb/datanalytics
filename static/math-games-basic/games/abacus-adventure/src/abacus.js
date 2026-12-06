/**
 * A minimal school abacus: `rods` decimal rods, each holding one digit.
 *
 * Plain JavaScript, no build step. The same file is used:
 * - in the browser, as a classic <script> (index.html); it publishes its API
 *   as the global `AbacusLib`;
 * - in Node, via require() (src/demo.js, the Jest tests).
 * Types are JSDoc comments, checked by `npm run check`.
 */
/** @typedef {"+" | "-"} Op */
/** @typedef {{ a: number, b: number, op: Op }} Problem */

(() => {
  "use strict";

  class Abacus {
    /**
     * @param {number} [rods] number of rods (1–6)
     * @param {number} [start] initial value
     */
    constructor(rods = 2, start = 0) {
      if (!Number.isInteger(rods) || rods < 1 || rods > 6) {
        throw new Error("rods must be an integer between 1 and 6");
      }
      /** @readonly */
      this.rods = rods;
      /** @readonly */
      this.maxValue = 10 ** rods - 1;
      /** @type {number} */
      this.value = 0;
      this.setValue(start);
    }

    /** @param {number} n */
    setValue(n) {
      if (!Number.isInteger(n) || n < 0 || n > this.maxValue) {
        throw new Error(`value must be an integer in [0, ${this.maxValue}]`);
      }
      this.value = n;
      return this.value;
    }

    /**
     * Slide beads to add n (clamps at maxValue).
     * @param {number} n
     */
    add(n) {
      this.assertCount(n);
      this.value = Math.min(this.value + n, this.maxValue);
      return this.value;
    }

    /**
     * Slide beads to subtract n (clamps at 0).
     * @param {number} n
     */
    subtract(n) {
      this.assertCount(n);
      this.value = Math.max(this.value - n, 0);
      return this.value;
    }

    reset() {
      return this.setValue(0);
    }

    /**
     * Digits per rod, left (most significant) to right.
     * @returns {number[]}
     */
    digits() {
      return String(this.value)
        .padStart(this.rods, "0")
        .split("")
        .map(Number);
    }

    /** One ASCII row per rod, e.g. "T: ●●○○○○○○○○ (2)". */
    render() {
      const labels = ["O", "T", "H", "Th", "TTh", "HTh"];
      const ds = this.digits();
      /** @type {string[]} */
      const lines = [];
      for (let i = 0; i < this.rods; i++) {
        const place = labels[this.rods - 1 - i] || `R${i}`;
        const d = ds[i];
        lines.push(`${place}: ${"●".repeat(d)}${"○".repeat(10 - d)} (${d})`);
      }
      return lines.join("\n");
    }

    /**
     * @private
     * @param {number} n
     */
    assertCount(n) {
      if (!Number.isInteger(n) || n < 0) throw new Error("n must be a non-negative integer");
    }
  }

  /**
   * Solve a problem the "abacus way": set `a`, slide `b` beads.
   * @param {Problem} problem
   * @returns {{ result: number, before: number, after: number }}
   */
  function solve(problem) {
    const { a, b, op } = problem;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
      throw new Error("a and b must be non-negative integers");
    }
    return { result: op === "+" ? a + b : a - b, before: a, after: op === "+" ? a + b : a - b };
  }

  /**
   * Random problem whose answer stays inside [min, max].
   * @param {number} [min]
   * @param {number} [max]
   * @returns {Problem}
   */
  function generateProblem(min = 0, max = 99) {
    const a = randInt(min, max);
    /** @type {Op} */
    const op = Math.random() < 0.5 ? "+" : "-";
    const b = op === "+" ? randInt(0, max - a) : randInt(0, a - min);
    return { a, b, op };
  }

  /**
   * @param {Problem} problem
   * @param {number} answer
   */
  function checkAnswer(problem, answer) {
    return solve(problem).result === answer;
  }

  /**
   * One text line per step, for rendering in a UI.
   * @param {Problem} problem
   * @returns {string[]}
   */
  function describeSteps(problem) {
    const dir = problem.op === "+" ? "slide beads to add" : "slide beads to take away";
    return [
      `Set the abacus to ${problem.a}.`,
      `${capitalize(dir)} ${problem.b}.`,
      `Read the abacus: ${solve(problem).result}.`,
    ];
  }

  /** @param {string} s */
  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /**
   * @param {number} min
   * @param {number} max
   */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const api = { Abacus, solve, generateProblem, checkAnswer, describeSteps };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.AbacusLib = api; // browser: read by src/app.js
  }
})();
