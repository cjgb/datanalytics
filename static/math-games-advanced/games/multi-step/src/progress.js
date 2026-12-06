/**
 * Multi-Step's saved progress: the shared store (../../shared/progress.js: what the browser
 * remembers between visits, checked and repaired on every load), with this game's key, skill
 * and starts, and how to check a saved problem.
 *
 * A classic <script> in the browser (global `MSProgress`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./adaptive.js").Progress} Progress */
/** @typedef {import("./adaptive.js").Current} Current */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/progress.js")} */
  const Store = node ? require("../../../shared/progress.js") : globalThis.MA.progress;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.MSProblems;

  /** @type {import("../../../shared/progress.js").Config<import("./problems.js").Spec, import("./problems.js").Problem>} */
  const config = {
    key: Store.PREFIX + "multi-step",
    strands: ["steps"],
    starts: ["rookie", "agent", "hero"],
    cleanSpec: (s) => (P.familyById(s.family) ? { family: String(s.family), seed: s.seed, extra: s.extra === true } : null),
    strandOf: () => "steps",
    contextOf: (p) => p.template, // a problem's setting is its story template
  };

  const api = Store.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSProgress = api; // browser
  }
})();
