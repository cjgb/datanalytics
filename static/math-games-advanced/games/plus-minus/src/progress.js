/**
 * Plus & Minus's saved progress: the shared store (../../shared/progress.js: what the browser
 * remembers between visits, checked and repaired on every load), with this game's key, skills
 * and starts, and how to check a saved problem.
 *
 * A classic <script> in the browser (global `PMProgress`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./adaptive.js").Progress} Progress */
/** @typedef {import("./adaptive.js").Current} Current */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/progress.js")} */
  const Store = node ? require("../../../shared/progress.js") : globalThis.MA.progress;
  /** @type {typeof import("./problems.js")} */
  const P = node ? require("./problems.js") : globalThis.PMProblems;

  /** @type {import("../../../shared/progress.js").Config<import("./problems.js").Spec, import("./problems.js").Problem>} */
  const config = {
    key: Store.PREFIX + "plus-minus",
    strands: ["add", "sub"],
    starts: ["rookie", "agent", "hero"],
    cleanSpec: (s) => {
      if (!P.familyById(s.family) || !P.SCHEMAS[s.schema]) return null;
      return { family: String(s.family), seed: s.seed, schema: String(s.schema), extra: s.extra === true, trick: s.trick === true };
    },
    strandOf: (spec) => (P.SCHEMAS[spec.schema].op === "+" ? "add" : "sub"),
  };

  const api = Store.create(config);

  if (node) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMProgress = api; // browser
  }
})();
