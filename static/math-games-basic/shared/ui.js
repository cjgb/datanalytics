/**
 * Pieces of screen that look and work the same in every game (styled by house.css):
 *
 *   MA.ui.soundControls({ voiceLabel })   🗣️ 🎵 🔔 toggles, bound to MA.settings
 *   MA.ui.starsPill()                     ⭐ 12   the game's star counter
 *   MA.ui.prizeButton()                   🎁 with a red dot while a new prize is waiting
 *   MA.ui.prizeBox({ ... })               the prize box: every prize, how far to the next one
 *   MA.ui.announcePrize(items, button)    "🎁 New prize: 🎀 Bow!" (toast, sound, red dot)
 *   MA.ui.toast(text)                     a short message at the top of the screen
 *   MA.ui.dialog({ title, body, ... })    a pop-up in the house style
 *   MA.ui.voiceHelp()                     what to do when the browser has no voices
 *
 * Plain browser script: adds MA.ui to the global MA namespace. Needs MA.settings; uses
 * MA.speech, MA.audio and MA.rewards when they are loaded.
 */
(function (root) {
  'use strict';

  const MA = (root.MA = root.MA || {});

  /** h('button', { class: 'btn', on: { click } }, 'Label'): a small element builder. */
  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
        else if (k === 'class') node.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else if (k === 'style' && typeof v === 'object') {
          for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? node.style.setProperty(sk, sv) : (node.style[sk] = sv);
        } else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  const tap = () => { if (MA.audio) MA.audio.sfx.tap(); };

  // ------------------------------------------------------------------ 🗣️ 🎵 🔔

  /**
   * The three sound toggles, the same in every game (and shared: off in one game, off in all).
   * `voiceLabel`: what the 🗣️ button is called ("Bunny's voice"). `problemLabel`: its name when
   * the browser has no voices; then a click calls `onVoiceProblem` (default: MA.ui.voiceHelp).
   * Returns { voice, music, sfx, buttons: [voice, music, sfx], destroy }.
   */
  function soundControls({
    voiceLabel = 'Read aloud',
    problemLabel = 'Read aloud does not work in this browser: click for help',
    onVoiceProblem = () => voiceHelp(),
  } = {}) {
    const problem = () => MA.settings.get().voice && MA.speech && (MA.speech.status === 'no-voices' || MA.speech.status === 'unsupported');
    const make = (key, icon, label) => {
      const b = h('button', { type: 'button', class: 'top-toggle', title: label, 'aria-label': label, dataset: { setting: key } }, icon);
      b.addEventListener('click', () => {
        tap();
        if (key === 'voice' && problem()) { onVoiceProblem(); return; }
        const s = MA.settings.get();
        MA.settings.set({ [key]: !s[key] });
        if (key === 'voice' && !s.voice && MA.speech) MA.speech.say('Reading aloud is on');
      });
      return b;
    };
    const voice = make('voice', '🗣️', voiceLabel);
    const music = make('music', '🎵', 'Music');
    const sfx = make('sfx', '🔔', 'Sound effects');
    const render = () => {
      const s = MA.settings.get();
      for (const [k, b] of [['voice', voice], ['music', music], ['sfx', sfx]]) {
        b.classList.toggle('is-off', !s[k]);
        b.setAttribute('aria-pressed', String(!!s[k]));
      }
      const p = problem();
      voice.classList.toggle('has-problem', !!p);
      voice.title = p ? problemLabel : voiceLabel;
      voice.setAttribute('aria-label', p ? problemLabel : voiceLabel);
    };
    render();
    const offSettings = MA.settings.onChange(render);
    const offStatus = MA.speech ? MA.speech.onStatus(render) : () => {};
    return { voice, music, sfx, buttons: [voice, music, sfx], render, destroy() { offSettings(); offStatus(); } };
  }

  // ------------------------------------------------------------------ ⭐ and 🎁

  /** The star counter: { el, count, set(n, { bump }) }. */
  function starsPill({ title = 'Stars' } = {}) {
    const count = h('span', { class: 'stars-count' }, '0');
    const el = h('div', { class: 'stars-pill', title, role: 'status', 'aria-label': `${title}: 0` }, '⭐ ', count);
    let shown = 0;
    return {
      el,
      count,
      get value() { return shown; },
      set(n, { bump = false } = {}) {
        shown = n;
        count.textContent = String(n);
        el.setAttribute('aria-label', `${title}: ${n}`);
        if (bump) {
          el.classList.remove('bump');
          void el.offsetWidth;
          el.classList.add('bump');
        }
      },
    };
  }

  /** The 🎁 button: { el, setNew(on), wiggle() }. */
  function prizeButton({ label = 'Prizes' } = {}) {
    const dot = h('span', { class: 'new-dot', hidden: true });
    const el = h('button', { type: 'button', class: 'top-toggle prize-btn', title: label, 'aria-label': label }, '🎁', dot);
    return {
      el,
      setNew(on) {
        dot.hidden = !on;
        el.classList.toggle('has-news', !!on);
        el.setAttribute('aria-label', on ? `${label} (something new!)` : label);
      },
      get hasNew() { return !dot.hidden; },
      wiggle() {
        el.classList.remove('wiggle');
        void el.offsetWidth;
        el.classList.add('wiggle');
      },
    };
  }

  /**
   * The prize box. Options:
   *   title       "🎁 Bunny's prizes"
   *   hero        an element shown beside the title (e.g. the character wearing its things)
   *   items       [{ id, emoji, name, stars, preview?: () => Element }]
   *   stars       how many stars the child has
   *   isOn(item)  is it in use (worn / chosen)?
   *   onPick(item) the child tapped an open prize (put it on, take it off, use it)
   *   onLocked(item) the child tapped a locked one
   *   words       { on: 'Wearing it', open: 'Tap to wear', note: '…' }
   *   onClose()
   * Returns { el, refresh(stars), close }.
   */
  function prizeBox({ title, hero = null, items, stars, isOn = () => false, onPick = () => {}, onLocked = () => {},
    words = {}, doneLabel = 'Back to the game ▶', onClose = () => {} }) {
    const W = { on: 'Wearing it', open: 'Tap to wear', ...words };
    const R = MA.rewards;
    let have = stars;
    const note = h('p', { class: 'prize-note', 'aria-live': 'polite' });
    const barFill = h('span', { class: 'prize-bar-fill' });
    const bar = h('div', { class: 'prize-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, barFill);
    const next = h('span', { class: 'prize-next' });
    const grid = h('div', { class: 'prize-grid' });
    const done = h('button', { type: 'button', class: 'btn btn-primary btn-big prize-done' }, doneLabel);
    const closeX = h('button', { type: 'button', class: 'dialog-close', 'aria-label': 'Close', title: 'Close' }, '✕');
    const titleEl = h('h2', { class: 'dialog-title', id: 'prize-title' }, title);
    const dialog = h('div', { class: 'ma-dialog prize-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'prize-title' },
      closeX,
      h('div', { class: 'prize-head' }, hero && h('div', { class: 'prize-hero' }, hero),
        h('div', { class: 'prize-head-text' }, titleEl, h('div', { class: 'prize-progress' }, h('span', { class: 'prize-have' }, '⭐ ', h('b', null, '')), bar, next), note)),
      grid,
      h('div', { class: 'dialog-actions' }, done));
    const el = h('div', { class: 'ma-overlay prize-overlay' }, dialog);
    const haveEl = dialog.querySelector('.prize-have b');

    function render() {
      haveEl.textContent = String(have);
      const p = R.progressTo(items, have);
      barFill.style.width = `${Math.round(p.fraction * 100)}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(p.fraction * 100)));
      bar.setAttribute('aria-label', p.next ? `${p.left} more stars for the ${p.next.name}` : 'Every prize won');
      next.textContent = p.next ? `${p.next.emoji} at ⭐ ${p.next.stars}` : '🎉 All won!';
      note.textContent = W.note || (p.next ? `${p.left} more ${p.left === 1 ? 'star' : 'stars'} for the ${p.next.name}!` : 'You won every prize! 🎉');
      grid.replaceChildren(...items.map((it) => {
        const open = R.isUnlocked(it, have);
        const on = open && isOn(it);
        const art = h('span', { class: 'prize-art' }, it.preview ? it.preview(open) : it.emoji);
        const state = h('span', { class: 'prize-state' }, !open ? `🔒 ⭐ ${it.stars}` : on ? `✓ ${W.on}` : W.open);
        const b = h('button', {
          type: 'button',
          class: ['prize', open ? 'is-open' : 'is-locked', on && 'is-on'],
          dataset: { prize: it.id },
          'aria-pressed': open ? String(on) : null,
          'aria-label': open ? `${it.name}${on ? `, ${W.on.toLowerCase()}` : ''}` : `${it.name}: needs ${it.stars} stars`,
        }, art, h('span', { class: 'prize-name' }, it.name), state);
        b.addEventListener('click', () => {
          if (!open) {
            onLocked(it);
            note.textContent = `Collect ${it.stars} stars to get the ${it.name}!`;
            return;
          }
          tap();
          onPick(it);
          render();
        });
        return b;
      }));
    }

    const previous = document.activeElement;
    function close() {
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      onClose();
      if (previous && previous.focus) previous.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }
    done.addEventListener('click', () => { tap(); close(); });
    closeX.addEventListener('click', () => { tap(); close(); });
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    document.addEventListener('keydown', onKey, true);

    render();
    document.body.append(el);
    done.focus({ preventScroll: true });
    return { el, close, refresh(stars2) { if (typeof stars2 === 'number') have = stars2; render(); }, setNote(t) { note.textContent = t; } };
  }

  /** "🎁 New prize: 🎀 Bow! Tap 🎁 to see it." with a sound, and the 🎁 button lights up. */
  function announcePrize(newItems, button) {
    if (!newItems || !newItems.length) return;
    const last = newItems[newItems.length - 1];
    if (MA.audio) setTimeout(() => MA.audio.sfx.unlock(), 400);
    if (button) { button.setNew(true); button.wiggle(); }
    toast(`New prize: ${last.emoji} ${last.name}! Tap 🎁 to see it.`, { icon: '🎁', className: 'toast-prize' });
  }

  // ------------------------------------------------------------------ messages and pop-ups

  /** A short message at the top of the screen that goes away by itself. */
  function toast(text, { icon = '', ms = 4200, className = '' } = {}) {
    let box = document.getElementById('ma-toasts');
    if (!box) {
      box = h('div', { id: 'ma-toasts', class: 'ma-toasts', role: 'status', 'aria-live': 'polite' });
      document.body.append(box);
    }
    const t = h('div', { class: ['ma-toast', className] }, icon && h('span', { class: 'toast-icon' }, icon), h('span', null, text));
    box.append(t);
    // a message, not an animation: even a game's fast test mode keeps it up long enough to read
    const speed = Math.max(MA.fx ? MA.fx.speed : 1, 0.35);
    setTimeout(() => {
      t.classList.add('is-leaving');
      setTimeout(() => t.remove(), 400 * speed);
    }, ms * speed);
    return t;
  }

  /**
   * A pop-up in the house style. `body`: nodes; `buttons`: [{ label, primary, run }].
   * Escape, ✕ and clicking outside close it (unless `modal`). Returns { el, dialog, close }.
   */
  function dialog({ title, body = [], buttons = [{ label: 'OK', primary: true }], label, className = '', modal = false, onClose = () => {} }) {
    const id = `dlg-${Math.random().toString(36).slice(2, 8)}`;
    const closeX = !modal && h('button', { type: 'button', class: 'dialog-close', 'aria-label': 'Close', title: 'Close' }, '✕');
    const actions = h('div', { class: 'dialog-actions' });
    const box = h('div', { class: ['ma-dialog', className], role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, 'aria-label': label || null },
      closeX, h('h2', { class: 'dialog-title', id }, title), h('div', { class: 'dialog-body' }, body), actions);
    const el = h('div', { class: 'ma-overlay' }, box);
    const previous = document.activeElement;
    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      onClose();
      if (previous && previous.focus) previous.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape' && !modal) { e.preventDefault(); e.stopPropagation(); close(); }
    }
    for (const b of buttons) {
      const btn = h('button', { type: 'button', class: ['btn', b.primary ? 'btn-primary' : '', b.className] }, b.label);
      btn.addEventListener('click', () => { tap(); if (b.run) b.run(); if (b.keepOpen !== true) close(); });
      actions.append(btn);
    }
    if (closeX) closeX.addEventListener('click', () => { tap(); close(); });
    if (!modal) el.addEventListener('click', (e) => { if (e.target === el) close(); });
    document.addEventListener('keydown', onKey, true);
    document.body.append(el);
    const first = actions.querySelector('button');
    if (first) first.focus({ preventScroll: true });
    return { el, dialog: box, close };
  }

  /** The browser has no speech voices: what a grown-up can do. */
  function voiceHelp() {
    return dialog({
      title: '🗣️ Reading aloud',
      label: 'Reading aloud',
      className: 'voice-help',
      body: [
        h('div', { class: 'gu-warning', role: 'status' },
          h('p', null, h('b', null, '⚠️ This browser has no speech voices, so the games cannot read aloud.'),
            ' Everything is still written on screen.'),
          h('ul', null,
            h('li', null, h('b', null, 'Linux, Brave or Chromium: '), 'start the browser with ',
              h('code', null, '--enable-speech-dispatcher'), ' (for example ', h('code', null, 'brave --enable-speech-dispatcher'),
              '). It will then use your system voice, the same one you hear with ', h('code', null, 'spd-say'), '.'),
            h('li', null, 'Or play in Firefox, Chrome or Edge.'))),
      ],
      buttons: [{ label: 'OK', primary: true }],
    });
  }

  MA.ui = { h, soundControls, starsPill, prizeButton, prizeBox, announcePrize, toast, dialog, voiceHelp };
})(typeof globalThis !== 'undefined' ? globalThis : this);
