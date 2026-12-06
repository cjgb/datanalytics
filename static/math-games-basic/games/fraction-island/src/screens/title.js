/** Title screen. The Play button is also the user gesture that unlocks sound & speech. */
(function (FI) {
  'use strict';

  const { h } = FI.dom;

  function title(root) {
    const pi = FI.mascot.createPi('pi-title');
    pi.setMood('cheer');
    const letters = 'Fraction Island'.split('').map((ch, i) =>
      h('span', { class: 'title-letter', style: { animationDelay: `${i * 0.08}s` } }, ch === ' ' ? '\u00a0' : ch));

    const play = h('button', {
      class: 'btn btn-huge btn-primary play-btn',
      on: {
        click: () => {
          FI.audio.unlock();
          FI.audio.sfx.unlock();
          FI.app.go('map', { fromTitle: true });
        },
      },
    }, '▶ Play');

    root.replaceChildren(h('div', { class: 'screen screen-title' },
      h('div', { class: 'title-sun' }),
      h('div', { class: 'title-cloud c1' }), h('div', { class: 'title-cloud c2' }), h('div', { class: 'title-cloud c3' }),
      h('div', { class: 'title-sea' }, h('div', { class: 'title-wave w1' }), h('div', { class: 'title-wave w2' })),
      h('div', { class: 'title-island' }, h('div', { class: 'title-palm' }, '🌴'), h('div', { class: 'title-palm p2' }, '🌴')),
      h('div', { class: 'title-content' },
        h('h1', { class: 'title-logo', 'aria-label': 'Fraction Island' }, letters),
        h('p', { class: 'title-sub' }, 'A pizza-slicing, cake-cutting, boat-racing, potion-brewing fraction adventure!'),
        play,
        h('p', { class: 'title-hint' }, '🔊 Turn your sound on: Captain Pi talks!')),
      h('div', { class: 'title-pi' }, pi.el)));
    return { destroy() {} };
  }

  FI.screens = FI.screens || {};
  FI.screens.title = title;
})(globalThis.FI = globalThis.FI || {});
