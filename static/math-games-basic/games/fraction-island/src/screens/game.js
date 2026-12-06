/**
 * The game engine: plays one visit to a place (6 rounds), then shows the results.
 *
 * A renderer (js/games/*.js) draws a round and calls:
 *   ctx.correct(extraMessage?)        the child solved it
 *   ctx.wrong(why, { final })         a mistake, with a specific explanation
 * and returns { reveal() } so Captain Pi can demonstrate the answer.
 *
 * Scoring: only FIRST-try answers count for the place's stars (★ to ★★★). After 2
 * mistakes the child can ask "Show me" and Pi demonstrates; the round then counts as practice.
 * Every solved round also earns stars for the counter, as in every game: ⭐⭐ right first
 * time, ⭐ after a mistake, none when Pi showed the answer (MA.rewards.starsFor).
 */
(function (FI) {
  'use strict';

  const { h, wait } = FI.dom;
  const sfx = FI.audio.sfx;

  FI.renderers = FI.renderers || {};

  const GENERIC_PRAISE = ['Great job!', 'You got it!', 'Awesome!', 'Brilliant!', 'Squawk! Correct!'];

  function game(root, { placeId }) {
    const place = FI.places.byId[placeId];
    const rng = FI.app.rng;
    const rounds = FI.generators.session(placeId, rng);
    const results = [];
    let index = 0;
    let streak = 0;
    let earned = 0; // stars earned on this visit
    let destroyed = false;
    let keyHandler = null;

    const host = FI.mascot.createHost();
    const tokens = rounds.map(() => h('span', { class: 'token' }, place.roundIcon));
    const progress = h('div', { class: 'round-progress', 'aria-label': 'progress' }, tokens);
    const stage = h('div', { class: 'stage' });
    const actions = h('div', { class: 'actions' });
    const next = h('div', { class: 'next-slot' });
    const arena = place.boss ? FI.pirate.createArena(host) : null;

    const screen = h('div', { class: ['screen', 'screen-game', place.theme] },
      h('div', { class: 'game-head' }, host.el, progress),
      arena && arena.el,
      h('div', { class: ['stage-wrap', arena && 'stage-wrap-boss'] }, stage, h('div', { class: 'stage-foot' }, actions, next)),
    );
    root.replaceChildren(screen);
    FI.audio.music(true);

    function setNext(label, onClick, cls = 'btn-primary') {
      const btn = h('button', { class: ['btn', 'btn-big', cls, 'btn-next'], on: { click: () => { sfx.tap(); onClick(); } } }, label);
      next.replaceChildren(btn);
      keyHandler = (e) => {
        if (e.key === 'Enter' && document.activeElement === document.body) { e.preventDefault(); btn.click(); }
      };
      setTimeout(() => btn.focus({ preventScroll: true }), 50);
      return btn;
    }

    function clearNext() {
      next.replaceChildren();
      keyHandler = null;
    }

    const onKey = (e) => keyHandler && keyHandler(e);
    document.addEventListener('keydown', onKey);

    // ---------- intro ----------

    function showIntro() {
      stage.replaceChildren(h('div', { class: 'place-card' },
        h('div', { class: 'place-card-icon' }, place.icon),
        h('h2', null, place.name),
        h('p', { class: 'place-card-skill' }, place.skill)));
      actions.replaceChildren();
      host.say([place.intro[0], ' ', place.intro[1]], { mood: 'cheer' });
      setNext("Let's go! ▶", () => playRound(0));
    }

    // ---------- rounds ----------

    function playRound(i) {
      if (destroyed) return;
      index = i;
      const round = rounds[i];
      const renderer = FI.renderers[round.kind];
      let attempts = 0;
      let settled = false;
      let handle = null;
      stage.replaceChildren();
      stage.className = `stage stage-${round.kind}`;
      actions.replaceChildren();
      clearNext();
      tokens.forEach((t, k) => t.classList.toggle('is-current', k === i));
      host.say(round.prompt, { mood: 'idle', tip: round.tip });

      const ctx = {
        stage,
        actions,
        host,
        rng,
        place,
        round,
        compact: !!arena,
        get settled() { return settled; },
        get attempts() { return attempts; },
        say: (msg, opts) => host.say(msg, opts),

        async correct(extra) {
          if (settled || destroyed) return;
          settled = true;
          stage.classList.add('is-settled');
          actions.replaceChildren();
          const perfect = attempts === 0;
          results[i] = perfect ? 'perfect' : 'ok';
          tokens[i].classList.add(perfect ? 'is-perfect' : 'is-done');
          sfx.correct();
          FI.effects.sparkle(stage, { count: perfect ? 14 : 8 });
          const won = globalThis.MA.rewards.starsFor({ mistakes: attempts });
          earned += won;
          FI.app.addStars(won, tokens[i]);
          const praise = rng.pick(place.praise || GENERIC_PRAISE);
          host.say(extra ? [praise, ' ', extra] : praise, { mood: 'happy', moodFor: 2200 });
          if (perfect) {
            streak++;
            if (streak === 3 || streak === 6) {
              setTimeout(() => { sfx.streak(); FI.effects.banner(streak === 6 ? '🌟 PERFECT! 🌟' : '🔥 3 in a row!'); }, FI.dom.ms(500));
            }
          } else {
            streak = 0;
          }
          if (arena) await arena.hit(perfect);
          finishRound();
        },

        async wrong(why, { final = false } = {}) {
          if (settled || destroyed) return;
          attempts++;
          streak = 0;
          sfx.wrong();
          host.say(why || ['Not quite. Try again!'], { mood: 'oops', moodFor: 2000 });
          if (arena) arena.miss();
          if (final || attempts >= 2) {
            settled = true;
            stage.classList.add('is-settled');
            actions.replaceChildren();
            results[i] = 'shown';
            tokens[i].classList.add('is-done');
            if (final) {
              finishRound();
              return;
            }
            setNext('👀 Show me', async () => {
              clearNext();
              if (handle && handle.reveal) await handle.reveal();
              if (destroyed) return;
              if (round.hint) host.say(round.hint, { mood: 'think' });
              finishRound();
            }, 'btn-secondary');
          }
        },
      };

      handle = renderer(round, ctx) || {};
      if (FI.config.debug) FI.debug = { place: placeId, index: i, round, ctx, rounds, results };
    }

    function finishRound() {
      if (destroyed) return;
      const last = index === rounds.length - 1;
      setNext(last ? (arena ? 'Final blast! 💥' : 'Finish! 🏁') : 'Next ▶', () => {
        if (last) finish();
        else playRound(index + 1);
      });
    }

    // ---------- results ----------

    async function finish() {
      clearNext();
      const perfect = results.filter((r) => r === 'perfect').length;
      const stars = FI.progress.starsFor(perfect, rounds.length);
      const outcome = FI.app.recordResult(placeId, stars);
      if (arena) {
        actions.replaceChildren();
        await arena.victory(stage);
      }
      if (destroyed) return;
      showResults(perfect, stars, outcome);
    }

    function showResults(perfect, stars, outcome) {
      const order = FI.progress.PLACE_ORDER;
      const nextId = order[order.indexOf(placeId) + 1];
      const nextUnlocked = nextId && FI.progress.isUnlocked(FI.app.save, nextId);
      const starEls = [0, 1, 2].map(() => h('span', { class: 'result-star' }, '★'));
      const messages = {
        3: ['WOW! A perfect score! You are a *fraction superstar*!'],
        2: ['Great job! Can you get all *3 stars* next time?'],
        1: ['Nice work, matey! Play again to win more stars!'],
        0: ['Good practice! Get *3* right on the first try to win a star. Let\'s try again!'],
      };
      const unlockedMsg = outcome.newlyUnlocked.map((id) => FI.places.byId[id])
        .map((p) => h('div', { class: 'result-unlock' }, `🔓 New place: ${p.icon} ${p.name}!`));

      const buttons = h('div', { class: 'result-buttons' },
        h('button', { class: 'btn', on: { click: () => { sfx.tap(); FI.app.go('map'); } } }, '🗺️ Map'),
        h('button', { class: 'btn', on: { click: () => { sfx.tap(); FI.app.go('game', { placeId }); } } }, '↻ Play again'),
        nextUnlocked && h('button', { class: 'btn btn-primary', on: { click: () => { sfx.tap(); FI.app.go('game', { placeId: nextId }); } } },
          `${FI.places.byId[nextId].icon} Next place ▶`));

      const card = h('div', { class: 'results-card' },
        h('div', { class: 'results-title' }, `${place.icon} ${place.name}`),
        h('div', { class: 'result-stars' }, starEls),
        h('div', { class: 'result-score' }, `${perfect} of ${rounds.length} right on the first try`),
        earned > 0 && h('div', { class: 'result-earned' }, `⭐ +${earned} stars for Captain Pi's prizes`),
        outcome.improved && stars > 0 && h('div', { class: 'result-best' }, '🏅 New best!'),
        unlockedMsg,
        buttons);
      const overlay = h('div', { class: 'overlay results' }, card);
      screen.append(overlay);
      host.say(messages[stars], { mood: stars > 0 ? 'cheer' : 'think', moodFor: 3000 });

      (async () => {
        await wait(500);
        for (let k = 0; k < stars; k++) {
          if (destroyed) return;
          starEls[k].classList.add('is-on');
          sfx.star(k);
          FI.effects.sparkle(starEls[k], { count: 8 });
          await wait(450);
        }
        if (stars > 0) {
          sfx.fanfare();
          FI.effects.confetti({ count: 40 + stars * 20 });
        }
        if (outcome.newlyUnlocked.length) sfx.unlock();
      })();
      if (FI.config.debug) FI.debug = { ...(FI.debug || {}), finished: { perfect, stars, outcome } };
    }

    showIntro();

    return {
      destroy() {
        destroyed = true;
        document.removeEventListener('keydown', onKey);
        host.destroy();
        if (arena) arena.destroy();
      },
    };
  }

  FI.screens = FI.screens || {};
  FI.screens.game = game;
})(globalThis.FI = globalThis.FI || {});
