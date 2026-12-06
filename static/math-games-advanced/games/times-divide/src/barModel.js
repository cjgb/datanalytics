/**
 * Draws a problem's bar model (see barModel() in src/problems.js) as SVG.
 *
 *   groups   one bar made of equal pieces (the groups), a bracket over the total, and what is
 *            left over as a hatched piece at the end:  [ 6 | 6 | 6 | … | 6 |░2░]  } 50
 *            many groups are drawn as a few, a "…", and the last one
 *   times    the smaller amount as one piece, and the bigger one as k pieces just like it:
 *            Leo   [ 7 ]
 *            Maya  [ 7 | 7 | 7 | 7 ]  } ?
 *
 * What the question asks shows a yellow "?" (once solved or shown: the answer, in yellow);
 * what isn't given either shows a plain "?" until then. Pure string building (no DOM), so
 * Node tests check it. A classic <script> in the browser (global `TDBarModel`) and a CommonJS
 * module in Node/Jest.
 */
/** @typedef {import("./problems.js").BarModel} BarModel */
/** @typedef {import("./problems.js").Piece} Piece */
/** @typedef {import("./numbers.js").Unit} Unit */

(function () {
  "use strict";

  /** @type {typeof import("./numbers.js")} */
  const N = typeof module === "object" && module.exports ? require("./numbers.js") : globalThis.TDNumbers;

  const INK = "#15122b";
  const COLORS = { piece: "#8fb3ff", big: "#ffb3ba", ask: "#ffd23f", left: "#e9e5d8", ghost: "#ffffff" };
  const W = 640;
  const MAX_DRAWN = 10; // more groups than this: a few, a "…", and the last one

  const esc = (/** @type {string} */ s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

  /** The text for a piece: its value, or "?" until revealed. @param {Piece} piece @param {Unit} unit @param {boolean} reveal */
  const label = (piece, unit, reveal) => ((piece.asked || piece.hidden) && !reveal ? "?" : N.format(piece.value, unit));

  /** A box with a text in it. */
  function box(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ text,
    /** @type {{ fill?: string, asked?: boolean, dashed?: boolean, hatch?: boolean, size?: number, role?: string }} */ o = {}) {
    const fill = o.asked ? COLORS.ask : o.fill || COLORS.piece;
    const dash = o.dashed ? ' stroke-dasharray="9 6"' : "";
    let svg = `<g class="bar-piece${o.asked ? " is-asked" : ""}" data-role="${o.role || "piece"}">`;
    svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="3.5"${dash}/>`;
    if (o.hatch) svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" fill="url(#td-hatch)"/>`;
    if (text) {
      const size = o.size || (text === "?" ? 26 : w < 60 ? 15 : 19);
      svg += `<text x="${(x + w / 2).toFixed(1)}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="${INK}" class="bar-value">${esc(text)}</text>`;
    }
    return svg + "</g>";
  }

  /** A bracket over [x1, x2] at height y, with a label above it (yellow if asked). */
  function bracket(/** @type {number} */ x1, /** @type {number} */ x2, /** @type {number} */ y, /** @type {string} */ text, /** @type {string} */ name, /** @type {boolean} */ asked) {
    const mid = (x1 + x2) / 2;
    let svg = `<g class="bar-whole${asked ? " is-asked" : ""}" data-role="${asked ? "asked" : "given"}">`;
    svg += `<path d="M${x1 + 2} ${y + 12} Q${x1 + 2} ${y} ${x1 + 16} ${y} L${mid - 12} ${y} Q${mid} ${y} ${mid} ${y - 10} Q${mid} ${y} ${mid + 12} ${y} L${x2 - 16} ${y} Q${x2 - 2} ${y} ${x2 - 2} ${y + 12}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    const width = Math.max(60, (text.length + name.length) * 10 + 30);
    if (asked) svg += `<rect x="${(mid - width / 2).toFixed(1)}" y="${y - 46}" width="${width.toFixed(1)}" height="32" rx="4" fill="${COLORS.ask}" stroke="${INK}" stroke-width="3"/>`;
    svg += `<text x="${mid}" y="${y - 30}" text-anchor="middle" dominant-baseline="central" font-size="${text === "?" ? 24 : 20}" font-weight="700" fill="${INK}"><tspan class="bar-value">${esc(text)}</tspan>`
      + (name ? `<tspan font-size="15" font-weight="400" dx="8" fill="#55506e">${esc(name)}</tspan>` : "") + "</text>";
    return svg + "</g>";
  }

  /** Small grey words under the bar. */
  const caption = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ text, anchor = "middle") =>
    `<text x="${x.toFixed(1)}" y="${y}" text-anchor="${anchor}" font-size="15" fill="#55506e" class="bar-label">${esc(text)}</text>`;

  const defs = `<defs><pattern id="td-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="${INK}" stroke-width="3" opacity="0.35"/></pattern></defs>`;

  /**
   * Which group pieces to draw: all of them, or (many, or an unknown number) a few, a gap and
   * the last. Returns the pieces' labels in order, with "…" for the gap.
   * @param {number} count @param {boolean} countKnown
   */
  function groupSlots(count, countKnown) {
    if (countKnown && count <= MAX_DRAWN) return Array.from({ length: count }, (_, i) => String(i));
    return ["0", "1", "2", "…", "last"];
  }

  /**
   * The bar model as an SVG string. `reveal`: show every value (the answer in yellow).
   * @param {BarModel} m @param {{ reveal?: boolean }} [opts] @returns {string}
   */
  function svg(m, { reveal = false } = {}) {
    const unit = m.unit;
    if (m.type === "groups") {
      const x0 = 20, width = W - 40, y = 74, h = 56;
      const countKnown = !(m.count.asked || m.count.hidden) || reveal;
      const slots = groupSlots(m.count.value, countKnown);
      // the leftover piece: a share of the bar, but always readable
      const leftShare = m.remainder ? Math.min(0.3, Math.max(0.1, m.remainder.value / (m.total.value || 1))) : 0;
      const groupsWidth = width * (1 - leftShare);
      const slotW = groupsWidth / slots.length;
      const sizeText = label(m.size, unit, reveal);
      let body = "";
      slots.forEach((slot, i) => {
        const x = x0 + i * slotW;
        if (slot === "…") body += box(x, y, slotW, h, "…", { fill: COLORS.ghost, dashed: true, size: 26, role: "gap" });
        else body += box(x, y, slotW, h, sizeText, { asked: m.size.asked, role: m.size.asked ? "asked" : "piece" });
      });
      if (m.remainder) {
        const x = x0 + groupsWidth;
        body += box(x, y, width * leftShare, h, label(m.remainder, unit, reveal), { fill: COLORS.left, hatch: true, asked: m.remainder.asked, role: m.remainder.asked ? "asked" : "left" });
        body += caption(x0 + width, y + h + 20, "left over", "end");
      }
      const total = label(m.total, unit, reveal);
      body += bracket(x0, x0 + width, y - 16, total, m.total.asked ? "altogether" : "in total", m.total.asked);
      // how many groups: "6 groups", "? rows", "4 full + 1 more"
      const word = m.rows ? "rows" : "groups";
      let countText = m.count.asked && !reveal ? `? ${word}` : m.count.hidden && !reveal ? `? ${word}` : `${N.grouped(m.count.value)} ${word}`;
      if (m.roundUp && reveal) countText = `${N.grouped(m.count.value)} full + 1 more = ${N.grouped(m.count.value + 1)}`;
      const countX = x0 + groupsWidth / 2;
      const cw = Math.max(90, countText.length * 9.5 + 24);
      body += `<g class="bar-count${m.count.asked ? " is-asked" : ""}" data-role="${m.count.asked ? "asked" : "given"}">`;
      if (m.count.asked) body += `<rect x="${(countX - cw / 2).toFixed(1)}" y="${y + h + 8}" width="${cw.toFixed(1)}" height="30" rx="4" fill="${COLORS.ask}" stroke="${INK}" stroke-width="3"/>`;
      body += `<text x="${countX.toFixed(1)}" y="${y + h + 24}" text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="700" fill="${INK}">${esc(countText)}</text></g>`;
      return wrap(body, 180, "Bar model: equal groups");
    }

    // times: the smaller amount, and the bigger one made of k copies of it
    // room on the left for the longer name
    const LEFT = Math.min(220, Math.max(90, Math.max(m.small.label.length, m.big.label.length) * 10 + 26));
    const x0 = LEFT, width = W - LEFT - 20, h = 46, y1 = 10, y2 = 120;
    const timesKnown = !m.times.asked || reveal;
    const k = m.times.value;
    const slots = timesKnown && k <= MAX_DRAWN ? k : 5;
    const unitW = width / Math.max(slots, 2);
    const smallText = label(m.small, unit, reveal);
    const name = (/** @type {number} */ y, /** @type {string} */ who) =>
      `<text x="${x0 - 12}" y="${y + h / 2}" text-anchor="end" dominant-baseline="central" font-size="17" font-weight="700" fill="${INK}" class="bar-name">${esc(cap(who))}</text>`;
    let body = name(y1, m.small.label) + box(x0, y1, unitW, h, smallText, { asked: m.small.asked, role: m.small.asked ? "asked" : "piece" });
    body += name(y2, m.big.label);
    for (let i = 0; i < slots; i++) {
      const gap = !(timesKnown && k <= MAX_DRAWN) && i === 3;
      body += box(x0 + i * unitW, y2, unitW, h, gap ? "…" : smallText, gap ? { fill: COLORS.ghost, dashed: true, size: 26, role: "gap" } : { fill: COLORS.big, role: "piece" });
    }
    const bigText = label(m.big, unit, reveal);
    body += bracket(x0, x0 + unitW * slots, y2 - 8, bigText, "", m.big.asked);
    const timesText = m.times.asked && !reveal ? "? times" : `${N.grouped(k)} times`;
    body += `<g class="bar-count${m.times.asked ? " is-asked" : ""}" data-role="${m.times.asked ? "asked" : "given"}">`;
    if (m.times.asked) body += `<rect x="${(x0 + unitW * slots / 2 - 55).toFixed(1)}" y="${y2 + h + 6}" width="110" height="28" rx="4" fill="${COLORS.ask}" stroke="${INK}" stroke-width="3"/>`;
    body += `<text x="${(x0 + unitW * slots / 2).toFixed(1)}" y="${y2 + h + 21}" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="700" fill="${INK}">${esc(timesText)}</text></g>`;
    return wrap(body, 206, "Bar model: times as many");
  }

  /** @param {string} body @param {number} height @param {string} title */
  function wrap(body, height, title) {
    return `<svg class="bar-model" viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${defs}${body}</svg>`;
  }

  const api = { svg, groupSlots };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDBarModel = api; // browser
  }
})();
