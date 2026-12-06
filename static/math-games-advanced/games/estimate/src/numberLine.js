/**
 * Draws a number line (see numberLine() in src/problems.js) as SVG: the picture that makes
 * rounding and estimating visible.
 *
 *   rounding   the stretch between two round numbers, with the halfway point marked and the
 *              number as a dot: is it nearer the left end or the right?
 *   about      (once shown) the options as ticks and the exact answer as a star between them
 *   enough     (once shown) the limit as a red flag and the total as a blue dot
 *
 * Pure string building (no DOM), so Node tests check it. A classic <script> in the browser
 * (global `ESNumberLine`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./problems.js").LineModel} LineModel */

(function () {
  "use strict";

  const INK = "#15122b";
  const W = 640, H = 130, X0 = 40, X1 = 600, Y = 74;
  const COLORS = { given: "#2455c3", answer: "#ffd23f", exact: "#e63946", limit: "#e63946", total: "#2455c3" };

  const esc = (/** @type {string} */ s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /**
   * The number line as an SVG string.
   * @param {LineModel} m @returns {string}
   */
  function svg(m) {
    const x = (/** @type {number} */ v) => X0 + ((v - m.from) / (m.to - m.from || 1)) * (X1 - X0);
    let body = `<line x1="${X0 - 14}" y1="${Y}" x2="${X1 + 14}" y2="${Y}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    body += `<path d="M${X1 + 14} ${Y - 7} L${X1 + 24} ${Y} L${X1 + 14} ${Y + 7} Z" fill="${INK}"/>`;
    for (const t of m.ticks) {
      const h = t.major ? 14 : 8;
      body += `<line x1="${x(t.value).toFixed(1)}" y1="${Y - h}" x2="${x(t.value).toFixed(1)}" y2="${Y + h}" stroke="${INK}" stroke-width="${t.major ? 3.5 : 2}"/>`;
      if (t.label) body += `<text x="${x(t.value).toFixed(1)}" y="${Y + 36}" text-anchor="middle" font-size="18" font-weight="700" fill="${INK}" class="line-label">${esc(t.label)}</text>`;
    }
    if (m.halfway !== null) {
      const hx = x(m.halfway).toFixed(1);
      body += `<g class="line-halfway"><line x1="${hx}" y1="${Y - 30}" x2="${hx}" y2="${Y + 20}" stroke="#55506e" stroke-width="2.5" stroke-dasharray="5 4"/>`
        + `<text x="${hx}" y="${Y + 36}" text-anchor="middle" font-size="14" fill="#55506e">halfway</text></g>`;
    }
    // marks above the line, spread out so their labels don't overlap
    const placed = /** @type {number[]} */ ([]);
    for (const mark of m.marks) {
      const mx = x(mark.value);
      // a second mark close to the first goes higher, so the labels don't overlap
      const ly = placed.some((px) => Math.abs(px - mx) < 110) ? Y - 52 : Y - 30;
      placed.push(mx);
      const color = COLORS[mark.kind];
      let shape;
      if (mark.kind === "exact") shape = `<path d="M${mx} ${Y - 11} L${mx + 3.5} ${Y - 3.5} L${mx + 11} ${Y - 3.5} L${mx + 5} ${Y + 1.5} L${mx + 7} ${Y + 9} L${mx} ${Y + 4.5} L${mx - 7} ${Y + 9} L${mx - 5} ${Y + 1.5} L${mx - 11} ${Y - 3.5} L${mx - 3.5} ${Y - 3.5} Z" fill="${color}" stroke="${INK}" stroke-width="2"/>`;
      else if (mark.kind === "limit") shape = `<path d="M${mx} ${Y + 12} L${mx} ${Y - 24} L${mx + 16} ${Y - 18} L${mx} ${Y - 12}" fill="${color}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
      else shape = `<circle cx="${mx.toFixed(1)}" cy="${Y}" r="9" fill="${color}" stroke="${INK}" stroke-width="3"/>`;
      const pill = mark.kind === "answer";
      const tw = Math.max(40, mark.label.length * 9.5 + 16);
      body += `<g class="line-mark mark-${mark.kind}">${shape}`
        + (pill ? `<rect x="${(mx - tw / 2).toFixed(1)}" y="${ly - 16}" width="${tw.toFixed(1)}" height="24" rx="4" fill="${COLORS.answer}" stroke="${INK}" stroke-width="2.5"/>` : "")
        + `<text x="${mx.toFixed(1)}" y="${ly}" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}" class="line-mark-label">${esc(mark.label)}</text></g>`;
    }
    return `<svg class="number-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Number line" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  const api = { svg };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESNumberLine = api; // browser
  }
})();
