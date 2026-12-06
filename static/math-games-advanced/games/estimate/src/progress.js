/**
 * Estimate!'s saved progress: the shared store (../../shared/progress.js: what the browser
 * remembers between visits, checked and repaired on every load), with this game's key, skills
 * and starts, and how to check a saved problem (with its answer mode).
 *
 * A classic <script> in the browser (global `ESProgress`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./adaptive.js").Progress} Progress */
/** @typedef {import("./adaptive.js").Current} Current */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/progress.js")} */
  const Store = node ? require("../../../shared/progress.js") : globalThis.MA.progress;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.ESProblems;

  /** @type {import("../../../shared/progress.js").Config<import("./problems.js").Spec, import("./problems.js").Problem>} */
  const config = {
    key: Store.PREFIX + "estimate",
    strands: ["addsub", "muldiv"],
    starts: ["rookie", "agent", "hero"],
    cleanSpec: (s) => {
      if (!P.familyById(s.family) || !P.SCHEMAS[s.schema] || !P.SCHEMAS[s.schema].modes.includes(s.mode)) return null;
      return { family: String(s.family), seed: s.seed, schema: String(s.schema), mode: s.mode, extra: s.extra === true, trick: s.trick === true };
    },
    strandOf: (spec) => /** @type {import("./problems.js").Family} */ (P.familyById(spec.family)).strand,
  };

  const api = Store.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESProgress = api; // browser
  }
})();
