/**
 * App shell: top bar, navigation between screens, saved progress, stars and prizes.
 * Sound, music and voice settings are shared by all the games (MA.settings).
 */
(function (FI) {
  'use strict';

  const { h } = FI.dom;
  const MA = globalThis.MA;

  function safeLocalStorage() {
    try {
      const ls = globalThis.localStorage;
      ls.getItem('x');
      return ls;
    } catch {
      return null; // e.g. disabled storage: play without saving
    }
  }

  const store = FI.progress.createStore(safeLocalStorage());
  const seed = FI.config.seed ?? FI.rng.randomSeed();
  let save = store.load();
  // Settings used to be Fraction Island's own: the first time, carry them over.
  MA.settings.adopt(save.settings);
  let current = null;
  let currentName = null;
  let pendingUnlocks = [];

  const screenRoot = document.getElementById('screen');

  /** Does this browser have no voices at all? Then the 🗣️ button shows a warning. */
  function voiceProblem() {
    return MA.settings.get().voice && (FI.speech.status === 'no-voices' || FI.speech.status === 'unsupported');
  }

  const controls = MA.ui.soundControls({
    voiceLabel: 'Captain Pi\'s voice',
    problemLabel: 'Captain Pi can\'t talk in this browser: click for help',
    // No voices in this browser: toggling is pointless, show the explanation instead.
    onVoiceProblem: () => FI.screens.grownups({ focus: 'voice' }),
  });
  const starsPill = MA.ui.starsPill();
  const prizeButton = MA.ui.prizeButton({ label: 'Captain Pi\'s prizes' });
  prizeButton.el.addEventListener('click', () => { FI.audio.sfx.tap(); openPrizes(); });

  const topbar = h('header', { class: 'topbar' },
    h('button', { class: 'brand', title: 'Island map', on: { click: () => { FI.audio.sfx.tap(); FI.app.go('map'); } } },
      h('span', { class: 'brand-icon' }, '🏝️'), h('span', { class: 'brand-name' }, 'Fraction Island')),
    h('div', { class: 'topbar-right' },
      starsPill.el,
      prizeButton.el,
      ...controls.buttons,
      h('button', { class: 'top-toggle top-grownups', title: 'For grown-ups', 'aria-label': 'For grown-ups', on: { click: () => FI.screens.grownups() } }, '⚙️')));
  document.getElementById('app').prepend(topbar);

  function updateStars(bump = false) {
    starsPill.set(save.stars, { bump });
  }

  function persist() {
    store.save(save);
    updateStars();
  }

  /** Put Pi's outfit on every Pi on screen. */
  function dressPi() {
    MA.cast.dress('pi', FI.prizes.things(save.outfit));
  }

  // ---------- prizes ----------

  let prizeBox = null;
  /** Prizes won so far; the 🎁 button has a red dot while some of them are not seen yet. */
  const prizesWon = () => FI.prizes.PRIZES.filter((p) => p.stars <= save.stars).length;

  function openPrizes() {
    prizeButton.setNew(false);
    save.seenPrizes = prizesWon();
    persist();
    const hero = MA.cast.create('pi', { mood: 'happy' });
    hero.setOutfit(FI.prizes.things(save.outfit));
    prizeBox = MA.ui.prizeBox({
      title: '🎁 Captain Pi\'s prizes',
      hero: hero.el,
      items: FI.prizes.PRIZES,
      stars: save.stars,
      isOn: (it) => save.outfit[it.slot] === it.id,
      onPick: (it) => {
        save.outfit = FI.prizes.toggle(save.outfit, it.id, save.stars);
        persist();
        hero.setOutfit(FI.prizes.things(save.outfit));
        hero.setMood('cheer', 1200);
        dressPi();
      },
      onLocked: (it) => FI.speech.say(`Collect ${it.stars} stars to get the ${it.name}!`),
      words: { on: 'Wearing it', open: 'Tap to wear' },
      onClose: () => { prizeBox = null; },
    });
  }

  FI.app = {
    get save() { return save; },
    /** The shared settings: { sfx, music, voice, voiceId }. */
    get settings() { return MA.settings.get(); },
    get rng() { return this._rng; },
    _rng: FI.rng.createRng(seed),
    seed,
    starsPill,
    prizeButton,

    go(name, params = {}) {
      FI.speech.stop();
      if (current && current.destroy) current.destroy();
      if (prizeBox) prizeBox.close();
      document.querySelectorAll('#fx-layer > *').forEach((el) => el.remove());
      // A newly opened place stops being "new" once the child has played it.
      if (name === 'game') pendingUnlocks = pendingUnlocks.filter((id) => id !== params.placeId);
      if (name === 'map' && pendingUnlocks.length) {
        params = { ...params, justUnlocked: pendingUnlocks };
        pendingUnlocks = [];
      }
      currentName = name;
      document.body.dataset.screen = name;
      topbar.hidden = name === 'title';
      current = FI.screens[name](screenRoot, params) || null;
      screenRoot.scrollTop = 0;
    },

    get screen() { return currentName; },

    get stars() { return save.stars; },

    /**
     * Stars for a solved round (⭐⭐ right first time, ⭐ after a mistake): they fly from
     * `from` to the counter. New prizes are announced (and the first thing for each part
     * of Pi goes on straight away).
     */
    addStars(n, from) {
      if (n <= 0) return Promise.resolve();
      const before = save.stars;
      save = FI.progress.addStars(save, n);
      const won = FI.prizes.newlyWon(before, save.stars);
      if (won.length) save.outfit = FI.prizes.wearNew(save.outfit, won, save.stars);
      store.save(save);
      const flight = MA.fx.starsTo(from, starsPill.el, n).then(() => updateStars(true));
      if (won.length) {
        MA.ui.announcePrize(won, prizeButton);
        dressPi();
      }
      if (FI.config.debug) FI.debug = { ...(FI.debug || {}), prizesWon: won.map((p) => p.id) };
      return flight;
    },

    recordResult(placeId, stars) {
      const outcome = FI.progress.recordResult(save, placeId, stars);
      save = outcome.save;
      pendingUnlocks = [...new Set([...pendingUnlocks, ...outcome.newlyUnlocked])];
      persist();
      return outcome;
    },

    setSetting(key, value) {
      MA.settings.set({ [key]: !!value });
    },

    /** Narration voice: a voice id, FI.speech.SYSTEM, or null (automatic). */
    setVoice(id) {
      MA.settings.set({ voiceId: id || null });
    },

    setUnlockAll(on) {
      save.unlockAll = !!on;
      persist();
      if (currentName === 'map') FI.app.go('map');
    },

    markIntroSeen() {
      save.seenIntro = true;
      persist();
    },

    resetProgress() {
      store.clear();
      save = FI.progress.defaultSave();
      persist();
      prizeButton.setNew(false);
      dressPi();
      FI.app.go('map');
    },
  };

  updateStars();
  prizeButton.setNew(prizesWon() > save.seenPrizes);
  FI.app.go('title');
})(globalThis.FI = globalThis.FI || {});
