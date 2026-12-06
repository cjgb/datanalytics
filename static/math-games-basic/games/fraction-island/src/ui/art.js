/**
 * Reusable SVG art: pizza, cake, sailboat, potion bottle, measuring cup.
 * Everything is drawn so that EQUAL fractions look EQUAL (straight-sided bottles,
 * rectangular sails, same-width cakes): the pictures must never lie to a child.
 */
(function (FI) {
  'use strict';

  const { s, animate } = FI.dom;
  const INK = '#2b2d42';
  const rad = (deg) => (deg * Math.PI) / 180;
  const polar = (r, deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
  const f2 = (n) => Number(n.toFixed(2));

  /** SVG path for a pie sector from angle a0 to a1 (degrees, 0 = right, clockwise). */
  function sectorPath(r, a0, a1) {
    if (a1 - a0 >= 359.999) {
      return `M ${-r} 0 A ${r} ${r} 0 1 1 ${r} 0 A ${r} ${r} 0 1 1 ${-r} 0 Z`;
    }
    const [x0, y0] = polar(r, a0);
    const [x1, y1] = polar(r, a1);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M 0 0 L ${f2(x0)} ${f2(y0)} A ${r} ${r} 0 ${large} 1 ${f2(x1)} ${f2(y1)} Z`;
  }

  /** Stacked fraction drawn in SVG (for flags, badges). */
  function svgFrac(f, { x = 0, y = 0, size = 22, color = INK } = {}) {
    const w = size * 0.9 * Math.max(String(f.num).length, String(f.den).length) + 6;
    return s('g', { class: 'svg-frac', transform: `translate(${x} ${y})` },
      s('text', { x: 0, y: -size * 0.18, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 700, fill: color }, f.num),
      s('line', { x1: -w / 2, x2: w / 2, y1: 0, y2: 0, stroke: color, 'stroke-width': Math.max(2.5, size / 8), 'stroke-linecap': 'round' }),
      s('text', { x: 0, y: size * 0.86, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 700, fill: color }, f.den));
  }

  // ---------- 🍕 pizza ----------

  const PIZZA_R = 100;
  // Evenly spread topping spots (sunflower spiral), shared by every pizza.
  const SPOT_COUNT = 34;
  const SPOTS = Array.from({ length: SPOT_COUNT }, (_, i) => {
    const r = PIZZA_R * 0.8 * Math.sqrt((i + 0.6) / SPOT_COUNT);
    const a = i * 137.508;
    return { r, a: a % 360, x: r * Math.cos(rad(a)), y: r * Math.sin(rad(a)), spin: (i * 53) % 360 };
  });

  /** A topping at (x, y): outer <g> positions it, inner <g> can be animated (scale). */
  function toppingShape(kind, x, y, spin) {
    return s('g', { transform: `translate(${f2(x)} ${f2(y)}) rotate(${spin})`, class: 'topping' },
      s('g', { class: 'topping-inner' }, ...toppingParts(kind)));
  }

  function toppingParts(kind) {
    switch (kind) {
      case 'mushroom':
        return [
          s('path', { d: 'M -9 1 Q -9 -9 0 -9 Q 9 -9 9 1 Z', fill: '#e9d8c4', stroke: '#7f5539', 'stroke-width': 2 }),
          s('rect', { x: -3.5, y: 0, width: 7, height: 7, rx: 2, fill: '#f7efe5', stroke: '#7f5539', 'stroke-width': 2 })];
      case 'olive':
        return [s('circle', { r: 6.5, fill: 'none', stroke: '#2b2d42', 'stroke-width': 4.5 })];
      case 'pepper':
        return [
          s('circle', { r: 8.5, fill: '#95d5b2', stroke: '#2d6a4f', 'stroke-width': 3.5 }),
          s('circle', { r: 3.5, fill: '#ffc94d' })];
      default: // pepperoni
        return [
          s('circle', { r: 9.5, fill: '#c1121f', stroke: '#7a0c14', 'stroke-width': 2 }),
          s('circle', { cx: -3, cy: -2, r: 1.6, fill: '#7a0c14' }),
          s('circle', { cx: 3, cy: 3, r: 1.4, fill: '#7a0c14' })];
    }
  }

  /** Distance from point (x, y) to the ray from the origin at angle a (degrees). */
  function distToRay(x, y, a) {
    const [ux, uy] = [Math.cos(rad(a)), Math.sin(rad(a))];
    const along = x * ux + y * uy;
    if (along < 0) return Math.hypot(x, y);
    return Math.abs(x * uy - y * ux);
  }

  function angleIn(a, a0, a1) {
    let t = (a - a0) % 360;
    if (t < 0) t += 360;
    return t < a1 - a0;
  }

  /** Which topping spots belong to the sector [a0, a1): away from cut lines. */
  function spotsFor(a0, a1, cut) {
    const inside = SPOTS.filter((p) => {
      const a = (Math.atan2(p.y, p.x) * 180) / Math.PI;
      if (!angleIn(a, a0, a1)) return false;
      if (!cut) return true;
      return distToRay(p.x, p.y, a0) > 11 && distToRay(p.x, p.y, a1) > 11;
    });
    if (inside.length) return inside;
    const mid = (a0 + a1) / 2;
    const [x, y] = polar(PIZZA_R * 0.62, mid);
    return [{ x, y, spin: 0 }];
  }

  /**
   * createPizza({ slices, rotation, topping, topped, interactive, size, label })
   *   slices: number of equal slices, or an array of slice angles in degrees (may be unequal)
   * Returns { el, cut(slices), setTopped(i, on), toggle(i), onSlice(fn), ... }
   */
  function createPizza(opts = {}) {
    const size = opts.size ?? 240;
    const state = {
      angles: [],
      rotation: opts.rotation ?? 0,
      topping: opts.topping ?? 'pepperoni',
      topped: new Set(),
      onSlice: null,
    };
    const el = s('svg', { class: ['pizza', opts.interactive && 'pizza-interactive'], viewBox: '-120 -120 240 240', width: size, height: size, role: 'img' });
    el.append(
      s('circle', { r: 117, fill: '#ffffff', stroke: INK, 'stroke-width': 4, class: 'plate' }),
      s('circle', { r: 109, fill: 'none', stroke: '#dfe7fd', 'stroke-width': 4 }),
      s('circle', { r: PIZZA_R, fill: '#e9a35b', stroke: INK, 'stroke-width': 4 }),
      s('circle', { r: PIZZA_R - 11, fill: '#d62828' }),
      s('circle', { r: PIZZA_R - 15, fill: '#ffc94d' }),
      ...[[-30, -40, 14], [35, -20, 10], [-10, 45, 16], [50, 40, 9], [-55, 15, 8], [10, -5, 7]]
        .map(([x, y, r]) => s('circle', { cx: x, cy: y, r, fill: '#ffdd7a', opacity: 0.8 })),
    );
    const slicesLayer = s('g', { class: 'slices' });
    const cutsLayer = s('g', { class: 'cuts' });
    el.append(slicesLayer, cutsLayer);
    let sliceEls = [];

    function boundaries() {
      const out = [];
      let a = state.rotation - 90;
      for (const span of state.angles) {
        out.push([a, a + span]);
        a += span;
      }
      return out;
    }

    function build({ animateCuts = false } = {}) {
      slicesLayer.replaceChildren();
      cutsLayer.replaceChildren();
      const isCut = state.angles.length > 1;
      sliceEls = boundaries().map(([a0, a1], i) => {
        const toppings = s('g', { class: 'slice-toppings' });
        const hit = s('path', { d: sectorPath(PIZZA_R - 2, a0, a1), class: 'slice-hit' });
        const g = s('g', { class: 'slice', dataset: { i: String(i) } }, hit, toppings);
        if (opts.interactive) {
          g.setAttribute('role', 'button');
          g.setAttribute('tabindex', '0');
          g.setAttribute('aria-label', `slice ${i + 1}`);
          const activate = () => state.onSlice && state.onSlice(i);
          g.addEventListener('click', activate);
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
        }
        slicesLayer.append(g);
        return { g, toppings, spots: spotsFor(a0, a1, isCut), a0, a1 };
      });
      if (isCut) {
        boundaries().forEach(([a0], i) => {
          const [x, y] = polar(PIZZA_R + 1, a0);
          const line = s('line', { x1: 0, y1: 0, x2: f2(x), y2: f2(y), class: 'cut-line' });
          cutsLayer.append(line);
          if (animateCuts) {
            line.style.strokeDasharray = '110';
            animate(line, [{ strokeDashoffset: 110 }, { strokeDashoffset: 0 }], { duration: 260, delay: i * 70, fill: 'backwards', easing: 'ease-out' });
          }
        });
      }
      state.topped.forEach((i) => drawToppings(i, false));
    }

    function drawToppings(i, pop) {
      const slice = sliceEls[i];
      if (!slice) return;
      slice.toppings.replaceChildren(...slice.spots.map((p) => toppingShape(state.topping, p.x, p.y, p.spin)));
      slice.g.classList.toggle('is-topped', state.topped.has(i));
      if (pop) {
        [...slice.toppings.children].forEach((t, k) => {
          animate(t.firstChild, [{ transform: 'scale(0)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }],
            { duration: 280, delay: k * 25, easing: 'ease-out', fill: 'backwards' });
        });
      }
    }

    const api = {
      el,
      /** (Re)cut the pizza. Clears toppings. */
      cut(slices, { animateCuts = true, rotation } = {}) {
        state.angles = Array.isArray(slices) ? [...slices] : Array.from({ length: slices }, () => 360 / slices);
        if (rotation !== undefined) state.rotation = rotation;
        state.topped.clear();
        build({ animateCuts });
      },
      setTopped(i, on, { pop = true } = {}) {
        if (on) state.topped.add(i);
        else state.topped.delete(i);
        const slice = sliceEls[i];
        if (!slice) return;
        if (on) drawToppings(i, pop);
        else {
          slice.toppings.replaceChildren();
          slice.g.classList.remove('is-topped');
        }
      },
      toggle(i) {
        const on = !state.topped.has(i);
        api.setTopped(i, on);
        return on;
      },
      onSlice(fn) { state.onSlice = fn; },
      get count() { return state.angles.length; },
      get toppedCount() { return state.topped.size; },
      get topped() { return [...state.topped].sort((a, b) => a - b); },
      sliceEl(i) { return sliceEls[i] && sliceEls[i].g; },
      /** Briefly glow a slice (used for counting animations). */
      glow(i) {
        const g = sliceEls[i] && sliceEls[i].g;
        if (!g) return;
        g.classList.remove('glow');
        void g.getBoundingClientRect();
        g.classList.add('glow');
      },
      /** Centre of slice i in SVG units (for labels). */
      sliceCenter(i, k = 0.55) {
        const sl = sliceEls[i];
        return polar(PIZZA_R * k, (sl.a0 + sl.a1) / 2);
      },
    };
    api.cut(opts.slices ?? 1, { animateCuts: false });
    (opts.topped || []).forEach((i) => api.setTopped(i, true, { pop: false }));
    return api;
  }

  // ---------- 🍰 cake bar ----------

  /**
   * createCake({ pieces, frosted, width }) - a cake seen from the front, cut into
   * equal pieces; the first `frosted` pieces (from the left) have pink frosting.
   */
  function createCake(opts = {}) {
    const W = 400;
    const H = 150;
    const X0 = 10;
    const CW = W - 20;
    const TOP = 30;
    const FROST = 22;
    const BOTTOM = 128;
    const state = { pieces: opts.pieces ?? 2, frosted: opts.frosted ?? 1 };
    const el = s('svg', { class: 'cake', viewBox: `0 0 ${W} ${H}`, width: opts.width ?? 400, role: 'img' });
    const body = s('g');
    const frostLayer = s('g');
    const cutLayer = s('g', { class: 'cake-cuts' });
    const overlay = s('g', { class: 'cake-overlay' });
    el.append(
      s('ellipse', { cx: W / 2, cy: BOTTOM + 10, rx: W / 2 - 2, ry: 10, fill: '#ffffff', stroke: INK, 'stroke-width': 3.5 }),
      body, frostLayer, cutLayer, overlay);

    body.append(
      s('rect', { x: X0, y: TOP, width: CW, height: BOTTOM - TOP, rx: 10, fill: '#f3c98b', stroke: INK, 'stroke-width': 4 }),
      s('rect', { x: X0 + 2, y: TOP + FROST + 28, width: CW - 4, height: 12, fill: '#fff4e0' }),
      s('rect', { x: X0 + 2, y: TOP + FROST + 32, width: CW - 4, height: 4, fill: '#ff8fab', opacity: 0.7 }),
    );

    function drawFrosting() {
      frostLayer.replaceChildren();
      const wEach = CW / state.pieces;
      const frostW = wEach * state.frosted;
      // vanilla top everywhere
      frostLayer.append(s('path', { d: `M ${X0} ${TOP + FROST} V ${TOP + 10} Q ${X0} ${TOP} ${X0 + 10} ${TOP} H ${X0 + CW - 10} Q ${X0 + CW} ${TOP} ${X0 + CW} ${TOP + 10} V ${TOP + FROST} Z`, fill: '#fff1d6', stroke: INK, 'stroke-width': 4 }));
      if (state.frosted > 0) {
        const right = X0 + frostW;
        let d = `M ${X0} ${TOP + FROST + 6} V ${TOP + 10} Q ${X0} ${TOP} ${X0 + 10} ${TOP} H ${right} V ${TOP + FROST + 2}`;
        // drips along the bottom edge of the pink frosting
        const drips = Math.max(2, Math.round(frostW / 26));
        for (let i = drips; i > 0; i--) {
          const x1 = X0 + (frostW * (i - 1)) / drips;
          const xm = (X0 + (frostW * i) / drips + x1) / 2;
          d += ` Q ${xm} ${TOP + FROST + (i % 2 ? 16 : 9)} ${x1} ${TOP + FROST + 2}`;
        }
        d += ' Z';
        frostLayer.append(s('path', { d, fill: '#ff8fab', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', class: 'frosting' }));
        // sprinkles
        const colors = ['#ffd166', '#06d6a0', '#118ab2', '#ffffff'];
        for (let i = 0; i < Math.floor(frostW / 14); i++) {
          const x = X0 + 8 + ((i * 37) % Math.max(1, frostW - 16));
          const y = TOP + 6 + ((i * 13) % 10);
          frostLayer.append(s('rect', { x, y, width: 6, height: 2.6, rx: 1.3, fill: colors[i % 4], transform: `rotate(${(i * 47) % 180} ${x + 3} ${y + 1})` }));
        }
      }
    }

    function drawCuts(animateFrom = null) {
      cutLayer.replaceChildren();
      const wEach = CW / state.pieces;
      for (let i = 1; i < state.pieces; i++) {
        const x = X0 + wEach * i;
        const line = s('line', { x1: x, x2: x, y1: TOP - 4, y2: BOTTOM + 2, class: 'cake-cut' });
        cutLayer.append(line);
        if (animateFrom && (i % animateFrom) !== 0) {
          line.classList.add('cake-cut-new');
          line.style.strokeDasharray = '110';
          animate(line, [{ strokeDashoffset: 110 }, { strokeDashoffset: 0 }], { duration: 320, delay: i * 40, easing: 'ease-in', fill: 'backwards' });
        }
      }
    }

    drawFrosting();
    drawCuts();

    return {
      el,
      get pieces() { return state.pieces; },
      get frosted() { return state.frosted; },
      /** Cut every piece into k smaller pieces (amount of frosting unchanged). */
      recut(k) {
        state.pieces *= k;
        state.frosted *= k;
        drawFrosting();
        drawCuts(k);
      },
      reset(pieces, frosted) {
        state.pieces = pieces;
        state.frosted = frosted;
        drawFrosting();
        drawCuts();
      },
      /**
       * Dashed guide line at the edge of `at` (a fraction; default: this cake's own
       * frosting). Drawn at the same fraction on several cakes, it shows which line up.
       */
      guide(on = true, at = null) {
        overlay.replaceChildren();
        if (!on) return;
        const x = at ? X0 + CW * (at.num / at.den) : X0 + (CW / state.pieces) * state.frosted;
        overlay.append(s('line', { x1: x, x2: x, y1: 0, y2: H, class: 'cake-guide' }));
      },
      /** Numbers on the frosted pieces, one by one (counting animation). */
      async countFrosted(delay = 350) {
        overlay.replaceChildren();
        const wEach = CW / state.pieces;
        for (let i = 0; i < state.frosted; i++) {
          const t = s('text', { x: X0 + wEach * (i + 0.5), y: TOP + FROST + 50, class: 'cake-count', 'text-anchor': 'middle' }, i + 1);
          overlay.append(t);
          FI.audio.sfx.tap();
          await animate(t, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, fill: 'both' });
          await FI.dom.wait(delay);
        }
      },
    };
  }

  // ---------- ⛵ sailboat ----------

  /** A sailboat whose square sail is split into `den` equal strips, `num` filled. */
  function createBoat({ frac, color, name }) {
    const g = s('g', { class: 'boat' });
    const bob = s('g', { class: 'boat-bob' });
    g.append(bob);
    const sailX = 6;
    const sailY = -104;
    const sailW = 62;
    const sailH = 74;
    const strip = sailH / frac.den;
    const sail = s('g', { class: 'sail' });
    for (let i = 0; i < frac.den; i++) {
      const filled = i >= frac.den - frac.num; // fill from the bottom up
      sail.append(s('rect', { x: sailX, y: sailY + i * strip, width: sailW, height: strip, fill: filled ? color : '#ffffff', stroke: INK, 'stroke-width': 2.5 }));
    }
    bob.append(
      s('line', { x1: 2, y1: -118, x2: 2, y2: -4, stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      s('path', { d: 'M 2 -118 L 24 -112 L 2 -106 Z', fill: color, stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
      sail,
      s('rect', { x: sailX, y: sailY, width: sailW, height: sailH, fill: 'none', stroke: INK, 'stroke-width': 4 }),
      s('path', { d: 'M -48 -8 L 78 -8 L 62 20 L -34 20 Z', fill: color, stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }),
      s('path', { d: 'M -44 -1 L 74 -1', stroke: '#ffffff', 'stroke-width': 3, opacity: 0.6 }),
      s('rect', { x: -40, y: -52, width: 38, height: 46, rx: 8, fill: '#ffffff', stroke: INK, 'stroke-width': 3 }),
      svgFrac(frac, { x: -21, y: -30, size: 19 }),
    );
    g.setAttribute('aria-label', `${name}: ${FI.words.fractionWords(frac.num, frac.den)}`);
    return g;
  }

  // ---------- 🧪 potion bottle ----------

  /**
   * createBottle({ den, level, color, width }) - straight-sided bottle with den equal
   * marks so each mark is truly the same amount.
   */
  function createBottle(opts = {}) {
    const W = 180;
    const H = 300;
    const inner = { x: 30, y: 70, w: 120, h: 200 };
    const state = { den: opts.den ?? 8, level: opts.level ?? 0, color: opts.color ?? '#c77dff' };
    const el = s('svg', { class: 'bottle', viewBox: `0 0 ${W} ${H}`, width: opts.width ?? 180, role: 'img' });
    const clipId = `bottle-clip-${Math.random().toString(36).slice(2, 8)}`;
    const liquid = s('g', { 'clip-path': `url(#${clipId})` });
    const liquidRect = s('rect', { x: inner.x - 2, width: inner.w + 4, class: 'liquid' });
    const surface = s('path', { class: 'liquid-surface' });
    const bubbles = s('g', { class: 'bubbles' });
    liquid.append(liquidRect, surface, bubbles);
    const marks = s('g', { class: 'marks' });
    const glowRing = s('rect', { x: inner.x - 14, y: inner.y - 14, width: inner.w + 28, height: inner.h + 28, rx: 34, class: 'bottle-glow' });
    el.append(
      s('defs', null, s('clipPath', { id: clipId }, s('rect', { x: inner.x, y: inner.y, width: inner.w, height: inner.h, rx: 22 }))),
      glowRing,
      s('rect', { x: 62, y: 14, width: 56, height: 22, rx: 6, fill: '#c68b59', stroke: INK, 'stroke-width': 4 }),
      s('rect', { x: 56, y: 34, width: 68, height: 30, rx: 6, fill: '#eaf6ff', stroke: INK, 'stroke-width': 4 }),
      s('rect', { x: inner.x - 6, y: inner.y - 8, width: inner.w + 12, height: inner.h + 14, rx: 28, fill: '#eaf6ff', stroke: INK, 'stroke-width': 5 }),
      liquid,
      marks,
      s('path', { d: `M ${inner.x + 12} ${inner.y + 14} V ${inner.y + inner.h - 30}`, stroke: '#ffffff', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.7 }),
    );

    const yFor = (level) => inner.y + inner.h - (inner.h * level) / state.den;

    function drawMarks() {
      marks.replaceChildren();
      for (let i = 1; i < state.den; i++) {
        const y = yFor(i);
        marks.append(s('line', { x1: inner.x + inner.w - 34, x2: inner.x + inner.w + 4, y1: y, y2: y, class: 'mark' }));
      }
    }

    function drawLiquid(level) {
      const y = yFor(level);
      liquidRect.setAttribute('y', y);
      liquidRect.setAttribute('height', Math.max(0, inner.y + inner.h - y + 4));
      liquidRect.setAttribute('fill', state.color);
      surface.setAttribute('d', level > 0
        ? `M ${inner.x - 4} ${y} q 15 -6 30 0 t 30 0 t 30 0 t 30 0 t 30 0 V ${y + 8} H ${inner.x - 4} Z`
        : '');
      surface.setAttribute('fill', state.color);
    }

    drawMarks();
    drawLiquid(state.level);

    let shown = state.level;
    return {
      el,
      get level() { return state.level; },
      get den() { return state.den; },
      /** Animate the liquid to a new level (in den-ths). */
      async fill(level, color) {
        if (color) state.color = color;
        const from = shown;
        state.level = level;
        const steps = 14;
        for (let i = 1; i <= steps; i++) {
          shown = from + ((level - from) * i) / steps;
          drawLiquid(shown);
          await FI.dom.wait(22);
        }
        shown = level;
        drawLiquid(level);
        if (level > from) this.bubble();
      },
      setColor(color) {
        state.color = color;
        drawLiquid(shown);
      },
      bubble(n = 6) {
        for (let i = 0; i < n; i++) {
          const b = s('circle', { cx: inner.x + 15 + Math.random() * (inner.w - 30), cy: inner.y + inner.h - 6, r: 3 + Math.random() * 4, fill: '#ffffff', opacity: 0.7 });
          bubbles.append(b);
          const rise = (inner.h * shown) / state.den;
          animate(b, [{ transform: 'translateY(0)', opacity: 0.8 }, { transform: `translateY(${-Math.max(10, rise - 4)}px)`, opacity: 0 }],
            { duration: 700 + Math.random() * 500, delay: i * 60, easing: 'ease-out' }).then(() => b.remove());
        }
      },
      glow(on) { el.classList.toggle('is-glowing', !!on); },
      /** Small fraction labels next to each mark, counted up to `upTo`. */
      async countMarks(upTo, delay = 280) {
        for (let i = 1; i <= upTo; i++) {
          const t = s('text', { x: inner.x + inner.w + 10, y: yFor(i) + 6, class: 'mark-count' }, i);
          marks.append(t);
          FI.audio.sfx.tap();
          await animate(t, [{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 160, fill: 'both' });
          await FI.dom.wait(delay);
        }
      },
    };
  }

  /** A small measuring cup filled with `frac` of liquid (for pouring). */
  function createCup({ frac, color }) {
    const W = 110;
    const H = 150;
    const inner = { x: 20, y: 30, w: 70, h: 100 };
    const el = s('svg', { class: 'cup', viewBox: `0 0 ${W} ${H}`, width: 110, role: 'img' });
    const liquidH = (inner.h * frac.num) / frac.den;
    const liquid = s('rect', { x: inner.x, y: inner.y + inner.h - liquidH, width: inner.w, height: liquidH, fill: color, class: 'cup-liquid' });
    const marks = [];
    for (let i = 1; i < frac.den; i++) {
      const y = inner.y + inner.h - (inner.h * i) / frac.den;
      marks.push(s('line', { x1: inner.x + inner.w - 22, x2: inner.x + inner.w + 2, y1: y, y2: y, class: 'mark' }));
    }
    el.append(
      s('path', { d: `M ${inner.x + inner.w + 4} ${inner.y + 20} q 18 4 18 26 q 0 24 -18 28`, fill: 'none', stroke: INK, 'stroke-width': 6 }),
      s('rect', { x: inner.x - 5, y: inner.y - 6, width: inner.w + 10, height: inner.h + 11, rx: 10, fill: '#eaf6ff', stroke: INK, 'stroke-width': 4.5 }),
      liquid,
      ...marks,
    );
    return {
      el,
      async empty() {
        await animate(liquid, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }],
          { duration: 550, fill: 'forwards', easing: 'ease-in' });
      },
    };
  }

  FI.art = { createPizza, createCake, createBoat, createBottle, createCup, svgFrac, sectorPath, INK };
})(globalThis.FI = globalThis.FI || {});
