/**
 * Plus & Minus's adaptive difficulty: the shared engine (../../shared/adaptive.js: the skills,
 * choosing each problem, help that fades, the meter and the ranks), with this game's skills,
 * starts and candidate problems.
 *
 * Two skills (STRANDS): problems solved by adding, and problems solved by taking away, so the
 * game can practise exactly what the child needs. A candidate problem is a story type of that
 * strand, sometimes with trick numbers (levels that have them), sometimes with an extra number.
 *
 * A classic <script> in the browser (global `PMAdaptive`) and a CommonJS module in Node/Jest.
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
  const N = node ? require("./numbers.js") : globalThis.PMNumbers;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.PMProblems;

  /** The operation that solves a strand's problems. */
  const OP_OF = { add: /** @type {"+"} */ ("+"), sub: /** @type {"-"} */ ("-") };

  /** @type {import("../../../shared/adaptive.js").Config<Spec, Problem>} */
  const config = {
    strands: ["add", "sub"],
    starts: [
      { id: "rookie", familyId: "to100", icon: "🟢", name: "Numbers up to 100", example: "Like 34 + 25" },
      { id: "agent", familyId: "to1000", icon: "🟡", name: "Numbers up to 1,000", example: "Like 456 + 278" },
      { id: "hero", familyId: "thousands", icon: "🔴", name: "Numbers up to 10,000", example: "Like 2,400 + 3,800" },
    ],
    tuning: { trickShare: 0.35 }, // how often a level with trick numbers uses them
    spec: (family, seed, rng, { strand, skill, tuning }) => ({
      family: family.id,
      seed,
      schema: N.pick(rng, P.schemasFor(OP_OF[/** @type {"add" | "sub"} */ (strand)])),
      trick: !!(/** @type {import("./problems.js").Family} */ (family)).trick && rng() < tuning.trickShare,
      extra: skill >= tuning.extraFrom && rng() < tuning.extraShare,
    }),
  };

  const api = Engine.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMAdaptive = api; // browser
  }
})();
