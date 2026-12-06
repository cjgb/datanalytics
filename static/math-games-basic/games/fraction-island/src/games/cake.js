/** 🍰 Cake Factory: the magic cutting machine (equivalent fractions). */
(function (FI) {
  'use strict';

  const { h, frac, wait } = FI.dom;
  const sfx = FI.audio.sfx;
  const C = FI.common;
  const W = FI.words;
  const R = (FI.renderers = FI.renderers || {});
  const MAX_PIECES = 12;

  /** Split k into machine steps of 2 and 3 (e.g. 4 -> [2, 2], 6 -> [2, 3]). */
  function cutSteps(k) {
    const steps = [];
    while (k % 2 === 0) { steps.push(2); k /= 2; }
    while (k % 3 === 0) { steps.push(3); k /= 3; }
    return steps;
  }

  // ---------- re-cut the cake, then count ----------

  R['cake-recut'] = function (round, ctx) {
    const { base, target } = round;
    const cake = FI.art.createCake({ pieces: base.den, frosted: base.num, width: ctx.compact ? 400 : 540 });
    const counter = h('div', { class: 'machine-counter' });
    const machine = h('div', { class: 'machine' },
      h('div', { class: 'machine-top' }, h('span', { class: 'machine-light' }), 'MAGIC CUTTER 3000', h('span', { class: 'machine-light' })),
      h('div', { class: 'machine-window' }, cake.el),
      h('div', { class: 'machine-belt' }),
      counter);
    const equation = h('div', { class: 'equation', hidden: true });
    const pad = h('div', { class: 'number-pad', hidden: true });
    let answered = false;
    let slotNum = null; // the '?' in  base = ?/target

    function updateCounter() {
      counter.replaceChildren(h('b', null, cake.pieces), ` ${cake.pieces === 1 ? 'piece' : 'pieces'} · `, h('b', null, cake.frosted), ' pink');
    }

    function showQuestion() {
      controls.hidden = true;
      question.hidden = false;
      equation.hidden = false;
      pad.hidden = false;
      const slot = h('span', { class: 'frac frac-big' }, h('span', { class: 'num slot' }, '?'), h('span', { class: 'den' }, target.den));
      equation.replaceChildren(frac(base, 'frac-big'), h('span', { class: 'eq-sign' }, '='), slot);
      slotNum = slot.firstChild;
      pad.replaceChildren(...Array.from({ length: target.den }, (_, i) => i + 1).map((v) => h('button', {
        class: 'pad-btn',
        on: {
          click: (e) => {
            if (ctx.settled || e.currentTarget.disabled) return;
            pick(v, e.currentTarget);
          },
        },
      }, v)));
      ctx.say(round.ask, { mood: 'think' });
    }

    function pick(v, btn) {
      if (v === target.num) {
        answered = true;
        btn.classList.add('is-correct');
        slotNum.textContent = v;
        equation.classList.add('is-solved');
        ctx.correct([base, ' = ', target, '!']);
      } else {
        btn.classList.add('is-wrong');
        btn.disabled = true;
        FI.effects.shake(btn);
        ctx.wrong(v === base.num ? round.whyOld : round.whyOther);
      }
    }

    const cutButtons = round.cuts.map((k) => h('button', {
      class: 'btn btn-machine',
      on: {
        click: () => {
          if (ctx.settled || answered) return;
          if (cake.pieces * k > MAX_PIECES) {
            FI.effects.shake(machine);
            sfx.wrong();
            ctx.say(["That's too many pieces for the machine! Press *Start over*."], { mood: 'oops' });
            return;
          }
          cake.recut(k);
          sfx.whoosh();
          setTimeout(sfx.slice, FI.dom.ms(200));
          updateCounter();
          FI.effects.bounce(counter);
          if (cake.pieces === target.den) {
            setTimeout(showQuestion, FI.dom.ms(500));
          } else if (target.den % cake.pieces !== 0) {
            ctx.say([`Now there are ${cake.pieces} pieces, but we need *${W.denominatorWord(target.den)}* (${target.den} pieces). Press *Start over*!`], { mood: 'oops' });
          } else {
            ctx.say([`${cake.pieces} pieces! Keep cutting: we need *${target.den}*.`], { mood: 'think' });
          }
        },
      },
    }, `✂️ Cut each piece in ${k}`));

    const reset = h('button', {
      class: 'btn btn-small',
      on: {
        click: () => {
          if (ctx.settled || answered) return;
          cake.reset(base.den, base.num);
          sfx.unpop();
          updateCounter();
          ctx.say(round.prompt, { mood: 'idle' });
        },
      },
    }, '↺ Start over');

    const controls = h('div', { class: 'machine-controls' }, cutButtons, reset);
    const question = h('div', { class: 'cake-question', hidden: true }, equation, pad);
    updateCounter();
    ctx.stage.append(h('div', { class: 'cake-layout' },
      machine,
      h('div', { class: 'cake-side' }, controls, question)));

    return {
      async reveal() {
        if (cake.pieces !== target.den) {
          cake.reset(base.den, base.num);
          updateCounter();
          for (const k of cutSteps(target.den / base.den)) {
            await wait(400);
            cake.recut(k);
            sfx.whoosh();
            updateCounter();
          }
          await wait(500);
          showQuestion();
        }
        await cake.countFrosted();
        slotNum.textContent = target.num;
        equation.classList.add('is-solved');
        const btn = [...pad.children].find((b) => Number(b.textContent) === target.num);
        if (btn) btn.classList.add('is-correct', 'is-revealed');
      },
    };
  };

  // ---------- which cake has the same amount? ----------

  R['cake-match'] = function (round, ctx) {
    const width = ctx.compact ? 250 : 300;
    const baseCake = FI.art.createCake({ pieces: round.base.den, frosted: round.base.num, width: width + 40 });
    const cakes = [];
    const choices = C.fractionChoices(round.options, ctx, C.pickHandler(ctx, {
      onCorrect: () => { baseCake.guide(true); cakes.forEach((c) => c.guide(true, round.base)); },
      extra: (o) => [round.base, ' = ', o.value],
    }), {
      render: (o) => {
        const cake = FI.art.createCake({ pieces: o.value.den, frosted: o.value.num, width });
        cakes.push(cake);
        return [cake.el, h('div', { class: 'choice-label' }, frac(o.value))];
      },
    });
    choices.el.classList.add('choices-cakes');
    ctx.stage.append(h('div', { class: 'cake-match-layout' },
      h('div', { class: 'cake-target' }, h('div', { class: 'cake-target-label' }, 'This much frosting: ', frac(round.base, 'frac-big')), baseCake.el),
      choices.el));
    return {
      async reveal() {
        baseCake.guide(true);
        await wait(400);
        C.highlightCorrect(choices.buttons);
        cakes.forEach((c) => c.guide(true, round.base));
      },
    };
  };

  FI.cake = { cutSteps };
})(globalThis.FI = globalThis.FI || {});
