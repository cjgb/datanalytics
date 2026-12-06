/**
 * Abacus Adventure: the browser game. Loaded by index.html as a classic <script>
 * after src/abacus.js, src/beads.js, src/levels.js, src/adventure.js,
 * src/bead-art.js and src/minigames.js. No build step: the browser runs this
 * file as is.
 *
 * Draws a wooden school abacus (SVG) with 1–3 wires (ones, tens, hundreds,
 * depending on the level). Children drag beads with the mouse or a finger (or
 * tap them); beads pushed to the LEFT are counted. Each problem has two steps:
 * write the first number on the empty abacus and confirm it, then do the sum.
 * The difficulty adapts by itself (see `adapt` in levels.js); the child only
 * picks a starting level. Every solved sum moves Bear and Bunny along an
 * island map (the adventure), whatever the difficulty.
 * Bear and Bunny, the sounds and music, read-aloud, the stars, the prize box (bead
 * styles) and the celebrations come from the shared Math Adventures scripts (the global
 * `MA`, ../../shared), the same in every game.
 * Rules, bead physics, levels and stories live in abacus.js / beads.js /
 * levels.js / adventure.js, which the Jest suite tests; this file only draws
 * and handles input.
 */
(() => {
  "use strict";

  const { BEADS_PER_ROD, BeadFrame, restPositions, dragBead, countFromPositions, placeName, placeWords } = AbacusBeads;
  const {
    STREAK_UP, TROUBLE_DOWN, STOP_GOAL, LEVELS, answer, level: getLevel, makeProblem, problemKey, swapOffer,
    isTidy, tidyOffer, judge, helpFor, toGo, chooseStart, adapt, advanceJourney, loadProgress,
  } = AbacusLevels;
  const { STOPS, BEAD_STYLES, stop, story, storyAnswer, unlockedStyles, newlyUnlocked } = AbacusAdventure;
  const { ROUND, POINTS: MINI_POINTS, GAMES, readQuestion, makeQuestion, numberWords, funFact } = AbacusGames;

  /** @typedef {import("./abacus.js").Problem} Problem */
  /** @typedef {import("./beads.js").RodGeometry} RodGeometry */
  /** @typedef {import("./levels.js").Progress} Progress */
  /** @typedef {import("./levels.js").SwapOffer} SwapOffer */
  /** @typedef {import("./levels.js").StartLevel} StartLevel */
  /** @typedef {import("./levels.js").Help} Help */
  /** @typedef {import("./minigames.js").ReadQuestion} ReadQuestion */
  /** @typedef {import("./minigames.js").MakeQuestion} MakeQuestion */
  /** @typedef {"adventure" | "read" | "make10" | "free"} Mode */

  /** Stars are kept as points, 5 a star (so a sum right first time, ⭐⭐, is 10 points). */
  const POINTS_PER_STAR = 5;
  // Key kept as-is: levels.js also reads progress saved by the older 12-problem version.
  const STORAGE_KEY = "abacus-progress";
  /** Abacus Adventure's own sound setting from before settings were shared (MA.settings). */
  const SOUND_KEY = "abacus-sound";
  const RECENT = 8; // don't repeat any of the last few problems

  // ---------------------------------------------------------------- layout (SVG units)
  const VIEW_W = 1200;
  const FRAME = { x: 180, y: 14, w: 1006, border: 30 };
  const ROD_TOP = 84; // inner top edge to the first wire
  const ROD_GAP = 144; // between wires
  const ROD_BOTTOM = 82; // last wire to the inner bottom edge
  const FEET_H = 76;
  const BEAD_R = 34;
  const INNER_X = FRAME.x + FRAME.border;
  const INNER_W = FRAME.w - 2 * FRAME.border;
  /** @type {RodGeometry} */
  const GEOM = { left: INNER_X + 4, right: INNER_X + INNER_W - 4, size: 2 * BEAD_R + 4 };
  const LABEL_X = 86;
  const DRAG_THRESHOLD_PX = 5; // smaller moves count as a tap
  const SNAP_MS = 220;

  /** @param {number} rods */
  function layout(rods) {
    const innerY = FRAME.y + FRAME.border;
    const innerH = ROD_TOP + (rods - 1) * ROD_GAP + ROD_BOTTOM;
    const frameH = innerH + 2 * FRAME.border;
    return {
      innerY, innerH, frameH,
      viewH: FRAME.y + frameH + FEET_H,
      rodY: Array.from({ length: rods }, (_, r) => innerY + ROD_TOP + r * ROD_GAP),
    };
  }

  /** Badge colour of each place, ones first (the beads themselves are drawn by src/bead-art.js). */
  const PLACE_BADGE = ["#e03131", "#1971c2", "#2f9e44"];

  // ---------------------------------------------------------------- small helpers
  /** @param {string} id */
  function $(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`missing #${id} in page`);
    return el;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  /**
   * @param {string} tag
   * @param {Record<string, string | number>} attrs
   * @param {Element} [parent]
   * @returns {SVGElement}
   */
  function svgEl(tag, attrs, parent) {
    const el = /** @type {SVGElement} */ (document.createElementNS(SVG_NS, tag));
    for (const k in attrs) el.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(el);
    return el;
  }

  /**
   * @param {string} tag
   * @param {string} [className]
   * @param {string} [text]
   */
  function htmlEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /** Restart a CSS animation class on an element. @param {Element} el @param {string} cls */
  function replay(el, cls) {
    el.classList.remove(cls);
    void (/** @type {HTMLElement} */ (el).getBoundingClientRect());
    el.classList.add(cls);
  }

  /** @param {Problem} p */
  const sign = (p) => (p.op === "+" ? "+" : "−");
  /** @param {Problem} p */
  const label = (p) => `${p.a} ${sign(p)} ${p.b}`;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- sound, voice, cast (shared)
  /** The shared sounds (same meaning in every game), plus the abacus's own: clicks, swaps. */
  const sfx = MA.audio.sfx;
  const sound = {
    click: () => sfx.click(),
    trade: () => sfx.swap(),
    /** @param {boolean} up */
    swoosh: (up) => sfx.swoosh(up),
    pop: () => sfx.beadPop(),
    sparkle: () => sfx.sparkle(),
    yay: () => sfx.correct(),
    oops: () => sfx.wrong(),
    tap: () => sfx.tap(),
  };

  /** Carry over the old "sound off" setting, the first time. */
  try {
    if (localStorage.getItem(SOUND_KEY) === "off") MA.settings.adopt({ sfx: false });
  } catch (e) {
    // no storage: nothing to carry over
  }

  /** Read `text` aloud (emoji skipped, "−" read "minus"). @param {string} text */
  function speak(text) {
    if (text) MA.speech.say(text);
  }

  /**
   * Bear and Bunny, side by side, in every element with data-duo="<mood>".
   * @returns {MA.Character[]}
   */
  function fillDuos() {
    /** @type {MA.Character[]} */
    const all = [];
    document.querySelectorAll("[data-duo]").forEach((slot) => {
      const mood = /** @type {MA.Mood} */ (/** @type {HTMLElement} */ (slot).dataset.duo || "idle");
      for (const id of /** @type {MA.CastId[]} */ (["bear", "bunny"])) {
        const c = MA.cast.create(id, { mood });
        slot.appendChild(c.el);
        all.push(c);
      }
    });
    return all;
  }
  const duos = fillDuos();
  /** The Bear and Bunny who cheer in the celebration pop-up. */
  const partyDuo = duos.filter((c) => c.el.closest("#party"));

  // ---------------------------------------------------------------- the top bar (shared pieces)
  // ⭐ stars, 🎁 prizes (the bead styles), 🗣️ 🎵 🔔, then the game's own 🎲 and 🗺️
  const starsPill = MA.ui.starsPill({ title: "Your stars" });
  starsPill.el.id = "score";
  const prizeBtn = MA.ui.prizeButton({ label: "Your prizes: bead styles" });
  prizeBtn.el.id = "styles";
  const newDot = prizeBtn.el.querySelector(".new-dot");
  if (newDot) newDot.id = "styles-new";
  const controls = MA.ui.soundControls({ voiceLabel: "Read aloud", problemLabel: "Reading aloud does not work in this browser: click for help" });
  controls.voice.id = "voice";
  controls.music.id = "music";
  controls.sfx.id = "sound";
  $("topbar-right").prepend(starsPill.el, prizeBtn.el, ...controls.buttons);

  // ---------------------------------------------------------------- progress
  /** @returns {Progress} */
  function load() {
    try {
      return loadProgress(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"));
    } catch (e) {
      return loadProgress(null);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) {
      // Storage can be unavailable (private mode, some file:// setups); play on without saving.
    }
  }

  // ---------------------------------------------------------------- state
  let progress = load();
  let frame = new BeadFrame(progress.wires);
  /** @type {Problem} */
  let problem = makeProblem(progress.level);
  /** Island stop the current problem's story is set at. */
  let problemStop = progress.stop;
  /** Difficulty the current problem was made at: its help stays the same even if a right answer raises the difficulty. */
  let problemLevel = progress.level;
  /** @type {string[]} */
  const recent = [problemKey(problem)];
  /** Answered right already (no more points for it). */
  let solved = false;
  /** Wrong "I wrote it!" / "Check" presses on this problem (tidy-ups don't count). */
  let mistakes = 0;
  /** 💡 pressed: show all the help for this problem. */
  let peeked = false;
  /** The adventure, or a mini-game (see "mini-games" below). @type {Mode} */
  let mode = "adventure";
  /** @returns {Help} the help to show right now (fades with difficulty, see helpFor) */
  const help = () => (peeked ? { howTo: true, total: true, counts: true, tray: true } : helpFor(problemLevel));
  /** Right number shown, waiting for the tidy-up swap(s). */
  let tidying = false;
  /** "write": the child writes the first number on an empty abacus; "solve": then does the sum. */
  let phase = /** @type {"write" | "solve"} */ ("write");

  /** Bead centres per rod (SVG x), what is drawn right now. @type {number[][]} */
  let positions = [];
  /** Running snap animation per rod. @type {number[]} */
  let anim = [];

  /**
   * @typedef {object} Drag
   * @property {number} rod
   * @property {number} bead
   * @property {number} pointerId
   * @property {number} startClientX
   * @property {number} startX      pointer x (SVG units) at the start
   * @property {number} beadStartX  bead centre at the start
   * @property {boolean} moved
   * @property {number} live        rod count if let go now
   * @property {SVGElement} el
   */
  /** @type {Drag | null} */
  let drag = null;
  /** A swap animation is playing: input waits (body[data-busy] tells tests too). */
  let busy = false;
  /** Goes up every time the abacus is rebuilt; animations meant for an older build stop. */
  let generation = 0;
  /** @param {boolean} on */
  function setBusy(on) {
    busy = on;
    if (on) document.body.dataset.busy = "1";
    else delete document.body.dataset.busy;
  }

  /** The bead style in use, if it is open (see BEAD_STYLES in adventure.js and src/bead-art.js). */
  /** Stars so far (kept as points, 5 a star). */
  const stars = () => Math.floor(progress.points / POINTS_PER_STAR);
  const beadStyle = () => (unlockedStyles(stars()).some((st) => st.id === progress.beads) ? progress.beads : "shiny");

  /** Place of a rod: 0 ones, 1 tens, 2 hundreds. @param {number} rod */
  const place = (rod) => frame.rods - 1 - rod;

  // ---------------------------------------------------------------- drawing the abacus
  const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ ($("abacus")));
  /** @type {SVGElement[][]} */
  let beadEls = [];
  /** @type {SVGElement[]} */
  let rodEls = [];
  /** @type {SVGElement[]} */
  let countEls = [];
  /** @type {number[]} */
  let rodY = [];
  /** Layer above the beads for flying beads and sparkles. @type {SVGElement} */
  let fx;

  /** (Re)draw the whole abacus for the current frame's number of rods. */
  function buildAbacus() {
    const rods = frame.rods;
    const lay = layout(rods);
    rodY = lay.rodY;
    positions = frame.counts.map((c) => restPositions(GEOM, c));
    anim.forEach((id) => cancelAnimationFrame(id));
    anim = frame.counts.map(() => 0);
    beadEls = frame.counts.map(() => []);
    rodEls = [];
    countEls = [];
    drag = null;
    // any swap still flying belongs to the old abacus: it stops (see tween), and input is free again
    generation += 1;
    if (busy) setBusy(false);

    svg.setAttribute("viewBox", `0 0 ${VIEW_W} ${lay.viewH}`);
    svg.setAttribute("aria-label", `Abacus with ${rods} ${rods === 1 ? "wire" : "wires"}`);
    const wrap = /** @type {HTMLElement} */ (svg.parentElement);
    wrap.style.setProperty("--abacus-aspect", String(VIEW_W / lay.viewH));
    svg.textContent = "";
    const defs = svgEl("defs", {}, svg);

    const wood = svgEl("linearGradient", { id: "wood", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#d9a066" }, wood);
    svgEl("stop", { offset: "50%", "stop-color": "#b07040" }, wood);
    svgEl("stop", { offset: "100%", "stop-color": "#8a5330" }, wood);

    const board = svgEl("linearGradient", { id: "board", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#fff8ec" }, board);
    svgEl("stop", { offset: "100%", "stop-color": "#f3e0c2" }, board);

    const wire = svgEl("linearGradient", { id: "wire", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#f1f3f5" }, wire);
    svgEl("stop", { offset: "50%", "stop-color": "#adb5bd" }, wire);
    svgEl("stop", { offset: "100%", "stop-color": "#495057" }, wire);

    AbacusArt.addDefs(defs, BEAD_R);

    // Feet, then the wooden frame around a light back board.
    const bottom = FRAME.y + lay.frameH;
    for (const fx of [FRAME.x + 70, FRAME.x + FRAME.w - 70]) {
      svgEl("path", {
        d: `M ${fx - 45} ${bottom - 6} L ${fx + 45} ${bottom - 6} L ${fx + 62} ${lay.viewH - 12} L ${fx - 62} ${lay.viewH - 12} Z`,
        fill: "url(#wood)", stroke: "#6b3f22", "stroke-width": 3, "stroke-linejoin": "round",
      }, svg);
    }
    svgEl("rect", {
      x: FRAME.x, y: FRAME.y, width: FRAME.w, height: lay.frameH, rx: 28,
      fill: "url(#wood)", stroke: "#6b3f22", "stroke-width": 4,
    }, svg);
    svgEl("rect", {
      x: INNER_X, y: lay.innerY, width: INNER_W, height: lay.innerH, rx: 10,
      fill: "url(#board)", stroke: "#6b3f22", "stroke-width": 3,
    }, svg);

    for (let rod = 0; rod < rods; rod++) {
      const pl = place(rod);
      const badgeColor = PLACE_BADGE[pl];
      const y = rodY[rod];
      const name = placeName(rod, rods);

      // Label on the left: big count in a coloured badge, place name under it.
      const badge = svgEl("g", { "aria-hidden": "true" }, svg);
      svgEl("circle", { cx: LABEL_X, cy: y - 10, r: 46, fill: badgeColor, stroke: "#fff", "stroke-width": 5 }, badge);
      countEls[rod] = svgEl("text", {
        x: LABEL_X, y: y - 10, class: "rod-count", "text-anchor": "middle", "dominant-baseline": "central",
        "font-size": 54, fill: "#fff",
      }, badge);
      const word = svgEl("text", {
        x: LABEL_X, y: y + 64, "text-anchor": "middle", "font-size": 28, "font-weight": "bold", fill: badgeColor,
      }, badge);
      word.textContent = name;

      // The rod: focusable (arrow keys move beads), holds the wire and its beads.
      const g = svgEl("g", {
        class: "rod", tabindex: 0, role: "slider", "aria-label": `${name[0].toUpperCase()}${name.slice(1)} wire`,
        "aria-valuemin": 0, "aria-valuemax": BEADS_PER_ROD, "data-rod": rod, "data-place": pl,
      }, svg);
      rodEls[rod] = g;
      svgEl("rect", {
        class: "rod-focus", x: INNER_X + 2, y: y - BEAD_R - 8, width: INNER_W - 4, height: 2 * BEAD_R + 16, rx: 40,
        fill: "none", stroke: "#f08c00", "stroke-width": 5, "stroke-dasharray": "14 10",
      }, g);
      svgEl("rect", { x: FRAME.x + 10, y: y - 5, width: FRAME.w - 20, height: 10, rx: 5, fill: "url(#wire)" }, g);

      for (let i = 0; i < BEADS_PER_ROD; i++) {
        const b = svgEl("g", { class: "bead", "data-rod": rod, "data-bead": i }, g);
        AbacusArt.drawBead(b, beadStyle(), pl, i, BEAD_R);
        b.addEventListener("pointerdown", (e) => onPointerDown(/** @type {PointerEvent} */ (e), rod, i, b));
        b.addEventListener("pointermove", (e) => onPointerMove(/** @type {PointerEvent} */ (e)));
        b.addEventListener("pointerup", (e) => onPointerEnd(/** @type {PointerEvent} */ (e)));
        b.addEventListener("pointercancel", (e) => onPointerEnd(/** @type {PointerEvent} */ (e)));
        b.addEventListener("lostpointercapture", (e) => onPointerEnd(/** @type {PointerEvent} */ (e)));
        beadEls[rod].push(b);
      }
      g.addEventListener("keydown", (e) => onRodKey(/** @type {KeyboardEvent} */ (e), rod));
      drawRod(rod);
    }
    fx = svgEl("g", { class: "fx", "pointer-events": "none", "aria-hidden": "true" }, svg);
  }

  /** The drawing inside a bead (squashed / popped by CSS). @param {number} rod @param {number} i */
  const beadBody = (rod, i) => /** @type {Element} */ (beadEls[rod][i].firstElementChild);

  /**
   * Run `frame(t)` with t going 0 → 1 over `ms`, then `done()`.
   * @param {number} ms
   * @param {(t: number) => void} frameFn
   * @param {() => void} done
   */
  function tween(ms, frameFn, done) {
    const t0 = performance.now();
    const built = generation;
    /** @param {number} now */
    const step = (now) => {
      if (built !== generation) return; // the abacus was rebuilt: this animation is over
      const t = Math.min(1, (now - t0) / ms);
      frameFn(t);
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  }
  /** @param {number} t */
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  /** @param {number} t */
  const easeOut = (t) => 1 - (1 - t) ** 3;

  /**
   * A little burst of stars around (x, y), spread over `width`.
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} count
   */
  function sparkle(x, y, width, count) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const g = svgEl("g", {
        transform: `translate(${(x + (Math.random() - 0.5) * width).toFixed(1)} ${(y + (Math.random() - 0.5) * 90).toFixed(1)})`,
      }, fx);
      const star = svgEl("path", {
        class: "sparkle", d: "M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z",
        fill: i % 3 ? "#ffd43b" : "#fff", stroke: "#f08c00", "stroke-width": 1.5,
      }, g);
      /** @type {HTMLElement} */ (/** @type {unknown} */ (star)).style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
      setTimeout(() => g.remove(), 1200);
    }
  }

  /** A wire just got all 10 beads: sparkles along it. @param {number} rod */
  function wireFull(rod) {
    sound.sparkle();
    sparkle((GEOM.left + restPositions(GEOM, 10)[9]) / 2, rodY[rod], 10 * GEOM.size, 14);
  }

  /** @param {number} rod */
  function drawRod(rod) {
    const y = rodY[rod];
    positions[rod].forEach((x, i) => beadEls[rod][i].setAttribute("transform", `translate(${x.toFixed(2)} ${y})`));
  }

  /**
   * Show a rod's count on its badge (and for screen readers).
   * @param {number} rod
   * @param {number} count
   */
  function showCount(rod, count) {
    const el = countEls[rod];
    const shown = mode === "adventure" ? help().counts : !(mode === "read" && !mini.answered);
    const text = shown ? String(count) : "?"; // hidden at the hardest steps (and when reading): count the beads
    if (el.textContent !== text) {
      el.textContent = text;
      if (!reducedMotion && text !== "?") replay(el, "count-pop");
    }
    rodEls[rod].setAttribute("aria-valuenow", String(count));
    rodEls[rod].setAttribute("aria-valuetext", `${count} ${placeName(rod, frame.rods, count)}`);
  }

  /** Slide a rod's beads to where its count says they belong. @param {number} rod */
  function settle(rod) {
    const from = positions[rod].slice();
    const to = restPositions(GEOM, frame.counts[rod]);
    cancelAnimationFrame(anim[rod]);
    if (reducedMotion) {
      positions[rod] = to;
      drawRod(rod);
      return;
    }
    const t0 = performance.now();
    /** @param {number} now */
    const step = (now) => {
      const k = Math.min(1, (now - t0) / SNAP_MS);
      const ease = 1 - (1 - k) ** 3;
      positions[rod] = from.map((x, i) => x + (to[i] - x) * ease);
      drawRod(rod);
      if (k < 1) anim[rod] = requestAnimationFrame(step);
      else {
        // springy: beads that travelled squash a little as they land
        from.forEach((x, i) => {
          if (Math.abs(x - to[i]) > 3) replay(beadBody(rod, i), "land");
        });
      }
    };
    anim[rod] = requestAnimationFrame(step);
  }

  function settleAll() {
    endDrag(); // e.g. a second finger pressed "Skip" while the first was dragging
    for (let rod = 0; rod < frame.rods; rod++) settle(rod);
  }

  /** Forget a drag in progress (its bead is let go where the abacus now says). */
  function endDrag() {
    if (!drag) return;
    drag.el.classList.remove("grabbed");
    drag = null;
  }

  // ---------------------------------------------------------------- input: drag, tap, keys
  /** Pointer position in SVG units. @param {PointerEvent} e */
  function svgX(e) {
    const m = svg.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).x : e.clientX;
  }

  /**
   * @param {PointerEvent} e
   * @param {number} rod
   * @param {number} bead
   * @param {SVGElement} el
   */
  function onPointerDown(e, rod, bead, el) {
    if (drag || busy || beadsLocked() || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    cancelAnimationFrame(anim[rod]);
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {
      // capture is a nicety; dragging still works while the pointer stays on the bead
    }
    el.classList.add("grabbed");
    drag = {
      rod, bead, el, pointerId: e.pointerId, startClientX: e.clientX,
      startX: svgX(e), beadStartX: positions[rod][bead], moved: false, live: frame.counts[rod],
    };
  }

  /** @param {PointerEvent} e */
  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.abs(e.clientX - drag.startClientX) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const { rod, bead } = drag;
    positions[rod] = dragBead(GEOM, positions[rod], bead, drag.beadStartX + svgX(e) - drag.startX);
    drawRod(rod);
    const live = countFromPositions(GEOM, positions[rod]);
    if (live !== drag.live) {
      drag.live = live;
      showCount(rod, live);
      sound.click();
    }
  }

  /** @param {PointerEvent} e */
  function onPointerEnd(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { rod, bead, moved, el } = drag;
    drag = null;
    el.classList.remove("grabbed");
    const before = frame.counts[rod];
    if (moved) frame.setCount(rod, countFromPositions(GEOM, positions[rod]));
    else frame.tap(rod, bead);
    if (!moved && frame.counts[rod] !== before) sound.click();
    settle(rod);
    if (frame.counts[rod] === BEADS_PER_ROD && before !== BEADS_PER_ROD) wireFull(rod);
    abacusChanged();
  }

  /**
   * Arrow keys on a focused rod: left/up counts one more bead, right/down one less.
   * @param {KeyboardEvent} e
   * @param {number} rod
   */
  function onRodKey(e, rod) {
    /** @type {Record<string, number>} */
    const moves = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1, Home: -BEADS_PER_ROD, End: BEADS_PER_ROD };
    if (!(e.key in moves) || drag || busy || beadsLocked()) return;
    e.preventDefault();
    const before = frame.counts[rod];
    frame.setCount(rod, before + moves[e.key]);
    if (frame.counts[rod] !== before) sound.click();
    settle(rod);
    if (frame.counts[rod] === BEADS_PER_ROD && before !== BEADS_PER_ROD) wireFull(rod);
    abacusChanged();
  }

  // ---------------------------------------------------------------- swapping (regrouping)
  /** @returns {{ offer: SwapOffer, text: string, button: string } | null} */
  function currentOffer() {
    // Free play: any full wire can be swapped up. The other mini-games offer nothing.
    // While writing the first number there is nothing to carry or borrow, only tidying up.
    const offer = mode === "free" ? tidyOffer(frame)
      : mode !== "adventure" ? null
        : tidying ? tidyOffer(frame) : phase === "write" ? null : swapOffer(frame, problem);
    if (!offer) return null;
    const n = frame.rods;
    if (offer.dir === "up") {
      const small = placeName(offer.rod, n);
      const big = placeName(offer.rod - 1, n, 1);
      return {
        offer,
        text: tidying && mode === "adventure" ? `Right number! Now tidy up: 10 ${small} make 1 ${big}.` : `🙌 All 10 ${small} are in! 10 ${small} make 1 ${big}.`,
        button: `🔄 Swap 10 ${small} for 1 ${big}`,
      };
    }
    const big = placeName(offer.rod, n, 1);
    const small = placeName(offer.rod + 1, n);
    return { offer, text: `Need more ${small}? Break a ${big}!`, button: `🔄 Swap 1 ${big} for 10 ${small}` };
  }

  function doTrade() {
    if (busy) return;
    const current = currentOffer();
    if (!current) return;
    const { dir, rod } = current.offer;
    if (dir === "up") frame.tradeUp(rod);
    else frame.tradeDown(rod);
    $("trade").hidden = true;
    animateSwap(dir, rod, () => afterTrade());
  }

  /**
   * Show a swap that already happened in `frame`:
   * up: the 10 beads on `rod` gather, fly up and merge into the new bead on the rod above;
   * down: the last counted bead on `rod` flies down and bursts into 10 beads on the rod below.
   * @param {"up" | "down"} dir
   * @param {number} rod
   * @param {() => void} done
   */
  function animateSwap(dir, rod, done) {
    const other = dir === "up" ? rod - 1 : rod + 1;
    anim.forEach((id) => cancelAnimationFrame(id));
    if (reducedMotion) {
      sound.trade();
      settle(rod);
      settle(other);
      done();
      return;
    }
    setBusy(true);
    sound.swoosh(dir === "up");
    /** @param {SVGElement} node @param {number} x @param {number} y @param {number} scale @param {number} opacity */
    const place = (node, x, y, scale, opacity) => {
      node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})`);
      node.style.opacity = String(opacity);
    };
    /** @param {number} r @param {number} i */
    const clone = (r, i) => {
      const c = /** @type {SVGElement} */ (beadEls[r][i].cloneNode(true));
      c.classList.remove("grabbed");
      fx.appendChild(c);
      return c;
    };
    const finish = () => {
      fx.textContent = "";
      for (const r of [rod, other]) {
        positions[r] = restPositions(GEOM, frame.counts[r]);
        drawRod(r);
        beadEls[r].forEach((b) => { b.style.opacity = ""; });
      }
      setBusy(false);
      done();
    };

    if (dir === "up") {
      const low = rod;
      const high = other;
      const newBead = frame.counts[high] - 1; // becomes counted on the higher rod
      const from = positions[low].slice();
      const clones = from.map((_, i) => clone(low, i));
      const centre = from.reduce((a, b) => a + b, 0) / from.length;
      const target = { x: restPositions(GEOM, frame.counts[high])[newBead], y: rodY[high] };
      // the real beads move to where they end up, hidden until the flight is over
      positions[low] = restPositions(GEOM, frame.counts[low]);
      drawRod(low);
      beadEls[low].forEach((b) => { b.style.opacity = "0"; });
      positions[high] = restPositions(GEOM, frame.counts[high]);
      drawRod(high);
      beadEls[high][newBead].style.opacity = "0";
      tween(850, (t) => {
        clones.forEach((c, i) => {
          // bundled: the 10 beads squeeze together, still showing all 10
          const bundled = centre + (i - 4.5) * GEOM.size * 0.32;
          const wobble = Math.sin(i * 2.1) * 7;
          if (t < 0.3) {
            const k = easeInOut(t / 0.3);
            place(c, from[i] + (bundled - from[i]) * k, rodY[low] + wobble * k, 1, 1);
          } else {
            // the bundle flies up in an arc, closing up and shrinking into the new bead
            const k = easeInOut((t - 0.3) / 0.7);
            const x = bundled + (target.x - bundled) * k;
            const y = rodY[low] + wobble * (1 - k) + (target.y - rodY[low]) * k - Math.sin(k * Math.PI) * 40;
            place(c, x, y, 1 - 0.6 * k, 1 - 0.4 * k);
          }
        });
      }, () => {
        beadEls[high][newBead].style.opacity = "";
        replay(beadBody(high, newBead), "pop");
        sound.pop();
        sparkle(target.x, target.y, 80, 8);
        beadEls[low].forEach((b) => {
          b.style.opacity = "";
          replay(b, "fade-in");
        });
        finish();
      });
    } else {
      const high = rod;
      const low = other;
      const broken = frame.counts[high]; // the bead that was counted last on the higher rod
      const start = { x: positions[high][broken], y: rodY[high] };
      const flyer = clone(high, broken);
      positions[high] = restPositions(GEOM, frame.counts[high]);
      drawRod(high);
      beadEls[high][broken].style.opacity = "0";
      const to = restPositions(GEOM, frame.counts[low]);
      positions[low] = to;
      drawRod(low);
      beadEls[low].forEach((b) => { b.style.opacity = "0"; });
      const centre = to.reduce((a, b) => a + b, 0) / to.length;
      let popped = false;
      tween(900, (t) => {
        if (t < 0.45) {
          // the bead flies down to the middle of the wire below
          const k = easeInOut(t / 0.45);
          const x = start.x + (centre - start.x) * k;
          const y = start.y + (rodY[low] - start.y) * k - Math.sin(k * Math.PI) * 30;
          place(flyer, x, y, 1 + 0.3 * k, 1);
        } else {
          // ... and bursts into 10 beads that spread out one after another
          if (!popped) {
            popped = true;
            sound.pop();
            sparkle(centre, rodY[low], 120, 8);
          }
          const k = (t - 0.45) / 0.55;
          place(flyer, centre, rodY[low], 1.3 + 0.6 * k, Math.max(0, 1 - 2.5 * k));
          to.forEach((x, i) => {
            const ki = Math.min(1, Math.max(0, (k - i * 0.045) / 0.5));
            const e = easeOut(ki);
            place(beadEls[low][i], centre + (x - centre) * e, rodY[low], 0.4 + 0.6 * e, ki > 0 ? 1 : 0);
          });
        }
      }, () => {
        beadEls[high][broken].style.opacity = "";
        replay(beadBody(high, broken), "fade-in");
        finish();
      });
    }
  }

  /** After a swap (and its animation): refresh, and finish a tidy-up. */
  function afterTrade() {
    const wasTidying = tidying;
    abacusChanged();
    if (wasTidying) {
      if (isTidy(frame)) {
        if (phase === "write") confirmWritten();
        else check();
      } else {
        tidying = true;
        renderTrade();
        say("Almost! One more swap 👇");
      }
    }
  }

  // ---------------------------------------------------------------- screen text
  /** Bear or Bunny telling the story of the sum on screen (null when the story is about someone else). @type {MA.Character | null} */
  let storyHero = null;
  MA.speech.onSpeaking((on) => { if (storyHero) storyHero.talking(on); });

  /** The sum as the story tells it, read aloud: "Bunny collected 7 shells… 7 plus 2. First, write 7…" */
  function speakProblem() {
    const tale = story(problemStop, problem);
    speak(`${tale.text} ${tale.question} ${label(problem)}. ${$("hint").textContent}`);
  }

  function renderProblem() {
    const p = problem;
    const writing = phase === "write";
    const el = $("problem");
    el.textContent = "";
    el.append(htmlEl("span", writing ? "n-a now" : "n-a", String(p.a)), ` ${sign(p)} `,
      htmlEl("span", writing ? "n-b" : "n-b now", String(p.b)), " = ", htmlEl("span", "q", "?"));
    el.setAttribute("aria-label", `${p.a} ${p.op === "+" ? "plus" : "minus"} ${p.b}`);

    const tale = story(problemStop, p);
    const face = $("story-hero");
    face.textContent = "";
    storyHero = null;
    if (tale.hero) {
      // the hero the story is about tells it: Bear or Bunny
      storyHero = MA.cast.create(tale.hero === "Bear" ? "bear" : "bunny");
      face.appendChild(storyHero.el);
    } else {
      face.textContent = stop(problemStop).emoji;
    }
    $("story-text").textContent = tale.text;
    $("story-question").textContent = tale.question;

    const hint = $("hint");
    hint.textContent = "";
    if (writing) {
      hint.append("✏️ First, write ", htmlEl("b", "", String(p.a)), " on the abacus.");
    } else if (help().howTo) {
      const digits = String(p.b).padStart(frame.rods, "0").split("").map(Number);
      const words = placeWords(digits);
      if (p.op === "+") hint.append(`Now add ${p.b}: slide `, htmlEl("b", "", words), " to the left ⬅️");
      else hint.append(`Now take away ${p.b}: slide `, htmlEl("b", "", words), " back to the right ➡️");
    } else {
      hint.append(p.op === "+" ? "Now add " : "Now take away ", htmlEl("b", "", String(p.b)), p.op === "+" ? " ⬅️" : " ➡️");
    }

    $("confirm").hidden = !writing;
    $("check").hidden = writing;
    $("reset").textContent = writing ? "↩️ Clear" : "↩️ Start again";
    $("reset").title = writing ? "Push all the beads back" : `Back to ${p.a}`;
  }

  function renderReading() {
    const reading = $("reading");
    reading.hidden = !help().total;
    reading.textContent = "";
    reading.append("🧮 ");
    const n = frame.rods;
    frame.counts.forEach((c, rod) => {
      if (rod > 0) reading.append(rod === n - 1 ? " and " : ", ");
      reading.append(htmlEl("span", `p${place(rod)}`, `${c} ${placeName(rod, n, c)}`));
    });
    reading.append(" = ", htmlEl("span", "v", String(frame.value())));
  }

  /** The "to go" tray: what is left to add or take away (or how many too many). */
  function renderTray() {
    const tray = $("tray");
    const show = phase === "solve" && help().tray;
    tray.hidden = !show;
    if (!show) return;
    const left = toGo(problem, frame.value());
    tray.classList.toggle("done", left === 0);
    tray.classList.toggle("over", left < 0);
    const beads = $("tray-beads");
    beads.textContent = "";
    if (left === 0) {
      $("tray-text").textContent = "✅ All moved! Now press Check.";
      return;
    }
    // split what is left into places, e.g. 27 -> [2, 7]; anything bigger goes on the top place
    const n = String(Math.abs(left)).padStart(frame.rods, "0");
    const cut = n.length - frame.rods + 1;
    const counts = [Number(n.slice(0, cut)), ...n.slice(cut).split("").map(Number)];
    const words = placeWords(counts);
    $("tray-text").textContent = left > 0
      ? `${problem.op === "+" ? "Still to add" : "Still to take away"}: ${words}`
      : `Oops! ${words} too many. Put ${Math.abs(left) === 1 ? "it" : "them"} back.`;
    counts.forEach((c, rod) => {
      for (let i = 0; i < Math.min(c, BEADS_PER_ROD); i++) beads.appendChild(htmlEl("span", `mini p${place(rod)}`));
      if (c > 0 && rod < counts.length - 1) beads.appendChild(htmlEl("span", "mini-gap"));
    });
  }

  /** 💡 shows while some help is hidden for this step of the problem. */
  function renderPeek() {
    const h = helpFor(problemLevel);
    const hidden = !h.counts || !h.total || (phase === "solve" && (!h.howTo || !h.tray));
    $("peek").hidden = peeked || !hidden;
  }

  function peek() {
    peeked = true;
    renderProblem();
    for (let rod = 0; rod < frame.rods; rod++) showCount(rod, frame.counts[rod]);
    renderReading();
    renderTray();
    renderPeek();
  }

  function renderTrade() {
    const current = currentOffer();
    $("trade").hidden = !current;
    if (current) {
      $("trade-text").textContent = current.text;
      $("trade-btn").textContent = current.button;
    }
  }

  /** @param {boolean} [bump] */
  function renderScore(bump = false) {
    starsPill.set(stars(), { bump });
  }

  /** Where Bear and Bunny are: stop name and how far they are through it. */
  function renderLevelBar() {
    const st = stop(problemStop);
    $("level-name").textContent = `Stop ${st.id} · ${st.emoji} ${st.name}`;
    const dots = $("level-dots");
    dots.textContent = "";
    const found = problemStop === progress.stop ? progress.found : STOP_GOAL;
    for (let i = 0; i < STOP_GOAL; i++) dots.appendChild(htmlEl("span", i < found ? "dot on" : "dot", i < found ? "★" : "☆"));
    dots.setAttribute("aria-label", `${found} of ${STOP_GOAL} sums solved here`);
    dots.title = `${found} of ${STOP_GOAL} sums solved at ${st.name}`;
    document.body.style.setProperty("--bg-top", st.theme[0]);
    document.body.style.setProperty("--bg-bottom", st.theme[1]);
  }

  /** The grown-ups panel: what the adaptive difficulty is doing. */
  function renderGrownups() {
    const l = getLevel(progress.level);
    const startName = progress.start ? progress.start[0].toUpperCase() + progress.start.slice(1) : "not chosen yet";
    $("gu-info").textContent = `Started at: ${startName}. Now at step ${l.id} of ${LEVELS.length}: ` +
      `${l.title} (${l.blurb.replace(/^Warm up: /, "")}) ` +
      `Right first time in a row: ${progress.streak} of ${STREAK_UP}. ` +
      `Hard ones in a row: ${progress.trouble} of ${TROUBLE_DOWN}. ` +
      `Wires on the abacus: ${progress.wires}. Treasure hunts finished: ${progress.crowns}.`;
  }

  // ---------------------------------------------------------------- the island map
  const MAP_W = 1000;
  const MAP_H = 565;
  const ROW1 = 150;
  const ROW2 = 375;
  /** Stops along a winding path: left to right, then back right to left. */
  const STOP_XY = [[130, ROW1], [315, ROW1], [500, ROW1], [685, ROW1], [870, ROW1],
    [870, ROW2], [685, ROW2], [500, ROW2], [315, ROW2], [130, ROW2]];

  function renderMap() {
    const map = $("map");
    map.setAttribute("viewBox", `0 0 ${MAP_W} ${MAP_H}`);
    map.textContent = "";
    svgEl("rect", { x: 0, y: 0, width: MAP_W, height: MAP_H, rx: 26, fill: "#74c0fc" }, map);
    for (let i = 0; i < 18; i++) {
      const x = (i * 157) % (MAP_W - 60) + 20;
      const y = (i * 89) % (MAP_H - 30) + 15;
      svgEl("path", { d: `M ${x} ${y} q 10 -8 20 0 t 20 0`, stroke: "#e7f5ff", "stroke-width": 3, fill: "none", opacity: 0.8 }, map);
    }
    svgEl("path", {
      d: "M 70 75 C 200 15, 420 45, 560 35 C 720 25, 900 25, 950 95 C 990 180, 955 300, 972 390 "
        + "C 990 510, 880 547, 700 537 C 520 527, 330 555, 170 537 C 40 525, 18 420, 38 300 C 52 210, 18 118, 70 75 Z",
      fill: "#ffe8a3", stroke: "#e0b85a", "stroke-width": 6,
    }, map);
    for (const [cx, cy, r] of [[175, 298, 55], [545, 298, 60], [410, 505, 40], [730, 300, 45]]) {
      svgEl("ellipse", { cx, cy, rx: r, ry: r * 0.45, fill: "#b2f2bb", opacity: 0.7 }, map);
    }
    for (const [x, y] of [[175, 318], [545, 318], [730, 318], [940, 70]]) {
      const palm = svgEl("text", { x, y, "font-size": 40, "text-anchor": "middle", "aria-hidden": "true" }, map);
      palm.textContent = "🌴";
    }
    const pathD = `M ${STOP_XY[0].join(" ")} L ${STOP_XY[4].join(" ")} C 965 ${ROW1}, 965 ${ROW2}, ${STOP_XY[5].join(" ")} L ${STOP_XY[9].join(" ")}`;
    svgEl("path", { d: pathD, fill: "none", stroke: "#a0612f", "stroke-width": 8, "stroke-dasharray": "3 17", "stroke-linecap": "round" }, map);
    // X marks the spot: just before the treasure cave
    const x = svgEl("text", { x: 46, y: ROW2 + 14, "font-size": 44, "text-anchor": "middle", fill: "#c92a2a", "font-weight": "bold", "aria-hidden": "true" }, map);
    x.textContent = "✖";

    for (const s of STOPS) {
      const [cx, cy] = STOP_XY[s.id - 1];
      const done = s.id < progress.stop;
      const here = s.id === progress.stop;
      const ahead = s.id > progress.stop;
      const g = svgEl("g", { class: `stop${ahead ? " ahead" : ""}${done ? " done" : ""}${here ? " here" : ""}`, "data-stop": s.id }, map);
      svgEl("circle", {
        class: "stop-ring", cx, cy, r: 50,
        fill: ahead ? "#f8f9fa" : done ? "#d3f9d8" : "#fff3bf",
        stroke: ahead ? "#ced4da" : done ? "#2f9e44" : "#f08c00",
        "stroke-width": here ? 8 : 5,
      }, g);
      const icon = svgEl("text", {
        x: cx, y: cy + 2, "font-size": 50, "text-anchor": "middle", "dominant-baseline": "central",
        opacity: ahead ? 0.35 : 1,
      }, g);
      icon.textContent = s.emoji;
      // Name on one line per word ("Butterfly" / "Meadow") so neighbours never overlap.
      const name = svgEl("text", { class: "stop-name", x: cx, y: cy + 78, "text-anchor": "middle", "font-size": 24, "font-weight": "bold" }, g);
      s.name.split(" ").forEach((word, i) => {
        const line = svgEl("tspan", { x: cx, dy: i === 0 ? 0 : 25 }, name);
        line.textContent = word;
      });
      if (here) {
        const st = svgEl("text", { x: cx, y: cy + 128, "text-anchor": "middle", "font-size": 20, fill: "#f08c00" }, g);
        st.textContent = "★".repeat(progress.found) + "☆".repeat(STOP_GOAL - progress.found);
        // Bear and Bunny stand beside the stop they are at
        // (the bobbing is on an inner group: a CSS animation would override the transform that places them)
        const spot = svgEl("g", { transform: `translate(${cx - 78} ${cy + 44})` }, g);
        const heroes = svgEl("g", { class: "map-heroes" }, spot);
        heroes.appendChild(MA.cast.standing("bear", { height: 78 }).el);
        const bunny = MA.cast.standing("bunny", { height: 74 }).el;
        bunny.setAttribute("transform", "translate(30 4)");
        heroes.appendChild(bunny);
      }
      if (done) {
        const badge = svgEl("text", { x: cx + 38, y: cy - 30, "font-size": 28, "text-anchor": "middle", "dominant-baseline": "central" }, g);
        badge.textContent = "✅";
      }
    }
    const here = stop(progress.stop);
    map.setAttribute("aria-label", `Adventure map: Bear and Bunny are at stop ${here.id} of ${STOPS.length}, ${here.name}.`);

    const bag = $("bag");
    bag.textContent = "";
    if (progress.crowns > 0) {
      const crowns = htmlEl("span", "bag-crowns", `👑×${progress.crowns} `);
      crowns.title = `${progress.crowns} treasure ${progress.crowns === 1 ? "hunt" : "hunts"} finished`;
      bag.appendChild(crowns);
    }
    for (const s of STOPS) {
      const got = s.id < progress.stop;
      const slot = htmlEl("span", got ? "bag-item got" : "bag-item", got ? s.reward.emoji : "◌");
      slot.title = got ? `${s.reward.name} from ${s.name}` : "?";
      bag.appendChild(slot);
    }
  }

  /** Show a message under the abacus, and read it aloud. @param {string} text @param {boolean} [oops] */
  function say(text, oops = false) {
    const msg = $("msg");
    msg.textContent = text;
    msg.classList.toggle("oops", oops);
    if (text) speak(text);
    if (storyHero && text) storyHero.setMood(oops ? "oops" : "happy", 1800);
  }

  /** Anything moved: update the readouts and clear the last verdict. */
  function abacusChanged() {
    tidying = false;
    if (mode !== "adventure") {
      miniChanged();
      return;
    }
    for (let rod = 0; rod < frame.rods; rod++) showCount(rod, frame.counts[rod]);
    renderReading();
    renderTray();
    renderPeek();
    renderTrade();
    say("");
  }

  // ---------------------------------------------------------------- game flow
  /**
   * Tell the adaptive rule how this problem went (once per problem).
   * @param {{ solved: boolean, mistakes: number }} result
   */
  function record(result) {
    const r = adapt(progress, result);
    progress = r.progress;
    save();
    renderGrownups();
    return r;
  }

  /** A fresh problem at the current difficulty: empty abacus, the child writes the first number. */
  function newProblem() {
    problem = makeProblem(progress.level, Math.random, recent);
    problemStop = progress.stop;
    problemLevel = progress.level;
    recent.push(problemKey(problem));
    if (recent.length > RECENT) recent.shift();
    solved = false;
    mistakes = 0;
    peeked = false;
    phase = "write";
    closeCelebration();
    if (progress.wires !== frame.rods) {
      frame = new BeadFrame(progress.wires);
      buildAbacus();
    } else {
      frame.setValue(0);
      settleAll();
    }
    renderProblem();
    renderLevelBar();
    renderMap();
    renderGrownups();
    abacusChanged();
    speakProblem();
  }

  /** When "Skip" was last pressed: a second press within SKIP_GAP_MS (a double click) is ignored. */
  let lastSkip = -Infinity;
  const SKIP_GAP_MS = 1500;

  /** "Skip this one": a skipped problem counts as a hard one. */
  function skip() {
    const now = performance.now();
    if (now - lastSkip < SKIP_GAP_MS) return;
    lastSkip = now;
    if (!solved) record({ solved: false, mistakes });
    newProblem();
  }

  /** @param {string} text */
  function wrongBeads(text) {
    mistakes += 1;
    say(text, true);
    sound.oops();
    if (!reducedMotion) replay(svg, "shake");
  }

  /** "I wrote it!": is the first number on the abacus? Then on to the sum. */
  function confirmWritten() {
    const verdict = judge(frame, problem.a);
    if (verdict === "wrong") {
      wrongBeads(`Hmm, the abacus shows ${frame.value()}. Let's write ${problem.a} ✏️`);
      return;
    }
    if (verdict === "untidy") {
      tidying = true;
      renderTrade();
      say(`✨ That's ${problem.a}! Tidy up the full wire first 👇`);
      return;
    }
    phase = "solve";
    sound.trade();
    renderProblem();
    abacusChanged();
    say(`👍 Yes, that's ${problem.a}! Now ${problem.op === "+" ? "add" : "take away"} ${problem.b}.`);
  }

  function check() {
    if (!solved && frame.value() === problem.a) {
      // nothing done yet (or a double click on "I wrote it!"): a nudge, not a mistake
      say(`Now ${problem.op === "+" ? "add" : "take away"} ${problem.b} first! Slide the beads, then press Check 😊`);
      return;
    }
    const verdict = judge(frame, answer(problem));
    if (verdict === "wrong") {
      wrongBeads(`Not yet! ${label(problem)} is not ${frame.value()}. Count the beads again 💪`);
      return;
    }
    if (verdict === "untidy") {
      // e.g. 77 + 3 shown as 7 tens and 10 ones: right number, but we write 80 as 8 tens and 0 ones.
      tidying = true;
      renderTrade();
      say("✨ Right number! Tidy up the full wire to finish 👇");
      return;
    }
    /** @type {Celebration} */
    const news = { first: !solved, stars: 0, explored: false, islandDone: false, harder: false, newWire: false, newStyles: [] };
    if (!solved) {
      solved = true;
      // the same star rule as every game: ⭐⭐ right first time with no help, ⭐ otherwise
      news.stars = MA.rewards.starsFor({ mistakes, helped: peeked });
      const starsBefore = stars();
      progress = { ...progress, points: progress.points + news.stars * POINTS_PER_STAR };
      news.newStyles = newlyUnlocked(starsBefore, stars());
      const r = record({ solved: true, mistakes });
      news.harder = r.change === "up";
      news.newWire = r.newWire;
      const j = advanceJourney(progress);
      progress = j.progress;
      news.explored = j.explored;
      news.islandDone = j.islandDone;
      save();
    }
    renderScore();
    renderLevelBar();
    renderMap();
    renderGrownups();
    renderStyleButton();
    if (news.newStyles.length) MA.ui.announcePrize(news.newStyles, prizeBtn);
    say(`🎉 Yes! ${label(problem)} = ${answer(problem)}`);
    const q = document.querySelector("#problem .q");
    if (q) {
      q.textContent = String(answer(problem));
      q.className = "q solved";
    }
    celebrate(news);
  }

  /**
   * @typedef {object} Celebration
   * @property {boolean} first       first time this problem was solved (stars, journey)
   * @property {number} stars        stars won: 2 right first time, 1 after a mistake or with help
   * @property {boolean} explored    this sum finished an island stop
   * @property {boolean} islandDone  ... and it was the last one: the treasure!
   * @property {boolean} harder      the next sums get a bit harder
   * @property {boolean} newWire     ... and the abacus gets a new wire
   * @property {import("./adventure.js").BeadStyle[]} newStyles  bead styles this sum unlocked
   */

  /** @param {Celebration} news */
  function celebrate(news) {
    const here = stop(problemStop);
    const next = STOPS[here.id]; // stop after this one, if any
    $("celebrate-title").textContent = news.islandDone ? "👑 You found the treasure!"
      : news.explored ? `🎉 ${here.name} explored!` : "🎉 Yes! Well done!";
    $("celebrate-sum").textContent = `${label(problem)} = ${answer(problem)}`;
    $("celebrate-sum").classList.remove("small");
    $("celebrate-story").textContent = `${storyAnswer(problemStop, problem)} ${here.emoji}`;
    $("celebrate-stars").textContent = !news.first ? "You solved this one already ⭐"
      : news.stars === 2 ? "+2 stars ⭐⭐" : "+1 star ⭐ (right first time for 2 stars!)";
    /** @type {string[]} */
    const lines = [];
    // one short line per piece of news, each with its own picture
    if (news.islandDone) {
      lines.push(`👑 Bear and Bunny found ${here.reward.name}!`, `🏝️ A new treasure hunt starts at ${STOPS[0].emoji} ${STOPS[0].name}.`);
    } else if (news.explored && next) {
      lines.push(`🎒 You found ${here.reward.name} ${here.reward.emoji}`, `🗺️ Next stop: ${next.emoji} ${next.name}`);
    }
    if (news.harder) lines.push("🚀 Great streak! Trickier sums next.");
    if (news.newWire) lines.push(`🧮 A new wire for ${placeName(0, progress.wires)}!`);
    for (const st of news.newStyles) lines.push(`🎁 New beads: ${st.name} ${st.emoji} (tap 🎁)`);
    const unlock = $("celebrate-unlock");
    unlock.hidden = lines.length === 0;
    unlock.textContent = "";
    for (const line of lines) unlock.appendChild(htmlEl("li", "", line));
    // Bear and Bunny walk on to the next place (or to the crown)
    const journey = $("celebrate-journey");
    journey.hidden = !news.explored;
    if (news.explored) {
      $("journey-from").textContent = here.emoji;
      $("journey-to").textContent = news.islandDone ? here.reward.emoji : next ? next.emoji : "";
      if (!reducedMotion) replay(journey, "walking");
    }

    showPopup(news.explored || news.harder, { label: "Next problem ▶", run: newProblem }, { label: "Stay here", run: closeCelebration });
    speak(`${$("celebrate-title").textContent} ${$("celebrate-sum").textContent}. ${$("celebrate-story").textContent}`);
    if (news.first && news.stars > 0) {
      // the stars fly from the pop-up to the counter, then it counts them
      starsPill.set(stars() - news.stars);
      MA.fx.starsTo($("celebrate-stars"), starsPill.el, news.stars).then(() => renderScore(true));
    }
    if (news.explored) sfx.fanfare();
  }

  /** What the pop-up's two buttons (and Escape / clicking outside) do right now. */
  let popupActions = { next: newProblem, stay: closeCelebration };

  /**
   * Open the celebration pop-up (its texts are already filled in): confetti,
   * Bear and Bunny cheering, a happy sound, and two buttons.
   * @param {boolean} big   more confetti
   * @param {{ label: string, run: () => void }} next
   * @param {{ label: string, run: () => void }} stay
   */
  function showPopup(big, next, stay) {
    $("next").textContent = next.label;
    $("stay").textContent = stay.label;
    popupActions = { next: next.run, stay: stay.run };
    $("celebrate").hidden = false;
    if (!reducedMotion) MA.fx.confetti({ count: big ? 80 : 40 });
    for (const c of partyDuo) c.setMood("cheer");
    sound.yay();
    $("next").focus();
  }

  // ---------------------------------------------------------------- bead styles: the prizes
  /** The 🎁 button shows a dot while there are won styles the child has not seen yet. */
  function renderStyleButton() {
    prizeBtn.setNew(unlockedStyles(stars()).length > progress.stylesSeen);
  }

  /** Three beads (hundreds, tens, ones) in a style, for the prize box. @param {string} id @param {boolean} open */
  function stylePreview(id, open) {
    const preview = svgEl("svg", { viewBox: "0 0 240 96", class: "style-preview", "aria-hidden": "true" });
    [2, 1, 0].forEach((pl, i) => {
      const g = svgEl("g", { transform: `translate(${44 + i * 76} 52)` }, preview);
      AbacusArt.drawBead(g, open ? id : "shiny", pl, 2, BEAD_R);
    });
    return preview;
  }

  /** @type {{ close: () => void } | null} */
  let prizeBox = null;

  function openStyles() {
    if (busy) return; // choosing beads redraws the abacus: not in the middle of a swap
    progress = { ...progress, stylesSeen: unlockedStyles(stars()).length };
    save();
    renderStyleButton();
    const heroes = htmlEl("div", "duo");
    for (const id of /** @type {MA.CastId[]} */ (["bear", "bunny"])) heroes.appendChild(MA.cast.create(id, { mood: "happy" }).el);
    prizeBox = MA.ui.prizeBox({
      title: "🎁 Your beads",
      hero: heroes,
      items: BEAD_STYLES.map((st) => ({ ...st, preview: (/** @type {boolean} */ open) => stylePreview(st.id, open) })),
      stars: stars(),
      isOn: (st) => st.id === beadStyle(),
      onPick: (st) => {
        progress = { ...progress, beads: st.id };
        save();
        buildAbacus();
        for (let rod = 0; rod < frame.rods; rod++) showCount(rod, frame.counts[rod]);
        sound.pop();
      },
      onLocked: (st) => speak(`Collect ${st.stars} stars to get the ${st.name} beads!`),
      words: { on: "Your beads", open: "Tap to use" },
      doneLabel: "Done",
      onClose: () => { prizeBox = null; },
    });
  }

  // ---------------------------------------------------------------- starting level
  function showStart() {
    if (busy) return; // starting again redraws the abacus: not in the middle of a swap
    $("start-cancel").hidden = progress.start === null;
    $("start-screen").hidden = false;
    const first = /** @type {HTMLElement | null} */ (document.querySelector(".start-choice"));
    if (first) first.focus();
  }

  /** @param {StartLevel} start */
  function begin(start) {
    progress = chooseStart(progress, start);
    save();
    $("start-screen").hidden = true;
    leaveMini();
    newProblem();
  }

  function closeCelebration() {
    $("celebrate").hidden = true;
    for (const c of partyDuo) c.setMood("idle");
  }

  // ---------------------------------------------------------------- mini-games
  /**
   * The adventure as it was when a mini-game started, put back afterwards.
   * @typedef {object} Stash
   * @property {number[]} counts
   * @property {"write" | "solve"} phase
   * @property {Problem} problem
   * @property {number} problemStop
   * @property {number} problemLevel
   * @property {boolean} solved
   * @property {number} mistakes
   * @property {boolean} peeked
   */
  /** @type {Stash | null} */
  let stash = null;
  /**
   * The round being played.
   * @type {{ q: ReadQuestion | MakeQuestion | null, asked: number, results: boolean[], answered: boolean, fact: string | null }}
   */
  let mini = { q: null, asked: 0, results: [], answered: false, fact: null };

  /** Beads can't be moved while reading a number, or while a "make 10" answer is shown. */
  const beadsLocked = () => mode === "read" || (mode === "make10" && mini.answered);

  function openGames() {
    if (busy) return;
    const list = $("games-list");
    list.textContent = "";
    for (const g of GAMES) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `game-card${g.id === mode ? " chosen" : ""}`;
      card.dataset.game = g.id;
      card.append(htmlEl("span", "game-icon", g.emoji), htmlEl("b", "", g.name), htmlEl("small", "", g.blurb));
      card.addEventListener("click", () => startMini(g.id));
      list.appendChild(card);
    }
    $("games-close").textContent = mode === "adventure" ? "Back to the adventure" : "Keep playing";
    $("games-screen").hidden = false;
    /** @type {HTMLElement} */ (list.firstElementChild).focus();
  }

  /**
   * Put `counts` on the abacus (with `rods` wires), sliding the beads there.
   * @param {number} rods
   * @param {number[]} counts
   */
  function showOnAbacus(rods, counts) {
    if (frame.rods !== rods) {
      frame = new BeadFrame(rods);
      frame.counts = counts.slice();
      buildAbacus();
    } else {
      frame.counts = counts.slice();
      settleAll();
    }
  }

  /** @param {"read" | "make10" | "free"} id */
  function startMini(id) {
    if (busy) return;
    $("games-screen").hidden = true;
    closeCelebration();
    if (mode === "adventure") {
      stash = { counts: frame.counts.slice(), phase, problem, problemStop, problemLevel, solved, mistakes, peeked };
    }
    mode = id;
    mini = { q: null, asked: 0, results: [], answered: false, fact: null };
    $("play").classList.add("mini-mode");
    const g = /** @type {import("./minigames.js").MiniGame} */ (GAMES.find((x) => x.id === id));
    $("mini-title").textContent = `${g.emoji} ${g.name}`;
    $("trade").hidden = true;
    $("mini-msg").textContent = "";
    $("mini-choices").textContent = "";
    $("mini-readout").textContent = "";
    $("mini-clear").hidden = id !== "free";
    $("mini-dots").hidden = id === "free";
    $("mini-next").hidden = true;
    if (id === "free") {
      // free play: all three wires, whatever the adventure has earned
      $("mini-prompt").textContent = "Slide the beads and make any number you like!";
      showOnAbacus(3, [0, 0, 0]);
      abacusChanged();
    } else {
      nextQuestion();
    }
    $("play").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }

  /** Back to the adventure, exactly where it was. */
  function exitMini() {
    if (busy) return;
    closeCelebration();
    const saved = stash;
    leaveMini();
    if (!saved) {
      newProblem();
      return;
    }
    ({ phase, problem, problemStop, problemLevel, solved, mistakes, peeked } = saved);
    showOnAbacus(progress.wires, saved.counts);
    renderProblem();
    renderLevelBar();
    abacusChanged();
    $("play").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    if (solved) {
      const q = document.querySelector("#problem .q");
      if (q) {
        q.textContent = String(answer(problem));
        q.className = "q solved";
      }
    }
  }

  /** Leave mini-game mode (without restoring anything). */
  function leaveMini() {
    mode = "adventure";
    stash = null;
    $("play").classList.remove("mini-mode");
    $("games-screen").hidden = true;
  }

  function renderMiniDots() {
    const dots = $("mini-dots");
    dots.textContent = "";
    for (let i = 0; i < ROUND; i++) {
      const r = mini.results[i];
      dots.appendChild(htmlEl("span", r === undefined ? "dot" : r ? "dot on" : "dot miss", r === undefined ? "☆" : r ? "★" : "✗"));
    }
    dots.setAttribute("aria-label", `Question ${Math.min(mini.asked, ROUND)} of ${ROUND}`);
  }

  /** The next question of a "read" or "make10" round. */
  function nextQuestion() {
    if (mini.asked >= ROUND) {
      endRound();
      return;
    }
    mini.asked += 1;
    mini.answered = false;
    $("mini-next").hidden = true;
    $("mini-msg").textContent = "";
    $("mini-msg").classList.remove("oops");
    const rods = progress.wires;
    /** @type {number[]} */
    let counts;
    if (mode === "read") {
      const q = readQuestion(rods);
      mini.q = q;
      counts = q.value === 10 && rods === 1 ? [10] : String(q.value).padStart(rods, "0").split("").map(Number);
      $("mini-prompt").textContent = "What number is on the abacus? Count the beads!";
    } else {
      const q = makeQuestion(rods);
      mini.q = q;
      counts = Array(rods).fill(0);
      counts[rods - 1 - q.place] = q.have;
      const what = q.place === 1 ? "tens" : "beads";
      $("mini-prompt").textContent = `How many more make ${q.target}? Count the ${what} still on the right!`;
    }
    showOnAbacus(rods, counts);
    renderMiniDots();
    const choices = $("mini-choices");
    choices.textContent = "";
    for (const n of /** @type {ReadQuestion | MakeQuestion} */ (mini.q).choices) {
      const b = /** @type {HTMLButtonElement} */ (htmlEl("button", "choice", String(n)));
      b.type = "button";
      b.dataset.value = String(n);
      b.addEventListener("click", () => answerMini(n, b));
      choices.appendChild(b);
    }
    abacusChanged();
  }

  /**
   * @param {number} n the chosen number
   * @param {HTMLButtonElement} button
   */
  function answerMini(n, button) {
    if (mini.answered || busy || !mini.q) return;
    mini.answered = true;
    const q = mini.q;
    const right = "value" in q ? q.value : q.answer;
    const ok = n === right;
    mini.results.push(ok);
    renderMiniDots();
    for (const b of /** @type {NodeListOf<HTMLButtonElement>} */ ($("mini-choices").querySelectorAll(".choice"))) {
      b.disabled = true;
      if (Number(b.dataset.value) === right) b.classList.add("right");
    }
    if (!ok) button.classList.add("wrong");
    const msg = $("mini-msg");
    msg.classList.toggle("oops", !ok);
    if (ok) {
      progress = { ...progress, points: progress.points + MINI_POINTS };
      save();
      renderScore(true);
      sound.sparkle();
    } else {
      sound.oops();
    }
    if ("value" in q) {
      const words = AbacusBeads.placeWords(frame.counts);
      msg.textContent = ok ? `✅ Yes! ${words} make ${q.value}.` : `It's ${q.value}: ${words}.`;
      if (ok) sparkle(GEOM.left + 4 * GEOM.size, rodY[0], 8 * GEOM.size, 10);
      for (let rod = 0; rod < frame.rods; rod++) showCount(rod, frame.counts[rod]); // reveal the counts
      showNextButton();
    } else {
      // show it: the missing beads slide over to make 10, then swap up if there is a wire above
      const rod = frame.rods - 1 - q.place;
      const what = q.place === 1 ? "tens" : "ones";
      msg.textContent = ok ? `✅ Yes! ${q.have * (q.place ? 10 : 1)} and ${q.answer} make ${q.target}.`
        : `It's ${q.answer}: ${q.have * (q.place ? 10 : 1)} and ${q.answer} make ${q.target}.`;
      frame.setCount(rod, 10);
      settle(rod);
      abacusChanged();
      setBusy(true); // the whole answer (slide in, then swap) is one animation: Next waits for it
      setTimeout(() => {
        if (mode !== "make10" || mini.q !== q) {
          setBusy(false);
          return;
        }
        if (rod > 0 && frame.canTradeUp(rod)) {
          frame.tradeUp(rod);
          animateSwap("up", rod, () => {
            abacusChanged();
            msg.textContent += ` 10 ${what} make 1 ${placeName(rod - 1, frame.rods, 1)}!`;
            showNextButton();
          });
        } else {
          // no wire above to swap into: the full wire is the point
          wireFull(rod);
          msg.textContent += q.place === 1 ? " 10 tens make one hundred!" : " A full wire: that's 10!";
          showNextButton();
        }
      }, reducedMotion ? 0 : 450);
    }
  }

  function showNextButton() {
    setBusy(false);
    const b = $("mini-next");
    b.textContent = mini.asked >= ROUND ? "Finish ▶" : "Next ▶";
    b.hidden = false;
    b.focus();
  }

  /** End of a round: how it went, and play again or go back. */
  function endRound() {
    const right = mini.results.filter(Boolean).length;
    const g = /** @type {import("./minigames.js").MiniGame} */ (GAMES.find((x) => x.id === mode));
    $("celebrate-title").textContent = right === ROUND ? `🌟 Perfect! ${right} out of ${ROUND}!` : `🎉 ${right} out of ${ROUND}!`;
    $("celebrate-sum").textContent = `${g.emoji} ${g.name}`;
    $("celebrate-sum").classList.add("small");
    $("celebrate-story").textContent = right === ROUND ? "You got every one right!" : right >= 3 ? "Great counting!" : "Good practice! Try another round?";
    const won = (right * MINI_POINTS) / POINTS_PER_STAR;
    $("celebrate-stars").textContent = won === 1 ? "+1 star ⭐" : `+${won} stars ${"⭐".repeat(won)}`;
    $("celebrate-unlock").hidden = true;
    $("celebrate-journey").hidden = true;
    const id = /** @type {"read" | "make10"} */ (mode);
    showPopup(right === ROUND, { label: "Play again ▶", run: () => startMini(id) }, { label: "Back to the adventure", run: exitMini });
  }

  /** Free play: the number in figures and words, and a fun fact now and then. */
  function miniChanged() {
    for (let rod = 0; rod < frame.rods; rod++) showCount(rod, frame.counts[rod]);
    renderTrade();
    if (mode !== "free") return;
    const value = frame.value();
    const readout = $("mini-readout");
    readout.textContent = "";
    readout.append(htmlEl("span", "big-number", String(value)), htmlEl("span", "number-words", numberWords(value)));
    const fact = funFact(value);
    $("mini-msg").textContent = fact || "";
    if (fact && fact !== mini.fact && value !== 0) {
      sound.sparkle();
      sparkle(GEOM.left + 4 * GEOM.size, rodY[Math.floor(frame.rods / 2)], 8 * GEOM.size, 10);
    }
    mini.fact = fact;
  }

  // ---------------------------------------------------------------- wiring
  buildAbacus();

  /** Buttons wait while a swap animation plays. @param {() => void} fn */
  const unlessBusy = (fn) => () => {
    if (!busy) fn();
  };
  $("confirm").addEventListener("click", unlessBusy(confirmWritten));
  $("check").addEventListener("click", unlessBusy(check));
  $("reset").addEventListener("click", unlessBusy(() => {
    frame.setValue(phase === "write" ? 0 : problem.a);
    settleAll();
    abacusChanged();
  }));
  $("skip").addEventListener("click", unlessBusy(skip));
  $("trade-btn").addEventListener("click", doTrade);
  $("next").addEventListener("click", () => popupActions.next());
  $("games-btn").addEventListener("click", openGames);
  $("games-close").addEventListener("click", () => {
    $("games-screen").hidden = true;
  });
  $("mini-exit").addEventListener("click", exitMini);
  $("mini-next").addEventListener("click", unlessBusy(nextQuestion));
  $("mini-clear").addEventListener("click", unlessBusy(() => {
    frame.setValue(0);
    settleAll();
    abacusChanged();
  }));
  document.querySelectorAll(".start-choice").forEach((btn) => {
    btn.addEventListener("click", () => begin(/** @type {StartLevel} */ (/** @type {HTMLElement} */ (btn).dataset.start)));
  });
  $("start-cancel").addEventListener("click", () => {
    $("start-screen").hidden = true;
  });
  $("restart").addEventListener("click", showStart);
  $("peek").addEventListener("click", peek);
  const toMap = () => /** @type {HTMLElement} */ (document.querySelector(".pick")).scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  $("map-btn").addEventListener("click", toMap);
  $("level-name").addEventListener("click", toMap);
  $("to-play").addEventListener("click", () => $("play").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" }));
  prizeBtn.el.addEventListener("click", () => { sound.tap(); openStyles(); });
  // tap the story (or its hero, or 🔊) to hear the sum again
  $("story-say").addEventListener("click", () => { sound.tap(); speakProblem(); });
  $("story-hero").addEventListener("click", () => speakProblem());
  $("stay").addEventListener("click", () => popupActions.stay());
  $("celebrate").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) popupActions.stay();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || prizeBox) return; // the prize box closes itself
    if (!$("games-screen").hidden) $("games-screen").hidden = true;
    else if (!$("celebrate").hidden) popupActions.stay();
  });

  MA.audio.music(true); // the soft background tune (starts with the first tap, if music is on)
  renderScore();
  renderProblem();
  renderLevelBar();
  renderMap();
  renderGrownups();
  renderStyleButton();
  abacusChanged();
  if (progress.start === null) showStart();
  else speakProblem(); // said once the browser allows speech (after the first tap), or on 🔊
})();
