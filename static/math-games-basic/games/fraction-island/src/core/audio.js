/**
 * Sound: the shared Math Adventures sound engine (../../shared/audio.js), so the same sound
 * means the same thing in every game and the music is the same soft tune everywhere.
 *   FI.audio.sfx.correct()   sound effects
 *   FI.audio.music(true)     the background tune (false: silence)
 * Sound follows the shared settings (MA.settings) by itself.
 */
(function (FI) {
  'use strict';

  const A = globalThis.MA.audio;
  FI.audio = {
    unlock: A.unlock,
    sfx: A.sfx,
    music: (on) => A.music(!!on),
    duck: A.duck,
    get context() { return A.context; },
  };
})(globalThis.FI = globalThis.FI || {});
