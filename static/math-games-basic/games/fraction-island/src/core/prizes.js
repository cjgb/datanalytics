/**
 * Captain Pi's prizes: things for him to wear, won with stars (the same milestones as the
 * prizes in the other games, see ../../shared/rewards.js). One thing per slot: head, face,
 * neck, hand (his wing). A hat on his head replaces his pirate hat.
 * `at` fine-tunes where a thing sits on him (drawing units, see shared/cast.js).
 */
(function (FI) {
  'use strict';

  const R = globalThis.MA.rewards;

  const PRIZES = [
    { id: 'flower', emoji: '🌺', name: 'flower necklace', slot: 'neck', stars: 5, at: { dy: 2, s: 38 } },
    { id: 'sunglasses', emoji: '🕶️', name: 'sunglasses', slot: 'face', stars: 15, at: { s: 30, dx: -1 } },
    { id: 'telescope', emoji: '🔭', name: 'telescope', slot: 'hand', stars: 30 },
    { id: 'sunhat', emoji: '👒', name: 'sun hat', slot: 'head', stars: 50, at: { s: 54, dy: 2 } },
    { id: 'scarf', emoji: '🧣', name: 'scarf', slot: 'neck', stars: 75, at: { dy: 2, s: 48 } },
    { id: 'map', emoji: '🗺️', name: 'treasure map', slot: 'hand', stars: 100 },
    { id: 'glasses', emoji: '👓', name: 'glasses', slot: 'face', stars: 140, at: { s: 30, dx: -1 } },
    { id: 'tophat', emoji: '🎩', name: 'top hat', slot: 'head', stars: 180, at: { s: 40, dy: -2 } },
    { id: 'medal', emoji: '🏅', name: 'medal', slot: 'neck', stars: 230, at: { dy: 10, s: 38 } },
    { id: 'crown', emoji: '👑', name: 'crown', slot: 'head', stars: 300, at: { s: 40, dy: 2 } },
  ];

  FI.prizes = {
    PRIZES,
    byId: Object.fromEntries(PRIZES.map((p) => [p.id, p])),
    newlyWon: (before, after) => R.newlyUnlocked(PRIZES, before, after),
    toggle: (outfit, id, stars) => R.toggleOutfit(PRIZES, outfit, id, stars),
    clean: (outfit, stars) => R.cleanOutfit(PRIZES, outfit, stars),
    wearNew: (outfit, won, stars) => R.wearNew(PRIZES, outfit, won, stars),
    /** What Pi wears, for MA.cast.dress(). */
    things: (outfit) => R.outfitThings(PRIZES, outfit),
  };
})(globalThis.FI = globalThis.FI || {});
