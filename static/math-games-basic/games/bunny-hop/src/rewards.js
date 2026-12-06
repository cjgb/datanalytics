/**
 * Bunny's prizes: things to wear, won with stars at the same milestones as the prizes in
 * every Math Adventures game (../../shared/rewards.js, which also has the wardrobe rules).
 * One thing per slot (head, face, neck, hand); what the child picked is saved in
 * progress.outfit. `at` fine-tunes where a thing sits on Bunny (drawing units, see
 * shared/cast.js).
 *
 * Plain browser script: exposes the global `NumberLineRewards`; loadable with require().
 */
(function (root) {
  "use strict";

  const Rewards = typeof module === "object" && module.exports ? require("../../../shared/rewards.js") : root.MA.rewards;
  const SLOTS = Rewards.SLOTS;

  /** In the order they unlock. `stars`: how many stars it takes. */
  const ITEMS = [
    { id: "carrot", emoji: "🥕", name: "carrot", slot: "hand", stars: 5 },
    { id: "bow", emoji: "🎀", name: "bow", slot: "head", stars: 15, at: { dx: 22, dy: 6, s: 28 } },
    { id: "glasses", emoji: "👓", name: "glasses", slot: "face", stars: 30, at: { s: 46 } },
    { id: "cap", emoji: "🧢", name: "cap", slot: "head", stars: 50, at: { dy: 2, s: 44 } },
    { id: "scarf", emoji: "🧣", name: "scarf", slot: "neck", stars: 75, at: { dy: 4, s: 50 } },
    { id: "sunglasses", emoji: "🕶️", name: "sunglasses", slot: "face", stars: 100, at: { s: 46 } },
    { id: "balloon", emoji: "🎈", name: "balloon", slot: "hand", stars: 140, at: { dx: 10, dy: -38, s: 42 } },
    { id: "tophat", emoji: "🎩", name: "top hat", slot: "head", stars: 180, at: { dy: -4, s: 46 } },
    { id: "medal", emoji: "🏅", name: "medal", slot: "neck", stars: 230, at: { dy: 12, s: 42 } },
    { id: "crown", emoji: "👑", name: "crown", slot: "head", stars: 300, at: { dy: 2, s: 44 } },
  ];

  const itemById = (id) => ITEMS.find((it) => it.id === id);
  const emptyOutfit = Rewards.emptyOutfit;
  const isUnlocked = (item, stars) => Rewards.isUnlocked(item, stars);

  /** Items unlocked by going from `before` to `after` stars (for the "you got…!" moment). */
  const newlyUnlocked = (before, after) => Rewards.newlyUnlocked(ITEMS, before, after);

  /** The next thing to win, or null when everything is unlocked. */
  const nextItem = (stars) => Rewards.nextPrize(ITEMS, stars);

  /** Put an item on (replacing whatever was in its slot) or, if it's on already, take it off. */
  const toggle = (outfit, id, stars) => Rewards.toggleOutfit(ITEMS, outfit, id, stars);

  /** Keep only known, unlocked items in the right slots (for loading saved progress). */
  const cleanOutfit = (outfit, stars) => Rewards.cleanOutfit(ITEMS, outfit, stars);

  /** What Bunny wears, for the cast to draw: { head: { emoji, dx, dy, s }, ... }. */
  const things = (outfit) => Rewards.outfitThings(ITEMS, outfit);

  const api = { SLOTS, ITEMS, itemById, emptyOutfit, isUnlocked, newlyUnlocked, nextItem, toggle, cleanOutfit, things };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NumberLineRewards = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
