/** 🍕 Pizza Parlor: build orders (cut + top), read pizzas, spot the fair cut. */
(function (FI) {
  'use strict';

  const { h, frac, wait, s } = FI.dom;
  const sfx = FI.audio.sfx;
  const C = FI.common;
  const R = (FI.renderers = FI.renderers || {});

  /** Tiny pizza icon for the cutter buttons. */
  function cutIcon(n) {
    const svg = s('svg', { viewBox: '-22 -22 44 44', width: 38, height: 38, 'aria-hidden': 'true' },
      s('circle', { r: 19, fill: '#ffc94d', stroke: '#2b2d42', 'stroke-width': 3 }));
    for (let i = 0; i < n; i++) {
      const a = ((i / n) * 360 - 90) * (Math.PI / 180);
      svg.append(s('line', { x1: 0, y1: 0, x2: 19 * Math.cos(a), y2: 19 * Math.sin(a), stroke: '#2b2d42', 'stroke-width': 2.5 }));
    }
    return svg;
  }

  // ---------- build an order: cut, then top ----------

  R['pizza-order'] = function (round, ctx) {
    const { target, topping } = round;
    const pizza = FI.art.createPizza({ slices: 1, topping: topping.id, interactive: true, size: ctx.compact ? 250 : 310 });
    const cust = C.customer(round.customer, [
      h('div', { class: 'ticket-title' }, 'ORDER'),
      frac(target, 'frac-huge'),
      h('div', { class: 'ticket-topping' }, topping.name),
    ]);
    const status = h('div', { class: 'pizza-status' });
    let cut = 1;

    function updateStatus() {
      status.replaceChildren(
        cut > 1 ? h('span', null, h('b', null, cut), ' slices') : h('span', null, 'Not cut yet'),
        h('span', null, ' · '),
        h('span', null, h('b', null, pizza.toppedCount), ` with ${topping.name}`),
      );
    }

    const cutButtons = round.cutChoices.map((n) => h('button', {
      class: 'cut-btn',
      'aria-label': `Cut into ${n} slices`,
      on: {
        click: () => {
          if (ctx.settled) return;
          cut = n;
          pizza.cut(n);
          sfx.slice();
          setTimeout(sfx.slice, FI.dom.ms(140));
          cutButtons.forEach((b) => b.classList.toggle('is-selected', b === cutButtonsMap[n]));
          serve.disabled = false;
          updateStatus();
        },
      },
    }, cutIcon(n), h('span', { class: 'cut-num' }, n)));
    const cutButtonsMap = Object.fromEntries(round.cutChoices.map((n, i) => [n, cutButtons[i]]));

    pizza.onSlice((i) => {
      if (ctx.settled) return;
      if (cut === 1) {
        FI.effects.shake(pizza.el);
        ctx.say(['Cut the pizza first! Pick how many slices. 🔪'], { mood: 'think' });
        return;
      }
      const on = pizza.toggle(i);
      if (on) sfx.pop(); else sfx.unpop();
      updateStatus();
    });

    const serve = C.actionButton('🛎️ Serve!', ctx, () => {
      const d = target.den;
      const n = target.num;
      const t = pizza.toppedCount;
      if (cut !== d) {
        cust.confused();
        const sameAmount = t > 0 && t * d === n * cut;
        ctx.wrong(sameAmount
          ? ['Same amount, clever! But the order says *', FI.words.denominatorWord(d), '*: cut it into *', String(d), '* slices.']
          : cut === n
            ? [`You cut ${cut} slices: that's the *top* number! The *bottom* number *${d}* says how many slices to cut.`]
            : [`The *bottom* number is *${d}*, so cut the pizza into *${d}* equal slices!`]);
        return;
      }
      if (t !== n) {
        cust.confused();
        ctx.wrong([`The *top* number is *${n}*: put ${topping.name} on *${n}* slices. You have ${t}.`]);
        return;
      }
      cust.happy();
      ctx.correct([`${n} of ${d} slices is `, target, '!']);
    });
    serve.disabled = true;

    updateStatus();
    ctx.stage.append(h('div', { class: 'pizza-layout' },
      cust.el,
      h('div', { class: 'pizza-center' }, pizza.el, status),
      h('div', { class: 'cutter' }, h('div', { class: 'cutter-title' }, '🔪 Cut into'), h('div', { class: 'cutter-buttons' }, cutButtons))));
    ctx.actions.append(serve);

    return {
      async reveal() {
        cut = target.den;
        pizza.cut(target.den);
        sfx.slice();
        cutButtons.forEach((b) => b.classList.toggle('is-selected', b === cutButtonsMap[target.den]));
        updateStatus();
        await wait(500);
        for (let i = 0; i < target.num; i++) {
          pizza.setTopped(i, true);
          sfx.pop();
          updateStatus();
          await wait(350);
        }
        cust.happy();
      },
    };
  };

  // ---------- read a pizza ----------

  /** Count topped slices with numbers, then all slices (used by reveal). */
  async function countSlices(pizza, topped, total, layer) {
    for (const [k, i] of topped.entries()) {
      pizza.glow(i);
      const [x, y] = pizza.sliceCenter(i, 0.62);
      layer.append(s('text', { x, y: y + 9, class: 'slice-count', 'text-anchor': 'middle' }, k + 1));
      sfx.tap();
      await wait(450);
    }
    await wait(300);
    for (let i = 0; i < total; i++) pizza.glow(i);
  }

  R['pizza-read'] = function (round, ctx) {
    const pizza = FI.art.createPizza({ slices: round.d, topping: round.topping.id, topped: round.topped, size: ctx.compact ? 250 : 320, rotation: 0 });
    const countLayer = s('g', { class: 'count-layer' });
    pizza.el.append(countLayer);
    const cust = C.customer(round.customer, null);
    const choices = C.fractionChoices(round.options, ctx, C.pickHandler(ctx, {
      onCorrect: () => cust.happy(),
      extra: [`${round.answer.num} of ${round.d} slices!`],
    }));
    ctx.stage.append(h('div', { class: 'pizza-layout' },
      cust.el,
      h('div', { class: 'pizza-center' }, pizza.el),
      h('div', { class: 'side-choices' }, choices.el)));
    return {
      async reveal() {
        await countSlices(pizza, round.topped, round.d, countLayer);
        C.highlightCorrect(choices.buttons);
      },
    };
  };

  // ---------- which pizza is cut fairly? ----------

  R['pizza-fair'] = function (round, ctx) {
    const size = ctx.compact ? 190 : 250;
    const buttons = round.options.map((o, k) => {
      const pizza = FI.art.createPizza({ slices: o.slices, rotation: o.rotation, size });
      const btn = h('button', {
        class: 'choice choice-pizza',
        'aria-label': `Pizza ${k + 1}`,
        on: {
          click: () => {
            if (ctx.settled || btn.disabled) return;
            C.pickHandler(ctx)(o, btn);
          },
        },
      }, pizza.el);
      btn.option = o;
      btn.pizza = pizza;
      return btn;
    });
    ctx.stage.append(h('div', { class: 'choices choices-wide' }, buttons));
    return {
      async reveal() {
        const btn = C.highlightCorrect(buttons);
        const pizza = btn.pizza;
        const layer = s('g', { class: 'count-layer' });
        pizza.el.append(layer);
        for (let i = 0; i < pizza.count; i++) {
          const [x, y] = pizza.sliceCenter(i, 0.6);
          layer.append(s('text', { x, y: y + 9, class: 'slice-count', 'text-anchor': 'middle' }, i + 1));
          pizza.glow(i);
          sfx.tap();
          await wait(300);
        }
      },
    };
  };

  FI.pizza = { cutIcon };
})(globalThis.FI = globalThis.FI || {});
