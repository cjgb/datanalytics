/**
 * Draws a problem's bar model (see barModel() in src/problems.js) as SVG: the picture
 * schools use to "see" a word problem.
 *
 *   part-whole   one bar split into its two parts, with a bracket over the whole:
 *                [  34 (at the start)  |  25 (more)  ]  } ? now
 *                an amount taken away is hatched ("gone")
 *   compare      two bars, the bigger one on top; the difference is the dashed piece
 *                that the smaller bar is missing
 *
 * What the question asks shows a yellow "?" (or, once solved or shown, the answer in yellow).
 * Lengths follow the amounts, but no piece is too short to read.
 *
 * Pure string building (no DOM), so Node tests check it. A classic <script> in the browser
 * (global `PMBarModel`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./problems.js").BarModel} BarModel */
/** @typedef {import("./problems.js").Bar} Bar */

(function () {
  "use strict";

  /** @type {typeof import("./numbers.js")} */
  const N = typeof module === "object" && module.exports ? require("./numbers.js") : globalThis.PMNumbers;

  const INK = "#15122b";
  const COLORS = { a: "#8fb3ff", b: "#ffb3ba", whole: "#fff3b8", ask: "#ffd23f", gone: "#e9e5d8" };
  const W = 640;         // drawing width
  const LEFT = 130;      // room for names (compare)
  const MIN = 0.2;       // no piece shorter than this share of a bar

  /** @param {string} s */
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

  /**
   * Piece lengths for two amounts sharing `width`: proportional, but each at least MIN of it.
   * @param {number} a @param {number} b @param {number} width @returns {[number, number]}
   */
  function split(a, b, width) {
    let share = a / (a + b);
    share = Math.min(1 - MIN, Math.max(MIN, share));
    return [width * share, width * (1 - share)];
  }

  /** The text on a piece: the amount, "?" (asked), or the answer (revealed). @param {Bar} bar @param {string} unit @param {boolean} reveal */
  function valueText(bar, unit, reveal) {
    if (bar.unknown && !reveal) return "?";
    return N.format(bar.value, /** @type {import("./numbers.js").Unit} */ (unit));
  }

  /** A piece of a bar: a box with its amount inside and its name underneath. */
  function piece(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h,
    /** @type {Bar} */ bar, /** @type {string} */ fill, /** @type {string} */ unit, /** @type {boolean} */ reveal, /** @type {{ dashed?: boolean, name?: boolean }} */ o = {}) {
    const ask = bar.unknown;
    const color = ask ? COLORS.ask : bar.gone ? COLORS.gone : fill;
    const dash = o.dashed ? ' stroke-dasharray="10 7"' : "";
    const cls = ask ? "bar-piece is-asked" : "bar-piece";
    let svg = `<g class="${cls}" data-role="${ask ? "asked" : "given"}">`;
    svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" fill="${color}" stroke="${INK}" stroke-width="3.5"${dash}/>`;
    if (bar.gone) svg += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" fill="url(#bar-hatch)" stroke="none"/>`;
    const size = ask && !reveal ? 30 : 21;
    svg += `<text x="${(x + w / 2).toFixed(1)}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="${INK}" class="bar-value">${esc(valueText(bar, unit, reveal))}</text>`;
    if (o.name !== false) {
      svg += `<text x="${(x + w / 2).toFixed(1)}" y="${y + h + 19}" text-anchor="middle" font-size="15" fill="#55506e" class="bar-label">${esc(bar.label)}</text>`;
    }
    return svg + "</g>";
  }

  /** A bracket over [x1, x2] at height y, with a label above it. */
  function bracket(/** @type {number} */ x1, /** @type {number} */ x2, /** @type {number} */ y, /** @type {Bar} */ bar, /** @type {string} */ unit, /** @type {boolean} */ reveal, /** @type {string} */ name) {
    const mid = (x1 + x2) / 2;
    const ask = bar.unknown;
    let svg = `<g class="bar-whole${ask ? " is-asked" : ""}" data-role="${ask ? "asked" : "given"}">`;
    svg += `<path d="M${x1 + 2} ${y + 12} Q${x1 + 2} ${y} ${x1 + 16} ${y} L${mid - 12} ${y} Q${mid} ${y} ${mid} ${y - 10} Q${mid} ${y} ${mid + 12} ${y} L${x2 - 16} ${y} Q${x2 - 2} ${y} ${x2 - 2} ${y + 12}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    const text = valueText(bar, unit, reveal);
    const label = `${text}  ${name}`;
    const width = Math.max(60, label.length * 11 + 20);
    if (ask) svg += `<rect x="${(mid - width / 2).toFixed(1)}" y="${y - 46}" width="${width.toFixed(1)}" height="32" rx="4" fill="${COLORS.ask}" stroke="${INK}" stroke-width="3"/>`;
    svg += `<text x="${mid}" y="${y - 30}" text-anchor="middle" dominant-baseline="central" font-size="${ask && !reveal ? 24 : 20}" font-weight="700" fill="${INK}"><tspan class="bar-value">${esc(text)}</tspan><tspan font-size="15" font-weight="400" dx="8" fill="#55506e" class="bar-label">${esc(name)}</tspan></text>`;
    return svg + "</g>";
  }

  const defs = `<defs><pattern id="bar-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="${INK}" stroke-width="3" opacity="0.35"/></pattern></defs>`;

  /**
   * The bar model as an SVG string. `reveal`: show the answer (in yellow) instead of "?".
   * @param {BarModel} m @param {{ reveal?: boolean }} [opts] @returns {string}
   */
  function svg(m, { reveal = false } = {}) {
    const unit = m.unit;
    if (m.type === "partWhole") {
      const x0 = 20, width = W - 40, y = 76, h = 58;
      const [wa, wb] = split(m.parts[0].value, m.parts[1].value, width);
      const body = [
        bracket(x0, x0 + width, y - 16, m.whole, unit, reveal, m.whole.label),
        piece(x0, y, wa, h, m.parts[0], COLORS.a, unit, reveal),
        piece(x0 + wa, y, wb, h, m.parts[1], COLORS.b, unit, reveal),
      ].join("");
      return wrap(body, 170, "Bar model: two parts make a whole");
    }
    // compare: the bigger amount on top, the smaller one below with the difference after it
    const x0 = LEFT, width = W - LEFT - 20, h = 50, y1 = 16, y2 = 96;
    const [ws, wd] = split(m.small.value, m.diff.value, width);
    const name = (/** @type {number} */ y, /** @type {string} */ who) =>
      `<text x="${x0 - 12}" y="${y + h / 2}" text-anchor="end" dominant-baseline="central" font-size="17" font-weight="700" fill="${INK}" class="bar-name">${esc(cap(who))}</text>`;
    const body = [
      name(y1, m.big.label),
      piece(x0, y1, width, h, m.big, COLORS.a, unit, reveal, { name: false }),
      name(y2, m.small.label),
      piece(x0, y2, ws, h, m.small, COLORS.b, unit, reveal, { name: false }),
      piece(x0 + ws, y2, wd, h, m.diff, "#ffffff", unit, reveal, { dashed: true }),
    ].join("");
    return wrap(body, 180, "Bar model: comparing two amounts");
  }

  /** @param {string} body @param {number} height @param {string} title */
  function wrap(body, height, title) {
    return `<svg class="bar-model" viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${defs}${body}</svg>`;
  }

  const api = { svg, split };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMBarModel = api; // browser
  }
})();
