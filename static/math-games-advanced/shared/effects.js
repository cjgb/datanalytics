/**
 * Celebration and feedback effects, the same in every game: comic "POW!" bursts, confetti,
 * sparkles, floating text, a banner, shake and bounce, and stars that fly to the star counter.
 *
 *   MA.fx.pow(element, 'POW!')                   a comic-book burst over an element
 *   MA.fx.confetti({ count: 60 })
 *   MA.fx.sparkle(element)
 *   MA.fx.starsTo(fromElement, starsPill, 2)    two stars fly to the counter, with a chime each
 *
 * Everything is drawn in one layer above the page (#fx-layer) and cleans up after itself.
 * With "reduce motion" on, effects are few and short. MA.fx.speed scales every duration
 * (a game's test mode can make them near-instant).
 * Plain browser script: adds MA.fx to the global MA namespace.
 */
(function (root) {
  'use strict';

  const MA = (root.MA = root.MA || {});

  const reduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function el(tag, cls, text, style) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (style) for (const [k, v] of Object.entries(style)) {
      if (k.startsWith('--')) n.style.setProperty(k, v);
      else n.style[k] = v;
    }
    return n;
  }

  function layer() {
    let l = document.getElementById('fx-layer');
    if (!l) {
      l = el('div');
      l.id = 'fx-layer';
      l.setAttribute('aria-hidden', 'true');
      document.body.append(l);
    }
    return l;
  }

  function centerOf(target) {
    if (!target || !target.getBoundingClientRect) return { x: innerWidth / 2, y: innerHeight / 3 };
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  const ms = (t) => t * fx.speed;

  /** Web Animations API, scaled by MA.fx.speed; resolves when finished (or cancelled). */
  function animate(node, keyframes, options = {}) {
    const opts = { ...options, duration: ms(options.duration ?? 300) };
    if (opts.delay) opts.delay = ms(opts.delay);
    if (!node || !node.animate) return Promise.resolve();
    const a = node.animate(keyframes, opts);
    return a.finished.then(() => a, () => a);
  }

  const COLORS = ['#e63946', '#ffd23f', '#00b4d8', '#7b2ff7', '#ff8c1a', '#2ec4b6'];

  /** Falling confetti (coloured paper, and now and then an emoji). */
  function confetti({ count = 60, emojis = ['⭐', '⚡', '✨', '💥'] } = {}) {
    if (reduced()) count = Math.min(count, 12);
    for (let i = 0; i < count; i++) {
      const useEmoji = emojis.length > 0 && i % 3 === 0;
      const bit = useEmoji
        ? el('div', 'fx-confetti fx-emoji', emojis[i % emojis.length])
        : el('div', 'fx-confetti', undefined, { background: COLORS[i % COLORS.length] });
      bit.style.left = `${Math.random() * 100}vw`;
      layer().append(bit);
      const drift = (Math.random() - 0.5) * 200;
      const spin = (Math.random() - 0.5) * 1080;
      animate(bit, [
        { transform: 'translate(0, -10vh) rotate(0deg)' },
        { transform: `translate(${drift}px, 105vh) rotate(${spin}deg)` },
      ], { duration: 1800 + Math.random() * 1600, delay: Math.random() * 400, easing: 'cubic-bezier(.3,.4,.6,1)' })
        .then(() => bit.remove());
    }
  }

  /** Burst of sparkles around an element. */
  function sparkle(target, { count = 12, chars = ['✨', '⭐', '⚡'] } = {}) {
    const { x, y } = centerOf(target);
    if (reduced()) count = Math.min(count, 4);
    for (let i = 0; i < count; i++) {
      const s = el('div', 'fx-sparkle', chars[i % chars.length]);
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      layer().append(s);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 60 + Math.random() * 70;
      animate(s, [
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(1.1)`, opacity: 0 },
      ], { duration: 700 + Math.random() * 300, easing: 'ease-out' }).then(() => s.remove());
    }
  }

  /** Text that floats up from an element ("+1", "Yum!"). */
  function floatText(target, text, { color = '#15122b', size = 34 } = {}) {
    const { x, y } = centerOf(target);
    const t = el('div', 'fx-float', text, { color, fontSize: `${size}px` });
    t.style.left = `${x}px`;
    t.style.top = `${y}px`;
    layer().append(t);
    return animate(t, [
      { transform: 'translate(-50%, -30%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -80%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -180%) scale(1)', opacity: 0 },
    ], { duration: 1200, easing: 'ease-out' }).then(() => t.remove());
  }

  function shake(node) {
    if (!node) return Promise.resolve();
    return animate(node, [
      { transform: 'translateX(0)' }, { transform: 'translateX(-10px) rotate(-1deg)' }, { transform: 'translateX(9px) rotate(1deg)' },
      { transform: 'translateX(-6px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' },
    ], { duration: 420, easing: 'ease-out' });
  }

  function bounce(node) {
    if (!node) return Promise.resolve();
    return animate(node, [
      { transform: 'scale(1)' }, { transform: 'scale(1.15) translateY(-6px)' }, { transform: 'scale(0.96)' }, { transform: 'scale(1)' },
    ], { duration: 450, easing: 'ease-out' });
  }

  /** Words a comic-book burst can shout. */
  const POW_WORDS = ['POW!', 'ZAP!', 'BAM!', 'WHAM!', 'KAPOW!', 'BOOM!'];

  /**
   * A comic-book burst ("POW!") over an element: a spiky star with a shout in it, that
   * slams in and fades. `word`: what it says (default: a random one of POW_WORDS).
   */
  function pow(target, word, { color = '#ffd23f' } = {}) {
    const { x, y } = centerOf(target);
    const text = word || POW_WORDS[Math.floor(Math.random() * POW_WORDS.length)];
    const b = el('div', 'fx-pow', undefined, { '--pow': color });
    b.append(el('span', 'fx-pow-word', text));
    b.style.left = `${x}px`;
    b.style.top = `${y}px`;
    layer().append(b);
    if (reduced()) return animate(b, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 700 }).then(() => b.remove());
    return animate(b, [
      { transform: 'translate(-50%, -50%) scale(0.2) rotate(-20deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.15) rotate(-6deg)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(-6deg)', opacity: 1, offset: 0.75 },
      { transform: 'translate(-50%, -60%) scale(1.05) rotate(-6deg)', opacity: 0 },
    ], { duration: 1000, easing: 'ease-out' }).then(() => b.remove());
  }

  /** Big banner across the screen ("3 in a row!"). */
  function banner(text, { color = '#e63946' } = {}) {
    const b = el('div', 'fx-banner', text, { '--banner': color });
    layer().append(b);
    return animate(b, [
      { transform: 'translate(-50%, -50%) scale(0.3) rotate(-8deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.1) rotate(-3deg)', opacity: 1, offset: 0.2 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(-3deg)', opacity: 1, offset: 0.8 },
      { transform: 'translate(-50%, -50%) scale(1.2) rotate(-3deg)', opacity: 0 },
    ], { duration: 1500, easing: 'ease-out' }).then(() => b.remove());
  }

  /**
   * `count` stars fly from `from` (an element, or { x, y }) to `to` (the star counter), one
   * after another, each with a chime. Resolves when the last one has arrived.
   */
  function starsTo(from, to, count = 1) {
    const start = from && typeof from.x === 'number' ? from : centerOf(from);
    const end = centerOf(to);
    const sfx = MA.audio ? MA.audio.sfx : null;
    const flights = [];
    for (let i = 0; i < count; i++) {
      const star = el('div', 'fx-star', '⭐');
      star.style.left = `${start.x}px`;
      star.style.top = `${start.y}px`;
      layer().append(star);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lift = -60 - 30 * i;
      flights.push(animate(star, [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.35 + lift}px)) scale(1.5)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.8)`, opacity: 1 },
      ], { duration: reduced() ? 200 : 850, delay: i * 220, easing: 'ease-in-out', fill: 'both' }).then(() => {
        star.remove();
        if (sfx) sfx.star(i);
        if (to) bounce(to);
      }));
    }
    return Promise.all(flights);
  }

  const fx = { speed: 1, layer, pow, POW_WORDS, confetti, sparkle, floatText, shake, bounce, banner, starsTo, animate };
  MA.fx = fx;
})(typeof globalThis !== 'undefined' ? globalThis : this);
