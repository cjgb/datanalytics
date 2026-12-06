/**
 * How beads look: five styles drawn in code (no image files). Every style
 * keeps the place colours (ones red/orange, tens blue, hundreds green, five
 * dark then five light beads) and the 1 / 10 / 100 label, so the abacus reads
 * the same whatever the style.
 *
 * Which styles exist and when they unlock is in src/adventure.js (BEAD_STYLES);
 * this file only draws them.
 *
 * Plain JavaScript, no build step: a classic <script> in the browser (global
 * `AbacusArt`) and a CommonJS module in Node/Jest (for the list of styles; the
 * drawing itself needs a browser). Types are JSDoc comments.
 */
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /**
   * Colours per place (ones, tens, hundreds): [dark beads, light beads], each
   * [highlight, main, shade].
   * @type {[string, string, string][][]}
   */
  const PALETTES = [
    [["#ffa8a8", "#e03131", "#7a1414"], ["#ffe8cc", "#ff922b", "#b35309"]],
    [["#74c0fc", "#1971c2", "#0b3d6b"], ["#d0ebff", "#4dabf7", "#1864ab"]],
    [["#b2f2bb", "#2f9e44", "#14532d"], ["#d3f9d8", "#51cf66", "#2b8a3e"]],
  ];
  const LABELS = ["1", "10", "100"];

  /** Styles this file can draw (ids match BEAD_STYLES in src/adventure.js). */
  const STYLE_IDS = ["shiny", "wood", "ladybird", "fruit", "planet"];

  /**
   * @param {string} tag
   * @param {Record<string, string | number>} attrs
   * @param {Element} [parent]
   * @returns {SVGElement}
   */
  function el(tag, attrs, parent) {
    const node = /** @type {SVGElement} */ (document.createElementNS(SVG_NS, tag));
    for (const k in attrs) node.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(node);
    return node;
  }

  /**
   * Gradients and clip paths the beads use. Call once per <svg>.
   * @param {Element} defs
   * @param {number} r bead radius
   */
  function addDefs(defs, r) {
    PALETTES.forEach((pair, place) => {
      pair.forEach(([hi, mid, lo], k) => {
        const g = el("radialGradient", { id: `art-ball-${place}-${k}`, cx: "35%", cy: "30%", r: "75%" }, defs);
        el("stop", { offset: "0%", "stop-color": hi }, g);
        el("stop", { offset: "45%", "stop-color": mid }, g);
        el("stop", { offset: "100%", "stop-color": lo }, g);
      });
    });
    const wood = el("radialGradient", { id: "art-wood", cx: "35%", cy: "30%", r: "80%" }, defs);
    el("stop", { offset: "0%", "stop-color": "#f4d3a6" }, wood);
    el("stop", { offset: "55%", "stop-color": "#c68642" }, wood);
    el("stop", { offset: "100%", "stop-color": "#7a4a24" }, wood);
    const clip = el("clipPath", { id: "art-clip" }, defs);
    el("circle", { r }, clip);
  }

  /**
   * Draw one bead, centred on (0, 0), inside a new <g class="bead-body">
   * (which the game squashes and pops without moving the bead).
   * @param {Element} parent
   * @param {string} style one of STYLE_IDS (unknown ids draw "shiny")
   * @param {number} place 0 ones, 1 tens, 2 hundreds
   * @param {number} index 0–9, left to right (first five dark, last five light)
   * @param {number} r radius
   * @returns {SVGElement} the body group
   */
  function drawBead(parent, style, place, index, r) {
    const body = el("g", { class: "bead-body" }, parent);
    const k = index < 5 ? 0 : 1;
    const [hi, mid, lo] = PALETTES[place][k];
    const ball = `url(#art-ball-${place}-${k})`;
    el("ellipse", { cx: 4, cy: 8, rx: r - 2, ry: r - 6, fill: "rgba(60,30,0,0.18)" }, body);
    const label = LABELS[place];
    let labelY = 0;
    let labelSize = [30, 26, 22][label.length - 1];

    if (style === "wood") {
      el("circle", { class: "bead-ball", r, fill: "url(#art-wood)", stroke: "#6b3f22", "stroke-width": 2 }, body);
      const band = el("g", { "clip-path": "url(#art-clip)" }, body);
      el("rect", { x: -r, y: -14, width: 2 * r, height: 28, fill: mid }, band);
      el("rect", { x: -r, y: -14, width: 2 * r, height: 4, fill: hi, opacity: 0.6 }, band);
      el("path", { d: `M ${-r * 0.7} ${-r * 0.55} Q 0 ${-r * 0.8} ${r * 0.7} ${-r * 0.55}`, stroke: "rgba(90,50,20,0.35)", "stroke-width": 2, fill: "none" }, body);
      el("path", { d: `M ${-r * 0.7} ${r * 0.6} Q 0 ${r * 0.85} ${r * 0.7} ${r * 0.6}`, stroke: "rgba(90,50,20,0.35)", "stroke-width": 2, fill: "none" }, body);
      labelSize -= 2;
    } else if (style === "ladybird") {
      el("circle", { class: "bead-ball", r, fill: ball, stroke: "#212529", "stroke-width": 2.5 }, body);
      const parts = el("g", { "clip-path": "url(#art-clip)" }, body);
      el("circle", { cy: -r + 4, r: 15, fill: "#212529" }, parts); // head
      el("line", { x1: 0, y1: -r + 16, x2: 0, y2: -r + 24, stroke: "#212529", "stroke-width": 3 }, parts);
      for (const [x, y, s] of [[-26, -2, 4.5], [26, -2, 4.5], [-18, 19, 5], [18, 19, 5], [0, 27, 4]]) {
        el("circle", { cx: x, cy: y, r: s, fill: "#212529" }, parts);
      }
      el("circle", { cx: -6, cy: -r + 8, r: 3, fill: "#fff" }, body); // eyes
      el("circle", { cx: 6, cy: -r + 8, r: 3, fill: "#fff" }, body);
      labelY = 4;
    } else if (style === "fruit") {
      el("path", { d: `M 0 ${-r + 6} q 2 -10 8 -14`, stroke: "#6b3f22", "stroke-width": 4, fill: "none", "stroke-linecap": "round" }, body);
      el("circle", { class: "bead-ball", r, fill: ball, stroke: lo, "stroke-width": 2 }, body);
      el("ellipse", { cy: -r + 5, rx: 7, ry: 3, fill: "rgba(0,0,0,0.25)" }, body); // dimple
      el("path", {
        d: `M 4 ${-r - 2} q 10 -12 22 -6 q -8 12 -22 6 z`, fill: "#51cf66", stroke: "#2b8a3e", "stroke-width": 2,
      }, body); // leaf
      el("ellipse", { cx: -13, cy: -12, rx: 7, ry: 10, fill: "#fff", opacity: 0.45, transform: "rotate(30 -13 -12)" }, body);
    } else if (style === "planet") {
      // a ring below the middle (so the label stays clear): back half behind the ball, front half in front
      const ring = { rx: r + 5, ry: 8, y: 17 };
      const back = `M ${-ring.rx} ${ring.y} A ${ring.rx} ${ring.ry} 0 0 1 ${ring.rx} ${ring.y}`;
      const front = `M ${-ring.rx} ${ring.y} A ${ring.rx} ${ring.ry} 0 0 0 ${ring.rx} ${ring.y}`;
      const tilt = "rotate(-10)";
      el("path", { d: back, fill: "none", stroke: "#fff", "stroke-width": 4, opacity: 0.8, transform: tilt }, body);
      el("circle", { class: "bead-ball", r, fill: ball, stroke: lo, "stroke-width": 2 }, body);
      for (const [x, y, s] of [[-18, -8, 5], [14, -19, 4], [22, 2, 3.5], [-4, -24, 3]]) {
        el("circle", { cx: x, cy: y, r: s, fill: "rgba(0,0,0,0.16)" }, body);
      }
      el("path", { d: front, fill: "none", stroke: lo, "stroke-width": 7, opacity: 0.45, transform: tilt }, body);
      el("path", { d: front, fill: "none", stroke: "#fff", "stroke-width": 4, opacity: 0.9, transform: tilt }, body);
      labelY = -5;
    } else {
      el("circle", { class: "bead-ball", r, fill: ball, stroke: "rgba(0,0,0,0.35)", "stroke-width": 2 }, body);
    }

    const t = el("text", {
      class: "bead-label", y: labelY, "text-anchor": "middle", "dominant-baseline": "central", "font-size": labelSize,
    }, body);
    t.textContent = label;
    return body;
  }

  const api = { STYLE_IDS, PALETTES, addDefs, drawBead };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest (style list only)
  } else {
    globalThis.AbacusArt = api; // browser: read by src/app.js
  }
})();
