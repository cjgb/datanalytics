/**
 * Sound effects for every Number Squad game, synthesized with WebAudio: no audio files, and
 * no music (the games are played in quiet, and the child can think).
 *
 *   MA.audio.sfx.correct()        the same sound means the same thing in every game
 *   MA.audio.unlock()             browsers only allow sound after a click; this happens by
 *                                 itself on the first click or key press
 *
 * Follows MA.settings (sfx) by itself. Sound must never break a game: every effect is
 * wrapped, and without WebAudio the effects are silent no-ops.
 * Plain browser script: adds MA.audio to the global MA namespace.
 */
(function (root) {
  'use strict';

  const MA = (root.MA = root.MA || {});

  let ctx = null;
  let bus, noiseBuffer;
  let enabled = true;
  const LEVEL = 0.5;

  function init() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    bus = ctx.createGain();
    bus.gain.value = enabled ? LEVEL : 0;
    bus.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function unlock() {
    const c = init();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  const ready = () => ctx && ctx.state === 'running';

  // ---------- building blocks ----------

  /** Oscillator note with a simple attack/decay envelope. */
  function tone(freq, { at = 0, dur = 0.2, type = 'sine', vol = 0.3, slide = null, attack = 0.01 } = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** Filtered noise burst (whoosh, punch). */
  function noise({ at = 0, dur = 0.3, vol = 0.3, type = 'bandpass', freq = 1000, to = null, q = 1 } = {}) {
    if (!ready()) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  const N = (semitonesFromA4) => 440 * Math.pow(2, semitonesFromA4 / 12);
  const C5 = N(3), D5 = N(5), E5 = N(7), G5 = N(10), A5 = N(12), C6 = N(15), E6 = N(19), G6 = N(22);

  const sfx = {
    /** any button */
    tap: () => tone(760, { dur: 0.05, type: 'triangle', vol: 0.13 }),
    /** a right answer */
    correct: () => [C5, E5, G5, C6].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.26, type: 'square', vol: 0.07 })),
    /** not quite: a short, gentle "uh-uh", never harsh */
    wrong: () => {
      tone(330, { dur: 0.14, type: 'triangle', vol: 0.2 });
      tone(262, { at: 0.15, dur: 0.26, slide: 247, type: 'triangle', vol: 0.2 });
    },
    /** a star arrives at the counter (i: which one, for a rising run) */
    star: (i = 0) => {
      const f = [E6, G6, C6 * 2][i % 3];
      tone(f, { dur: 0.7, vol: 0.18 });
      tone(f * 2.01, { dur: 0.4, vol: 0.05 });
    },
    /** a big moment: a new level, the top of the meter */
    fanfare: () => {
      [C5, E5, G5, C6, G5, C6].forEach((f, i) => tone(f, { at: i * 0.1, dur: 0.22, type: 'square', vol: 0.06 }));
      [C5, E5, G5, C6].forEach((f) => tone(f, { at: 0.65, dur: 1.0, type: 'sawtooth', vol: 0.035 }));
    },
    /** something new: a prize, a new kind of problem */
    unlock: () => [G5, C6, E6, G6].forEach((f, i) => tone(f, { at: i * 0.06, dur: 0.35, vol: 0.16 })),
    /** several right in a row */
    streak: () => [C5, D5, E5, G5, A5, C6].forEach((f, i) => tone(f, { at: i * 0.045, dur: 0.12, type: 'square', vol: 0.05 })),
    sparkle: () => {
      for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1800, { at: i * 0.05, dur: 0.14, type: 'triangle', vol: 0.06 });
    },
    pop: () => tone(380, { dur: 0.1, slide: 900, vol: 0.25 }),
    whoosh: () => noise({ dur: 0.3, freq: 400, to: 2400, q: 2, vol: 0.22 }),
    ding: () => tone(C6, { dur: 0.35, vol: 0.18 }),
    /** a comic-book "POW!": a punchy thump with a crack on top */
    pow: () => {
      tone(150, { dur: 0.22, slide: 55, type: 'sine', vol: 0.55 });
      noise({ dur: 0.16, freq: 2600, to: 500, type: 'bandpass', q: 0.8, vol: 0.3 });
    },
    /** powering up: a rising sweep (a new level reached) */
    powerUp: () => {
      tone(220, { dur: 0.6, slide: 1320, type: 'sawtooth', vol: 0.05, attack: 0.05 });
      tone(330, { at: 0.05, dur: 0.55, slide: 1760, type: 'triangle', vol: 0.08, attack: 0.05 });
    },
  };

  function setEnabled(on) {
    enabled = !!on;
    if (ctx) bus.gain.setTargetAtTime(enabled ? LEVEL : 0, ctx.currentTime, 0.05);
  }

  // Safe wrappers: sound must never break a game.
  /** @type {Record<string, (...args: any[]) => void>} */
  const safeSfx = {};
  for (const [name, fn] of Object.entries(sfx)) {
    safeSfx[name] = (...args) => {
      try {
        if (enabled) fn(...args);
      } catch { /* ignore audio errors */ }
    };
  }

  // ---------- wiring: settings, first click ----------

  if (MA.settings) {
    enabled = MA.settings.get().sfx;
    MA.settings.onChange((next) => setEnabled(next.sfx));
  }

  if (root.document && root.document.addEventListener) {
    const first = () => {
      unlock();
      root.document.removeEventListener('pointerdown', first, true);
      root.document.removeEventListener('keydown', first, true);
    };
    root.document.addEventListener('pointerdown', first, true);
    root.document.addEventListener('keydown', first, true);
  }

  MA.audio = {
    unlock,
    sfx: safeSfx,
    setEnabled,
    SFX_NAMES: Object.keys(sfx),
    get context() { return ctx; },
    /** For tests: are the effects switched on? */
    get enabled() { return enabled; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
