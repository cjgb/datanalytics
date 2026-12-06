/**
 * Saved progress. Pure logic + an injectable storage (localStorage in the browser, a fake
 * in tests). Loading never throws: corrupt data falls back to a fresh save.
 *
 * Two kinds of stars:
 *   places[id].stars  the best rating of each place, ★ to ★★★ (unlocks the next place)
 *   stars             stars earned round by round, ⭐⭐ right first time, ⭐ after a mistake
 *                     (the counter in the top bar; they win Captain Pi's prizes)
 * `settings` is only read to carry settings over from before they were shared by all
 * games (see MA.settings).
 */
(function (FI) {
  'use strict';

  const SAVE_KEY = 'fraction-island-save-v2';
  const VERSION = 2;

  /** Places in the order they unlock. */
  const PLACE_ORDER = ['pizza', 'cake', 'harbor', 'potion', 'pirate'];

  const DEFAULT_SETTINGS = { voice: true, music: true, sfx: true };
  // Which narration voice: null = automatic, '__system__' = system default, or a voice id.
  const DEFAULT_VOICE_ID = null;

  /**
   * Stars from the number of rounds solved on the FIRST try.
   * With 6 rounds: 6 -> 3 stars, 4-5 -> 2, 3 -> 1, fewer -> 0 (no unlock, try again).
   * Clicking around until something is right therefore never earns a star.
   */
  function starsFor(perfect, total) {
    if (total <= 0) return 0;
    const ratio = perfect / total;
    if (ratio >= 1) return 3;
    if (ratio >= 2 / 3) return 2;
    if (ratio >= 1 / 2) return 1;
    return 0;
  }

  const emptyOutfit = () => ({ head: null, face: null, neck: null, hand: null });

  /** Captain Pi's outfit: known, won things only (see prizes.js, when it is loaded). */
  function cleanOutfit(raw, stars) {
    if (FI.prizes) return FI.prizes.clean(raw, stars);
    const out = emptyOutfit();
    if (raw && typeof raw === 'object') {
      for (const k of Object.keys(out)) if (typeof raw[k] === 'string' && raw[k].length <= 40) out[k] = raw[k];
    }
    return out;
  }

  function defaultSave() {
    const places = {};
    for (const id of PLACE_ORDER) places[id] = { stars: 0, plays: 0 };
    return {
      version: VERSION, places, stars: 0, outfit: emptyOutfit(), seenPrizes: 0,
      settings: { ...DEFAULT_SETTINGS, voiceId: DEFAULT_VOICE_ID }, unlockAll: false, seenIntro: false,
    };
  }

  /** Accept anything, return a valid save (unknown fields dropped, bad values fixed). */
  function sanitize(raw) {
    const save = defaultSave();
    if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return save;
    for (const id of PLACE_ORDER) {
      const p = raw.places && raw.places[id];
      if (p && typeof p === 'object') {
        const stars = Number(p.stars);
        const plays = Number(p.plays);
        save.places[id].stars = Number.isInteger(stars) ? Math.min(3, Math.max(0, stars)) : 0;
        save.places[id].plays = Number.isInteger(plays) && plays > 0 ? plays : 0;
      }
    }
    if (raw.settings && typeof raw.settings === 'object') {
      for (const k of Object.keys(DEFAULT_SETTINGS)) {
        if (typeof raw.settings[k] === 'boolean') save.settings[k] = raw.settings[k];
      }
      const vid = raw.settings.voiceId;
      if (typeof vid === 'string' && vid.length > 0 && vid.length <= 300) save.settings.voiceId = vid;
    }
    const earned = Number(raw.stars);
    // Saves from before stars were earned round by round: a perfect place (★★★, 6 rounds
    // right first time) would have earned 12, so every ★ counts as 4.
    save.stars = Number.isInteger(earned) && earned >= 0 ? Math.min(earned, 1e6) : 4 * totalStars(save);
    save.outfit = cleanOutfit(raw.outfit, save.stars);
    const seen = Number(raw.seenPrizes);
    save.seenPrizes = Number.isInteger(seen) && seen >= 0 ? Math.min(seen, 100) : 0;
    save.unlockAll = raw.unlockAll === true;
    save.seenIntro = raw.seenIntro === true;
    return save;
  }

  /** Stars earned in a round (a NEW save). */
  function addStars(save, n) {
    const next = sanitize(JSON.parse(JSON.stringify(save)));
    next.stars += Math.max(0, n | 0);
    return next;
  }

  function isUnlocked(save, placeId) {
    const i = PLACE_ORDER.indexOf(placeId);
    if (i < 0) return false;
    if (i === 0 || save.unlockAll) return true;
    return save.places[PLACE_ORDER[i - 1]].stars > 0;
  }

  function totalStars(save) {
    return PLACE_ORDER.reduce((sum, id) => sum + save.places[id].stars, 0);
  }

  /** The first unlocked place without stars (where Captain Pi suggests going next). */
  function nextPlace(save) {
    return PLACE_ORDER.find((id) => isUnlocked(save, id) && save.places[id].stars === 0) ?? null;
  }

  /**
   * Record a finished session. Returns a NEW save plus what changed:
   * { save, stars, best, improved, newlyUnlocked }
   */
  function recordResult(save, placeId, stars) {
    const before = save;
    const next = sanitize(JSON.parse(JSON.stringify(save)));
    const prev = next.places[placeId];
    next.places[placeId] = { stars: Math.max(prev.stars, stars), plays: prev.plays + 1 };
    const newlyUnlocked = PLACE_ORDER.filter((id) => !isUnlocked(before, id) && isUnlocked(next, id));
    return {
      save: next,
      stars,
      best: next.places[placeId].stars,
      improved: stars > prev.stars,
      newlyUnlocked,
    };
  }

  /** Storage wrapper: works with localStorage, a fake, or nothing (memory only). */
  function createStore(storage) {
    let memory = null;
    return {
      load() {
        try {
          const text = storage ? storage.getItem(SAVE_KEY) : memory;
          return sanitize(text ? JSON.parse(text) : null);
        } catch {
          return defaultSave();
        }
      },
      save(data) {
        const text = JSON.stringify(sanitize(data));
        try {
          if (storage) storage.setItem(SAVE_KEY, text);
          else memory = text;
        } catch {
          memory = text; // private mode / quota: keep playing, just don't persist
        }
      },
      clear() {
        try {
          if (storage) storage.removeItem(SAVE_KEY);
        } catch { /* ignore */ }
        memory = null;
      },
    };
  }

  FI.progress = {
    SAVE_KEY, VERSION, PLACE_ORDER, starsFor, defaultSave, sanitize, isUnlocked, totalStars,
    nextPlace, recordResult, createStore, addStars, emptyOutfit,
  };
})(globalThis.FI = globalThis.FI || {});
