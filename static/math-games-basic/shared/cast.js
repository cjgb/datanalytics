/**
 * The cast of Math Adventures: Bunny, Bear and Captain Pi, drawn in one style (thick ink
 * outlines, flat colours) with the same moving parts, so one set of CSS moods (cast.css)
 * animates all of them:
 *
 *   .c-body         the whole character: bobs, jumps        .c-head    tilts, shakes
 *   .c-arm          waves (Pi: his wing)                     .c-ears    twitch (Bunny, Bear)
 *   .c-eyes-open    blinks; hidden when happy                .c-eyes-happy  ^ ^
 *   .c-pupil        looks up when thinking                    .c-sweat   oops!
 *   .c-mouth-closed / .c-mouth-open   talking (Bunny, Bear); .c-jaw-rotate   talking (Pi's beak)
 *   .c-outfit-head / .c-outfit-body   where prizes to wear are drawn (see setOutfit)
 *
 * Moods: idle, happy, cheer, oops, think. Plus talking on/off.
 *
 *   const bunny = MA.cast.create('bunny');      // { el, svg, setMood, talking, setOutfit }
 *   document.body.append(bunny.el);
 *   bunny.setMood('cheer', 1800);               // back to idle after 1.8 s
 *
 * markup() is pure (no DOM), so the drawings are checked in Node (tests/unit/shared.test.js).
 * Plain browser script: adds MA.cast to the global MA namespace; loadable with require().
 */
(function (root) {
  'use strict';

  const INK = '#2b2d42';

  /** Shared eye: white, ink ring, pupil with a highlight (the pupil moves when thinking). */
  const eye = (cx, cy, r = 9) => `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <g class="c-pupil"><circle cx="${cx + 1}" cy="${cy + 1}" r="${(r * 0.58).toFixed(1)}" fill="${INK}"/>
        <circle cx="${cx + 2.8}" cy="${cy - 1.4}" r="1.8" fill="#fff"/></g>`;

  const happyEye = (cx, cy, w = 8) => `M${cx - w} ${cy + 2} Q${cx} ${cy - 8} ${cx + w} ${cy + 2}`;

  const sweat = (x, y) => `<g class="c-sweat"><path d="M${x} ${y} q-5 8 0 11 q5 -3 0 -11 Z" fill="#8ecae6" stroke="${INK}" stroke-width="2"/></g>`;

  // ---------------------------------------------------------------------------- Bunny
  const PINK = '#f7a8d8';
  const PINK_LIGHT = '#ffe3f3';
  const PINK_EAR = '#ffcbe8';
  const BUNNY = `
  <g class="c-body" style="transform-origin: 80px 180px">
    <g fill="${PINK}" stroke="${INK}" stroke-width="4">
      <ellipse cx="63" cy="176" rx="16" ry="9"/>
      <ellipse cx="97" cy="176" rx="16" ry="9"/>
    </g>
    <ellipse cx="63" cy="177" rx="7" ry="3.5" fill="${PINK_EAR}"/>
    <ellipse cx="97" cy="177" rx="7" ry="3.5" fill="${PINK_EAR}"/>
    <ellipse cx="108" cy="147" rx="9" ry="16" transform="rotate(-22 108 147)" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="80" cy="146" rx="32" ry="30" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="80" cy="153" rx="19" ry="18" fill="${PINK_LIGHT}"/>
    <g class="c-arm" style="transform-origin: 58px 134px; --raise: 110deg; --wave-from: 95deg; --wave-to: 150deg">
      <ellipse cx="52" cy="147" rx="9" ry="16" transform="rotate(22 52 147)" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
    </g>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-head" style="transform-origin: 80px 124px">
      <g class="c-ears" style="transform-origin: 80px 66px">
        <g transform="rotate(-13 62 66)">
          <ellipse cx="62" cy="35" rx="13" ry="32" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
          <ellipse cx="62" cy="39" rx="6" ry="22" fill="${PINK_EAR}"/>
        </g>
        <g transform="rotate(12 98 66)">
          <ellipse cx="98" cy="35" rx="13" ry="32" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
          <ellipse cx="98" cy="39" rx="6" ry="22" fill="${PINK_EAR}"/>
        </g>
      </g>
      <ellipse cx="80" cy="92" rx="40" ry="36" fill="${PINK}" stroke="${INK}" stroke-width="4"/>
      <ellipse class="c-blush" cx="56" cy="105" rx="8" ry="5" fill="#ff6fa8" opacity="0.5"/>
      <ellipse class="c-blush" cx="104" cy="105" rx="8" ry="5" fill="#ff6fa8" opacity="0.5"/>
      <g class="c-eyes-open">${eye(65, 89)}${eye(95, 89)}</g>
      <path class="c-eyes-happy" d="${happyEye(65, 90)} ${happyEye(95, 90)}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M75 99 Q80 96 85 99 Q83 104 80 104.5 Q77 104 75 99 Z" fill="#ef476f" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path class="c-mouth-closed" d="M72 107 Q76 112 80 107 Q84 112 88 107" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-open" d="M73 107 Q80 105.5 87 107 Q86.5 118 80 118 Q73.5 118 73 107 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" style="transform-origin: 80px 107px"/>
      ${sweat(117, 62)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  // ----------------------------------------------------------------------------- Bear
  const HONEY = '#ffd166';
  const HONEY_LIGHT = '#fff1c2';
  const HONEY_DARK = '#f4a261';
  const HAIR = '#ff9f1c';
  const BEAR = `
  <g class="c-body" style="transform-origin: 80px 180px">
    <g fill="${HONEY}" stroke="${INK}" stroke-width="4">
      <ellipse cx="60" cy="176" rx="18" ry="10"/>
      <ellipse cx="100" cy="176" rx="18" ry="10"/>
    </g>
    <ellipse cx="60" cy="177" rx="8" ry="4" fill="${HONEY_DARK}"/>
    <ellipse cx="100" cy="177" rx="8" ry="4" fill="${HONEY_DARK}"/>
    <ellipse cx="115" cy="146" rx="11" ry="18" transform="rotate(-22 115 146)" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="80" cy="146" rx="38" ry="31" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="80" cy="153" rx="22" ry="19" fill="${HONEY_LIGHT}"/>
    <g class="c-arm" style="transform-origin: 52px 132px; --raise: 110deg; --wave-from: 95deg; --wave-to: 150deg">
      <ellipse cx="45" cy="146" rx="11" ry="18" transform="rotate(22 45 146)" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
    </g>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-head" style="transform-origin: 80px 126px">
      <g class="c-ears" style="transform-origin: 80px 70px">
        <circle cx="45" cy="63" r="16" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
        <circle cx="45" cy="63" r="8" fill="${HONEY_DARK}"/>
        <circle cx="115" cy="63" r="16" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
        <circle cx="115" cy="63" r="8" fill="${HONEY_DARK}"/>
      </g>
      <ellipse cx="80" cy="93" rx="44" ry="37" fill="${HONEY}" stroke="${INK}" stroke-width="4"/>
      <path d="M46 82 C46 64 62 56 80 56 C98 56 114 64 114 82 C108 77 103 83 97 78 C91 73 86 80 80 76 C74 80 69 73 63 78 C57 83 52 77 46 82 Z"
            fill="${HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse class="c-blush" cx="53" cy="107" rx="8" ry="5" fill="#ff8f6b" opacity="0.5"/>
      <ellipse class="c-blush" cx="107" cy="107" rx="8" ry="5" fill="#ff8f6b" opacity="0.5"/>
      <g class="c-eyes-open">${eye(63, 93, 8.5)}${eye(97, 93, 8.5)}</g>
      <path class="c-eyes-happy" d="${happyEye(63, 94)} ${happyEye(97, 94)}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="80" cy="110" rx="19" ry="13" fill="${HONEY_LIGHT}" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="80" cy="104" rx="7" ry="5" fill="${INK}"/>
      <ellipse cx="78" cy="102.6" rx="2.2" ry="1.3" fill="#fff"/>
      <path class="c-mouth-closed" d="M72 112 Q76 117 80 112 Q84 117 88 112" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-open" d="M73 111 Q80 109.5 87 111 Q86.5 121 80 121 Q73.5 121 73 111 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" style="transform-origin: 80px 111px"/>
      ${sweat(124, 66)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  // ------------------------------------------------------------------------- Captain Pi
  // A scarlet macaw with a π pirate hat (first drawn for Fraction Island).
  const PI = `
  <g class="c-body" style="transform-origin: 80px 160px">
    <g class="c-tail">
      <path d="M66 150 C50 170 40 178 30 186 C44 184 60 176 76 158 Z" fill="#1d8fe1" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M72 152 C62 172 58 180 54 189 C66 184 76 174 84 158 Z" fill="#ffd166" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M80 154 C78 172 80 180 82 188 C90 180 92 170 92 156 Z" fill="#e63946" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    </g>
    <g class="c-feet" fill="#f4a261" stroke="${INK}" stroke-width="3">
      <path d="M70 150 l-6 12 M70 150 l0 13 M70 150 l6 12" stroke-linecap="round"/>
      <path d="M92 150 l-6 12 M92 150 l0 13 M92 150 l6 12" stroke-linecap="round"/>
    </g>
    <ellipse cx="80" cy="112" rx="38" ry="46" fill="#e63946" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="88" cy="120" rx="21" ry="30" fill="#ff6b6b" opacity="0.9"/>
    <g class="c-arm" style="transform-origin: 62px 92px; --raise: -25deg; --wave-from: -10deg; --wave-to: -55deg">
      <path d="M58 88 C40 100 40 132 58 156 C66 140 74 118 70 94 Z" fill="#1d8fe1" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M58 88 C47 96 45 108 48 116 C58 112 66 104 70 94 Z" fill="#ffd166" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M52 128 L60 120 M56 142 L64 132" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-head" style="transform-origin: 84px 80px">
      <circle cx="84" cy="60" r="32" fill="#e63946" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="98" cy="60" rx="16" ry="14" fill="#fff"/>
      <path d="M88 66 q4 3 8 0 M90 71 q4 3 8 0" stroke="#f4acb7" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse class="c-blush" cx="86" cy="76" rx="7" ry="4" fill="#ff9fb2" opacity="0.8"/>
      <g class="c-eyes-open">
        <circle cx="98" cy="56" r="8.5" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <g class="c-pupil"><circle cx="100" cy="56" r="4.6" fill="${INK}"/><circle cx="101.8" cy="54" r="1.6" fill="#fff"/></g>
      </g>
      <path class="c-eyes-happy" d="M90 58 Q98 47 106 58" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g class="c-beak">
        <path class="c-jaw-rotate" d="M108 70 C114 76 120 78 124 76 C120 84 112 86 106 80 Z" fill="#3d3d4e" stroke="${INK}" stroke-width="3" stroke-linejoin="round" style="transform-origin: 108px 72px"/>
        <path d="M106 50 C120 46 134 56 134 70 C134 78 130 84 126 86 C126 78 122 72 108 72 Z" fill="#f5ead7" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      </g>
      <g class="c-hat">
        <path d="M44 40 C52 30 62 26 70 30 C76 12 96 10 104 26 C112 22 124 26 128 34 C110 44 64 48 44 40 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M48 39 C68 45 108 43 126 34" stroke="#ffd166" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <text x="87" y="34" text-anchor="middle" font-size="17" font-weight="700" fill="#ffd166" font-family="Fredoka, sans-serif">π</text>
      </g>
      ${sweat(62, 40)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  /**
   * The characters. `feet`: where they stand (drawing units), for placing them on a line.
   * `anchors`: where things to wear go, per slot: x, y (centre) and s (size); `part` says
   * whether the thing moves with the head or with the body.
   */
  const CHARACTERS = {
    bunny: {
      id: 'bunny', name: 'Bunny', viewBox: '0 0 160 190', feet: { x: 80, y: 185 }, svg: BUNNY,
      anchors: {
        head: { x: 80, y: 52, s: 34, part: 'head' },
        face: { x: 80, y: 89, s: 42, part: 'head' },
        neck: { x: 80, y: 124, s: 26, part: 'body' },
        hand: { x: 117, y: 160, s: 28, part: 'body' },
      },
    },
    bear: {
      id: 'bear', name: 'Bear', viewBox: '0 0 160 190', feet: { x: 80, y: 186 }, svg: BEAR,
      anchors: {
        head: { x: 80, y: 54, s: 38, part: 'head' },
        face: { x: 80, y: 93, s: 44, part: 'head' },
        neck: { x: 80, y: 127, s: 28, part: 'body' },
        hand: { x: 124, y: 160, s: 30, part: 'body' },
      },
    },
    pi: {
      id: 'pi', name: 'Captain Pi', viewBox: '0 0 160 190', feet: { x: 81, y: 163 }, svg: PI,
      anchors: {
        head: { x: 86, y: 26, s: 36, part: 'head', hides: 'c-hat' },
        face: { x: 99, y: 56, s: 28, part: 'head' },
        neck: { x: 84, y: 92, s: 26, part: 'body' },
        hand: { x: 48, y: 134, s: 30, part: 'body' },
      },
    },
  };

  const MOODS = ['idle', 'happy', 'cheer', 'oops', 'think'];

  function character(id) {
    const c = CHARACTERS[id];
    if (!c) throw new Error(`no character "${id}"`);
    return c;
  }

  /** The drawing as an SVG string (no DOM needed). */
  function markup(id, { className = '' } = {}) {
    const c = character(id);
    return `<svg class="c-svg c-${c.id}${className ? ' ' + className : ''}" viewBox="${c.viewBox}" aria-hidden="true" focusable="false" overflow="visible">${c.svg}</svg>`;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * A live character: { el, svg, setMood(mood, ms), talking(on), setOutfit(things) }.
   * `el` is a <span class="ma-char char-<id> mood-idle"> around the drawing.
   * setOutfit({ head: { emoji: '🎩', dx, dy, s }, hand: '🎈', ... }) draws things to wear.
   */
  function create(id, { mood = 'idle', className = '', tag = 'span' } = {}) {
    const c = character(id);
    const el = document.createElement(tag);
    el.className = ['ma-char', `char-${c.id}`, `mood-${mood}`, className].filter(Boolean).join(' ');
    el.innerHTML = markup(id);
    return live(c, el, el.firstElementChild);
  }

  /**
   * A character standing inside another SVG drawing (e.g. on a number line): an SVG <g>
   * with the character's feet at (0, 0), `height` drawing units tall. Same API as create().
   */
  function standing(id, { height = 120, mood = 'idle', className = '' } = {}) {
    const c = character(id);
    const [, , vw, vh] = c.viewBox.split(/\s+/).map(Number);
    const k = height / vh;
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', ['ma-char', `char-${c.id}`, `mood-${mood}`, className].filter(Boolean).join(' '));
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', `c-svg c-${c.id}`);
    svg.setAttribute('viewBox', c.viewBox);
    svg.setAttribute('overflow', 'visible');
    svg.setAttribute('x', String(-c.feet.x * k));
    svg.setAttribute('y', String(-c.feet.y * k));
    svg.setAttribute('width', String(vw * k));
    svg.setAttribute('height', String(height));
    // CSS sizes (.c-svg is 100% wide elsewhere) would win over the attributes: set them here too
    svg.style.width = `${vw * k}px`;
    svg.style.height = `${height}px`;
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = c.svg;
    g.append(svg);
    return live(c, g, svg);
  }

  /** The moving parts' controls, for a character element `el` holding the drawing `svg`. */
  function live(c, el, svg) {
    let timer = null;
    const setClass = (value) => (el instanceof HTMLElement ? (el.className = value) : el.setAttribute('class', value));
    const getClass = () => el.getAttribute('class') || '';
    const api = {
      el,
      svg,
      id: c.id,
      get mood() { return (getClass().match(/\bmood-(\S+)/) || [])[1] || 'idle'; },
      /** Switch mood; with `ms`, go back to idle after that long. */
      setMood(next, ms) {
        clearTimeout(timer);
        const m = MOODS.includes(next) ? next : 'idle';
        setClass(getClass().replace(/\bmood-\S+/g, '').replace(/\s+/g, ' ').trim() + ` mood-${m}`);
        if (m !== 'idle' && ms) timer = setTimeout(() => api.setMood('idle'), ms);
      },
      talking(on) { el.classList.toggle('is-talking', !!on); },
      setOutfit(things) { drawOutfit(svg, c, things || {}); el.classList.toggle('wears-head', !!(things && things.head)); },
      destroy() { clearTimeout(timer); },
    };
    return api;
  }

  /** Draw emoji "things to wear" at the character's anchors (see CHARACTERS[].anchors). */
  function drawOutfit(svg, c, things) {
    const parts = { head: svg.querySelector('.c-outfit-head'), body: svg.querySelector('.c-outfit-body') };
    parts.head.replaceChildren();
    parts.body.replaceChildren();
    svg.querySelectorAll('[data-hidden-by-outfit]').forEach((n) => { n.removeAttribute('data-hidden-by-outfit'); n.style.display = ''; });
    for (const slot of Object.keys(things)) {
      const a = c.anchors[slot];
      const raw = things[slot];
      if (!a || !raw) continue;
      const t = typeof raw === 'string' ? { emoji: raw } : raw;
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', String(a.x + (t.dx || 0)));
      text.setAttribute('y', String(a.y + (t.dy || 0)));
      text.setAttribute('font-size', String(t.s || a.s));
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('class', `c-thing c-thing-${slot}`);
      text.textContent = t.emoji;
      parts[a.part].append(text);
      if (a.hides) {
        const hidden = svg.querySelector(`.${a.hides}`);
        if (hidden) { hidden.style.display = 'none'; hidden.setAttribute('data-hidden-by-outfit', ''); }
      }
    }
  }

  /**
   * Dress every drawing of a character inside `scope` (default: the whole page), e.g. after
   * the child put something on in the prize box: dress('bunny', { head: '🎀' }).
   */
  function dress(id, things, scope) {
    const c = character(id);
    const within = scope || document;
    within.querySelectorAll(`.ma-char.char-${c.id}`).forEach((el) => {
      const svg = el.querySelector('svg.c-svg');
      if (svg) drawOutfit(svg, c, things || {});
      el.classList.toggle('wears-head', !!(things && things.head));
    });
  }

  const api = { CHARACTERS, MOODS, INK, character, markup, create, standing, dress };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.MA = root.MA || {}).cast = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
