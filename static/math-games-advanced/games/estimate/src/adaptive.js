/**
 * Estimate!'s adaptive difficulty: the shared engine (../../shared/adaptive.js: the skills,
 * choosing each problem, help that fades, the meter and the ranks), with this game's skills,
 * starts and candidate problems.
 *
 * Two skills (STRANDS): rounding and estimating with adding and taking away ("addsub"), and
 * estimating with multiplying, dividing and two operations ("muldiv"). Each level belongs to
 * one of them. Besides the level and the question type, a candidate problem also says how the
 * answer is given (options far apart, close together, or typed): part of the difficulty.
 * Sometimes the numbers have a trap (350 rounds up; €4.99 prices; a tight "enough").
 *
 * A classic <script> in the browser (global `ESAdaptive`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./problems.js").Spec} Spec */
/** @typedef {import("./problems.js").Problem} Problem */
/** @typedef {import("../../../shared/adaptive.js").Current<Spec>} Current */
/** @typedef {import("../../../shared/adaptive.js").Progress<Spec>} Progress */
/** @typedef {import("../../../shared/adaptive.js").How} How */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/adaptive.js")} */
  const Engine = node ? require("../../../shared/adaptive.js") : globalThis.MA.adaptive;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.ESNumbers;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.ESProblems;

  /** @type {import("../../../shared/adaptive.js").Config<Spec, Problem>} */
  const config = {
    strands: ["addsub", "muldiv"],
    starts: [
      { id: "rookie", familyId: "round10", icon: "🟢", name: "Rounding to 10", example: "Like 47 → 50" },
      { id: "agent", familyId: "sums", icon: "🟡", name: "Estimating sums", example: "Like 487 + 312 ≈ 800" },
      { id: "hero", familyId: "money", icon: "🔴", name: "Money and bigger numbers", example: "Like €4.95 + €7.80 ≈ €13" },
    ],
    tuning: { trickShare: 0.3 }, // how often the numbers have a trap
    families: (strand) => P.FAMILIES.filter((f) => f.strand === strand),
    spec: (family, seed, rng, { skill, tuning }) => {
      const schema = N.pick(rng, (/** @type {import("./problems.js").Family} */ (family)).schemas);
      return {
        family: family.id,
        seed,
        schema,
        mode: N.pick(rng, P.SCHEMAS[schema].modes),
        trick: rng() < tuning.trickShare,
        extra: skill >= tuning.extraFrom && rng() < tuning.extraShare,
      };
    },
  };

  const api = Engine.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESAdaptive = api; // browser
  }
})();
