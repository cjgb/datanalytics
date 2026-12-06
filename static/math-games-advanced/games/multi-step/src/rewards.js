/**
 * Atlas's hero gear: things to wear, won with stars at the same milestones as the prizes in
 * every Number Squad game. One thing per slot (head, face, neck, hand); what the child picked
 * is saved in progress.outfit. `at` fine-tunes where a thing sits on Atlas (drawing units, see
 * shared/cast.js). The wardrobe rules (what goes on by itself, what to draw) are shared:
 * wardrobe() in ../../shared/rewards.js.
 *
 * A classic <script> in the browser (global `MSRewards`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/rewards.js").Prize} Prize */
/** @typedef {import("../../../shared/rewards.js").Outfit} Outfit */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/rewards.js")} */
  const Rewards = typeof module === "object" && module.exports ? require("../../../shared/rewards.js") : globalThis.MA.rewards;

  /** In the order they unlock. `stars`: how many stars it takes. @type {Prize[]} */
  const ITEMS = [
    { id: "map", emoji: "🗺️", name: "mission map", slot: "hand", stars: 5, at: { s: 30 } },
    { id: "cap", emoji: "🧢", name: "planner's cap", slot: "head", stars: 15, at: { dy: 16, s: 40 } },
    { id: "compass", emoji: "🧭", name: "compass", slot: "neck", stars: 30, at: { dy: 2, s: 20 } },
    { id: "glasses", emoji: "👓", name: "reading glasses", slot: "face", stars: 50, at: { s: 32 } },
    { id: "clipboard", emoji: "📋", name: "clipboard", slot: "hand", stars: 75, at: { s: 28 } },
    { id: "shades", emoji: "🕶️", name: "shades", slot: "face", stars: 100, at: { s: 32 } },
    { id: "medal", emoji: "🏅", name: "gold medal", slot: "neck", stars: 140, at: { dy: 4, s: 24 } },
    { id: "helmet", emoji: "⛑️", name: "rescue helmet", slot: "head", stars: 180, at: { dy: 12, s: 40 } },
    { id: "trophy", emoji: "🏆", name: "trophy", slot: "hand", stars: 230, at: { s: 30 } },
    { id: "crown", emoji: "👑", name: "legend crown", slot: "head", stars: 300, at: { dy: 4, s: 34 } },
  ];

  const api = Rewards.wardrobe(ITEMS);

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSRewards = api; // browser
  }
})();
