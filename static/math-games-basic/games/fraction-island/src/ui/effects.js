/**
 * Celebration and feedback effects: the shared ones (../../shared/effects.js), with
 * Fraction Island's confetti (🍕 included) and its test speed (?fast).
 */
(function (FI) {
  'use strict';

  const fx = globalThis.MA.fx;
  fx.speed = FI.config.speed;

  FI.effects = {
    ...fx,
    confetti: (opts = {}) => fx.confetti({ emojis: ['⭐', '🎉', '✨', '🍕', '🎈'], ...opts }),
  };
})(globalThis.FI = globalThis.FI || {});
