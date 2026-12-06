/** Grown-ups panel: settings, what each place teaches, reset / unlock. */
(function (FI) {
  'use strict';

  const { h } = FI.dom;

  /**
   * The narration voice: picker + Test, or an explanation when the browser has none.
   * Rebuilt whenever the browser's voice list or status changes.
   */
  function voiceSection() {
    const el = h('div', { class: 'gu-voice', id: 'gu-voice' });
    const render = () => {
      const status = FI.speech.status;
      if (status === 'checking') {
        el.replaceChildren(h('p', null, '⏳ Looking for the voices on this computer…'));
        return;
      }
      if (status === 'no-voices' || status === 'unsupported') {
        el.replaceChildren(h('div', { class: 'gu-warning', role: 'status' },
          h('p', null, h('b', null, '⚠️ This browser has no speech voices, so Captain Pi cannot talk.'),
            ' Everything is still written on screen.'),
          h('ul', null,
            h('li', null, h('b', null, 'Linux, Brave or Chromium: '), 'start the browser with ',
              h('code', null, '--enable-speech-dispatcher'),
              ' (for example ', h('code', null, 'brave --enable-speech-dispatcher'),
              '). It will then use your system voice, the same one you hear with ', h('code', null, 'spd-say'), '.'),
            h('li', null, 'Or play in Firefox, Chrome or Edge.'))));
        return;
      }
      const options = FI.speech.voiceOptions();
      const current = FI.app.settings.voiceId || '';
      const select = h('select', {
        class: 'gu-select',
        'aria-label': 'Voice',
        on: {
          change: (e) => {
            FI.app.setVoice(e.target.value || null);
            FI.speech.test();
          },
        },
      }, options.map((o) => h('option', { value: o.id, selected: o.id === current }, o.label)));
      const test = h('button', { class: 'btn btn-small btn-secondary', on: { click: () => FI.speech.test() } }, '🔊 Test');
      el.replaceChildren(
        h('div', { class: 'gu-voice-row' }, select, test),
        h('details', { class: 'gu-tips' },
          h('summary', null, 'Does the voice sound robotic?'),
          h('p', null, 'The voice comes from your computer, not from the game. Try the list above, or:'),
          h('ul', null,
            h('li', null, h('b', null, 'Microsoft Edge'), ' has free, very natural voices (named "… Online (Natural)").'),
            h('li', null, h('b', null, 'Mac: '), 'System Settings → Accessibility → Spoken Content → System voice → Manage Voices, and download a "Premium" or "Enhanced" English voice.'),
            h('li', null, h('b', null, 'Linux: '), 'voices come from speech-dispatcher. "System default voice" uses the same voice as ',
              h('code', null, 'spd-say'), '. A neural engine such as Piper sounds much better than eSpeak.'))));
    };
    render();
    const unsubscribe = FI.speech.onStatus(render);
    return { el, destroy: unsubscribe };
  }

  function open({ focus } = {}) {
    const save = FI.app.save;
    let confirmReset = false;
    const voice = voiceSection();

    const toggle = (key, label) => {
      const input = h('input', {
        type: 'checkbox',
        checked: FI.app.settings[key],
        on: { change: (e) => FI.app.setSetting(key, e.target.checked) },
      });
      return h('label', { class: 'gu-toggle' }, input, h('span', null, label));
    };

    const resetBtn = h('button', {
      class: 'btn btn-danger btn-small',
      on: {
        click: () => {
          if (!confirmReset) {
            confirmReset = true;
            resetBtn.textContent = 'Really erase all stars? Click again';
            return;
          }
          FI.app.resetProgress();
          close();
        },
      },
    }, 'Reset all progress');

    const unlock = h('label', { class: 'gu-toggle' },
      h('input', { type: 'checkbox', checked: save.unlockAll, on: { change: (e) => FI.app.setUnlockAll(e.target.checked) } }),
      h('span', null, 'Open every place (skip the unlocking)'));

    const rows = FI.places.list.map((p) => h('tr', null,
      h('td', null, `${p.icon} ${p.name}`),
      h('td', null, p.skill),
      h('td', { class: 'gu-stars' }, '★'.repeat(save.places[p.id].stars) + '☆'.repeat(3 - save.places[p.id].stars))));

    const panel = h('div', { class: 'gu-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Grown-ups' },
      h('button', { class: 'gu-close', 'aria-label': 'Close', on: { click: () => close() } }, '✕'),
      h('h2', null, '👨‍👩‍👧 For grown-ups'),
      h('p', null, 'Fraction Island teaches fractions the way children really learn them: ',
        h('b', null, 'pictures and actions first, numbers second'),
        '. Kids cut pizzas, re-cut cakes, race boats on a number line and pour potions before they ever compute.'),
      h('h3', null, 'Sound'),
      h('p', { class: 'gu-small' }, 'These settings are shared by all the Math Adventures games.'),
      h('div', { class: 'gu-toggles' },
        toggle('voice', '🗣️ Captain Pi reads everything aloud'),
        toggle('music', '🎵 Music'),
        toggle('sfx', '🔔 Sound effects')),
      h('h3', null, "Captain Pi's voice"),
      voice.el,
      h('h3', null, 'What each place teaches'),
      h('table', { class: 'gu-table' }, h('tbody', null, rows)),
      h('h3', null, 'How stars work'),
      h('p', null, 'Each visit has 6 puzzles. Only answers right on the ', h('b', null, 'first try'),
        ' count: 3 right = ★, 4 = ★★, all 6 = ★★★. One star opens the next place. After two mistakes Captain Pi explains the specific mistake and can show the answer, so guessing never earns stars.'),
      h('p', null, 'Every solved puzzle also earns stars for the counter at the top, as in all the Math Adventures games: ',
        '⭐⭐ right first time, ⭐ after a mistake, none when Captain Pi showed the answer. They win things for Captain Pi to wear (🎁).'),
      h('h3', null, 'Progress'),
      h('div', { class: 'gu-toggles' }, unlock),
      h('div', { class: 'gu-actions' }, resetBtn),
      h('p', { class: 'gu-small' }, 'Progress is saved in this browser only. Nothing is sent anywhere. Resetting erases Fraction Island\'s stars and prizes only.'));

    const overlay = h('div', { class: 'overlay gu-overlay', on: { click: (e) => { if (e.target === overlay) close(); } } }, panel);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    document.body.append(overlay);
    if (focus === 'voice') {
      voice.el.scrollIntoView({ block: 'center' });
      (voice.el.querySelector('select, button') || panel.querySelector('.gu-close')).focus();
    } else {
      panel.querySelector('.gu-close').focus();
    }

    function close() {
      document.removeEventListener('keydown', onKey);
      voice.destroy();
      overlay.remove();
    }
    return { close };
  }

  FI.screens = FI.screens || {};
  FI.screens.grownups = open;
})(globalThis.FI = globalThis.FI || {});
