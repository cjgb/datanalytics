/**
 * Captain Pi (a scarlet macaw with a π pirate hat, from the shared cast) and the speech
 * bubble he talks in, plus Captain Pinch (the crab pirate boss, Fraction Island's own).
 */
(function (FI) {
  'use strict';

  const { h, fromHTML, message, ms } = FI.dom;

  /**
   * Captain Pi, from the shared cast (../../shared/cast.js). Moods: idle, happy, oops,
   * think, cheer. He wears whatever the child has put on him (prize box).
   */
  function createPi(extraClass) {
    const pi = globalThis.MA.cast.create('pi', { className: ['pi', extraClass].filter(Boolean).join(' '), tag: 'div' });
    if (FI.app) pi.setOutfit(FI.prizes.things(FI.app.save.outfit));
    return {
      el: pi.el,
      setMood(mood, duration) { pi.setMood(mood, duration ? ms(duration) : 0); },
      talking(on) { pi.talking(on); },
    };
  }

  /**
   * Pi + speech bubble. say(message, { mood, speak }) shows the text (stacked
   * fractions, bold words) and narrates it.
   */
  function createHost({ compact = false } = {}) {
    const pi = createPi();
    const text = h('div', { class: 'bubble-text', 'aria-live': 'polite' });
    const tip = h('div', { class: 'bubble-tip' });
    let last = null;
    const replay = h('button', {
      class: 'bubble-replay',
      title: 'Say it again',
      'aria-label': 'Say it again',
      on: { click: () => { FI.audio.sfx.tap(); speakLast(); } },
    }, '🔊');
    const bubble = h('div', { class: 'bubble' }, text, tip, replay);
    const el = h('div', { class: ['host', compact && 'host-compact'] }, pi.el, bubble);
    pi.el.addEventListener('click', () => speakLast());
    pi.el.title = 'Click me to hear it again';

    let fakeTalk = null;
    const unsubscribe = FI.speech.onSpeaking((on) => pi.talking(on));

    function speakLast() {
      if (!last) return;
      const spoken = [last.message, last.tip ? [' ', last.tip] : []];
      clearTimeout(fakeTalk);
      FI.speech.say(spoken).then((didSpeak) => {
        if (!didSpeak) pi.talking(false);
      });
      // When narration is off/unavailable, still animate the beak for a moment.
      if (!FI.speech.speaking) {
        pi.talking(true);
        const len = FI.words.toPlain(spoken).length;
        fakeTalk = setTimeout(() => { if (!FI.speech.speaking) pi.talking(false); }, ms(Math.min(2600, 300 + len * 40)));
      }
    }

    return {
      el,
      pi,
      /** Show + narrate. opts: { mood, tip, speak = true, moodFor } */
      say(msg, opts = {}) {
        last = { message: msg, tip: opts.tip || null };
        text.replaceChildren(...message(msg));
        tip.replaceChildren(...(opts.tip ? [h('span', { class: 'tip-icon' }, '💡 '), ...message(opts.tip)] : []));
        tip.hidden = !opts.tip;
        bubble.classList.remove('bubble-pop');
        void bubble.offsetWidth;
        bubble.classList.add('bubble-pop');
        if (opts.mood) pi.setMood(opts.mood, opts.moodFor ?? (opts.mood === 'idle' ? 0 : 1800));
        if (opts.speak !== false) speakLast();
      },
      get lastText() { return last ? FI.words.toPlain(last.message) : ''; },
      destroy() {
        unsubscribe();
        clearTimeout(fakeTalk);
      },
    };
  }

  const CRAB_SVG = `
<svg class="crab-svg" viewBox="0 0 220 170" aria-hidden="true">
  <g class="crab-legs" stroke="#2b2d42" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M62 118 l-26 14 l-8 20"/><path d="M66 128 l-20 18 l-2 18"/><path d="M76 134 l-10 22"/>
    <path d="M158 118 l26 14 l8 20"/><path d="M154 128 l20 18 l2 18"/><path d="M144 134 l10 22"/>
  </g>
  <g class="crab-claw crab-claw-left">
    <path d="M64 96 C44 92 30 84 26 70" stroke="#2b2d42" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M64 96 C44 92 30 84 26 70" stroke="#ff7b54" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M26 72 C4 66 2 36 22 30 C26 42 30 46 40 46 C36 58 34 66 26 72 Z" fill="#ff7b54" stroke="#2b2d42" stroke-width="4" stroke-linejoin="round"/>
    <path d="M22 30 C34 22 46 30 40 46" fill="#ff9b7a" stroke="#2b2d42" stroke-width="4" stroke-linejoin="round"/>
  </g>
  <g class="crab-claw crab-claw-right">
    <path d="M156 96 C176 92 190 84 194 70" stroke="#2b2d42" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M156 96 C176 92 190 84 194 70" stroke="#ff7b54" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M194 72 C216 66 218 36 198 30 C194 42 190 46 180 46 C184 58 186 66 194 72 Z" fill="#ff7b54" stroke="#2b2d42" stroke-width="4" stroke-linejoin="round"/>
    <path d="M198 30 C186 22 174 30 180 46" fill="#ff9b7a" stroke="#2b2d42" stroke-width="4" stroke-linejoin="round"/>
  </g>
  <g class="crab-eyes">
    <path d="M92 78 L88 52 M128 78 L132 52" stroke="#2b2d42" stroke-width="5" stroke-linecap="round"/>
    <circle cx="88" cy="46" r="12" fill="#fff" stroke="#2b2d42" stroke-width="4"/>
    <circle cx="132" cy="46" r="12" fill="#fff" stroke="#2b2d42" stroke-width="4"/>
    <g class="crab-pupils"><circle cx="91" cy="47" r="5" fill="#2b2d42"/><circle cx="129" cy="47" r="5" fill="#2b2d42"/></g>
    <g class="crab-dizzy" stroke="#2b2d42" stroke-width="3" stroke-linecap="round">
      <path d="M82 40 l12 12 M94 40 l-12 12"/><path d="M126 40 l12 12 M138 40 l-12 12"/>
    </g>
    <path d="M120 40 L144 36 L142 56 Z" fill="#2b2d42" class="crab-patch"/>
    <path d="M118 44 L96 28" stroke="#2b2d42" stroke-width="2.5"/>
  </g>
  <ellipse cx="110" cy="106" rx="54" ry="38" fill="#ff7b54" stroke="#2b2d42" stroke-width="4.5"/>
  <ellipse cx="110" cy="114" rx="34" ry="20" fill="#ff9b7a" opacity="0.8"/>
  <path class="crab-mouth" d="M94 112 Q110 124 126 112" stroke="#2b2d42" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="crab-mouth-laugh" d="M92 108 Q110 134 128 108 Z" fill="#7a1f2b" stroke="#2b2d42" stroke-width="4" stroke-linejoin="round"/>
  <g class="crab-hat">
    <path d="M70 76 C76 64 88 60 96 64 C100 48 120 48 124 64 C132 60 144 64 150 76 C126 84 94 84 70 76 Z" fill="#2b2d42"/>
    <circle cx="110" cy="66" r="6" fill="#fff"/>
    <path d="M104 74 l12 -4 M104 70 l12 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
  </g>
</svg>`;

  /** Captain Pinch, the crab pirate. Moods: idle, laugh, hit, defeated. */
  function createCrab() {
    const el = h('div', { class: 'crab mood-idle' });
    el.append(fromHTML(CRAB_SVG));
    let timer = null;
    return {
      el,
      setMood(mood, duration) {
        clearTimeout(timer);
        el.className = `crab mood-${mood}`;
        if (duration) timer = setTimeout(() => this.setMood('idle'), ms(duration));
      },
    };
  }

  FI.mascot = { createPi, createHost, createCrab };
})(globalThis.FI = globalThis.FI || {});
