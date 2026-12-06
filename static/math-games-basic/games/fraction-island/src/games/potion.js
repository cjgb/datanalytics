/** 🧪 Potion Tower: scoop to an exact amount, pour cups together (adding fractions). */
(function (FI) {
  'use strict';

  const { h, frac, wait, animate } = FI.dom;
  const { F } = FI.fractions;
  const sfx = FI.audio.sfx;
  const C = FI.common;
  const R = (FI.renderers = FI.renderers || {});

  /** Magic happens: the bottle glows and Captain Pi briefly turns rainbow. */
  function magic(ctx, bottle) {
    bottle.glow(true);
    sfx.sparkle();
    FI.effects.sparkle(bottle.el, { count: 16, chars: ['✨', '💜', '⭐', '🫧'] });
    ctx.host.pi.el.classList.add('is-rainbow');
    setTimeout(() => ctx.host.pi.el.classList.remove('is-rainbow'), FI.dom.ms(2600));
  }

  // ---------- brew: scoop up to the recipe amount ----------

  R['potion-brew'] = function (round, ctx) {
    const { d, target, ingredient } = round;
    const bottle = FI.art.createBottle({ den: d, level: 0, color: ingredient.color, width: ctx.compact ? 150 : 190 });
    let level = 0;
    const amount = h('div', { class: 'bottle-amount' });

    function showAmount() {
      amount.replaceChildren(level === 0 ? 'Empty' : h('span', null, 'In the bottle: ', frac(F(level, d))));
    }

    const recipe = h('div', { class: 'recipe' },
      h('div', { class: 'recipe-title' }, '📜 Recipe'),
      frac(target, 'frac-huge'),
      h('div', { class: 'recipe-ing', style: { '--ing': ingredient.color } }, ingredient.name));

    const scoops = round.spoons.map((spoon) => h('button', {
      class: 'scoop-btn',
      style: { '--ing': ingredient.color },
      on: {
        click: async () => {
          if (ctx.settled) return;
          if (level + spoon.num > d) {
            FI.effects.shake(bottle.el);
            sfx.bubble();
            ctx.say(['Whoa, that won\'t fit! The bottle only holds ', F(d, d), '. Pour some out!'], { mood: 'oops' });
            return;
          }
          level += spoon.num;
          sfx.pour();
          showAmount();
          await bottle.fill(level);
          sfx.bubble();
        },
      },
    }, h('span', { class: 'scoop-icon' }, '🥄'), h('span', null, '+ '), frac(spoon), h('span', { class: 'scoop-word' }, 'scoop')));

    const pourOut = h('button', {
      class: 'btn btn-small',
      on: {
        click: async () => {
          if (ctx.settled || level === 0) return;
          level = 0;
          sfx.splash();
          showAmount();
          await bottle.fill(0);
        },
      },
    }, '↺ Pour it out');

    const done = C.actionButton('✨ Done!', ctx, () => {
      if (level === target.num) {
        magic(ctx, bottle);
        ctx.correct(['Exactly ', target, '!']);
      } else if (level === 0) {
        ctx.wrong(['The bottle is empty! Add scoops until you have ', target, '.']);
      } else if (level < target.num) {
        ctx.wrong(['Not enough yet! You have ', F(level, d), ', the recipe needs ', target, '. Add more!']);
      } else {
        ctx.wrong(['Too much! You have ', F(level, d), ', the recipe needs ', target, '. Pour it out and try again.']);
      }
    });

    showAmount();
    ctx.stage.append(h('div', { class: 'potion-layout' },
      recipe,
      h('div', { class: 'bottle-col' }, bottle.el, amount),
      h('div', { class: 'scoops' }, scoops, pourOut)));
    ctx.actions.append(done);

    return {
      async reveal() {
        if (level !== 0) {
          level = 0;
          await bottle.fill(0);
        }
        for (let i = 0; i < target.num; i++) {
          level += 1;
          sfx.pour();
          showAmount();
          await bottle.fill(level);
          await wait(150);
        }
        await bottle.countMarks(target.num, 180);
        magic(ctx, bottle);
      },
    };
  };

  // ---------- mix: pour cups together, then say how much ----------

  R['potion-mix'] = function (round, ctx) {
    const { d, pours } = round;
    const bottle = FI.art.createBottle({ den: d, level: 0, color: pours[0].ingredient.color, width: ctx.compact ? 150 : 190 });
    let level = 0;
    let poured = 0;
    const choicesWrap = h('div', { class: 'mix-choices', hidden: true });
    const choices = C.fractionChoices(round.options, ctx, C.pickHandler(ctx, {
      onCorrect: () => magic(ctx, bottle),
      extra: () => round.hint,
    }));
    choicesWrap.append(h('div', { class: 'mix-ask' }, '❓ How full?'), choices.el);

    const cups = pours.map((p) => {
      const cup = FI.art.createCup({ frac: p.frac, color: p.ingredient.color });
      const btn = h('button', {
        class: 'cup-btn',
        'aria-label': `Pour ${FI.words.fractionWords(p.frac.num, p.frac.den)} of ${p.ingredient.name}`,
        on: {
          click: async () => {
            if (ctx.settled || btn.disabled) return;
            btn.disabled = true;
            btn.classList.add('is-pouring');
            sfx.pour();
            const mixColor = poured === 0 ? p.ingredient.color : '#b980ff';
            cup.empty();
            await animate(cup.el, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-70deg) translate(-10px, -20px)' }, { transform: 'rotate(0deg)' }],
              { duration: 900, easing: 'ease-in-out' });
            level += p.frac.num;
            poured++;
            await bottle.fill(level, mixColor);
            btn.classList.replace('is-pouring', 'is-empty');
            if (poured === pours.length) {
              sfx.bubble();
              choicesWrap.hidden = false;
              animate(choicesWrap, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
              ctx.say(round.ask, { mood: 'think' });
            }
          },
        },
      }, cup.el, h('div', { class: 'cup-label' }, frac(p.frac), h('span', { class: 'cup-name', style: { '--ing': p.ingredient.color } }, p.ingredient.name)));
      return btn;
    });

    ctx.stage.append(h('div', { class: 'potion-layout potion-layout-mix' },
      h('div', { class: 'cups' }, cups),
      h('div', { class: 'bottle-col' }, bottle.el),
      choicesWrap));

    return {
      async reveal() {
        await bottle.countMarks(round.answer.num, 220);
        C.highlightCorrect(choices.buttons);
      },
    };
  };

  FI.potion = { magic };
})(globalThis.FI = globalThis.FI || {});
