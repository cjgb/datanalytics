/**
 * Numbers, the same in every Number Squad game: seeded randomness (the same seed always
 * deals the same problem), writing numbers the way the games show them ("4,586", "€24.99",
 * "250 km"), and reading what the child types.
 *
 * Amounts of money are whole numbers of cents everywhere (no rounding errors): €24.99 is 2499.
 * A game with arithmetic of its own (column sums, rounding…) adds it in its src/numbers.js,
 * on top of these.
 *
 * Pure logic (no DOM). Plain browser script: adds MA.numbers to the global MA namespace;
 * loadable with require(). Types are JSDoc comments (checked by `npm run check`).
 */
/** @typedef {"count" | "money" | "km"} Unit */
/** @typedef {() => number} Rng  random numbers in [0, 1) */
/**
 * What the child typed, read (see parseAnswer):
 * @typedef {{ ok: true, value: number }
 *   | { ok: false, reason: "empty" | "not-a-number" | "cents" }
 *   | { ok: false, reason: "decimal", decimal: number }} Parsed
 */

(function (root) {
  "use strict";

  // ---------------------------------------------------------------- seeded randomness

  /** FNV-1a hash of a string: a seed. @param {string} str */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /** Small, fast seeded generator. @param {number} seed @returns {Rng} */
  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Random numbers from a text seed ("to1000:12"): the same seed, the same numbers. @param {string} seed */
  const rngFrom = (seed) => mulberry32(hash(seed));

  /** Whole number in [lo, hi]. @param {Rng} rng @param {number} lo @param {number} hi */
  const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

  /** @template T @param {Rng} rng @param {readonly T[]} list @returns {T} */
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];

  /** A shuffled copy. @template T @param {Rng} rng @param {readonly T[]} list @returns {T[]} */
  function shuffle(rng, list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // ---------------------------------------------------------------- writing numbers

  /** 4586 -> "4,586" (whole numbers). @param {number} n */
  function grouped(n) {
    const s = String(Math.abs(Math.trunc(n)));
    return (n < 0 ? "−" : "") + s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  /** Cents as euros: 2499 -> "€24.99", 2500 -> "€25" (whole euros without ".00"). @param {number} cents */
  function euros(cents) {
    const sign = cents < 0 ? "−" : "";
    const c = Math.abs(cents);
    const whole = Math.floor(c / 100);
    const rest = c % 100;
    return `${sign}€${grouped(whole)}${rest ? "." + String(rest).padStart(2, "0") : ""}`;
  }

  /** An amount as the game shows it: "4,586", "€24.99", "2,450 km". @param {number} n @param {Unit} unit */
  function format(n, unit) {
    if (unit === "money") return euros(n);
    if (unit === "km") return `${grouped(n)} km`;
    return grouped(n);
  }

  /** The number alone, for a calculation ("€24.99" stays, km drop their unit). @param {number} n @param {Unit} unit */
  const formatBare = (n, unit) => (unit === "money" ? euros(n) : grouped(n));

  // ---------------------------------------------------------------- reading answers

  /**
   * What the child typed, as a value in the unit's base (cents for money). Forgiving: spaces,
   * "€", "km", thousands commas ("4,586"), a decimal comma for cents ("12,50") all work.
   * Money may have up to two decimals. A whole number was asked for otherwise: a number with
   * a decimal point ("3.25", like a calculator shows for 130 ÷ 40) comes back as reason
   * "decimal", with its value, for the game to decide: a mistake worth explaining (3.25 buses),
   * an estimate (about 13.5 pages), or just a nudge to type a whole number.
   * @param {string} text
   * @param {Unit} unit
   * @returns {Parsed}
   */
  function parseAnswer(text, unit) {
    let s = String(text || "").trim().toLowerCase()
      .replace(/euros?|eur|€|kilometres?|kilometers?|km/g, "")
      .replace(/[\s\u00a0\u202f']/g, "");
    if (s === "") return { ok: false, reason: "empty" };
    if (s.startsWith("−") || s.startsWith("-")) return { ok: false, reason: "not-a-number" };
    if (unit === "money") {
      // "12.505": three digits after a final point are a slip in the cents, not thousands
      if (/\.\d{3,}$/.test(s) && !/,/.test(s)) return { ok: false, reason: "cents" };
      // "12,50" or "12,5": a decimal comma (no thousands group of three after it)
      const m = s.match(/^(\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,](\d{1,2}))?$/);
      if (!m) {
        if (/^\d+[.,]\d{3,}$/.test(s)) return { ok: false, reason: "cents" };
        return { ok: false, reason: "not-a-number" };
      }
      const whole = Number(m[1].replace(/[.,]/g, ""));
      const cents = m[2] === undefined ? 0 : Number(m[2].padEnd(2, "0"));
      return { ok: true, value: whole * 100 + cents };
    }
    // whole numbers: "4586", "4,586", "4.586" (a European thousands point)
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, "");
    // a decimal, like a calculator shows: "3.25", "8,3"
    const dec = s.match(/^(\d+)[.,](\d{1,2}|\d{4,})$/);
    if (dec) return { ok: false, reason: "decimal", decimal: Number(`${dec[1]}.${dec[2]}`) };
    if (!/^\d+$/.test(s)) return { ok: false, reason: "not-a-number" };
    return { ok: true, value: Number(s) };
  }

  const api = { hash, mulberry32, rngFrom, int, pick, shuffle, grouped, euros, format, formatBare, parseAnswer };

  if (typeof module === "object" && module.exports) module.exports = api;
  else {
    const g = /** @type {{ MA?: Record<string, unknown> }} */ (/** @type {unknown} */ (root));
    (g.MA || (g.MA = {})).numbers = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
