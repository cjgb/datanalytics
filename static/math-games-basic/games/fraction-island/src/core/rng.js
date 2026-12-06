/**
 * Seedable random numbers (mulberry32).
 * The game uses one generator per session; open index.html?seed=123 to replay
 * exactly the same puzzles (handy for bug reports and tests).
 */
(function (FI) {
  'use strict';

  function createRng(seed) {
    let state = seed >>> 0;

    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    return {
      seed: seed >>> 0,
      next,
      /** Integer in [min, max], both inclusive. */
      int(min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      pick(arr) {
        return arr[Math.floor(next() * arr.length)];
      },
      /** New shuffled array; the input is not modified. */
      shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      chance(p) {
        return next() < p;
      },
    };
  }

  function randomSeed() {
    try {
      return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
    } catch {
      return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
    }
  }

  FI.rng = { createRng, randomSeed };
})(globalThis.FI = globalThis.FI || {});
