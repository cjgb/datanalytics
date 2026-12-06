/**
 * Times & Divide's adaptive difficulty: the shared engine (../../shared/adaptive.js: the
 * skills, choosing each problem, help that fades, the meter and the ranks), with this game's
 * skills, starts and candidate problems.
 *
 * Two skills (STRANDS): problems solved by multiplying, and problems solved by dividing. A
 * candidate problem is a story type of that strand, sometimes leaning towards trick numbers
 * (× 5, × 9, × 25…), sometimes with an extra number.
 *
 * A classic <script> in the browser (global `TDAdaptive`) and a CommonJS module in Node/Jest.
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
  const N = node ? require("./numbers.js") : globalThis.TDNumbers;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.TDProblems;

  /** The operation that solves a strand's problems. */
  const OP_OF = { mul: /** @type {"×"} */ ("×"), div: /** @type {"÷"} */ ("÷") };

  /** @type {import("../../../shared/adaptive.js").Config<Spec, Problem>} */
  const config = {
    strands: ["mul", "div"],
    starts: [
      { id: "rookie", familyId: "easy", icon: "🟢", name: "Tables of 2, 5 and 10", example: "Like 5 × 7" },
      { id: "agent", familyId: "tables", icon: "🟡", name: "All the tables", example: "Like 7 × 8" },
      { id: "hero", familyId: "bigger", icon: "🔴", name: "Bigger numbers", example: "Like 23 × 4" },
    ],
    tuning: { trickShare: 0.35 }, // how often the numbers lean towards trick numbers (× 5, × 9, × 25…)
    spec: (family, seed, rng, { strand, skill, tuning }) => ({
      family: family.id,
      seed,
      schema: N.pick(rng, P.schemasFor(OP_OF[/** @type {"mul" | "div"} */ (strand)])),
      trick: rng() < tuning.trickShare,
      extra: skill >= tuning.extraFrom && rng() < tuning.extraShare,
    }),
  };

  const api = Engine.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDAdaptive = api; // browser
  }
})();
