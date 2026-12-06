/**
 * 🦀 Pirate Cove: the boss battle. The rounds come from every other place; this file
 * draws the battle around them. Captain Pinch's health bar is itself a fraction.
 */
(function (FI) {
  'use strict';

  const { h, fromHTML, wait, animate } = FI.dom;
  const { F } = FI.fractions;
  const sfx = FI.audio.sfx;

  const OUR_SHIP = `
<svg viewBox="0 0 240 170" class="ship-svg" aria-hidden="true">
  <line x1="112" y1="14" x2="112" y2="112" stroke="#2b2d42" stroke-width="6" stroke-linecap="round"/>
  <path d="M112 14 L140 22 L112 30 Z" fill="#ef476f" stroke="#2b2d42" stroke-width="3" stroke-linejoin="round"/>
  <path d="M66 34 Q112 24 158 34 L152 100 Q112 92 72 100 Z" fill="#ffffff" stroke="#2b2d42" stroke-width="4.5" stroke-linejoin="round"/>
  <text x="112" y="82" text-anchor="middle" font-size="44" font-weight="700" fill="#1d8fe1" font-family="Fredoka, sans-serif">π</text>
  <g class="cannon"><rect x="186" y="96" width="44" height="16" rx="6" fill="#3d3d4e" stroke="#2b2d42" stroke-width="3"/><circle cx="192" cy="114" r="8" fill="#7f5539" stroke="#2b2d42" stroke-width="3"/></g>
  <path d="M8 108 L228 108 L200 152 L36 152 Z" fill="#8d5a3b" stroke="#2b2d42" stroke-width="5" stroke-linejoin="round"/>
  <path d="M22 124 L212 124" stroke="#1d8fe1" stroke-width="6"/>
  <circle cx="70" cy="136" r="5" fill="#2b2d42"/><circle cx="112" cy="136" r="5" fill="#2b2d42"/><circle cx="154" cy="136" r="5" fill="#2b2d42"/>
</svg>`;

  const ENEMY_SHIP = `
<svg viewBox="0 0 240 170" class="ship-svg" aria-hidden="true">
  <line x1="128" y1="10" x2="128" y2="112" stroke="#2b2d42" stroke-width="6" stroke-linecap="round"/>
  <path d="M128 10 L100 18 L128 26 Z" fill="#2b2d42"/>
  <path d="M82 30 Q128 20 174 30 L168 98 Q128 90 88 98 Z" fill="#3d3d4e" stroke="#2b2d42" stroke-width="4.5" stroke-linejoin="round"/>
  <circle cx="128" cy="58" r="13" fill="#fff"/><path d="M114 78 l28 -10 M114 68 l28 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <circle cx="123" cy="56" r="3" fill="#3d3d4e"/><circle cx="133" cy="56" r="3" fill="#3d3d4e"/>
  <g class="cannon"><rect x="10" y="96" width="44" height="16" rx="6" fill="#3d3d4e" stroke="#2b2d42" stroke-width="3"/><circle cx="48" cy="114" r="8" fill="#7f5539" stroke="#2b2d42" stroke-width="3"/></g>
  <path d="M12 108 L232 108 L204 152 L40 152 Z" fill="#5e3b2a" stroke="#2b2d42" stroke-width="5" stroke-linejoin="round"/>
  <path d="M26 124 L218 124" stroke="#ef476f" stroke-width="6"/>
  <circle cx="86" cy="136" r="5" fill="#2b2d42"/><circle cx="128" cy="136" r="5" fill="#2b2d42"/><circle cx="170" cy="136" r="5" fill="#2b2d42"/>
</svg>`;

  const CHEST = `
<svg viewBox="0 0 160 140" class="chest-svg" aria-hidden="true">
  <g class="chest-glow"><circle cx="80" cy="70" r="66" fill="#ffd166" opacity="0.45"/></g>
  <rect x="20" y="62" width="120" height="66" rx="10" fill="#a0522d" stroke="#2b2d42" stroke-width="5"/>
  <rect x="20" y="62" width="120" height="14" fill="#ffd166" stroke="#2b2d42" stroke-width="4"/>
  <rect x="70" y="70" width="20" height="24" rx="4" fill="#ffd166" stroke="#2b2d42" stroke-width="4"/>
  <g class="chest-coins"><circle cx="56" cy="62" r="10" fill="#ffd166" stroke="#2b2d42" stroke-width="3"/><circle cx="80" cy="56" r="11" fill="#ffd166" stroke="#2b2d42" stroke-width="3"/><circle cx="104" cy="62" r="10" fill="#ffd166" stroke="#2b2d42" stroke-width="3"/></g>
  <g class="chest-lid"><path d="M20 62 Q20 20 80 20 Q140 20 140 62 Z" fill="#b5653a" stroke="#2b2d42" stroke-width="5" stroke-linejoin="round"/><path d="M20 56 L140 56" stroke="#ffd166" stroke-width="6"/></g>
</svg>`;

  function createArena(host) {
    const TOTAL = 6;
    let hp = TOTAL;
    const crab = FI.mascot.createCrab();
    const ours = h('div', { class: 'ship ship-ours' }, fromHTML(OUR_SHIP));
    const enemy = h('div', { class: 'ship ship-enemy' }, fromHTML(ENEMY_SHIP), crab.el);
    const segments = Array.from({ length: TOTAL }, () => h('span', { class: 'hp-seg is-full' }));
    const hpFrac = h('span', { class: 'hp-frac' });
    const health = h('div', { class: 'boss-health' },
      h('span', { class: 'hp-name' }, '🦀 Captain Pinch'),
      h('div', { class: 'hp-bar' }, segments),
      hpFrac);
    const el = h('div', { class: 'arena' }, h('div', { class: 'arena-sea' }), ours, enemy, health);
    let destroyed = false;

    function updateHealth() {
      segments.forEach((seg, i) => seg.classList.toggle('is-full', i < hp));
      hpFrac.replaceChildren(FI.dom.frac(F(hp, TOTAL)), h('span', { class: 'hp-left' }, ' left'));
    }
    updateHealth();

    /** A cream pie (or cannonball) flying from one ship to the other. */
    async function fire(fromEl, toEl, { emoji = '🥧', big = false } = {}) {
      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();
      const p = h('div', { class: ['projectile', big && 'projectile-big'] }, emoji);
      FI.effects.layer().append(p);
      const x0 = a.left + a.width * 0.9;
      const y0 = a.top + a.height * 0.55;
      const x1 = b.left + b.width * 0.5;
      const y1 = b.top + b.height * 0.35;
      const dx = x1 - x0;
      const dy = y1 - y0;
      await animate(p, [
        { transform: `translate(${x0}px, ${y0}px) scale(0.6) rotate(0deg)` },
        { transform: `translate(${x0 + dx * 0.5}px, ${y0 + dy * 0.5 - 140}px) scale(1.1) rotate(200deg)`, offset: 0.5 },
        { transform: `translate(${x1}px, ${y1}px) scale(1) rotate(400deg)` },
      ], { duration: 700, easing: 'linear' });
      p.remove();
    }

    return {
      el,
      /** Correct answer: fire a pie at Captain Pinch. */
      async hit(perfect) {
        if (destroyed || hp <= 0) return;
        sfx.boom();
        FI.effects.shake(ours);
        await fire(ours, crab.el, { emoji: '🥧', big: perfect });
        if (destroyed) return;
        sfx.splat();
        hp--;
        updateHealth();
        crab.setMood('hit', 1200);
        FI.effects.shake(enemy);
        FI.effects.floatText(crab.el, perfect ? 'CRITICAL SPLAT!' : 'SPLAT!', { color: '#ef476f', size: perfect ? 30 : 24 });
        if (perfect) FI.effects.sparkle(crab.el, { count: 10, chars: ['⭐', '💥', '🍰'] });
        await wait(500);
      },
      /** Mistake: Captain Pinch laughs and splashes water at us. */
      miss() {
        if (destroyed) return;
        crab.setMood('laugh', 1400);
        sfx.laugh();
        FI.effects.floatText(crab.el, 'Ha-ha-ha!', { color: '#2b2d42', size: 24 });
        setTimeout(() => {
          if (destroyed) return;
          sfx.splash();
          FI.effects.floatText(ours, '💦', { size: 40 });
        }, FI.dom.ms(500));
      },
      /** End of battle: final blasts, Captain Pinch gives up, treasure (shown in `stage`)! */
      async victory(stage) {
        host.say(['Final blast! Fire everything!'], { mood: 'cheer' });
        while (hp > 0 && !destroyed) {
          sfx.boom();
          await fire(ours, crab.el, { emoji: '🥧', big: true });
          sfx.splat();
          hp--;
          updateHealth();
          crab.setMood('hit', 600);
          await wait(200);
        }
        if (destroyed) return;
        crab.setMood('defeated');
        enemy.classList.add('is-defeated');
        host.say(['We did it! Captain Pinch gives up. The treasure is ours!'], { mood: 'cheer', moodFor: 4000 });
        const chest = h('div', { class: 'chest' }, fromHTML(CHEST));
        stage.replaceChildren(h('div', { class: 'treasure-scene' },
          chest,
          h('div', { class: 'treasure-title' }, 'The treasure is back!')));
        sfx.fanfare();
        await wait(400);
        chest.classList.add('is-open');
        FI.effects.confetti({ count: 70, emojis: ['🪙', '💎', '⭐', '🪙', '👑'] });
        await wait(2200);
      },
      destroy() { destroyed = true; },
    };
  }

  FI.pirate = { createArena };
})(globalThis.FI = globalThis.FI || {});
