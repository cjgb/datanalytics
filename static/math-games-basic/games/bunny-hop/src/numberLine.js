/**
 * A small model of a number line for teaching addition/subtraction.
 *
 * Plain browser script (no build step): loaded by index.html with <script src>,
 * it exposes its API as the global `NumberLineMath`. Under Node (Jest tests,
 * the console demo) the same file is loaded with require().
 */
(function (root) {
  "use strict";

  /** A position marker constrained to [min, max]. */
  class NumberLine {
    constructor(min = 0, max = 20, start = 0) {
      if (min > max) throw new Error("min must be <= max");
      this.min = min;
      this.max = max;
      this.position = Math.min(Math.max(start, min), max);
    }

    moveRight(steps) {
      if (!Number.isInteger(steps) || steps < 0) throw new Error("steps must be a non-negative integer");
      this.position = Math.min(this.position + steps, this.max);
      return this.position;
    }

    moveLeft(steps) {
      if (!Number.isInteger(steps) || steps < 0) throw new Error("steps must be a non-negative integer");
      this.position = Math.max(this.position - steps, this.min);
      return this.position;
    }

    reset(pos) {
      this.position = pos === undefined ? this.min : Math.min(Math.max(pos, this.min), this.max);
      return this.position;
    }
  }

  /**
   * Solve a problem the "number line way": start at `a`, hop `b` steps.
   * @param {{a: number, b: number, op: "+" | "-"}} problem
   * @returns {{result: number, hops: number[]}}
   */
  function solve(problem) {
    const { a, b, op } = problem;
    if (!Number.isInteger(a) || !Number.isInteger(b) || b < 0) {
      throw new Error("a and b must be integers with b >= 0");
    }
    const hops = [a];
    for (let i = 1; i <= b; i++) {
      hops.push(op === "+" ? a + i : a - i);
    }
    return { result: op === "+" ? a + b : a - b, hops };
  }

  /** Random problem whose answer stays inside [min, max]. */
  function generateProblem(min = 0, max = 20) {
    const a = randInt(min, max);
    const op = Math.random() < 0.5 ? "+" : "-";
    const b = op === "+"
      ? randInt(0, max - a)
      : randInt(0, a - min);
    return { a, b, op };
  }

  function checkAnswer(problem, answer) {
    return solve(problem).result === answer;
  }

  /** One text line per hop, e.g. for rendering in a UI. */
  function describeSteps(problem) {
    const { hops } = solve(problem);
    const dir = problem.op === "+" ? "right" : "left";
    return hops.slice(1).map((pos, i) => `Hop ${i + 1}: move one step ${dir} -> ${pos}`);
  }

  /**
   * Split a distance into hops of the given sizes, biggest first
   * (e.g. 25 with sizes [10, 1] -> [10, 10, 1, 1, 1, 1, 1]).
   * Throws if the distance can't be made from those sizes.
   */
  function planHops(distance, sizes) {
    if (!Number.isInteger(distance) || distance < 0) throw new Error("distance must be a non-negative integer");
    if (!sizes.length || sizes.some((s) => !Number.isInteger(s) || s <= 0)) {
      throw new Error("hop sizes must be positive integers");
    }
    const hops = [];
    let left = distance;
    for (const size of [...sizes].sort((x, y) => y - x)) {
      while (left >= size) { hops.push(size); left -= size; }
    }
    if (left !== 0) throw new Error(`${distance} can't be made from hops of ${sizes.join(", ")}`);
    return hops;
  }

  /** The hops that solve a problem, signed: +10 means ten to the right, -1 one to the left. */
  function hopPlan(problem, sizes) {
    const sign = problem.op === "+" ? 1 : -1;
    return planHops(problem.b, sizes).map((h) => sign * h);
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  const api = { NumberLine, solve, generateProblem, checkAnswer, describeSteps, planHops, hopPlan };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NumberLineMath = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
