/**
 * Zoom's hero gear: things to wear, won with stars at the same milestones as the prizes in
 * every Number Squad game. One thing per slot (head, face, neck, hand); what the child picked
 * is saved in progress.outfit. `at` fine-tunes where a thing sits on Zoom (drawing units, see
 * shared/cast.js). The wardrobe rules (what goes on by itself, what to draw) are shared:
 * wardrobe() in ../../shared/rewards.js.
 *
 * A classic <script> in the browser (global `ESRewards`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/rewards.js").Prize} Prize */
/** @typedef {import("../../../shared/rewards.js").Outfit} Outfit */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/rewards.js")} */
  const Rewards = typeof module === "object" && module.exports ? require("../../../shared/rewards.js") : globalThis.MA.rewards;

  /** In the order they unlock. `stars`: how many stars it takes. @type {Prize[]} */
  const ITEMS = [
    { id: "magnifier", emoji: "🔍", name: "magnifier", slot: "hand", stars: 5, at: { s: 28 } },
    { id: "bow", emoji: "🎀", name: "hair bow", slot: "head", stars: 15, at: { dx: 16, dy: 14, s: 24 } },
    { id: "charm", emoji: "🧿", name: "lucky charm", slot: "neck", stars: 30, at: { dy: 2, s: 18 } },
    { id: "sunhat", emoji: "👒", name: "sun hat", slot: "head", stars: 50, at: { dy: 10, s: 40 } },
    { id: "telescope", emoji: "🔭", name: "telescope", slot: "hand", stars: 75, at: { s: 30 } },
    { id: "shades", emoji: "🕶️", name: "star shades", slot: "face", stars: 100, at: { s: 32 } },
    { id: "medal", emoji: "🥇", name: "first-place medal", slot: "neck", stars: 140, at: { dy: 4, s: 22 } },
    { id: "glasses", emoji: "🥽", name: "zoom goggles", slot: "face", stars: 180, at: { s: 32 } },
    { id: "globe", emoji: "🌍", name: "globe", slot: "hand", stars: 230, at: { s: 28 } },
    { id: "crown", emoji: "👑", name: "legend crown", slot: "head", stars: 300, at: { dy: 4, s: 34 } },
  ];

  const api = Rewards.wardrobe(ITEMS);

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESRewards = api; // browser
  }
})();
