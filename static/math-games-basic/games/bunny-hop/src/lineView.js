/**
 * Draws the number line scene (SVG) and animates the bunny on it. The bunny is Bunny from
 * the Math Adventures cast (../../shared/cast.js): she hops, and cheers or says "oops".
 * Exposes the global `NumberLineView`. Pure presentation: it never decides
 * whether an answer is right; src/app.js drives it.
 *
 * The line can be any stretch of numbers (0–10, 0–1000, 230–390, ...) with ticks every
 * `unit`; labels are spaced so they never crowd, and the start and the bunny's number
 * are always shown in badges, even where a tick has no label.
 */
(function (root) {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";
  const LINE_Y = 200;        // y of the number line (the bunny's feet stand on it)
  const X_FIRST = 60;        // x of the smallest number
  const X_LAST = 940;        // x of the largest number
  const BADGE_Y = LINE_Y + 40;
  const RIGHT = "#ff9f1c", LEFT = "#9d4edd";   // hops right (+) and left (−): the house orange and purple
  const INK = "#2b2d42";
  const BUNNY_HEIGHT = 118;                   // drawing units, ears included

  const reduceMotion = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function make(tag, attrs, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const digits = (n) => String(Math.abs(n)).length;

  function create(svg, { onTap }) {
    const part = (id) => svg.querySelector("#" + id);
    const decor = part("decor"), axis = part("axis"), trailLayer = part("trail");
    const ghostLayer = part("ghosts"), flagLayer = part("flag"), bunny = part("bunny");
    const numberLayer = part("hopNumbers");   // above the bunny, so she never hides a hop number
    const cast = root.MA && root.MA.cast;
    const bunnyChar = cast ? cast.standing("bunny", { height: BUNNY_HEIGHT, className: "scene-bunny" }) : null;
    if (bunnyChar) bunny.querySelector(".size").appendChild(bunnyChar.el);
    /** Bunny's face: "cheer", "oops", ... for a moment, then back to idle. */
    const mood = (m, ms) => { if (bunnyChar) bunnyChar.setMood(m, reduceMotion ? 0 : ms); };

    let cfg = { min: 0, max: 20, unit: 1 };
    let token = 0;           // bumped to cancel running animations
    let trail = [];          // hops made so far: { a, b, path, label }
    let countLabels = true;  // label arcs 1, 2, 3... (else +10, -1, ...)
    let showLabels = true;   // numbers on the arcs at all (off when the child is "on their own")
    let hideHere = false;    // the bunny's number shows "?" (the child reads the line instead)
    let goalLayer = null;
    let labels = {};
    let startBadge = null, hereBadge = null;

    const x = (n) => X_FIRST + (n - cfg.min) * (X_LAST - X_FIRST) / (cfg.max - cfg.min);
    const tickGap = () => (X_LAST - X_FIRST) * cfg.unit / (cfg.max - cfg.min);

    // ---- static scenery -------------------------------------------------------------
    const cloud = (cx, cy, s) => {
      const g = make("g", { transform: `translate(${cx} ${cy}) scale(${s})`, fill: "#fff", opacity: "0.9" }, decor);
      make("ellipse", { cx: 0, cy: 0, rx: 38, ry: 16 }, g);
      make("circle", { cx: -14, cy: -10, r: 16 }, g);
      make("circle", { cx: 12, cy: -14, r: 20 }, g);
    };
    cloud(150, 50, 1); cloud(520, 36, 0.8); cloud(830, 58, 1.1);
    make("circle", { cx: 950, cy: 30, r: 58, fill: "#ffd166", opacity: "0.3" }, decor);
    make("circle", { cx: 950, cy: 30, r: 40, fill: "#ffd166", stroke: INK, "stroke-width": 4 }, decor);

    // ---- the number line --------------------------------------------------------------
    /** Label every `step` numbers, wide enough apart for the longest label (mobile font). */
    function labelStep() {
      const need = 17 * Math.max(digits(cfg.min), digits(cfg.max)) + 10;
      for (const k of [1, 2, 5, 10, 20, 50, 100]) if (tickGap() * k >= need) return k * cfg.unit;
      return 100 * cfg.unit;
    }

    /** A rounded badge with a number in it, under the line. */
    function badge(fill, stroke, textFill, extra) {
      const g = make("g", { class: "badge" }, axis);
      const rect = make("rect", { y: BADGE_Y - 20 - extra, height: 40 + 2 * extra, rx: 20 + extra, fill,
                                  stroke: stroke || "none", "stroke-width": stroke ? 3.5 : 0 }, g);
      const text = make("text", { y: LINE_Y + 49, "text-anchor": "middle", class: "tick-label major", fill: textFill }, g);
      const api = {
        g, n: null, w: 0, visible: true,
        show(n, label) {
          const w = Math.max(40, 16 * digits(n) + 16) + 2 * extra;
          api.n = n; api.w = w;
          rect.setAttribute("x", x(n) - w / 2);
          rect.setAttribute("width", w);
          text.setAttribute("x", x(n));
          text.textContent = label !== undefined ? label : String(n);
        },
        setVisible(on) { api.visible = on; g.setAttribute("opacity", on ? 1 : 0); },
        colors(f, t, st) { rect.setAttribute("fill", f); text.setAttribute("fill", t); if (st) rect.setAttribute("stroke", st); },
      };
      return api;
    }

    /** Approximate width of a tick label (mobile font, the larger one). */
    const labelWidth = (n) => 19 * digits(n) + 4;
    const overlaps = (xa, wa, xb, wb) => Math.abs(xa - xb) < (wa + wb) / 2 + 2;

    /**
     * Badges win over labels: hide the start badge if the bunny's badge would overlap it
     * (the flag still marks the start), and hide every label a visible badge covers.
     */
    function tidyLabels() {
      const here = hereBadge, start = startBadge;
      start.setVisible(here.n === start.n || !overlaps(x(here.n), here.w, x(start.n), start.w));
      for (const k in labels) {
        const n = Number(k);
        const hidden = [here, start].some((b) => b.visible && overlaps(x(n), labelWidth(n), x(b.n), b.w));
        labels[k].setAttribute("opacity", hidden ? 0 : 1);
      }
    }

    function drawAxis() {
      axis.innerHTML = "";
      labels = {};
      make("line", { x1: 18, y1: LINE_Y, x2: 982, y2: LINE_Y, stroke: INK, "stroke-width": 5,
                     "stroke-linecap": "round" }, axis);
      make("path", { d: `M10 ${LINE_Y} l20 -12 v24 z`, fill: INK, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, axis);
      make("path", { d: `M990 ${LINE_Y} l-20 -12 v24 z`, fill: INK, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, axis);

      const gap = tickGap();
      const every = labelStep();
      for (let n = cfg.min; n <= cfg.max; n += cfg.unit) {
        const big = n % (10 * cfg.unit) === 0, mid = n % (5 * cfg.unit) === 0;
        const h = big ? 14 : mid ? 11 : 8;
        make("line", { x1: x(n), x2: x(n), y1: LINE_Y - h, y2: LINE_Y + h, stroke: INK,
                       "stroke-width": big ? 4 : gap < 30 ? 2 : 3, "stroke-linecap": "round" }, axis);
        // Tap area first, so CSS can highlight the label under the pointer.
        const tap = make("rect", { class: "tap", x: x(n) - gap / 2, y: 60, width: gap, height: 220 }, axis);
        tap.addEventListener("click", () => onTap && onTap(n));
        if (n % every === 0) {
          const label = make("text", { class: "tick-label" + (mid ? " major" : ""), x: x(n), y: LINE_Y + 49,
                                       "text-anchor": "middle", fill: INK }, axis);
          label.textContent = String(n);
          labels[n] = label;
        }
      }
      startBadge = badge("#ffe7a3", INK, INK, 3);
      hereBadge = badge("#ffd3ee", INK, "#9b2c7a", 0);
    }

    // ---- helpers ------------------------------------------------------------------------
    /**
     * Run `frame(t)` for t from 0 to 1 over `ms`, then `done()`. A new puzzle (setup)
     * cancels it: neither the remaining frames nor `done` run, so a hop, bump or cheer that
     * was still going can't move the bunny on the new line.
     */
    function animate(ms, frame, done) {
      const my = token;
      const finish = () => { if (my === token && done) done(); };
      if (reduceMotion || ms <= 0) { frame(1); finish(); return Promise.resolve(); }
      return new Promise((resolve) => {
        const t0 = performance.now();
        function tick(now) {
          if (my !== token) return resolve();
          const t = Math.min(1, (now - t0) / ms);
          frame(t);
          if (t < 1) requestAnimationFrame(tick); else { finish(); resolve(); }
        }
        requestAnimationFrame(tick);
      });
    }

    function placeBunny(px, py, { rot = 0, sx = 1, sy = 1 } = {}) {
      bunny.setAttribute("transform", `translate(${px} ${py}) rotate(${rot}) scale(${sx} ${sy})`);
    }

    /** Arcs get taller with their width: small hops stay low, big hops fly high. */
    const arcHeight = (a, b) => {
      const w = Math.abs(x(b) - x(a));
      return clamp(w * 0.45, Math.min(24, w * 0.9), 112);
    };

    function arcPath(a, b, h) {
      const xm = (x(a) + x(b)) / 2;
      return `M${x(a)} ${LINE_Y} Q${xm} ${LINE_Y - 2 * h} ${x(b)} ${LINE_Y}`;
    }

    /** An arc from `a` to `b` with its label. Ghost (hint) arcs are dotted and taller. */
    function addArc(a, b, text, ghost) {
      const color = b > a ? RIGHT : LEFT;
      const h = ghost ? Math.min(arcHeight(a, b) * 1.5, 150) : arcHeight(a, b);
      const path = make("path", { d: arcPath(a, b, h), fill: "none", stroke: color, "stroke-width": ghost ? 4 : 6,
                                  "stroke-linecap": "round" }, ghost ? ghostLayer : trailLayer);
      if (ghost) path.setAttribute("stroke-dasharray", "2 9");
      const label = make("g", { class: ghost ? "ghost" : "hop" }, numberLayer);
      const w = text.length <= 2 ? 28 : 12 * text.length + 8;
      if ((ghost || showLabels) && Math.abs(x(b) - x(a)) >= w + 2) {   // skip labels that would not fit
        const lx = (x(a) + x(b)) / 2, ly = LINE_Y - h - 17;
        make("rect", { x: lx - w / 2, y: ly - 14, width: w, height: 28, rx: 14, fill: ghost ? "#fff" : color,
                       stroke: ghost ? color : INK, "stroke-width": 3 }, label);
        const t = make("text", { x: lx, y: ly + 6, "text-anchor": "middle", "font-size": 17, "font-weight": "bold",
                                 fill: ghost ? color : "#fff" }, label);
        t.textContent = text;
      }
      return { a, b, path, label, remove() { path.remove(); label.remove(); } };
    }

    const hopText = (a, b, count) => (countLabels ? String(count) : (b > a ? "+" : "−") + Math.abs(b - a));

    function setHere(n) {
      hereBadge.show(n, hideHere ? "?" : undefined);
      tidyLabels();
    }

    /** Missing-number puzzles: a carrot planted on the number to hop to. */
    function drawGoal(n) {
      goalLayer.innerHTML = "";
      if (n === null || n === undefined) return;
      const g = make("g", { class: "goal", transform: `translate(${x(n)} ${LINE_Y})` }, goalLayer);
      make("line", { x1: 0, y1: -2, x2: 0, y2: -30, stroke: "#2fb344", "stroke-width": 3, "stroke-dasharray": "4 4" }, g);
      const t = make("text", { x: 0, y: -34, "text-anchor": "middle", "font-size": 30 }, g);
      t.textContent = "🥕";
    }

    /** Start flag, planted on the side away from where the hops will go (`dir` = +1 right, -1 left). */
    function drawFlag(n, dir) {
      flagLayer.innerHTML = "";
      const g = make("g", { transform: `translate(${x(n) - 26 * dir} ${LINE_Y}) scale(${dir} 1)` }, flagLayer);
      make("line", { x1: 0, y1: 0, x2: 0, y2: -62, stroke: INK, "stroke-width": 4, "stroke-linecap": "round" }, g);
      make("path", { d: "M0 -62 L-30 -52 L0 -42 Z", fill: "#ef476f", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, g);
      startBadge.show(n);
    }

    // ---- public API -------------------------------------------------------------------
    return {
      x,
      /** Where number `n` (standing height) is, in page pixels: used to aim the confetti. */
      screenPoint(n) {
        const box = svg.getBoundingClientRect();
        const k = box.width / 1000;
        return { x: box.left + x(n) * k, y: box.top + (LINE_Y - 60) * k };
      },

      /**
       * New puzzle: draw the line { min, max, unit }, put bunny and flag on `start`, no arcs.
       * `counting`: number the arcs 1, 2, 3 (for hops of 1) instead of +10, −1...
       * `arcLabels`: show those numbers at all.
       * `hideNumber`: the bunny's badge shows "?" until markCorrect() (read the line!).
       * `goal`: a number to mark with a carrot (missing-number puzzles), or null.
       * Cancels running animations.
       */
      setup({ min, max, unit, start, dir = 1, counting = true, arcLabels = true, hideNumber = false, goal = null }) {
        token++;
        cfg = { min, max, unit };
        countLabels = counting;
        showLabels = arcLabels;
        hideHere = hideNumber;
        trail = [];
        trailLayer.innerHTML = "";
        ghostLayer.innerHTML = "";
        numberLayer.innerHTML = "";
        drawAxis();
        if (!goalLayer) goalLayer = make("g", {}, flagLayer.parentNode);
        flagLayer.parentNode.insertBefore(goalLayer, flagLayer);
        drawGoal(goal);
        drawFlag(start, dir);
        setHere(start);
        placeBunny(x(start), LINE_Y);
        mood("idle");
        svg.setAttribute("aria-label", `Number line from ${min} to ${max}`);
      },

      /**
       * Animate one hop from `a` to `b`. Hopping straight back over the last arc rubs it
       * out; any other hop adds a new arc.
       */
      hop(a, b) {
        const last = trail[trail.length - 1];
        const undo = !!last && last.a === b && last.b === a;
        const arc = undo ? trail.pop() : addArc(a, b, hopText(a, b, trail.length + 1), false);
        if (!undo) trail.push(arc);
        const h = arcHeight(a, b);
        const path = undo ? make("path", { d: arcPath(a, b, h) }) : arc.path;
        const len = path.getTotalLength ? path.getTotalLength() : 0;
        if (!undo) {
          path.setAttribute("stroke-dasharray", `${len} ${len}`);
          path.setAttribute("stroke-dashoffset", len);
          arc.label.setAttribute("opacity", 0);
        }
        const dir = b > a ? 1 : -1;
        const ms = clamp(330 + Math.abs(x(b) - x(a)) * 0.6, 420, 820);
        return animate(ms, (t) => {
          // crouch (0–0.15), flight (0.15–0.85), squash on landing (0.85–1)
          if (t < 0.15) {
            const k = t / 0.15;
            placeBunny(x(a), LINE_Y, { sx: 1 + 0.12 * k, sy: 1 - 0.16 * k });
          } else if (t < 0.85) {
            const s = easeInOut((t - 0.15) / 0.7);
            const p = !undo ? path.getPointAtLength(s * len)
                            : { x: x(a) + (x(b) - x(a)) * s, y: LINE_Y - 4 * h * s * (1 - s) };
            placeBunny(p.x, p.y, { rot: 10 * dir * Math.sin(Math.PI * s), sx: 0.94, sy: 1.08 });
            if (!undo) {
              path.setAttribute("stroke-dashoffset", len * (1 - s));
              if (s > 0.5) arc.label.setAttribute("opacity", Math.min(1, (s - 0.5) * 4));
            } else {
              arc.path.setAttribute("opacity", 1 - s);
              arc.label.setAttribute("opacity", 1 - s);
            }
          } else {
            const k = (t - 0.85) / 0.15;
            const squash = Math.sin(Math.PI * k);
            placeBunny(x(b), LINE_Y, { sx: 1 + 0.12 * squash, sy: 1 - 0.14 * squash });
          }
        }, () => {
          if (undo) arc.remove();
          else { path.removeAttribute("stroke-dasharray"); path.removeAttribute("stroke-dashoffset"); arc.label.setAttribute("opacity", 1); }
          placeBunny(x(b), LINE_Y);
          setHere(b);
        });
      },

      /** Tried to hop past the end of the line: little bounce against it. */
      bump(n, dir) {
        mood("oops", 1200);
        return animate(300, (t) => {
          const s = Math.sin(Math.PI * t);
          placeBunny(x(n) + dir * 10 * s, LINE_Y - 16 * s, { rot: -12 * dir * s });
        }, () => placeBunny(x(n), LINE_Y));
      },

      /** "Not quite": shake the head. */
      wobble(n) {
        mood("oops", 1600);
        return animate(500, (t) => placeBunny(x(n), LINE_Y, { rot: 12 * Math.sin(t * Math.PI * 4) * (1 - t) }),
          () => placeBunny(x(n), LINE_Y));
      },

      /** "Correct!": two happy jumps with a twirl. */
      cheer(n) {
        mood("cheer", 2200);
        return animate(900, (t) => {
          const k = (t * 2) % 1;
          const jump = Math.sin(Math.PI * k) * (t < 0.5 ? 40 : 60);
          placeBunny(x(n), LINE_Y - jump, { sx: t < 0.5 ? 1 : Math.cos(2 * Math.PI * k) });
        }, () => placeBunny(x(n), LINE_Y));
      },

      /** Hint: dotted arcs from `from`, one per hop in `hops` (signed sizes, e.g. [10, 10, 1]). */
      showGhosts(from, hops) {
        ghostLayer.innerHTML = "";
        numberLayer.querySelectorAll(".ghost").forEach((g) => g.remove());
        let n = from;
        hops.forEach((h, i) => { addArc(n, n + h, countLabels ? String(i + 1) : (h > 0 ? "+" : "−") + Math.abs(h), true); n += h; });
      },

      markCorrect() {
        hideHere = false;
        setHere(hereBadge.n);
        hereBadge.colors("#d8f3dc", "#1e8f4e", "#1e8f4e");
      },
      clearCorrect() { hereBadge.colors("#ffd3ee", "#9b2c7a", INK); },

      /** Bunny on the line (shared/cast.js): { setMood, setOutfit, ... }, or null. */
      bunny: bunnyChar,
      mood,
    };
  }

  root.NumberLineView = { create };
})(typeof globalThis !== "undefined" ? globalThis : this);
