/**
 * The stories: word problems that take two or three steps ("Maya buys 3 comics at €4 each
 * and a pen for €2. How much does she spend?": first the comics, then add the pen).
 *
 * Every template tells one SHAPE of calculation (see SHAPES in src/problems.js), says which
 * numbers are money (units), and describes each step in words: Atlas's step-1 hint is the
 * first of them, and "Show me" walks through them all.
 *
 * Templates use {Who} {He} {he} {his} {His} (a child), {P1} {P2} {P3} (three children), and
 * the numbers {A} {B} {C} {D} {E}. Every number is 2 or more, so nouns are always plural.
 *
 * Pure logic, no page code. A classic <script> in the browser (global `MSStories`) and a
 * CommonJS module in Node/Jest.
 */
/** @typedef {import("../../../shared/numbers.js").Unit} Unit */
/** @typedef {import("../../../shared/numbers.js").Rng} Rng */
/** @typedef {import("../../../shared/stories.js").NumberToken} NumberToken */
/** @typedef {import("../../../shared/stories.js").Part} Part */
/**
 * @typedef {object} Template
 * @property {string} id
 * @property {string} shape                    see SHAPES in src/problems.js
 * @property {Partial<Record<string, Unit>>} [units]  numbers that aren't counts: { B: "money" }
 * @property {number[]} sizes                  1: small numbers, 2: bigger numbers
 * @property {number} [add]                    extra difficulty ("times as many" chains)
 * @property {number} max                      the biggest number (any step) that still sounds right
 * @property {string[]} text
 * @property {string} q
 * @property {string} noun                     what the answer counts ("" for money)
 * @property {string[]} steps                  each step, in words
 * @property {{ text: string, unit: Unit, range: [number, number], what: string }[]} extras
 */
/**
 * @typedef {object} Story
 * @property {Part[][]} sentences
 * @property {Part[]} question
 * @property {Part[][]} steps
 * @property {string} noun
 * @property {string | null} extraAbout
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("../../../shared/numbers.js")} */
  const N = node ? require("../../../shared/numbers.js") : globalThis.MA.numbers;
  /** @type {typeof import("../../../shared/stories.js")} */
  const Kit = node ? require("../../../shared/stories.js") : globalThis.MA.stories;
  // the story tools and the children in the stories, the same in every game (../../shared/stories.js)
  const { PEOPLE, PRONOUNS, tok, fill, capitalise, extraPlaces, plain, storyText } = Kit;

  const M = "money";

  /** @type {Template[]} */
  const TEMPLATES = [
    // ---- add, then take away ----
    {
      id: "birthday", shape: "a+b-c", sizes: [1, 2], max: 2000,
      text: ["{Who} had {A} stickers.", "{He} got {B} more for {his} birthday, then gave {C} to {his} best friend."],
      q: "How many stickers does {he} have now?", noun: "stickers",
      steps: ["First work out how many stickers {he} had after {his} birthday.", "Then take away the stickers {he} gave to {his} friend."],
      extras: [{ text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" }],
    },
    {
      id: "bus", shape: "a+b-c", sizes: [1, 2], max: 2000,
      text: ["A train had {A} passengers.", "At the first station, {B} people got on. At the second station, {C} people got off."],
      q: "How many passengers are on the train now?", noun: "passengers",
      steps: ["First work out how many passengers there were after the first station.", "Then take away the people who got off at the second station."],
      extras: [{ text: "The train has {E} carriages.", unit: "count", range: [3, 12], what: "the carriages" }],
    },
    {
      id: "bakery", shape: "a-b-c", sizes: [1, 2], max: 2000,
      text: ["A bakery baked {A} bread rolls.", "It sold {B} in the morning and {C} in the afternoon."],
      q: "How many bread rolls are left?", noun: "bread rolls",
      steps: ["First take away the rolls sold in the morning.", "Then take away the rolls sold in the afternoon."],
      extras: [{ text: "The bakery has {E} ovens.", unit: "count", range: [3, 9], what: "the ovens" }],
    },
    {
      id: "book", shape: "a-b-c", sizes: [1, 2], max: 2000,
      text: ["{Who}'s book has {A} pages.", "{He} read {B} pages on Saturday and {C} pages on Sunday."],
      q: "How many pages are left to read?", noun: "pages",
      steps: ["First take away the pages {he} read on Saturday.", "Then take away the pages {he} read on Sunday."],
      extras: [{ text: "The book has {E} chapters.", unit: "count", range: [8, 30], what: "the chapters" }],
    },
    // ---- multiply, then add or take away ----
    {
      id: "balloons", shape: "a×b+c", sizes: [1, 2], max: 2000,
      text: ["For a party, {Who} buys {A} packs of balloons with {B} balloons in each.", "{His} aunt brings {C} more balloons."],
      q: "How many balloons are there?", noun: "balloons",
      steps: ["First work out how many balloons are in the packs.", "Then add the balloons {his} aunt brings."],
      extras: [{ text: "The party starts at {E} o'clock.", unit: "count", range: [2, 5], what: "when the party starts" }],
    },
    {
      id: "comics", shape: "a×b+c", units: { B: M, C: M }, sizes: [1, 2], max: 20000,
      text: ["{Who} buys {A} comics at {B} each and a pen for {C}."],
      q: "How much does {he} spend?", noun: "",
      steps: ["First work out how much the comics cost.", "Then add the price of the pen."],
      extras: [{ text: "Each comic has {E} pages.", unit: "count", range: [24, 64], what: "the pages" }],
    },
    {
      id: "pens", shape: "a×b-c", sizes: [1, 2], max: 2000,
      text: ["A shop gets {A} boxes with {B} pens in each.", "It sells {C} pens."],
      q: "How many pens are left?", noun: "pens",
      steps: ["First work out how many pens came in the boxes.", "Then take away the pens the shop sold."],
      extras: [{ text: "A pen costs {E}.", unit: "money", range: [80, 250], what: "the price of a pen" }],
    },
    {
      id: "card-chain", shape: "a×b-c", sizes: [1, 2], max: 2000, add: 4,
      text: ["{P1} has {A} trading cards.", "{P2} has {B} times as many cards as {P1}.", "{P3} has {C} fewer cards than {P2}."],
      q: "How many trading cards does {P3} have?", noun: "cards",
      steps: ["First work out how many cards {P2} has.", "Then take away {C} to find how many {P3} has."],
      extras: [{ text: "{P1} also has {E} stamps.", unit: "count", range: [10, 90], what: "the stamps" }],
    },
    {
      id: "tickets-change", shape: "c-a×b", units: { B: M, C: M }, sizes: [1, 2], max: 20000,
      text: ["{Who} has {C}.", "{He} buys {A} cinema tickets at {B} each."],
      q: "How much money does {he} have left?", noun: "",
      steps: ["First work out how much the tickets cost.", "Then take that away from the money {he} had."],
      extras: [{ text: "The film lasts {E} minutes.", unit: "count", range: [85, 140], what: "how long the film is" }],
    },
    {
      id: "egg-boxes", shape: "c-a×b", sizes: [1, 2], max: 2000,
      text: ["A farm has {C} eggs.", "It fills {A} boxes with {B} eggs in each."],
      q: "How many eggs are not in a box?", noun: "eggs",
      steps: ["First work out how many eggs go in the boxes.", "Then take them away from all the eggs."],
      extras: [{ text: "The farm has {E} hens.", unit: "count", range: [40, 300], what: "the hens" }],
    },
    // ---- put together, then multiply or share ----
    {
      id: "books-class", shape: "(a+b)×c", sizes: [1, 2], max: 2000,
      text: ["A class has {A} girls and {B} boys.", "Each child needs {C} exercise books."],
      q: "How many exercise books does the class need?", noun: "exercise books",
      steps: ["First work out how many children there are.", "Then multiply by the number of books each child needs."],
      extras: [{ text: "The school has {E} classes.", unit: "count", range: [8, 30], what: "how many classes the school has" }],
    },
    {
      id: "trip-pay", shape: "(a+b)×c", units: { C: M }, sizes: [1, 2], max: 50000,
      text: ["{A} children and {B} adults go on a trip to the science museum.", "Every ticket costs {C}."],
      q: "How much do the tickets cost altogether?", noun: "",
      steps: ["First work out how many people go on the trip.", "Then multiply by the price of a ticket."],
      extras: [{ text: "The museum is {E} away.", unit: "km", range: [5, 60], what: "how far away the museum is" }],
    },
    {
      id: "cans", shape: "(a+b)÷c", sizes: [1, 2], max: 2000,
      text: ["Two classes collect {A} and {B} cans for recycling.", "They pack all the cans equally into {C} bags."],
      q: "How many cans go in each bag?", noun: "cans",
      steps: ["First work out how many cans there are altogether.", "Then share them equally between the bags."],
      extras: [{ text: "Each class has {E} children.", unit: "count", range: [20, 30], what: "how many children are in each class" }],
    },
    {
      id: "beads", shape: "(a+b)÷c", sizes: [1], max: 500,
      text: ["{Who} has {A} red beads and {B} blue beads.", "{He} makes {C} bracelets with the same number of beads on each."],
      q: "How many beads go on each bracelet?", noun: "beads",
      steps: ["First work out how many beads {he} has altogether.", "Then share them equally between the bracelets."],
      extras: [{ text: "{Who} also has {E} ribbons.", unit: "count", range: [3, 20], what: "the ribbons" }],
    },
    {
      id: "broken-eggs", shape: "(a-b)÷c", sizes: [1, 2], max: 2000,
      text: ["A farm collects {A} eggs.", "{B} of them are broken.", "The rest are packed in boxes of {C}."],
      q: "How many boxes are filled?", noun: "boxes",
      steps: ["First work out how many eggs are not broken.", "Then work out how many boxes of {C} they fill."],
      extras: [{ text: "A box of eggs costs {E}.", unit: "money", range: [150, 450], what: "the price of a box" }],
    },
    {
      id: "zoo-groups", shape: "(a-b)÷c", sizes: [1, 2], max: 2000,
      text: ["{A} children are going on a trip to the zoo.", "{B} of them are off sick.", "The rest go round the zoo in groups of {C}."],
      q: "How many groups are there?", noun: "groups",
      steps: ["First work out how many children go to the zoo.", "Then work out how many groups of {C} that makes."],
      extras: [{ text: "The zoo has {E} lions.", unit: "count", range: [3, 12], what: "the lions" }],
    },
    {
      id: "cards-share", shape: "(a×b)÷c", sizes: [1, 2], max: 2000,
      text: ["{Who} has {A} packs of cards with {B} cards in each.", "{He} shares all the cards equally among {C} players."],
      q: "How many cards does each player get?", noun: "cards",
      steps: ["First work out how many cards there are altogether.", "Then share them equally among the players."],
      extras: [{ text: "The game takes {E} minutes.", unit: "count", range: [15, 60], what: "how long the game takes" }],
    },
    {
      id: "energy-bars", shape: "(a×b)÷c", sizes: [1, 2], max: 5000,
      text: ["Atlas orders {A} boxes of energy bars with {B} bars in each.", "He shares them equally among {C} heroes of the Squad."],
      q: "How many energy bars does each hero get?", noun: "energy bars",
      steps: ["First work out how many energy bars there are altogether.", "Then share them equally among the heroes."],
      extras: [{ text: "The Squad HQ has {E} rooms.", unit: "count", range: [12, 60], what: "the rooms" }],
    },
    // ---- one, then many: divide, then multiply ----
    {
      id: "pens-price", shape: "a÷b×c", units: { A: M }, sizes: [1, 2], max: 20000, add: 2,
      text: ["{B} pens cost {A} altogether.", "{Who} wants {C} of the same pens."],
      q: "How much will {he} pay?", noun: "",
      steps: ["First work out how much one pen costs.", "Then multiply by the number of pens {he} wants."],
      extras: [{ text: "The shop has {E} kinds of pens.", unit: "count", range: [5, 30], what: "the kinds of pens" }],
    },
    {
      id: "robot-cars", shape: "a÷b×c", sizes: [1, 2], max: 5000,
      text: ["A robot builds {A} toy cars in {B} hours.", "It keeps working at the same speed for {C} hours."],
      q: "How many toy cars does it build in those hours?", noun: "toy cars",
      steps: ["First work out how many cars it builds in one hour.", "Then multiply by the number of hours."],
      extras: [{ text: "Each toy car has {E} wheels.", unit: "count", range: [4, 6], what: "the wheels" }],
    },
    // ---- three steps ----
    {
      id: "cinema", shape: "a×b+c×d", units: { B: M, D: M }, sizes: [1, 2], max: 50000,
      text: ["At the cinema, an adult ticket costs {B} and a child ticket costs {D}.", "{A} adults and {C} children go to see a film."],
      q: "How much do they pay altogether?", noun: "",
      steps: ["First work out what the adults' tickets cost.", "Next work out what the children's tickets cost.", "Then add the two together."],
      extras: [{ text: "The film lasts {E} minutes.", unit: "count", range: [85, 140], what: "how long the film is" }],
    },
    {
      id: "art-shop", shape: "a×b+c×d", sizes: [1, 2], max: 5000,
      text: ["An art shop sells {A} boxes of pencils with {B} in each, and {C} boxes of crayons with {D} in each."],
      q: "How many pencils and crayons does it sell altogether?", noun: "pencils and crayons",
      steps: ["First work out how many pencils it sells.", "Next work out how many crayons it sells.", "Then add them together."],
      extras: [{ text: "The shop opens at {E} o'clock.", unit: "count", range: [8, 10], what: "when the shop opens" }],
    },
    {
      id: "card-packs", shape: "a×b-c×d", sizes: [1, 2], max: 5000,
      text: ["{P1} buys {A} packs of cards with {B} cards in each.", "{P2} buys {C} packs with {D} cards in each."],
      q: "How many more cards does {P1} have than {P2}?", noun: "cards",
      steps: ["First work out how many cards {P1} has.", "Next work out how many cards {P2} has.", "Then find the difference."],
      extras: [{ text: "A pack of cards costs {E}.", unit: "money", range: [150, 450], what: "the price of a pack" }],
    },
    {
      id: "sticker-share", shape: "(a×b+c)÷d", sizes: [1, 2], max: 5000,
      text: ["{Who} buys {A} packs of stickers with {B} in each, and gets {C} free stickers.", "{He} shares all the stickers equally among {D} friends."],
      q: "How many stickers does each friend get?", noun: "stickers",
      steps: ["First work out how many stickers are in the packs.", "Next add the free stickers.", "Then share them all equally among the friends."],
      extras: [{ text: "{His} album has {E} pages.", unit: "count", range: [20, 90], what: "the pages of the album" }],
    },
    {
      id: "shopping-left", shape: "e-(a×b+c)", units: { B: M, C: M, E: M }, sizes: [1, 2], max: 50000,
      text: ["{Who} has {E}.", "{He} buys {A} comics at {B} each and a poster for {C}."],
      q: "How much money does {he} have left?", noun: "",
      steps: ["First work out how much the comics cost.", "Next add the price of the poster.", "Then take the total away from the money {he} had."],
      extras: [{ text: "The poster is {E} cm wide.", unit: "count", range: [30, 90], what: "how wide the poster is" }],
    },
  ];

  /** The unit of a number in a template. @param {Template} t @param {string} letter @returns {Unit} */
  const unitOf = (t, letter) => (t.units && t.units[letter]) || "count";

  /** Sentences that lean on the one before. */
  const BACK_REFERENCE = /^(That|It|Its|She|He|Her|His|They|Each|Every|The rest|At the)\b/;

  /**
   * Tell the story for a template and its numbers.
   * @param {{ template: Template, values: Record<string, number>, extra: { at: number, n: number } | null, rng: Rng }} r
   * @returns {Story}
   */
  function tell(r) {
    const { template: t, values, rng } = r;
    /** @type {Record<string, any>} */
    const vars = {};
    for (const [k, v] of Object.entries(values)) vars[k] = tok(v, unitOf(t, k));
    const people = N.shuffle(rng, PEOPLE);
    const child = people[0];
    const pr = PRONOUNS[/** @type {"she" | "he"} */ (child.pronoun)];
    Object.assign(vars, { Who: child.name, he: pr.he, He: pr.He, his: pr.his, His: pr.His, P1: people[0].name, P2: people[1].name, P3: people[2].name });
    const sentences = t.text.map((line) => capitalise(fill(line, vars)));
    let question = capitalise(fill(t.q, vars));
    const steps = t.steps.map((line) => capitalise(fill(line, vars)));
    let extraAbout = null;
    if (r.extra) {
      const ex = t.extras[r.extra.at];
      if (!ex) throw new Error(`${t.id} has no extra #${r.extra.at}`);
      const sentence = capitalise(fill(ex.text, { ...vars, E: [tok(r.extra.n, ex.unit)] }));
      const at = N.pick(rng, extraPlaces(sentences, BACK_REFERENCE));
      sentences.splice(at, 0, sentence);
      extraAbout = ex.what.replace("{Who}", child.name).replace("{P1}", people[0].name);
      // just before the question, name who "he" / "she" / "it" is
      if (at === sentences.length - 1) {
        question = question.map((p) => (typeof p === "string"
          ? p.replace(/\b(does|did|will) (he|she)\b/, `$1 ${child.name}`).replace(/\bdoes it\b/, `does ${t.id === "robot-cars" ? "the robot" : "it"}`)
          : p));
      }
    }
    return { sentences, question, steps, noun: t.noun, extraAbout };
  }

  const api = { PEOPLE, TEMPLATES, BACK_REFERENCE, tell, unitOf, plain, storyText, fill };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.MSStories = api; // browser
  }
})();
