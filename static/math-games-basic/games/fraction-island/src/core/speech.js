/**
 * Captain Pi's voice: the shared read-aloud engine (../../shared/speech.js) with Fraction
 * Island's words. A message (see words.js) is turned into natural speech first
 * ("three quarters", "is less than"), then read by the shared engine, which picks the
 * voice, follows the shared settings and lowers the music while Pi talks.
 */
(function (FI) {
  'use strict';

  const S = globalThis.MA.speech;

  FI.speech = {
    SYSTEM: S.SYSTEM,
    /** Speak a message (see words.js). Resolves true if it was spoken. */
    say: (message, opts) => S.say(FI.words.toSpeech(message), opts),
    stop: () => S.stop(),
    voiceOptions: () => S.voiceOptions(),
    /** Say a sample sentence even if narration is switched off (for the Test button). */
    test() {
      return FI.speech.say(['Ahoy! I\'m Captain Pi. Bear wants pepperoni on ', FI.fractions.F(3, 4), ' of the pizza!'], { force: true });
    },
    onSpeaking: (fn) => S.onSpeaking(fn),
    onStatus: (fn) => S.onStatus(fn),
    get status() { return S.status; },
    get available() { return S.available; },
    get speaking() { return S.speaking; },
    get choice() { return S.choice; },
    get lastText() { return S.lastText; },
    get lastUtterance() { return S.lastUtterance; },
    // pure helpers (unit-tested)
    scoreVoice: S.scoreVoice,
    rankVoices: S.rankVoices,
    chooseVoice: S.chooseVoice,
  };
})(globalThis.FI = globalThis.FI || {});
