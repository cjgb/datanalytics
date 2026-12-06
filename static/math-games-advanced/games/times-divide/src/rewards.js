/**
 * Echo's hero gear: things to wear, won with stars at the same milestones as the prizes in
 * every Number Squad game. One thing per slot (head, face, neck, hand); what the child picked
 * is saved in progress.outfit. `at` fine-tunes where a thing sits on Echo (drawing units, see
 * shared/cast.js). The wardrobe rules (what goes on by itself, what to draw) are shared:
 * wardrobe() in ../../shared/rewards.js.
 *
 * A classic <script> in the browser (global `TDRewards`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/rewards.js").Prize} Prize */
/** @typedef {import("../../../shared/rewards.js").Outfit} Outfit */

(function () {
  "use strict";

  /** @type {typeof import("../../../shared/rewards.js")} */
  const Rewards = typeof module === "object" && module.exports ? require("../../../shared/rewards.js") : globalThis.MA.rewards;

  /** In the order they unlock. `stars`: how many stars it takes. @type {Prize[]} */
  const ITEMS = [
    { id: "yoyo", emoji: "🪀", name: "echo yo-yo", slot: "hand", stars: 5, at: { s: 28 } },
    { id: "glasses", emoji: "👓", name: "smart glasses", slot: "face", stars: 15, at: { s: 32 } },
    { id: "badge", emoji: "📛", name: "squad name badge", slot: "neck", stars: 30, at: { dy: 12, s: 20 } },
    { id: "cap", emoji: "🧢", name: "squad cap", slot: "head", stars: 50, at: { dy: 16, s: 40 } },
    { id: "scope", emoji: "🔭", name: "super scope", slot: "hand", stars: 75, at: { s: 30 } },
    { id: "shades", emoji: "🕶️", name: "cool shades", slot: "face", stars: 100, at: { s: 32 } },
    { id: "rosette", emoji: "🏵️", name: "rosette", slot: "neck", stars: 140, at: { dy: 12, s: 22 } },
    { id: "tophat", emoji: "🎩", name: "magic hat", slot: "head", stars: 180, at: { dy: 6, s: 38 } },
    { id: "wand", emoji: "🪄", name: "copy wand", slot: "hand", stars: 230, at: { s: 30 } },
    { id: "crown", emoji: "👑", name: "legend crown", slot: "head", stars: 300, at: { dy: 4, s: 34 } },
  ];

  const api = Rewards.wardrobe(ITEMS);

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDRewards = api; // browser
  }
})();
