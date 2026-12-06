/**
 * Draws Atlas's step map (see stepMap() in src/problems.js) as SVG: a box for each step,
 * joined by arrows, like panels in a comic.
 *
 *   [ STEP 1      ]  →  [ STEP 2 ]  →  [ STEP 3 ]
 *   [ 3 × €4 = ?  ]     [   ?    ]     [   ?    ]
 *
 * A hint shows step 1's calculation; "Show me" shows every step with its result. Pure string
 * building (no DOM), so Node tests check it. A classic <script> in the browser (global
 * `MSStepMap`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./stories.js").Part} Part */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/numbers.js")} */
  const N = typeof module === "object" && module.exports ? require("../../../shared/numbers.js") : globalThis.MA.numbers;

  const INK = "#15122b";
  const W = 640, H = 112;

  const esc = (/** @type {string} */ s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const text = (/** @type {Part[]} */ parts) => parts.map((p) => (typeof p === "string" ? p : N.format(p.n, p.unit))).join("");

  /**
   * The step map as an SVG string.
   * @param {{ label: string, calc: Part[] | null }[]} boxes @returns {string}
   */
  function svg(boxes) {
    const gap = 40;
    const bw = (W - 20 - gap * (boxes.length - 1)) / boxes.length;
    let body = "";
    boxes.forEach((b, i) => {
      const x = 10 + i * (bw + gap);
      const shown = !!b.calc;
      body += `<g class="step-box${shown ? " is-shown" : ""}" data-step="${i + 1}">`;
      body += `<rect x="${x.toFixed(1)}" y="14" width="${bw.toFixed(1)}" height="${H - 26}" rx="6" fill="${shown ? "#ffffff" : "#f1ede1"}" stroke="${INK}" stroke-width="3.5"${shown ? "" : ' stroke-dasharray="9 6"'}/>`;
      body += `<rect x="${(x + 10).toFixed(1)}" y="4" width="74" height="22" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/>`;
      body += `<text x="${(x + 47).toFixed(1)}" y="15" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="800" fill="${INK}">${esc(b.label.toUpperCase())}</text>`;
      const t = shown ? text(/** @type {Part[]} */ (b.calc)) : "?";
      const size = !shown ? 30 : t.length > 20 ? 15 : t.length > 15 ? 17 : 20;
      body += `<text x="${(x + bw / 2).toFixed(1)}" y="${14 + (H - 26) / 2 + 4}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="${INK}" class="step-calc">${esc(t)}</text>`;
      body += "</g>";
      if (i < boxes.length - 1) {
        const ax = x + bw + 8, ay = 14 + (H - 26) / 2;
        body += `<path d="M${ax.toFixed(1)} ${ay} L${(ax + gap - 20).toFixed(1)} ${ay}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
        body += `<path d="M${(ax + gap - 22).toFixed(1)} ${ay - 7} L${(ax + gap - 14).toFixed(1)} ${ay} L${(ax + gap - 22).toFixed(1)} ${ay + 7} Z" fill="${INK}"/>`;
      }
    });
    return `<svg class="step-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Atlas's step map" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  const api = { svg };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSStepMap = api; // browser
  }
})();
