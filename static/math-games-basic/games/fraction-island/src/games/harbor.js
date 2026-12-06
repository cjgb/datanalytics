/**
 * ⛵ Windy Harbor: boat races. Each boat sails its fraction of the way from the dock (0)
 * to Treasure Rock (1), so the race IS a number line: the bigger fraction goes farther.
 */
(function (FI) {
  'use strict';

  const { h, s, frac, wait, animate } = FI.dom;
  const sfx = FI.audio.sfx;
  const R = (FI.renderers = FI.renderers || {});

  const W = 1040;
  const LANE_H = 168;
  const TOP = 50; // room for "Dock" / "Treasure Rock" labels
  const BOTTOM = 46; // room for the 0 and 1 labels under the track
  const START = 150; // x of "0"
  const TRACK = 720; // distance from 0 to 1

  function createRace(boats) {
    const H = TOP + boats.length * LANE_H + BOTTOM;
    const laneBottom = TOP + boats.length * LANE_H;
    const svg = s('svg', { class: 'race', viewBox: `0 0 ${W} ${H}`, role: 'img' });
    const waves = s('g', { class: 'race-waves' });
    for (let y = TOP + 30; y < H; y += 38) {
      for (let x = (y * 7) % 120; x < W; x += 150) {
        waves.append(s('path', { d: `M ${x} ${y} q 12 -8 24 0 t 24 0`, class: 'wave-line' }));
      }
    }
    const finishX = START + TRACK;
    svg.append(
      s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, class: 'race-water' }),
      waves,
      // dock
      s('rect', { x: START - 120, y: TOP - 12, width: 46, height: laneBottom - TOP + 20, rx: 6, fill: '#b07d4f', stroke: '#2b2d42', 'stroke-width': 4 }),
      ...Array.from({ length: boats.length * 3 }, (_, i) => s('line', { x1: START - 118, x2: START - 76, y1: TOP + 10 + i * (LANE_H / 3), y2: TOP + 10 + i * (LANE_H / 3), stroke: '#7f5539', 'stroke-width': 3 })),
      // start line + finish (Treasure Rock)
      s('line', { x1: START, x2: START, y1: TOP - 6, y2: laneBottom + 8, class: 'race-start' }),
      s('line', { x1: finishX, x2: finishX, y1: TOP - 6, y2: laneBottom + 8, class: 'race-finish' }),
      s('path', { d: `M ${finishX + 14} ${laneBottom + 6} C ${finishX + 8} ${TOP + 60} ${finishX + 40} ${TOP + 6} ${finishX + 70} ${TOP + 14} C ${finishX + 108} ${TOP + 24} ${finishX + 118} ${(TOP + laneBottom) / 2} ${finishX + 114} ${laneBottom + 6} Z`, fill: '#9aa5b1', stroke: '#2b2d42', 'stroke-width': 4 }),
      s('path', { d: `M ${finishX + 40} ${TOP + 50} q 20 -6 30 8 M ${finishX + 60} ${TOP + 100} q 16 -4 24 10`, stroke: '#6b7785', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }),
      s('text', { x: finishX + 64, y: (TOP + laneBottom) / 2 + 22, 'font-size': 48, 'text-anchor': 'middle' }, '💰'),
      s('text', { x: finishX + 66, y: TOP - 16, class: 'race-label', 'text-anchor': 'middle' }, 'Treasure Rock'),
      s('text', { x: START - 97, y: TOP - 16, class: 'race-label', 'text-anchor': 'middle' }, 'Dock'),
      s('text', { x: START, y: laneBottom + 38, class: 'race-label race-label-num', 'text-anchor': 'middle' }, '0'),
      s('text', { x: finishX, y: laneBottom + 38, class: 'race-label race-label-num', 'text-anchor': 'middle' }, '1'),
    );
    const lanes = boats.map((b, i) => {
      const y = TOP + i * LANE_H;
      if (i > 0) {
        svg.append(s('line', { x1: START - 70, x2: finishX, y1: y, y2: y, class: 'lane-rope' }));
      }
      const ticks = s('g', { class: 'lane-ticks' });
      const hit = s('rect', { x: START - 70, y: y + 2, width: TRACK + 70, height: LANE_H - 4, rx: 16, class: 'lane-hit' });
      const move = s('g', { class: 'boat-move' }, FI.art.createBoat(b));
      const lane = s('g', { class: 'lane', transform: `translate(0 ${y})`, dataset: { lane: String(i) } });
      const boatPos = s('g', { transform: `translate(${START} ${LANE_H - 42})` }, move);
      lane.append(s('g', { transform: `translate(0 ${-y})` }, hit), ticks, boatPos);
      svg.append(lane);
      return { lane, move, ticks, hit, boat: b, y };
    });
    return { svg, lanes };
  }

  /** Race: each boat sails to its fraction of the track. Resolves when all stop. */
  async function race(lanes, winnerIndex) {
    sfx.horn();
    await wait(300);
    sfx.whoosh();
    const runs = lanes.map((l) => {
      const dist = TRACK * l.boat.frac.value();
      return animate(l.move, [{ transform: 'translateX(0px)' }, { transform: `translateX(${dist}px)` }],
        { duration: 700 + 2600 * l.boat.frac.value(), easing: 'cubic-bezier(.35,.05,.45,1)', fill: 'forwards' });
    });
    await Promise.all(runs);
    sfx.splash();
    // number-line ticks: where each boat stopped, in its own fraction pieces
    for (const l of lanes) {
      const { num, den } = l.boat.frac;
      const base = LANE_H - 12;
      l.ticks.append(s('line', { x1: START, x2: START + TRACK, y1: base, y2: base, class: 'tick-line' }));
      for (let k = 0; k <= den; k++) {
        const x = START + (TRACK * k) / den;
        l.ticks.append(s('line', { x1: x, x2: x, y1: base - 8, y2: base + 8, class: k <= num ? 'tick tick-on' : 'tick' }));
      }
      l.ticks.append(s('line', { x1: START, x2: START + (TRACK * num) / den, y1: base, y2: base, class: 'tick-travel', stroke: l.boat.color }));
    }
    if (winnerIndex !== null && winnerIndex !== undefined && lanes[winnerIndex]) {
      const l = lanes[winnerIndex];
      const x = START + TRACK * l.boat.frac.value();
      const trophy = s('text', { x: x + 70, y: 50, 'font-size': 40, class: 'trophy' }, '🏆');
      l.lane.append(trophy);
      animate(trophy, [{ transform: 'translateY(-20px) scale(0.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'ease-out', fill: 'both' });
    }
  }

  R['harbor-race'] = function (round, ctx) {
    const { svg, lanes } = createRace(round.boats);
    let raced = false;

    async function choose(pick) {
      if (ctx.settled || raced) return;
      raced = true;
      ctx.stage.classList.add('is-racing');
      lanes.forEach((l, i) => l.lane.classList.toggle('is-picked', i === pick));
      if (tie) tie.classList.toggle('is-picked', pick === 'tie');
      ctx.say(pick === 'tie' ? ['You think they tie. Let\'s race!'] : [`You picked ${round.boats[pick].name}. Let's race!`], { mood: 'think' });
      const winner = round.answer === 'tie' ? null : round.answer;
      await race(lanes, winner);
      if (pick === round.answer) ctx.correct(round.why);
      else ctx.wrong(round.why, { final: true });
    }

    lanes.forEach((l, i) => {
      l.lane.setAttribute('role', 'button');
      l.lane.setAttribute('tabindex', '0');
      l.lane.setAttribute('aria-label', `${l.boat.name}: ${FI.words.fractionWords(l.boat.frac.num, l.boat.frac.den)}`);
      l.lane.addEventListener('click', () => choose(i));
      l.lane.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); } });
    });
    const tie = round.allowTie
      ? h('button', { class: 'btn btn-big btn-secondary', on: { click: () => choose('tie') } }, '🤝 Same distance!')
      : null;
    ctx.stage.append(h('div', { class: 'race-wrap' }, svg));
    if (tie) ctx.actions.append(tie);
    return {};
  };

  R['harbor-sign'] = function (round, ctx) {
    const boats = FI.generators.BOATS;
    const { svg, lanes } = createRace([
      { ...boats[0], frac: round.a },
      { ...boats[1], frac: round.b },
    ]);
    const slot = h('span', { class: 'sign-slot' }, '?');
    const equation = h('div', { class: 'equation equation-sign' }, frac(round.a, 'frac-big'), slot, frac(round.b, 'frac-big'));
    let raced = false;
    const LABELS = { '<': 'is less than', '=': 'is the same as', '>': 'is more than' };
    const signButtons = ['<', '=', '>'].map((sym) => h('button', {
      class: 'sign-btn',
      'aria-label': LABELS[sym],
      on: {
        click: async (e) => {
          if (ctx.settled || raced) return;
          raced = true;
          const btn = e.currentTarget;
          btn.classList.add('is-picked');
          slot.textContent = sym;
          sfx.pop();
          await race(lanes, round.answer === '=' ? null : round.answer === '>' ? 0 : 1);
          if (sym === round.answer) {
            btn.classList.add('is-correct');
            slot.classList.add('is-correct');
            ctx.correct([round.a, { sym }, round.b]);
          } else {
            btn.classList.add('is-wrong');
            slot.classList.add('is-wrong');
            await wait(600);
            slot.textContent = round.answer;
            slot.classList.replace('is-wrong', 'is-correct');
            signButtons.find((b) => b.dataset.sym === round.answer).classList.add('is-correct', 'is-revealed');
            ctx.wrong(round.why, { final: true });
          }
        },
      },
      dataset: { sym },
    }, h('span', { class: 'sign-sym' }, sym), h('span', { class: 'sign-word' }, LABELS[sym])));
    ctx.stage.append(h('div', { class: 'race-wrap race-wrap-sign' }, svg, h('div', { class: 'sign-panel' }, equation, h('div', { class: 'sign-buttons' }, signButtons))));
    return {};
  };

  FI.harbor = { createRace, race };
})(globalThis.FI = globalThis.FI || {});
