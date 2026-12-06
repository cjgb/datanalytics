/**
 * Sound for every game, synthesized with WebAudio: no audio files.
 *
 *   MA.audio.sfx.correct()        sound effects (the same sound means the same thing in every game)
 *   MA.audio.music(true | false)  the background tune: one soft theme, the same in every game
 *   MA.audio.duck(true)           quieter music while someone talks (MA.speech does this)
 *   MA.audio.unlock()             browsers only allow sound after a tap; this happens by
 *                                 itself on the first tap or key press
 *
 * Follows MA.settings (sfx, music) by itself. The music pauses while the page is hidden
 * (another tab), so two open games never play over each other.
 * Plain browser script: adds MA.audio to the global MA namespace.
 */
(function (root) {
  'use strict';

  const MA = (root.MA = root.MA || {});

  let ctx = null;
  let master, sfxBus, musicBus, musicFilter, noiseBuffer;
  const enabled = { sfx: true, music: true };
  const SFX_LEVEL = 0.55;
  const MUSIC_LEVEL = 0.2;   // the music stays in the background
  const DUCKED = 0.3;        // ... and gets quieter still while someone talks

  function init() {
    if (ctx) return ctx;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = enabled.sfx ? SFX_LEVEL : 0;
    sfxBus.connect(master);
    // the music goes through a gentle low-pass filter: soft, round, nothing sharp
    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 2000;
    musicFilter.Q.value = 0.5;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(musicFilter).connect(master);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  let unlocked = false;
  function unlock() {
    const c = init();
    if (!c) return;
    unlocked = true;
    if (c.state === 'suspended' && !hidden()) c.resume().catch(() => {});
    startSequencer();
  }

  const ready = () => ctx && ctx.state === 'running';
  const hidden = () => !!(root.document && root.document.hidden);

  // ---------- building blocks ----------

  /** Oscillator note with a simple attack/decay envelope. */
  function tone(freq, { at = 0, dur = 0.2, type = 'sine', vol = 0.3, slide = null, attack = 0.01, bus = null } = {}) {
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
    osc.connect(g).connect(bus || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  /** Filtered noise burst (whoosh, splash, pour, boom). */
  function noise({ at = 0, dur = 0.3, vol = 0.3, type = 'bandpass', freq = 1000, to = null, q = 1, bus = null } = {}) {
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
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus || sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  const N = (semitonesFromA4) => 440 * Math.pow(2, semitonesFromA4 / 12);
  const C5 = N(3), D5 = N(5), E5 = N(7), G5 = N(10), A5 = N(12), C6 = N(15), E6 = N(19), G6 = N(22);

  /** Pitch for a place on a line, 0 (left end, C4) to 1 (right end, two octaves up). */
  const linePitch = (where) => 261.63 * Math.pow(2, 2 * Math.min(1, Math.max(0, Number(where) || 0)));

  const sfx = {
    // ---- the same in every game ----
    /** any button */
    tap: () => tone(880, { dur: 0.06, type: 'triangle', vol: 0.15 }),
    /** a right answer */
    correct: () => [C5, E5, G5, C6].forEach((f, i) => tone(f, { at: i * 0.08, dur: 0.3, type: 'triangle', vol: 0.28 })),
    /** not quite: a gentle "uh-oh", never harsh */
    wrong: () => {
      tone(392, { dur: 0.16, type: 'sine', vol: 0.2 });
      tone(311, { at: 0.17, dur: 0.28, slide: 294, type: 'sine', vol: 0.2 });
    },
    /** a star arrives (i: which one, for a rising run) */
    star: (i = 0) => {
      const f = [E6, G6, C6 * 2][i % 3];
      tone(f, { dur: 0.9, vol: 0.22 });
      tone(f * 2.01, { dur: 0.5, vol: 0.06 });
    },
    /** a big moment: a place explored, a level finished */
    fanfare: () => {
      [C5, E5, G5, C6, G5, C6].forEach((f, i) => tone(f, { at: i * 0.11, dur: 0.25, type: 'triangle', vol: 0.14 }));
      [C5, E5, G5, C6].forEach((f) => tone(f, { at: 0.7, dur: 1.1, type: 'triangle', vol: 0.12 }));
    },
    /** something new: a prize, a place, a new kind of puzzle */
    unlock: () => [G5, C6, E6, G6].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.4, vol: 0.18 })),
    /** several right in a row */
    streak: () => [C5, D5, E5, G5, A5, C6].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.14, type: 'triangle', vol: 0.1 })),
    sparkle: () => {
      for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1800, { at: i * 0.05, dur: 0.15, type: 'triangle', vol: 0.07 });
    },
    pop: () => tone(380, { dur: 0.12, slide: 900, vol: 0.3 }),
    unpop: () => tone(700, { dur: 0.1, slide: 300, vol: 0.2 }),
    whoosh: () => noise({ dur: 0.35, freq: 400, to: 2400, q: 2, vol: 0.25 }),
    ding: () => tone(C6, { dur: 0.4, vol: 0.2 }),

    // ---- Bunny Hop: the number line ----
    /** a hop landing at `where` along the line (0 = left end, 1 = right end): going right climbs a scale */
    hop: (where) => tone(linePitch(where) * 0.75, { dur: 0.16, slide: linePitch(where), type: 'triangle', vol: 0.22 }),
    /** bumping into the end of the line */
    bump: () => tone(140, { dur: 0.18, slide: 90, type: 'square', vol: 0.08 }),

    // ---- Abacus Adventure: beads ----
    /** a bead clicks into place */
    click: () => {
      tone(880, { dur: 0.06, type: 'triangle', vol: 0.18 });
      tone(1760, { dur: 0.03, type: 'sine', vol: 0.05 });
    },
    /** a swap (10 ones <-> 1 ten) */
    swap: () => [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.08, dur: 0.16, type: 'triangle', vol: 0.16 })),
    /** beads flying up (a carry) or down (a borrow) */
    swoosh: (up) => tone(up ? 300 : 900, { dur: 0.45, slide: up ? 900 : 300, type: 'sine', vol: 0.12 }),
    /** a new bead pops in */
    beadPop: () => {
      tone(1320, { dur: 0.08, type: 'triangle', vol: 0.16 });
      tone(1980, { at: 0.05, dur: 0.1, type: 'sine', vol: 0.08 });
    },

    // ---- Fraction Island ----
    slice: () => noise({ dur: 0.16, freq: 5000, to: 1200, type: 'highpass', vol: 0.25 }),
    splash: () => noise({ dur: 0.6, freq: 2500, to: 300, type: 'lowpass', vol: 0.35 }),
    boom: () => {
      tone(140, { dur: 0.5, slide: 40, vol: 0.6 });
      noise({ dur: 0.4, freq: 900, to: 100, type: 'lowpass', vol: 0.4 });
    },
    splat: () => {
      noise({ dur: 0.25, freq: 800, to: 200, type: 'lowpass', vol: 0.45 });
      tone(200, { dur: 0.15, slide: 90, type: 'triangle', vol: 0.3 });
    },
    bubble: () => {
      for (let i = 0; i < 4; i++) tone(300 + Math.random() * 500, { at: i * 0.07, dur: 0.09, slide: 900 + Math.random() * 600, vol: 0.15 });
    },
    pour: () => noise({ dur: 0.7, freq: 900, to: 500, q: 3, vol: 0.2 }),
    horn: () => {
      tone(N(-2), { dur: 0.7, type: 'sawtooth', vol: 0.05, attack: 0.05 });
      tone(N(2), { dur: 0.7, type: 'sawtooth', vol: 0.035, attack: 0.05 });
    },
    laugh: () => [0, 1, 2].forEach((i) => tone(260 - i * 25, { at: i * 0.14, dur: 0.1, type: 'triangle', vol: 0.12, slide: 200 - i * 20 })),
  };

  // ---------- music: one soft tune on a tiny step sequencer ----------

  /** A calm, ukulele-ish island tune in C major (C Am F G), the same in every game. */
  const THEME = {
    bpm: 92,
    chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
    root: N(-9), // C4
    melody: [12, null, 16, 14, 12, null, 9, null, 12, null, 11, 9, 7, null, null, null,
      9, null, 12, 11, 9, null, 5, null, 7, null, 9, 11, 12, null, null, null],
    bass: [0, -3, -7, -5],
  };

  let playing = false;   // a game wants music now
  let timer = null;
  let step = 0;
  let nextTime = 0;
  let duckLevel = 1;

  function scheduleStep(t) {
    const song = THEME;
    const bar = Math.floor(step / 8) % 4;
    const pos = step % 8;
    const chord = song.chords[bar];
    const note = (semi) => song.root * Math.pow(2, semi / 12);
    const at = t - ctx.currentTime;
    // soft strum on 0, 3, 4, 6; bass on 0 and 4; a quiet, round melody
    if ([0, 3, 4, 6].includes(pos)) {
      chord.forEach((semi, i) => tone(note(semi + 12), { at: at + i * 0.014, dur: 0.4, type: 'triangle', vol: 0.045, bus: musicBus }));
    }
    if (pos === 0 || pos === 4) tone(note(song.bass[bar] - 12), { at, dur: 0.5, type: 'sine', vol: 0.14, bus: musicBus });
    const m = song.melody[step % song.melody.length];
    if (m !== null && m !== undefined) {
      tone(note(m), { at, dur: 0.34, type: 'sine', vol: 0.06, attack: 0.02, bus: musicBus });
      tone(note(m) * 2, { at, dur: 0.2, type: 'triangle', vol: 0.008, bus: musicBus });
    }
  }

  function tick() {
    if (!ready()) return;
    const stepDur = 60 / THEME.bpm / 2; // eighth notes
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05; // after a pause: don't catch up
    while (nextTime < ctx.currentTime + 0.15) {
      scheduleStep(nextTime);
      nextTime += stepDur;
      step = (step + 1) % THEME.melody.length;
    }
  }

  function musicTarget() {
    return playing && enabled.music && !hidden() ? MUSIC_LEVEL * duckLevel : 0;
  }

  function applyMusicLevel(seconds = 0.3) {
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(musicTarget(), ctx.currentTime, seconds);
  }

  /** Schedule notes only while the music can actually be heard. */
  function startSequencer() {
    const want = playing && enabled.music && unlocked && !hidden();
    if (want && !timer && init()) {
      step = 0;
      nextTime = ctx.currentTime + 0.1;
      musicBus.gain.setValueAtTime(0, ctx.currentTime);
      timer = setInterval(tick, 40);
      applyMusicLevel(0.8); // fade in gently
    } else if (!want && timer) {
      clearInterval(timer);
      timer = null;
      applyMusicLevel(0.1);
    }
  }

  /** The game wants the background tune (true) or silence (false). */
  function music(on) {
    playing = !!on;
    startSequencer();
    applyMusicLevel();
  }

  function duck(on) {
    duckLevel = on ? DUCKED : 1;
    applyMusicLevel(0.15);
  }

  function setEnabled(kind, on) {
    if (!(kind in enabled)) return;
    enabled[kind] = !!on;
    if (!ctx) return;
    if (kind === 'sfx') sfxBus.gain.setTargetAtTime(on ? SFX_LEVEL : 0, ctx.currentTime, 0.05);
    if (kind === 'music') {
      applyMusicLevel(0.15);
      startSequencer();
    }
  }

  // Safe wrappers: sound must never break a game.
  const safeSfx = {};
  for (const [name, fn] of Object.entries(sfx)) {
    safeSfx[name] = (...args) => {
      try {
        if (enabled.sfx) fn(...args);
      } catch { /* ignore audio errors */ }
    };
  }

  // ---------- wiring: settings, first tap, hidden tabs ----------

  if (MA.settings) {
    const s = MA.settings.get();
    enabled.sfx = s.sfx;
    enabled.music = s.music;
    MA.settings.onChange((next) => {
      setEnabled('sfx', next.sfx);
      setEnabled('music', next.music);
    });
  }

  if (root.document && root.document.addEventListener) {
    const first = () => {
      unlock();
      root.document.removeEventListener('pointerdown', first, true);
      root.document.removeEventListener('keydown', first, true);
    };
    root.document.addEventListener('pointerdown', first, true);
    root.document.addEventListener('keydown', first, true);
    root.document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (hidden()) {
        startSequencer();
        ctx.suspend().catch(() => {});
      } else if (unlocked) {
        ctx.resume().catch(() => {}).then(() => { startSequencer(); applyMusicLevel(0.8); });
      }
    });
  }

  MA.audio = {
    unlock,
    sfx: safeSfx,
    music,
    duck,
    setEnabled,
    SFX_NAMES: Object.keys(sfx),
    get context() { return ctx; },
    /** For tests: is the background tune scheduled right now? */
    get musicPlaying() { return !!timer; },
    get musicWanted() { return playing; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
