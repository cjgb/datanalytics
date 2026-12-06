/**
 * Settings shared by every Number Squad game. There is one: sound effects on or off (the
 * games have no music and no read-aloud). Switch the sounds off in one game and they are off
 * in all of them, also in games already open in other tabs (the "storage" event keeps them
 * in step).
 *
 *   MA.settings.get()                  { sfx }
 *   MA.settings.set({ sfx: false })
 *   MA.settings.onChange(fn)           fn(settings), after any change (here or in another tab)
 *
 * Saved in localStorage under KEY. Never throws: with no storage it just doesn't persist.
 * Plain browser script: adds MA.settings to the global MA namespace; loadable with require().
 */
(function (root) {
  'use strict';

  const KEY = 'number-squad-settings';
  const DEFAULTS = Object.freeze({ sfx: true });

  /** Accept anything, return valid settings (unknown fields dropped, bad values fixed). */
  function sanitize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.sfx === 'boolean') out.sfx = raw.sfx;
    return out;
  }

  /** A settings store over `storage` (localStorage, a fake, or null for memory only). */
  function createStore(storage) {
    let current = read();
    const listeners = new Set();

    function read() {
      try {
        const text = storage ? storage.getItem(KEY) : null;
        return sanitize(text ? JSON.parse(text) : null);
      } catch {
        return { ...DEFAULTS };
      }
    }

    function write() {
      try {
        if (storage) storage.setItem(KEY, JSON.stringify(current));
      } catch { /* private mode / quota: keep the settings for this page only */ }
    }

    function emit() {
      const copy = { ...current };
      listeners.forEach((fn) => { try { fn(copy); } catch { /* a listener must not break the others */ } });
    }

    const changed = (next) => Object.keys(next).some((k) => next[k] !== current[k]);

    return {
      KEY,
      get: () => ({ ...current }),
      set(patch) {
        const next = sanitize({ ...current, ...patch });
        const news = changed(next);
        current = next;
        write();
        if (news) emit();
        return { ...current };
      },
      /** Another tab changed the settings: take them over. */
      reload() {
        const next = read();
        if (changed(next)) {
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
