/**
 * The Number Squad cast: the heroes (Nova, Echo, Zoom, Atlas), drawn in one comic-book style (thick ink outlines, flat
 * colours, hero proportions) with the same moving parts, so one set of CSS moods (cast.css)
 * animates all of them:
 *
 *   .c-body         the whole hero: bobs, jumps             .c-head     tilts, shakes
 *   .c-arm          the free arm: raised, waves               .c-cape     sways
 *   .c-eyes-open    blinks; hidden when happy                 .c-eyes-happy  ^ ^
 *   .c-pupil        looks up when thinking                    .c-sweat    oops!
 *   .c-mouth-smile / .c-mouth-grin / .c-mouth-oops   the mouth for each mood
 *   .c-outfit-head / .c-outfit-body / .c-outfit-arm  where hero gear is drawn (see setOutfit)
 *
 * Moods: idle, happy, cheer, oops, think.
 *
 *   const nova = MA.cast.create('nova');        // { el, svg, setMood, setOutfit }
 *   document.body.append(nova.el);
 *   nova.setMood('cheer', 1800);                // back to idle after 1.8 s
 *
 * The heroes are original characters. markup() is pure (no DOM), so the drawings are checked
 * in Node (tests/unit/shared.test.js).
 * Plain browser script: adds MA.cast to the global MA namespace; loadable with require().
 */
(function (root) {
  'use strict';

  const INK = '#15122b';

  /**
   * A limb drawn the comic way: a thick ink stroke with a thinner coloured stroke on top,
   * along the points given (shoulder, elbow, hand; or hip, knee, ankle).
   */
  const limb = (d, color, width) => `
      <path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 6}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

  const sweat = (x, y) => `<g class="c-sweat"><path d="M${x} ${y} q-5 8 0 11 q5 -3 0 -11 Z" fill="#8ecae6" stroke="${INK}" stroke-width="2"/></g>`;

  // ---------------------------------------------------------------------------- Nova
  // Nova, the Number Squad's leader: speed and energy. She adds power up and takes it away
  // (the ± on her chest), so she guides the adding and taking-away missions.
  const SKIN = '#b0714f';
  const SKIN_DARK = '#8a5238';
  const HAIR = '#2a1838';
  const HAIR_SHINE = '#5b3a8c';
  const SUIT = '#2455c3';
  const SUIT_DARK = '#173c8f';
  const GOLD = '#ffd23f';
  const CAPE = '#e63946';
  const CAPE_DARK = '#b52434';
  const MASK = '#15122b';

  const NOVA = `
  <g class="c-body" style="transform-origin: 80px 232px">
    <g class="c-cape" style="transform-origin: 80px 84px">
      <path d="M58 82 C46 118 36 160 26 206 Q40 198 53 208 Q66 198 80 208 Q94 198 107 208 Q120 198 134 206 C124 160 114 118 102 82 Z"
            fill="${CAPE}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M62 92 C54 128 46 164 40 198" stroke="${CAPE_DARK}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>
      <path d="M98 92 C106 128 114 164 120 198" stroke="${CAPE_DARK}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>
    </g>
    <g class="c-legs">
      ${limb('M70 138 L66 184 L63 222', SUIT, 15)}
      ${limb('M90 138 L94 184 L97 222', SUIT, 15)}
      <path d="M58 194 L72 194 L70 226 L54 226 Z" fill="${CAPE}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M88 194 L102 194 L106 226 L90 226 Z" fill="${CAPE}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M47 234 C47 226 53 222 62 222 L71 222 C73 226 73 230 72 234 Z" fill="${CAPE_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M113 234 C113 226 107 222 98 222 L89 222 C87 226 87 230 88 234 Z" fill="${CAPE_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M57 198 L73 198 M87 198 L103 198" stroke="${GOLD}" stroke-width="3"/>
    </g>
    <g class="c-arm-back">
      ${limb('M59 88 L44 113 L59 130', SUIT, 11)}
      <circle cx="60" cy="131" r="7.5" fill="${GOLD}" stroke="${INK}" stroke-width="3.5"/>
    </g>
    <path d="M57 88 C57 81 65 78 73 78 L87 78 C95 78 103 81 103 88 L97 127 L99 141 L61 141 L63 127 Z"
          fill="${SUIT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M66 112 C70 120 76 124 80 125 C84 124 90 120 94 112" stroke="${SUIT_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M73 78 L80 88 L87 78" fill="${SKIN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="80" cy="101" r="12" fill="${GOLD}" stroke="${INK}" stroke-width="3.5"/>
    <path d="M80 93 L80 103 M75 98 L85 98 M75 106.5 L85 106.5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <rect x="61" y="126" width="38" height="9" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="3"/>
    <rect x="75" y="125" width="10" height="11" rx="2" fill="${SUIT_DARK}" stroke="${INK}" stroke-width="2.5"/>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-arm" style="transform-origin: 101px 88px; --raise: -138deg; --wave-from: -150deg; --wave-to: -112deg">
      ${limb('M101 88 L112 113 L111 138', SUIT, 11)}
      <circle cx="111" cy="140" r="7.5" fill="${GOLD}" stroke="${INK}" stroke-width="3.5"/>
      <g class="c-outfit c-outfit-arm"></g>
    </g>
    <g class="c-head" style="transform-origin: 80px 74px">
      <path class="c-ponytail" d="M62 22 C44 14 24 22 22 40 C20 56 28 70 38 76 C34 62 36 48 46 40 C50 36 56 34 60 34 Z"
            fill="${HAIR}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" style="transform-origin: 60px 28px"/>
      <path d="M57 44 C54 24 66 12 80 12 C96 12 106 22 104 44 C104 54 100 60 98 62 L62 62 C59 58 57 52 57 44 Z"
            fill="${HAIR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <rect x="74" y="62" width="12" height="16" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>
      <path d="M62 40 C62 28 70 22 80 22 C90 22 98 28 98 40 L98 50 C98 62 90 71 80 71 C70 71 62 62 62 50 Z"
            fill="${SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="62" cy="49" rx="3.5" ry="5" fill="${SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <ellipse cx="98" cy="49" rx="3.5" ry="5" fill="${SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M60 38 C62 22 74 14 86 16 C96 18 103 26 102 36 C94 30 86 28 80 31 C74 26 66 30 60 38 Z"
            fill="${HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 22 C76 18 86 18 92 22" stroke="${HAIR_SHINE}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M61 45 C62 38 71 37 80 42 C89 37 98 38 99 45 C99 51 92 54 86 50 L80 47 L74 50 C68 54 61 51 61 45 Z"
            fill="${MASK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <g class="c-eyes-open">
        <path d="M65 45 Q70 40.5 75 45 Q70 48.5 65 45 Z" fill="#fff"/>
        <path d="M85 45 Q90 40.5 95 45 Q90 48.5 85 45 Z" fill="#fff"/>
        <g class="c-pupil"><circle cx="70.5" cy="45" r="1.9" fill="${INK}"/><circle cx="90.5" cy="45" r="1.9" fill="${INK}"/></g>
      </g>
      <path class="c-eyes-happy" d="M65 46.5 Q70 40.5 75 46.5 M85 46.5 Q90 40.5 95 46.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M80 50 L82.5 56 L79 57" stroke="${SKIN_DARK}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-smile" d="M73 61 Q80 66 87 61" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path class="c-mouth-grin" d="M72 60 Q80 61.5 88 60 Q86 69 80 69 Q74 69 72 60 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path class="c-mouth-grin" d="M73.5 61 Q80 62.3 86.5 61 L86 63 Q80 64 74 63 Z" fill="#fff"/>
      <ellipse class="c-mouth-oops" cx="80" cy="63" rx="3.6" ry="3.2" fill="#7a1f2b" stroke="${INK}" stroke-width="2.2"/>
      ${sweat(104, 30)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;


  // ---------------------------------------------------------------------------- Echo
  // Echo can split into copies of himself (multiplying) and share a job out between them
  // (dividing): the × ÷ on his chest. He guides the times-and-divide missions. Goggles up,
  // a scarf in the wind, and when he cheers, his copies flicker beside him (cast.css).
  const E_SKIN = '#e2ae82';
  const E_SKIN_DARK = '#b98259';
  const E_HAIR = '#1b1b2f';
  const E_SUIT = '#0f9d8a';
  const E_SUIT_DARK = '#0b6e61';
  const E_PURPLE = '#7b2ff7';
  const E_PURPLE_DARK = '#5419b8';
  const E_SCARF = '#ff8c1a';
  const E_SCARF_DARK = '#d96a00';
  const E_LENS = '#8fe8ff';

  const ECHO = `
  <g class="c-body" style="transform-origin: 80px 232px">
    <g class="c-cape" style="transform-origin: 68px 82px">
      <path d="M70 80 C56 82 40 86 28 94 C18 100 10 108 4 118 C18 116 28 112 36 108 C30 118 28 130 30 140 C38 126 48 114 62 104 Z"
            fill="${E_SCARF}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M58 90 C46 94 34 100 24 108" stroke="${E_SCARF_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    <g class="c-legs">
      ${limb('M70 138 L67 184 L64 222', E_SUIT, 16)}
      ${limb('M90 138 L93 184 L96 222', E_SUIT, 16)}
      <path d="M58 192 L73 192 L71 226 L55 226 Z" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M87 192 L102 192 L105 226 L89 226 Z" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M47 234 C47 226 53 222 62 222 L72 222 C74 226 74 230 73 234 Z" fill="${E_PURPLE_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M113 234 C113 226 107 222 98 222 L88 222 C86 226 86 230 87 234 Z" fill="${E_PURPLE_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    </g>
    <g class="c-arm-back">
      ${limb('M58 88 L49 114 L47 136', E_SUIT, 12)}
      <path d="M43 126 L51 126 L51 134 L43 134 Z" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3"/>
      <circle cx="47" cy="139" r="7.5" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3.5"/>
    </g>
    <path d="M54 88 C54 80 63 77 72 77 L88 77 C97 77 106 80 106 88 L99 127 L101 141 L59 141 L61 127 Z"
          fill="${E_SUIT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M62 88 L66 124 M98 88 L94 124" stroke="${E_SUIT_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="101" r="12.5" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
    <path d="M71.5 96.5 L77.5 102.5 M77.5 96.5 L71.5 102.5 M82 99.5 L89.5 99.5" stroke="${E_PURPLE}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="85.75" cy="95.8" r="1.4" fill="${E_PURPLE}"/><circle cx="85.75" cy="103.2" r="1.4" fill="${E_PURPLE}"/>
    <rect x="61" y="126" width="38" height="9" rx="2" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3"/>
    <rect x="74" y="125" width="12" height="11" rx="2" fill="${E_SCARF}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M68 78 C72 86 88 86 92 78 L94 84 C88 92 72 92 66 84 Z" fill="${E_SCARF}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-arm" style="transform-origin: 102px 88px; --raise: -140deg; --wave-from: -152deg; --wave-to: -114deg">
      ${limb('M102 88 L112 113 L111 138', E_SUIT, 12)}
      <path d="M107 128 L115 128 L115 134 L107 134 Z" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3"/>
      <circle cx="111" cy="140" r="7.5" fill="${E_PURPLE}" stroke="${INK}" stroke-width="3.5"/>
      <g class="c-outfit c-outfit-arm"></g>
    </g>
    <g class="c-head" style="transform-origin: 80px 74px">
      <rect x="74" y="62" width="12" height="16" fill="${E_SKIN}" stroke="${INK}" stroke-width="3"/>
      <path d="M62 38 C62 26 70 20 80 20 C90 20 98 26 98 38 L98 52 C98 63 90 71 80 71 C70 71 62 63 62 52 Z"
            fill="${E_SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="62" cy="48" rx="3.5" ry="5" fill="${E_SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <ellipse cx="98" cy="48" rx="3.5" ry="5" fill="${E_SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M59 36 L56 22 L66 27 L66 12 L75 22 L80 6 L86 21 L95 11 L95 26 L105 21 L101 36 C96 30 88 27 80 27 C72 27 64 30 59 36 Z"
            fill="${E_HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M60 31 L100 31" stroke="${E_PURPLE}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="71" cy="29" r="6.5" fill="${E_LENS}" stroke="${INK}" stroke-width="3"/>
      <circle cx="89" cy="29" r="6.5" fill="${E_LENS}" stroke="${INK}" stroke-width="3"/>
      <path d="M68.5 26.5 L71 25.5 M86.5 26.5 L89 25.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      <path d="M65 39.5 L75 38 M85 38 L95 39.5" stroke="${E_HAIR}" stroke-width="3" stroke-linecap="round"/>
      <g class="c-eyes-open">
        <ellipse cx="70.5" cy="46" rx="4.2" ry="3.8" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <ellipse cx="89.5" cy="46" rx="4.2" ry="3.8" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <g class="c-pupil"><circle cx="71" cy="46.3" r="2.1" fill="${INK}"/><circle cx="90" cy="46.3" r="2.1" fill="${INK}"/></g>
      </g>
      <path class="c-eyes-happy" d="M66 47.5 Q70.5 41.5 75 47.5 M85 47.5 Q89.5 41.5 94 47.5" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="M80 50 L82.5 56 L79 57" stroke="${E_SKIN_DARK}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-smile" d="M73 61.5 Q79 64.5 87 60" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path class="c-mouth-grin" d="M72 60 Q80 61.5 88 60 Q86 69 80 69 Q74 69 72 60 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path class="c-mouth-grin" d="M73.5 61 Q80 62.3 86.5 61 L86 63 Q80 64 74 63 Z" fill="#fff"/>
      <ellipse class="c-mouth-oops" cx="80" cy="63" rx="3.6" ry="3.2" fill="#7a1f2b" stroke="${INK}" stroke-width="2.2"/>
      ${sweat(104, 36)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  // ---------------------------------------------------------------------------- Zoom
  // Zoom sees the big picture: her lens zooms out until the numbers are round and easy. She
  // guides the estimating missions (the ≈ on her chest).
  const Z_SKIN = '#f3c9a6';
  const Z_SKIN_DARK = '#d49a74';
  const Z_HAIR = '#e8590c';
  const Z_HAIR_DARK = '#b8430a';
  const Z_SUIT = '#fab005';
  const Z_DARK = '#25262b';
  const Z_LENS = '#74c0fc';

  const ZOOM = `
  <g class="c-body" style="transform-origin: 80px 232px">
    <g class="c-cape" style="transform-origin: 80px 84px">
      <path d="M58 82 C50 108 44 134 38 164 Q52 158 62 166 Q72 158 80 166 Q88 158 98 166 Q108 158 122 164 C116 134 110 108 102 82 Z"
            fill="${Z_DARK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    </g>
    <g class="c-legs">
      ${limb('M70 138 L66 184 L63 222', Z_SUIT, 15)}
      ${limb('M90 138 L94 184 L97 222', Z_SUIT, 15)}
      <path d="M57 190 L72 190 L70 226 L54 226 Z" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M88 190 L103 190 L106 226 L90 226 Z" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M47 234 C47 226 53 222 62 222 L71 222 C73 226 73 230 72 234 Z" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M113 234 C113 226 107 222 98 222 L89 222 C87 226 87 230 88 234 Z" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    </g>
    <g class="c-arm-back">
      ${limb('M59 88 L44 113 L59 130', Z_SUIT, 11)}
      <circle cx="60" cy="131" r="7.5" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5"/>
    </g>
    <path d="M57 88 C57 81 65 78 73 78 L87 78 C95 78 103 81 103 88 L97 127 L99 141 L61 141 L63 127 Z"
          fill="${Z_SUIT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M58 90 L64 126 L61 140 M102 90 L96 126 L99 140" stroke="${Z_DARK}" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <circle cx="80" cy="101" r="12" fill="${Z_DARK}" stroke="${INK}" stroke-width="3"/>
    <path d="M73 98 Q76.5 94.5 80 98 T87 98 M73 104.5 Q76.5 101 80 104.5 T87 104.5" stroke="${Z_SUIT}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <rect x="61" y="126" width="38" height="9" rx="2" fill="${Z_DARK}" stroke="${INK}" stroke-width="3"/>
    <rect x="75" y="125" width="10" height="11" rx="2" fill="${Z_SUIT}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M73 78 L80 86 L87 78" fill="${Z_SKIN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-arm" style="transform-origin: 101px 88px; --raise: -138deg; --wave-from: -150deg; --wave-to: -112deg">
      ${limb('M101 88 L112 113 L111 138', Z_SUIT, 11)}
      <circle cx="111" cy="140" r="7.5" fill="${Z_DARK}" stroke="${INK}" stroke-width="3.5"/>
      <g class="c-outfit c-outfit-arm"></g>
    </g>
    <g class="c-head" style="transform-origin: 80px 74px">
      <path d="M56 46 C54 24 66 12 80 12 C94 12 106 24 104 46 L105 66 C100 69 95 67 93 62 L67 62 C65 67 60 69 55 66 Z"
            fill="${Z_HAIR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <rect x="74" y="62" width="12" height="16" fill="${Z_SKIN}" stroke="${INK}" stroke-width="3"/>
      <path d="M62 40 C62 28 70 22 80 22 C90 22 98 28 98 40 L98 50 C98 62 90 71 80 71 C70 71 62 62 62 50 Z"
            fill="${Z_SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M60 40 C60 24 70 17 81 18 C92 18 100 25 100 40 C96 34 92 33 88 35 C86 31 82 30 78 33 C74 30 68 31 66 35 C64 33 62 36 60 40 Z"
            fill="${Z_HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 22 C76 19 84 19 90 22" stroke="${Z_HAIR_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g fill="${Z_SKIN_DARK}"><circle cx="68" cy="53" r="1.1"/><circle cx="71" cy="55" r="1.1"/><circle cx="66" cy="56" r="1.1"/><circle cx="92" cy="53" r="1.1"/><circle cx="89" cy="55" r="1.1"/><circle cx="94" cy="56" r="1.1"/></g>
      <path d="M64.5 39 L74.5 38.5 M85.5 38.5 L95.5 39" stroke="${Z_HAIR_DARK}" stroke-width="2.6" stroke-linecap="round"/>
      <g class="c-eyes-open">
        <ellipse cx="70.5" cy="46" rx="4" ry="3.8" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <ellipse cx="89.5" cy="46" rx="4" ry="3.8" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <g class="c-pupil"><circle cx="71" cy="46.3" r="2.1" fill="${INK}"/><circle cx="90" cy="46.3" r="2.1" fill="${INK}"/></g>
      </g>
      <path class="c-eyes-happy" d="M66 47.5 Q70.5 41.5 75 47.5 M85 47.5 Q89.5 41.5 94 47.5" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <g class="c-lens">
        <path d="M98 44 L103 43" stroke="${Z_DARK}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="89.5" cy="46" r="8.5" fill="${Z_LENS}" fill-opacity="0.35" stroke="${Z_DARK}" stroke-width="3.2"/>
        <path d="M84.5 42 Q86.5 39.5 89.5 39.5" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </g>
      <path d="M80 50 L82.5 56 L79 57" stroke="${Z_SKIN_DARK}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-smile" d="M73 61 Q80 66 87 61" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path class="c-mouth-grin" d="M72 60 Q80 61.5 88 60 Q86 69 80 69 Q74 69 72 60 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path class="c-mouth-grin" d="M73.5 61 Q80 62.3 86.5 61 L86 63 Q80 64 74 63 Z" fill="#fff"/>
      <ellipse class="c-mouth-oops" cx="80" cy="63" rx="3.6" ry="3.2" fill="#7a1f2b" stroke="${INK}" stroke-width="2.2"/>
      ${sweat(56, 34)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  // ---------------------------------------------------------------------------- Atlas
  // Atlas is the Squad's planner: he cracks the biggest missions one step at a time (the
  // staircase on his chest). He guides the multi-step missions.
  const A_SKIN = '#c68642';
  const A_SKIN_DARK = '#9c6531';
  const A_HAIR = '#1f1a17';
  const A_SUIT = '#2b8a3e';
  const A_SUIT_DARK = '#1b5e20';
  const A_ORANGE = '#f76707';
  const A_ORANGE_DARK = '#c24e00';
  const A_BROWN = '#6b3e1e';

  const ATLAS = `
  <g class="c-body" style="transform-origin: 80px 232px">
    <g class="c-cape" style="transform-origin: 80px 84px">
      <path d="M56 82 C44 118 34 160 24 206 Q38 198 51 208 Q64 198 80 208 Q96 198 109 208 Q122 198 136 206 C126 160 116 118 104 82 Z"
            fill="${A_ORANGE}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M60 94 C52 130 44 166 38 200 M100 94 C108 130 116 166 122 200" stroke="${A_ORANGE_DARK}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>
    </g>
    <g class="c-legs">
      ${limb('M69 138 L66 184 L63 222', A_SUIT, 17)}
      ${limb('M91 138 L94 184 L97 222', A_SUIT, 17)}
      <path d="M56 192 L73 192 L71 226 L53 226 Z" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M87 192 L104 192 L107 226 L89 226 Z" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M45 234 C45 226 52 222 61 222 L72 222 C74 226 74 230 73 234 Z" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M115 234 C115 226 108 222 99 222 L88 222 C86 226 86 230 87 234 Z" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    </g>
    <g class="c-arm-back">
      ${limb('M56 88 L41 112 L56 130', A_SUIT, 13)}
      <circle cx="57" cy="131" r="8.5" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5"/>
    </g>
    <path d="M52 90 C52 80 62 77 72 77 L88 77 C98 77 108 80 108 90 L99 127 L101 141 L59 141 L61 127 Z"
          fill="${A_SUIT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M66 110 C70 118 76 122 80 123 C84 122 90 118 94 110" stroke="${A_SUIT_DARK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="100" r="12.5" fill="#fff" stroke="${INK}" stroke-width="3.5"/>
    <path d="M71.5 106 L75.5 106 L75.5 101.5 L80 101.5 L80 97 L84.5 97 L84.5 92.5 L88.5 92.5" stroke="${A_SUIT}" stroke-width="2.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="60" y="126" width="40" height="9" rx="2" fill="${A_ORANGE}" stroke="${INK}" stroke-width="3"/>
    <rect x="74" y="125" width="12" height="11" rx="2" fill="${A_SUIT_DARK}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M72 77 L80 86 L88 77" fill="${A_SKIN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g class="c-outfit c-outfit-body"></g>
    <g class="c-arm" style="transform-origin: 104px 89px; --raise: -138deg; --wave-from: -150deg; --wave-to: -112deg">
      ${limb('M104 89 L114 114 L112 138', A_SUIT, 13)}
      <circle cx="112" cy="140" r="8.5" fill="${A_BROWN}" stroke="${INK}" stroke-width="3.5"/>
      <g class="c-outfit c-outfit-arm"></g>
    </g>
    <g class="c-head" style="transform-origin: 80px 74px">
      <rect x="73" y="62" width="14" height="16" fill="${A_SKIN}" stroke="${INK}" stroke-width="3"/>
      <path d="M61 38 C61 26 70 19 80 19 C90 19 99 26 99 38 L99 52 C99 63 91 71 80 71 C69 71 61 63 61 52 Z"
            fill="${A_SKIN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="61" cy="48" rx="3.5" ry="5" fill="${A_SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <ellipse cx="99" cy="48" rx="3.5" ry="5" fill="${A_SKIN_DARK}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M59 36 C58 20 68 12 80 12 C92 12 102 20 101 36 C96 30 88 28 80 28 C72 28 64 30 59 36 Z"
            fill="${A_HAIR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M60 31 C70 27 90 27 100 31 L100 36 C90 32 70 32 60 36 Z" fill="${A_ORANGE}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M64 40 L75 39 M85 39 L96 40" stroke="${A_HAIR}" stroke-width="3.2" stroke-linecap="round"/>
      <g class="c-eyes-open">
        <ellipse cx="70.5" cy="46" rx="4" ry="3.6" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <ellipse cx="89.5" cy="46" rx="4" ry="3.6" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <g class="c-pupil"><circle cx="71" cy="46.3" r="2.1" fill="${INK}"/><circle cx="90" cy="46.3" r="2.1" fill="${INK}"/></g>
      </g>
      <path class="c-eyes-happy" d="M66 47.5 Q70.5 41.5 75 47.5 M85 47.5 Q89.5 41.5 94 47.5" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="M80 50 L82.5 56 L79 57" stroke="${A_SKIN_DARK}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="c-mouth-smile" d="M72 61 Q80 65.5 88 61" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path class="c-mouth-grin" d="M72 60 Q80 61.5 88 60 Q86 69 80 69 Q74 69 72 60 Z" fill="#7a1f2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path class="c-mouth-grin" d="M73.5 61 Q80 62.3 86.5 61 L86 63 Q80 64 74 63 Z" fill="#fff"/>
      <ellipse class="c-mouth-oops" cx="80" cy="63" rx="3.6" ry="3.2" fill="#7a1f2b" stroke="${INK}" stroke-width="2.2"/>
      ${sweat(104, 34)}
      <g class="c-outfit c-outfit-head"></g>
    </g>
  </g>`;

  /**
   * The heroes. `feet`: where they stand (drawing units), for placing them in a scene.
   * `anchors`: where hero gear goes, per slot: x, y (centre) and s (size); `part` says what
   * it moves with: the head, the body, or the free arm (so gear in the hand waves with it).
   */
  const CHARACTERS = {
    nova: {
      id: 'nova', name: 'Nova', viewBox: '0 0 160 240', feet: { x: 80, y: 234 }, svg: NOVA,
      anchors: {
        head: { x: 80, y: 10, s: 30, part: 'head' },
        face: { x: 80, y: 45, s: 30, part: 'head' },
        neck: { x: 80, y: 86, s: 20, part: 'body' },
        hand: { x: 117, y: 146, s: 26, part: 'arm' },
      },
    },
    echo: {
      id: 'echo', name: 'Echo', viewBox: '0 0 160 240', feet: { x: 80, y: 234 }, svg: ECHO,
      anchors: {
        head: { x: 80, y: 8, s: 30, part: 'head' },
        face: { x: 80, y: 46, s: 30, part: 'head' },
        neck: { x: 80, y: 90, s: 20, part: 'body' },
        hand: { x: 117, y: 146, s: 26, part: 'arm' },
      },
    },
    zoom: {
      id: 'zoom', name: 'Zoom', viewBox: '0 0 160 240', feet: { x: 80, y: 234 }, svg: ZOOM,
      anchors: {
        head: { x: 80, y: 10, s: 30, part: 'head' },
        face: { x: 80, y: 46, s: 30, part: 'head' },
        neck: { x: 80, y: 86, s: 20, part: 'body' },
        hand: { x: 117, y: 146, s: 26, part: 'arm' },
      },
    },
    atlas: {
      id: 'atlas', name: 'Atlas', viewBox: '0 0 160 240', feet: { x: 80, y: 234 }, svg: ATLAS,
      anchors: {
        head: { x: 80, y: 10, s: 30, part: 'head' },
        face: { x: 80, y: 46, s: 30, part: 'head' },
        neck: { x: 80, y: 86, s: 20, part: 'body' },
        hand: { x: 118, y: 147, s: 26, part: 'arm' },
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
   * A live hero: { el, svg, setMood(mood, ms), setOutfit(things) }.
   * `el` is a <span class="ma-char char-<id> mood-idle"> around the drawing.
   * setOutfit({ head: { emoji: '👑', dx, dy, s }, hand: '🛡️', ... }) draws hero gear.
   */
  function create(id, { mood = 'idle', className = '', tag = 'span' } = {}) {
    const c = character(id);
    const el = document.createElement(tag);
    el.className = ['ma-char', `char-${c.id}`, `mood-${mood}`, className].filter(Boolean).join(' ');
    el.innerHTML = markup(id);
    return live(c, el, el.firstElementChild);
  }

  /** The moving parts' controls, for a hero element `el` holding the drawing `svg`. */
  function live(c, el, svg) {
    let timer = null;
    const api = {
      el,
      svg,
      id: c.id,
      get mood() { return ((el.getAttribute('class') || '').match(/\bmood-(\S+)/) || [])[1] || 'idle'; },
      /** Switch mood; with `ms`, go back to idle after that long. */
      setMood(next, ms) {
        clearTimeout(timer);
        const m = MOODS.includes(next) ? next : 'idle';
        el.setAttribute('class', (el.getAttribute('class') || '').replace(/\bmood-\S+/g, '').replace(/\s+/g, ' ').trim() + ` mood-${m}`);
        if (m !== 'idle' && ms) timer = setTimeout(() => api.setMood('idle'), ms);
      },
      setOutfit(things) { drawOutfit(svg, c, things || {}); el.classList.toggle('wears-head', !!(things && things.head)); },
      destroy() { clearTimeout(timer); },
    };
    return api;
  }

  /** Draw emoji hero gear at the hero's anchors (see CHARACTERS[].anchors). */
  function drawOutfit(svg, c, things) {
    svg.querySelectorAll('.c-outfit').forEach((g) => g.replaceChildren());
    for (const slot of Object.keys(things)) {
      const a = c.anchors[slot];
      const raw = things[slot];
      const part = a && svg.querySelector(`.c-outfit-${a.part}`);
      if (!a || !raw || !part) continue;
      const t = typeof raw === 'string' ? { emoji: raw } : raw;
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', String(a.x + (t.dx || 0)));
      text.setAttribute('y', String(a.y + (t.dy || 0)));
      text.setAttribute('font-size', String(t.s || a.s));
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('class', `c-thing c-thing-${slot}`);
      text.textContent = t.emoji;
      part.append(text);
    }
  }

  /**
   * Dress every drawing of a hero inside `scope` (default: the whole page), e.g. after the
   * child put something on in the prize box: dress('nova', { head: '👑' }).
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

  const api = { CHARACTERS, MOODS, INK, character, markup, create, dress };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.MA = root.MA || {}).cast = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
