/**
 * Multi-Step's adaptive difficulty: the shared engine (../../shared/adaptive.js: the skill,
 * choosing each problem, help that fades, the meter and the ranks), with this game's starts
 * and candidate problems.
 *
 * One skill: every multi-step problem mixes the operations, so there is one strand, "steps",
 * which moves more slowly than the two skills of the other games. A candidate problem is a
 * level's story, sometimes with an extra number.
 *
 * A classic <script> in the browser (global `MSAdaptive`) and a CommonJS module in Node/Jest.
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

  /** @type {import("../../../shared/adaptive.js").Config<Spec, Problem>} */
  const config = {
    strands: ["steps"],
    starts: [
      { id: "rookie", familyId: "addsub", icon: "🟢", name: "Two easy steps", example: "Like 34 + 25 − 18" },
      { id: "agent", familyId: "groups", icon: "🟡", name: "Steps with × and ÷", example: "Like (12 + 15) ÷ 3" },
      { id: "hero", familyId: "bigger", icon: "🔴", name: "Bigger numbers", example: "Like 345 + 278 − 199" },
    ],
    tuning: { speed: 9 }, // one skill, so it moves more slowly
    spec: (family, seed, rng, { skill, tuning }) => ({
      family: family.id,
      seed,
      extra: skill >= tuning.extraFrom && rng() < tuning.extraShare,
    }),
    contextOf: (p) => p.template, // a problem's setting is its story template
  };

  const api = Engine.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSAdaptive = api; // browser
  }
})();
