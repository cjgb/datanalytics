/**
 * Settings shared by every game: sound effects, music, read-aloud voice on/off, and which
 * voice (chosen by a grown-up). Switch the music off in one game and it is off in all of
 * them, also in games already open in other tabs (the "storage" event keeps them in step).
 *
 *   MA.settings.get()                  { sfx, music, voice, voiceId }
 *   MA.settings.set({ music: false })
 *   MA.settings.onChange(fn)           fn(settings), after any change (here or in another tab)
 *   MA.settings.adopt(old)             first run only: take the game's settings from before
 *
 * Saved in localStorage under KEY. Never throws: with no storage it just doesn't persist.
 * Plain browser script: adds MA.settings to the global MA namespace; loadable with require().
 */
(function (root) {
  'use strict';

  const KEY = 'math-adventures-settings';
  const DEFAULTS = Object.freeze({ sfx: true, music: true, voice: true, voiceId: null });

  /** Accept anything, return valid settings (unknown fields dropped, bad values fixed). */
  function sanitize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    for (const k of ['sfx', 'music', 'voice']) if (typeof raw[k] === 'boolean') out[k] = raw[k];
    const id = raw.voiceId;
    if (typeof id === 'string' && id.length > 0 && id.length <= 300) out.voiceId = id;
    return out;
  }

  /** A settings store over `storage` (localStorage, a fake, or null for memory only). */
  function createStore(storage) {
    let saved = false; // were settings ever saved (by any game)?
    let current = read();
    const listeners = new Set();

    function read() {
      try {
        const text = storage ? storage.getItem(KEY) : null;
        saved = text !== null && text !== undefined;
        return sanitize(text ? JSON.parse(text) : null);
      } catch {
        return { ...DEFAULTS };
      }
    }

    function write() {
      try {
        if (storage) storage.setItem(KEY, JSON.stringify(current));
        saved = true;
      } catch { /* private mode / quota: keep the settings for this page only */ }
    }

    function emit() {
      const copy = { ...current };
      listeners.forEach((fn) => { try { fn(copy); } catch { /* a listener must not break the others */ } });
    }

    return {
      KEY,
      get: () => ({ ...current }),
      set(patch) {
        const next = sanitize({ ...current, ...patch });
        const changed = Object.keys(next).some((k) => next[k] !== current[k]);
        current = next;
        write();
        if (changed) emit();
        return { ...current };
      },
      /** A game's own settings from before they were shared: used only if none were ever saved. */
      adopt(old) {
        if (saved || !old || typeof old !== 'object') return false;
        current = sanitize({ ...current, ...old });
        write();
        emit();
        return true;
      },
      /** Another tab changed the settings: take them over. */
      reload() {
        const next = read();
        if (Object.keys(next).some((k) => next[k] !== current[k])) {
          current = next;
          emit();
        }
      },
      onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    };
  }

  function safeLocalStorage() {
    try {
      const ls = root.localStorage;
      ls.getItem(KEY);
      return ls;
    } catch {
      return null;
    }
  }

  const api = { KEY, DEFAULTS, sanitize, createStore };
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    const store = createStore(safeLocalStorage());
    if (root.addEventListener) root.addEventListener('storage', (e) => { if (!e.key || e.key === KEY) store.reload(); });
    (root.MA = root.MA || {}).settings = Object.assign(store, { DEFAULTS, sanitize, createStore });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
