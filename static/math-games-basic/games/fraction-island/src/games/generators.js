/**
 * Round generators: pure functions (rng in, plain data out). No DOM.
 *
 * Each round carries everything the screen needs (prompt, data, correct answer) and,
 * for every wrong option, the misconception it represents plus a child-friendly
 * explanation ("why"). tests/unit/fraction-island/generators.test.js checks thousands of rounds.
 */
(function (FI) {
  'use strict';

  const { F } = FI.fractions;
  const { denominatorWord: dw } = FI.words;

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ---------- shared data ----------

  // Bear and Bunny are the friends from the other games (drawn by the shared cast).
  const CUSTOMERS = [
    { emoji: '🐻', name: 'Bear', cast: 'bear' }, { emoji: '🐱', name: 'Kitty' }, { emoji: '🐸', name: 'Frog' },
    { emoji: '🐼', name: 'Panda' }, { emoji: '🦊', name: 'Fox' }, { emoji: '🐧', name: 'Penguin' },
    { emoji: '🐰', name: 'Bunny', cast: 'bunny' }, { emoji: '🐨', name: 'Koala' }, { emoji: '🐷', name: 'Piggy' },
  ];

  const TOPPINGS = [
    { id: 'pepperoni', name: 'pepperoni' },
    { id: 'mushroom', name: 'mushrooms' },
    { id: 'olive', name: 'olives' },
    { id: 'pepper', name: 'green peppers' },
  ];

  const CUT_CHOICES = [2, 3, 4, 6, 8];

  const BOATS = [
    { name: 'Red Rocket', color: '#ef476f' },
    { name: 'Blue Whale', color: '#1d8fe1' },
    { name: 'Sunny', color: '#ffb703' },
    { name: 'Green Gecko', color: '#06d6a0' },
  ];

  const INGREDIENTS = [
    { name: 'Frog Juice', color: '#3ddc84' },
    { name: 'Star Dust', color: '#ffd23f' },
    { name: 'Dragon Tears', color: '#ff5d8f' },
    { name: 'Moon Milk', color: '#8ecae6' },
    { name: 'Unicorn Sparkles', color: '#c77dff' },
  ];

  /**
   * Build a 3-option multiple choice: the correct value plus distractors taken in
   * priority order from `candidates` ({ value, tag, why }), skipping anything that is
   * invalid, written the same way as another option, or EQUAL in value to the answer.
   */
  function choose(rng, correct, candidates, count = 3) {
    const options = [{ value: correct, correct: true, tag: 'correct', why: null }];
    for (const c of candidates) {
      if (options.length >= count) break;
      const v = c.value;
      if (!v || v.num < 1 || v.den < 1) continue;
      if (options.some((o) => o.value.identical(v))) continue;
      if (v.equals(correct)) continue;
      options.push({ value: v, correct: false, tag: c.tag, why: c.why });
    }
    return rng.shuffle(options);
  }

  /** Safe Fraction constructor for candidate lists: null instead of throwing. */
  function maybe(num, den) {
    return Number.isInteger(num) && Number.isInteger(den) && num >= 1 && den >= 1 ? F(num, den) : null;
  }

  // ---------- 🍕 Pizza Parlor ----------

  function pizzaOrder(rng, { hard, tip }) {
    const d = rng.pick(hard ? [4, 6, 8] : [2, 3, 4]);
    const n = rng.int(1, d - 1);
    const topping = rng.pick(TOPPINGS);
    const customer = rng.pick(CUSTOMERS);
    return {
      kind: 'pizza-order',
      customer,
      topping,
      target: F(n, d),
      cutChoices: CUT_CHOICES,
      prompt: [`${customer.name} wants ${topping.name} on `, F(n, d), ' of the pizza!'],
      tip: tip ? `First cut the pizza: the *bottom* number says how many equal slices.` : null,
      hint: [`Cut *${d}* equal slices, then put ${topping.name} on *${n}* of them.`],
    };
  }

  function pizzaRead(rng, { hard, tip }) {
    const d = rng.pick(hard ? [4, 5, 6, 8] : [2, 3, 4]);
    const n = rng.int(1, d - 1);
    const topping = rng.pick(TOPPINGS);
    const customer = rng.pick(CUSTOMERS);
    let topped;
    if (hard) {
      topped = rng.shuffle(range(d)).slice(0, n);
    } else {
      const start = rng.int(0, d - 1);
      topped = range(n).map((i) => (start + i) % d);
    }
    topped.sort((a, b) => a - b);

    const others = rng.shuffle([
      n >= 2 ? { value: maybe(d, n), tag: 'flipped', why: ['Top and bottom are swapped! The *bottom* number counts *all* the slices.'] } : null,
      { value: maybe(n, d + 1), tag: 'total', why: [`Count *all* the slices again. There are *${d}*.`] },
      { value: maybe(n + 1, d), tag: 'count', why: [`Count the slices with ${topping.name} again, one at a time.`] },
      { value: maybe(n - 1, d), tag: 'count', why: [`Count the slices with ${topping.name} again, one at a time.`] },
      d - 1 > n ? { value: maybe(n, d - 1), tag: 'total', why: [`Count *all* the slices again. There are *${d}*.`] } : null,
    ].filter(Boolean));
    const candidates = [
      { value: maybe(d - n, d), tag: 'complement', why: [`Those are the slices *without* ${topping.name}! Count the slices *with* ${topping.name}.`] },
      ...others,
    ];
    return {
      kind: 'pizza-read',
      customer,
      topping,
      d,
      topped,
      answer: F(n, d),
      options: choose(rng, F(n, d), candidates),
      prompt: [`How much of ${customer.name}'s pizza has ${topping.name}?`],
      tip: tip ? 'Count the slices with the topping (top), then ALL the slices (bottom).' : null,
      hint: [`${cap(topping.name)} on *${n}* slices, out of *${d}* slices: `, F(n, d)],
    };
  }

  function equalSlices(d) {
    return range(d).map(() => 360 / d);
  }

  /** d slices that are clearly NOT equal (largest at least ~1.7x the smallest). */
  function unequalSlices(rng, d) {
    const w = range(d).map(() => 0.75 + rng.next() * 0.5);
    const [small, big] = rng.shuffle(range(d)).slice(0, 2);
    w[small] = d === 2 ? 1 : 0.55;
    w[big] = d === 2 ? 1.75 : 1.6;
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => (x / sum) * 360);
  }

  function pizzaFair(rng, { hard, tip }) {
    const d = rng.pick(hard ? [4, 6, 8] : [2, 3, 4]);
    const otherCount = rng.pick(CUT_CHOICES.filter((c) => c !== d && Math.abs(c - d) <= 2));
    const word = dw(d);
    const options = rng.shuffle([
      { slices: equalSlices(d), correct: true, tag: 'correct', why: null },
      {
        slices: unequalSlices(rng, d),
        correct: false,
        tag: 'unequal',
        why: [`It has ${d} slices, but some are bigger than others! Fair ${word} are all the *same size*.`],
      },
      {
        slices: equalSlices(otherCount),
        correct: false,
        tag: 'count',
        why: [`Those slices are fair, but count them: there are *${otherCount}*. We need *${d}*!`],
      },
    ]).map((o) => ({ ...o, rotation: rng.int(0, 359) }));
    return {
      kind: 'pizza-fair',
      d,
      options,
      prompt: [`Which pizza is cut into fair *${word}*?`],
      tip: tip ? `Fair ${word} means ${d} slices that are all the same size.` : null,
      hint: [`Look for *${d}* slices that are all the *same size*.`],
    };
  }

  // ---------- 🍰 Cake Factory ----------

  // [numerator, denominator, k]: base n/d becomes (n*k)/(d*k)
  const RECUT_EASY = [[1, 2, 2], [1, 2, 3], [1, 3, 2], [1, 4, 2]];
  const RECUT_HARD = [[2, 3, 2], [3, 4, 2], [1, 2, 4], [1, 3, 3], [1, 4, 3], [2, 3, 3]];

  function cakeRecut(rng, { hard, tip }) {
    const [n, d, k] = rng.pick(hard ? RECUT_HARD : RECUT_EASY);
    const base = F(n, d);
    const target = base.scale(k);
    return {
      kind: 'cake-recut',
      base,
      target,
      cuts: [2, 3],
      prompt: [`This cake is cut in *${dw(d)}*. Use the machine to cut it into *${dw(target.den)}*!`],
      ask: [`How many ${dw(target.den)} have pink frosting?`],
      tip: tip ? 'The machine cuts EVERY piece into smaller pieces. The frosting stays the same!' : null,
      hint: [`Every piece was cut into ${k}, so ${n} pink piece${n > 1 ? 's' : ''} became *${n * k}*.`],
      whyOld: ['That was *before* cutting! Count the pink pieces *now*.'],
      whyOther: ['Count the pink pieces one at a time.'],
    };
  }

  const MATCH_EASY = [[1, 2], [1, 3], [1, 4]];
  const MATCH_HARD = [[1, 2], [2, 3], [3, 4], [1, 3], [1, 4]];

  function cakeMatch(rng, { hard, tip }) {
    const [n, d] = rng.pick(hard ? MATCH_HARD : MATCH_EASY);
    const ks = [2, 3, 4].filter((k) => d * k <= (hard ? 12 : 8));
    const k = rng.pick(ks);
    const base = F(n, d);
    const answer = base.scale(k);
    const closeWhy = ['So close! Look at the edge of the frosting: it is a little different.'];
    const candidates = [
      { value: maybe(n, d * k), tag: 'same-top', why: ['Same *top* number, but those pieces are much smaller. Less frosting!'] },
      ...rng.shuffle([
        { value: maybe(n * k + 1, d * k), tag: 'close', why: closeWhy },
        { value: maybe(n * k - 1, d * k), tag: 'close', why: closeWhy },
      ]),
      { value: maybe(d * k - n * k, d * k), tag: 'complement', why: ['That cake has the frosting on the *other* part!'] },
      { value: maybe(n * k + 2, d * k), tag: 'close', why: closeWhy },
    ].filter((c) => c.value && c.value.num < c.value.den);
    return {
      kind: 'cake-match',
      base,
      answer,
      options: choose(rng, answer, candidates),
      prompt: ['Which cake has the *same amount* of frosting as ', base, '?'],
      tip: tip ? 'Different pieces can still make the same amount!' : null,
      hint: [base, ' is the same amount as ', answer, '. Look: the frosting ends in the same place!'],
    };
  }

  // ---------- ⛵ Windy Harbor ----------

  function pairFor(rng, category) {
    switch (category) {
      case 'same-den': {
        const d = rng.pick([4, 5, 6, 8]);
        const [a, b] = rng.shuffle(range(d - 1).map((i) => i + 1)).slice(0, 2);
        return [F(a, d), F(b, d)];
      }
      case 'unit': {
        const [a, b] = rng.shuffle([2, 3, 4, 5, 6, 8]).slice(0, 2);
        return [F(1, a), F(1, b)];
      }
      case 'same-num': {
        const n = rng.pick([2, 3]);
        const [a, b] = rng.shuffle([3, 4, 5, 6, 8].filter((x) => x > n)).slice(0, 2);
        return [F(n, a), F(n, b)];
      }
      case 'equal': {
        const base = rng.pick([F(1, 2), F(1, 3), F(2, 3), F(1, 4), F(3, 4)]);
        const k = base.den === 4 ? 2 : rng.pick([2, 3].filter((x) => base.den * x <= 8 || x === 2));
        return rng.shuffle([base, base.scale(k)]);
      }
      default: { // 'mixed': different tops and bottoms, clearly different amounts
        for (;;) {
          const a = randomProper(rng, [2, 3, 4, 5, 6, 8]);
          const b = randomProper(rng, [2, 3, 4, 5, 6, 8]);
          if (a.num === b.num || a.den === b.den) continue;
          if (Math.abs(a.value() - b.value()) < 1 / 6) continue;
          return [a, b];
        }
      }
    }
  }

  function randomProper(rng, dens) {
    const d = rng.pick(dens);
    return F(rng.int(1, d - 1), d);
  }

  /** Explanation of why `big` sails farther than `small` (or why they tie). */
  function compareWhy(category, x, y) {
    const [big, small] = x.compare(y) >= 0 ? [x, y] : [y, x];
    switch (category) {
      case 'same-den':
        return [`Both boats have ${dw(big.den)}. More ${dw(big.den)} sail farther: `, big, { sym: '>' }, small];
      case 'unit':
        return ['Tricky! ', big, ' is more than ', small, '. Cutting into more pieces makes each piece *smaller*!'];
      case 'same-num':
        return [`Both have ${big.num} pieces, but ${dw(big.den)} are *bigger* pieces than ${dw(small.den)}!`];
      case 'equal':
        return ['They sail exactly the same distance! ', x, { sym: '=' }, y];
      default:
        return ['Look where the boats stop: ', big, ' is more than ', small, '.'];
    }
  }

  function harborRace(rng, { category, tip }) {
    const pair = pairFor(rng, category);
    const boats = rng.shuffle(BOATS).slice(0, 2).map((b, i) => ({ ...b, frac: pair[i] }));
    const cmp = pair[0].compare(pair[1]);
    return {
      kind: 'harbor-race',
      category,
      boats,
      answer: cmp === 0 ? 'tie' : cmp > 0 ? 0 : 1,
      allowTie: true,
      prompt: ['Which boat will sail *farther*?'],
      tip: tip ? 'Each boat sails its fraction of the way to Treasure Rock.' : null,
      why: compareWhy(category, pair[0], pair[1]),
    };
  }

  function harborRace3(rng, { tip }) {
    for (;;) {
      const fr = [0, 1, 2].map(() => randomProper(rng, [2, 3, 4, 6, 8]));
      const sorted = [...fr].sort((a, b) => b.compare(a));
      if (sorted[0].value() - sorted[1].value() < 1 / 8) continue;
      if (sorted[1].value() - sorted[2].value() < 1 / 12) continue;
      const boats = rng.shuffle(BOATS).slice(0, 3).map((b, i) => ({ ...b, frac: fr[i] }));
      const answer = fr.findIndex((f) => f.identical(sorted[0]));
      return {
        kind: 'harbor-race',
        category: 'mixed',
        boats,
        answer,
        allowTie: false,
        prompt: ['Which boat will sail the *farthest*?'],
        tip: tip ? 'Imagine each sail as a pizza. Which one is the biggest part?' : null,
        why: ['The biggest fraction wins: ', sorted[0], ' is more than ', sorted[1], ' and ', sorted[2], '.'],
      };
    }
  }

  function harborSign(rng, { category, tip }) {
    const [a, b] = pairFor(rng, category);
    const cmp = a.compare(b);
    return {
      kind: 'harbor-sign',
      category,
      a,
      b,
      answer: cmp < 0 ? '<' : cmp > 0 ? '>' : '=',
      prompt: ['Pick the sign that makes it true!'],
      tip: tip ? 'The open mouth of < or > faces the BIGGER amount. = means the same.' : null,
      why: compareWhy(category, a, b),
    };
  }

  // ---------- 🧪 Potion Tower ----------

  function potionBrew(rng, { hard, tip }) {
    const d = rng.pick(hard ? [6, 8] : [4, 6]);
    const n = rng.int(2, d - 1);
    const ingredient = rng.pick(INGREDIENTS);
    return {
      kind: 'potion-brew',
      d,
      target: F(n, d),
      spoons: hard ? [F(1, d), F(2, d)] : [F(1, d)],
      ingredient,
      prompt: ['The recipe needs ', F(n, d), ` of a bottle of ${ingredient.name}. Fill it up!`],
      tip: tip ? `Each scoop adds one ${dw(d, false)}. Watch the lines on the bottle!` : null,
      hint: [`We need *${n}* ${dw(d)}. Count the lines on the bottle!`],
    };
  }

  function potionMix(rng, { parts = 2, tip }) {
    const d = parts === 3 ? 8 : rng.pick([4, 6, 8]);
    let amounts;
    do {
      amounts = range(parts).map(() => rng.int(1, Math.max(1, d - parts)));
    } while (amounts.reduce((a, b) => a + b, 0) > d - 1);
    const sum = amounts.reduce((a, b) => a + b, 0);
    const ingredients = rng.shuffle(INGREDIENTS).slice(0, parts);
    const pours = amounts.map((a, i) => ({ frac: F(a, d), ingredient: ingredients[i] }));
    const answer = F(sum, d); // NOT simplified: same bottom = add the tops, keep the bottom
    const word = dw(d);
    const candidates = [
      { value: maybe(sum, d * parts), tag: 'add-bottoms', why: [`When we pour ${word} into ${word}, we still have *${word}*! Only add the *top* numbers.`] },
      ...rng.shuffle([
        { value: maybe(sum + 1, d), tag: 'count', why: ['Count the lines on the bottle again!'] },
        { value: maybe(sum - 1, d), tag: 'count', why: ['Count the lines on the bottle again!'] },
      ]),
    ].filter((c) => c.value && (c.tag === 'add-bottoms' || c.value.num < c.value.den));
    const prompt = ['Pour '];
    pours.forEach((p, i) => {
      if (i > 0) prompt.push(i === pours.length - 1 ? ' and ' : ', ');
      prompt.push(p.frac, ` of ${p.ingredient.name}`);
    });
    prompt.push(' into the bottle!');
    return {
      kind: 'potion-mix',
      d,
      pours,
      answer,
      options: choose(rng, answer, candidates),
      prompt,
      ask: ['How full is the bottle now?'],
      tip: tip ? 'Click each cup to pour it in.' : null,
      hint: [...pours.flatMap((p, i) => (i ? [' + ', p.frac] : [p.frac])), ' = ', answer, `. Add the tops, keep the ${word}!`],
    };
  }

  // ---------- sessions ----------

  const KINDS = {
    'pizza-order': pizzaOrder,
    'pizza-read': pizzaRead,
    'pizza-fair': pizzaFair,
    'cake-recut': cakeRecut,
    'cake-match': cakeMatch,
    'harbor-race': harborRace,
    'harbor-race3': harborRace3,
    'harbor-sign': harborSign,
    'potion-brew': potionBrew,
    'potion-mix': potionMix,
  };

  /** Six rounds per place, getting harder. Tips appear the first time a kind shows up. */
  const SESSIONS = {
    pizza: [
      ['pizza-order', { hard: false, tip: true }],
      ['pizza-read', { hard: false, tip: true }],
      ['pizza-fair', { hard: false, tip: true }],
      ['pizza-read', { hard: true }],
      ['pizza-order', { hard: true }],
      ['pizza-fair', { hard: true }],
    ],
    cake: [
      ['cake-recut', { hard: false, tip: true }],
      ['cake-match', { hard: false, tip: true }],
      ['cake-recut', { hard: false }],
      ['cake-match', { hard: true }],
      ['cake-recut', { hard: true }],
      ['cake-match', { hard: true }],
    ],
    harbor: [
      ['harbor-race', { category: 'same-den', tip: true }],
      ['harbor-race', { category: 'unit' }],
      ['harbor-race', { category: 'same-num' }],
      ['harbor-sign', { category: 'same-den', tip: true }],
      ['harbor-race3', {}],
      ['harbor-sign', { category: 'random' }],
    ],
    potion: [
      ['potion-brew', { hard: false, tip: true }],
      ['potion-mix', { parts: 2, tip: true }],
      ['potion-brew', { hard: false }],
      ['potion-mix', { parts: 2 }],
      ['potion-mix', { parts: 3 }],
      ['potion-brew', { hard: true }],
    ],
  };

  const PIRATE_POOL = [
    ['pizza-read', { hard: true }],
    ['cake-match', { hard: true }],
    ['harbor-sign', { category: 'random' }],
    ['potion-mix', { parts: 2 }],
    ['pizza-order', { hard: true }],
    ['cake-recut', { hard: true }],
  ];

  function makeRound(rng, kind, opts) {
    const o = { ...opts };
    if (o.category === 'random') o.category = rng.pick(['unit', 'same-num', 'equal', 'mixed', 'equal']);
    const round = KINDS[kind](rng, o);
    return round;
  }

  /** All rounds for one visit to a place. */
  function session(placeId, rng) {
    const plan = placeId === 'pirate' ? rng.shuffle(PIRATE_POOL) : SESSIONS[placeId];
    if (!plan) throw new Error(`unknown place ${placeId}`);
    return plan.map(([kind, opts]) => makeRound(rng, kind, opts));
  }

  FI.generators = {
    session, makeRound, KINDS, SESSIONS, PIRATE_POOL, CUT_CHOICES, CUSTOMERS, TOPPINGS, BOATS, INGREDIENTS,
    equalSlices, unequalSlices,
  };
})(globalThis.FI = globalThis.FI || {});
