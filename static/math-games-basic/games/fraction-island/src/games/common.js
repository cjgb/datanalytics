/** UI pieces shared by several mini-games. */
(function (FI) {
  'use strict';

  const { h, frac } = FI.dom;

  /**
   * A row of big answer buttons. options: [{ value: Fraction, correct, why }]
   * onPick(option, button) is called on click (ignored once the round is settled).
   */
  function fractionChoices(options, ctx, onPick, { render } = {}) {
    const buttons = options.map((o) => {
      const btn = h('button', {
        class: 'choice',
        'aria-label': FI.words.fractionWords(o.value.num, o.value.den),
        on: {
          click: () => {
            if (ctx.settled || btn.disabled) return;
            onPick(o, btn);
          },
        },
      }, render ? render(o) : frac(o.value, 'frac-big'));
      btn.option = o;
      return btn;
    });
    return { el: h('div', { class: 'choices' }, buttons), buttons };
  }

  /** Standard multiple-choice behaviour: green + correct(), or red/disabled + wrong(why). */
  function pickHandler(ctx, { onCorrect, extra } = {}) {
    return (o, btn) => {
      if (o.correct) {
        btn.classList.add('is-correct');
        if (onCorrect) onCorrect(o, btn);
        ctx.correct(typeof extra === 'function' ? extra(o) : extra);
      } else {
        btn.classList.add('is-wrong');
        btn.disabled = true;
        FI.effects.shake(btn);
        ctx.wrong(o.why);
      }
    };
  }

  function highlightCorrect(buttons) {
    const btn = buttons.find((b) => b.option.correct);
    if (btn) {
      btn.classList.add('is-correct', 'is-revealed');
      FI.effects.bounce(btn);
    }
    return btn;
  }

  /** An animal customer with an order ticket. Bear and Bunny come as themselves (the shared cast). */
  function customer(c, ticketContent) {
    const friend = c.cast && globalThis.MA && globalThis.MA.cast ? globalThis.MA.cast.create(c.cast) : null;
    const face = h('div', { class: ['customer-face', friend && 'customer-face-cast'] }, friend ? friend.el : c.emoji);
    const el = h('div', { class: 'customer' },
      face,
      h('div', { class: 'customer-name' }, c.name),
      ticketContent && h('div', { class: 'ticket' }, ticketContent));
    return {
      el,
      happy() {
        FI.effects.bounce(face);
        FI.effects.floatText(face, '😋', { size: 44 });
      },
      confused() {
        FI.effects.shake(face);
        FI.effects.floatText(face, '❓', { size: 36 });
      },
    };
  }

  /** Action button (Serve, Done...) that respects the settled state. */
  function actionButton(label, ctx, onClick, cls = 'btn-primary') {
    const btn = h('button', {
      class: ['btn', 'btn-big', cls],
      on: { click: () => { if (!ctx.settled && !btn.disabled) onClick(btn); } },
    }, label);
    return btn;
  }

  FI.common = { fractionChoices, pickHandler, highlightCorrect, customer, actionButton };
})(globalThis.FI = globalThis.FI || {});
