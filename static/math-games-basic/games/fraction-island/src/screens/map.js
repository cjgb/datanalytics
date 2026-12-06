/** The island map: five places along a path, locked until the previous one has a star. */
(function (FI) {
  'use strict';

  const { h, s, fromHTML, wait, animate } = FI.dom;
  const sfx = FI.audio.sfx;
  const INK = '#2b2d42';

  // Where each place sits on the 1200 x 720 map.
  const SPOTS = {
    pizza: { x: 270, y: 500 },
    cake: { x: 430, y: 270 },
    harbor: { x: 690, y: 540 },
    potion: { x: 860, y: 250 },
    pirate: { x: 1085, y: 520 },
  };

  const BACKGROUND = `
<svg class="map-bg" viewBox="-40 -110 1280 830" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6fd3ff"/><stop offset="1" stop-color="#1d8fe1"/>
    </linearGradient>
    <radialGradient id="shallow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.75" stop-color="#a8ecff"/><stop offset="1" stop-color="#a8ecff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="-40" y="-110" width="1280" height="830" fill="url(#sea)"/>
  <g class="map-waves">
    ${Array.from({ length: 26 }, (_, i) => {
      const x = (i * 173) % 1180;
      const y = 40 + ((i * 97) % 660);
      return `<path d="M ${x} ${y} q 12 -8 24 0 t 24 0" class="wave-line" style="animation-delay:${(i % 5) * 0.6}s"/>`;
    }).join('')}
  </g>
  <ellipse cx="555" cy="395" rx="520" ry="330" fill="url(#shallow)"/>
  <path d="M 140 430 C 110 300 190 170 330 130 C 470 90 560 150 680 120 C 820 85 960 130 1000 240
           C 1040 350 990 470 900 560 C 810 650 640 660 520 650 C 380 640 250 640 190 580 C 150 540 150 480 140 430 Z"
        fill="#ffe0a3" stroke="${INK}" stroke-width="6"/>
  <path d="M 195 420 C 180 320 240 210 350 180 C 470 150 560 200 680 170 C 800 140 910 180 945 260
           C 975 340 940 440 860 510 C 780 585 640 600 530 595 C 410 590 300 590 245 545 C 210 510 200 470 195 420 Z"
        fill="#8ddf6b" stroke="#4caf50" stroke-width="5"/>
  <path d="M 520 330 C 560 250 620 240 660 300 C 700 250 760 270 770 330 Z" fill="#6cc551" stroke="#3f9b3f" stroke-width="4"/>
  <path d="M 610 300 q 10 -30 40 -36" stroke="#3f9b3f" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="map-flowers" font-size="20">
    <text x="330" y="380">🌼</text><text x="560" y="450">🌷</text><text x="760" y="420">🌼</text><text x="640" y="220">🌷</text><text x="380" y="560">🌸</text>
  </g>
  <g font-size="58">
    <text x="170" y="330">🌴</text><text x="560" y="610">🌴</text><text x="930" y="420">🌴</text><text x="700" y="180">🌴</text><text x="290" y="210">🌴</text>
  </g>
  <text x="90" y="640" font-size="44">🐢</text>
  <text x="1010" y="110" font-size="46" class="map-whale">🐳</text>
  <path class="map-path" d="M ${270} ${500} C 300 400 360 330 430 270 C 520 200 600 420 690 540
        C 760 610 820 400 860 250 C 900 180 1000 300 980 420 C 970 470 1020 510 1085 520"/>
</svg>`;

  /** Small landmark drawings, centred on (0, 0) = where the building stands. */
  const LANDMARKS = {
    pizza: `
      <rect x="-62" y="-78" width="124" height="78" rx="6" fill="#fff3e0" stroke="${INK}" stroke-width="5"/>
      <rect x="-16" y="-44" width="32" height="44" rx="4" fill="#b07d4f" stroke="${INK}" stroke-width="4"/>
      <rect x="-52" y="-56" width="26" height="22" rx="3" fill="#bde0fe" stroke="${INK}" stroke-width="3.5"/>
      <rect x="26" y="-56" width="26" height="22" rx="3" fill="#bde0fe" stroke="${INK}" stroke-width="3.5"/>
      <path d="M -72 -78 L 72 -78 L 62 -62 L -62 -62 Z" fill="#ef476f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M -44 -78 l -6 16 M -14 -78 l -2 16 M 14 -78 l 2 16 M 44 -78 l 6 16" stroke="#fff" stroke-width="9"/>
      <circle cx="0" cy="-112" r="30" fill="#e9a35b" stroke="${INK}" stroke-width="4.5"/>
      <circle cx="0" cy="-112" r="22" fill="#ffc94d"/>
      <circle cx="-8" cy="-118" r="5" fill="#c1121f"/><circle cx="9" cy="-108" r="5" fill="#c1121f"/><circle cx="4" cy="-124" r="4" fill="#c1121f"/>
      <path d="M 0 -112 L 0 -142 M 0 -112 L 26 -97 M 0 -112 L -26 -97" stroke="${INK}" stroke-width="3"/>`,
    cake: `
      <rect x="-60" y="-80" width="120" height="80" rx="6" fill="#ffc8dd" stroke="${INK}" stroke-width="5"/>
      <rect x="40" y="-112" width="18" height="34" fill="#adb5bd" stroke="${INK}" stroke-width="4"/>
      <circle class="smoke" cx="49" cy="-124" r="9" fill="#fff" opacity="0.9"/>
      <circle class="smoke s2" cx="58" cy="-140" r="7" fill="#fff" opacity="0.8"/>
      <rect x="-16" y="-42" width="32" height="42" rx="4" fill="#b07d4f" stroke="${INK}" stroke-width="4"/>
      <rect x="-50" y="-60" width="26" height="22" rx="3" fill="#bde0fe" stroke="${INK}" stroke-width="3.5"/>
      <rect x="-40" y="-116" width="64" height="36" rx="6" fill="#f3c98b" stroke="${INK}" stroke-width="4.5"/>
      <path d="M -40 -104 Q -40 -116 -28 -116 H 12 Q 24 -116 24 -104 q -8 10 -14 0 q -8 10 -14 0 q -8 10 -14 0 q -8 10 -14 0 q -8 10 -14 0 Z" fill="#ff8fab" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="-8" cy="-124" r="8" fill="#e63946" stroke="${INK}" stroke-width="3.5"/>
      <path d="M -8 -132 q 4 -8 10 -10" stroke="#2d6a4f" stroke-width="3" fill="none"/>`,
    harbor: `
      <rect x="-80" y="-14" width="130" height="16" rx="4" fill="#b07d4f" stroke="${INK}" stroke-width="4"/>
      <path d="M -70 2 v 16 M -30 2 v 16 M 10 2 v 16 M 40 2 v 16" stroke="${INK}" stroke-width="5"/>
      <path d="M 50 0 L 58 -120 L 86 -120 L 94 0 Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M 53 -40 L 91 -40 L 89 -60 L 55 -60 Z M 56 -80 L 88 -80 L 87 -100 L 57 -100 Z" fill="#ef476f"/>
      <rect x="54" y="-140" width="36" height="22" rx="4" fill="#ffd166" stroke="${INK}" stroke-width="4" class="lighthouse-lamp"/>
      <path d="M 50 -140 L 72 -158 L 94 -140 Z" fill="#ef476f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <g transform="translate(-50 -14)"><path d="M -22 0 L 22 0 L 16 12 L -16 12 Z" fill="#1d8fe1" stroke="${INK}" stroke-width="3.5"/><path d="M 0 0 V -42 L 22 -8 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g>
      <g transform="translate(-5 -14)"><path d="M -18 0 L 18 0 L 13 10 L -13 10 Z" fill="#ffb703" stroke="${INK}" stroke-width="3.5"/><path d="M 0 0 V -34 L 18 -6 Z" fill="#fff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></g>`,
    potion: `
      <rect x="-32" y="-150" width="64" height="150" rx="6" fill="#9d8df1" stroke="${INK}" stroke-width="5"/>
      <path d="M -32 -120 h 64 M -32 -90 h 64 M -32 -60 h 64 M -32 -30 h 64" stroke="#7b6ad6" stroke-width="3"/>
      <path d="M -44 -148 L 0 -206 L 44 -148 Z" fill="#5a189a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <text x="-12" y="-164" font-size="16" fill="#ffd166">★</text><text x="6" y="-178" font-size="12" fill="#ffd166">★</text>
      <path d="M -12 0 v -30 a 12 12 0 0 1 24 0 v 30 Z" fill="#5e3b2a" stroke="${INK}" stroke-width="4"/>
      <circle cx="0" cy="-110" r="12" fill="#ffd166" stroke="${INK}" stroke-width="4"/>
      <path d="M 40 0 q -8 -32 20 -32 h 10 q 28 0 20 32 Z" fill="#3d3d4e" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="65" cy="-32" rx="24" ry="7" fill="#06d6a0" stroke="${INK}" stroke-width="3.5"/>
      <circle class="potion-bubble" cx="58" cy="-44" r="6" fill="#06d6a0" stroke="${INK}" stroke-width="2.5"/>
      <circle class="potion-bubble b2" cx="72" cy="-52" r="4.5" fill="#06d6a0" stroke="${INK}" stroke-width="2.5"/>`,
    pirate: `
      <g class="map-ship">
        <line x1="0" y1="-150" x2="0" y2="-30" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
        <path d="M 0 -150 L -26 -142 L 0 -134 Z" fill="${INK}"/>
        <path d="M -42 -128 Q 0 -138 42 -128 L 36 -60 Q 0 -68 -36 -60 Z" fill="#3d3d4e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="0" cy="-100" r="12" fill="#fff"/><path d="M -13 -80 l 26 -10 M -13 -90 l 26 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        <path d="M -90 -34 L 90 -34 L 66 6 L -66 6 Z" fill="#5e3b2a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M -80 -20 L 80 -20" stroke="#ef476f" stroke-width="5"/>
        <text x="44" y="-38" font-size="34">🦀</text>
      </g>`,
  };

  function map(root, params = {}) {
    const save = FI.app.save;
    const host = FI.mascot.createHost({ compact: true });
    const svg = s('svg', { class: 'map-places', viewBox: '-40 -110 1280 830', preserveAspectRatio: 'xMidYMid slice' });
    const markers = {};

    for (const place of FI.places.list) {
      const { x, y } = SPOTS[place.id];
      const unlocked = FI.progress.isUnlocked(save, place.id);
      const stars = save.places[place.id].stars;
      const isNext = FI.progress.nextPlace(save) === place.id;
      const art = s('g', { class: 'landmark' });
      art.innerHTML = LANDMARKS[place.id];
      const starText = [0, 1, 2].map((i) => s('tspan', { class: i < stars ? 'm-star is-on' : 'm-star' }, '★'));
      const labelW = Math.max(150, place.name.length * 13 + 40);
      const label = s('g', { class: 'map-label', transform: 'translate(0 34)' },
        s('rect', { x: -labelW / 2, y: -22, width: labelW, height: 56, rx: 16, fill: '#fff', stroke: INK, 'stroke-width': 4 }),
        s('text', { x: 0, y: 3, 'text-anchor': 'middle', class: 'map-label-name' }, place.name),
        s('text', { x: 0, y: 27, 'text-anchor': 'middle', class: 'map-label-stars' }, starText));
      const lock = s('g', { class: 'map-lock' },
        s('ellipse', { cx: 0, cy: -60, rx: 95, ry: 70, class: 'map-fog' }),
        s('text', { x: 0, y: -42, 'text-anchor': 'middle', 'font-size': 56 }, '🔒'));
      const arrow = s('path', { class: 'map-arrow', d: 'M -16 -214 h 32 v 30 h 18 l -34 36 l -34 -36 h 18 Z' });
      const g = s('g', {
        class: ['map-place', unlocked ? 'is-unlocked' : 'is-locked', isNext && 'is-next', stars === 3 && 'is-mastered'],
        transform: `translate(${x} ${y})`,
        role: 'button',
        tabindex: '0',
        'aria-label': `${place.name}${unlocked ? `, ${stars} stars` : ', locked'}`,
        dataset: { place: place.id },
      }, s('ellipse', { cx: 0, cy: 4, rx: 95, ry: 22, class: 'map-place-shadow' }), art, label, lock, arrow);
      const open = () => onPlace(place);
      g.addEventListener('click', open);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      svg.append(g);
      markers[place.id] = g;
    }

    function onPlace(place) {
      if (!FI.progress.isUnlocked(FI.app.save, place.id)) {
        sfx.wrong();
        FI.effects.shake(markers[place.id]);
        const order = FI.progress.PLACE_ORDER;
        const prev = FI.places.byId[order[order.indexOf(place.id) - 1]];
        host.say([`The ${place.name} is locked. Win a star at the *${prev.name}* first!`], { mood: 'think' });
        return;
      }
      sfx.tap();
      FI.app.go('game', { placeId: place.id });
    }

    const sailboat = h('div', { class: 'map-sailboat', 'aria-hidden': 'true' }, '⛵');
    const screen = h('div', { class: 'screen screen-map' },
      fromHTML(BACKGROUND),
      svg,
      sailboat,
      h('div', { class: 'map-cloud c1' }), h('div', { class: 'map-cloud c2' }),
      h('div', { class: 'map-host' }, host.el));
    root.replaceChildren(screen);
    FI.audio.music(true);

    // What does Captain Pi say?
    const next = FI.progress.nextPlace(save);
    const unlockedNow = params.justUnlocked || [];
    const total = FI.progress.totalStars(save); // place ratings (★), 15 at most
    const earned = FI.app.stars;                // stars collected round by round (⭐)
    if (unlockedNow.length) {
      const newest = FI.places.byId[unlockedNow[unlockedNow.length - 1]];
      const opening = unlockedNow.map((id) => markers[id]);
      opening.forEach((m) => {
        m.classList.remove('is-unlocked');
        m.classList.add('is-locked', 'is-unlocking');
      });
      host.say([`Look! A new place is open: the *${newest.name}*! Click it to play.`], { mood: 'cheer' });
      (async () => {
        await wait(700);
        sfx.unlock();
        for (const m of opening) {
          m.classList.remove('is-locked');
          m.classList.add('is-unlocked');
          FI.effects.sparkle(m, { count: 16 });
          animate(m.querySelector('.landmark'), [{ transform: 'scale(0.6)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-out' });
        }
      })();
    } else if (!save.seenIntro) {
      host.say(['Ahoy! I\'m *Captain Pi*! Sneaky Captain Pinch stole our treasure. Let\'s learn fractions and win it back! First stop: the *Pizza Parlor*!'], { mood: 'cheer' });
      FI.app.markIntroSeen();
    } else if (next) {
      const p = FI.places.byId[next];
      host.say([earned ? `You have ${earned} stars! ` : 'Welcome back! ', `Next stop: the *${p.name}*! ${p.icon}`], { mood: 'happy' });
    } else if (total >= 15) {
      host.say(['Three stars at every place! You are a true *Fraction Master*! 👑'], { mood: 'cheer' });
    } else {
      host.say(['We beat Captain Pinch! Play any place again to collect all the stars.'], { mood: 'happy' });
    }

    return { destroy() { host.destroy(); } };
  }

  FI.screens = FI.screens || {};
  FI.screens.map = map;
})(globalThis.FI = globalThis.FI || {});
