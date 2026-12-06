/**
 * The stories: word problems where a close answer is the right answer ("The museum had 487
 * visitors on Friday and 312 on Saturday. About how many visitors came altogether?").
 *
 * A problem is a calculation of one SHAPE (see src/problems.js): one number to round ("n"),
 * a + b, a + b + c, a − b, a × b, a ÷ b, or two operations (a ÷ b + c, a × b + c, a × b − c,
 * (a + b) ÷ c). A CONTEXT tells one shape as a story, for one or more question types:
 *   round    "How many is that to the nearest hundred?"
 *   about    "About how many … altogether?"
 *   enough   "Does she have enough money?" (yes or no)
 *   check    the "about" story, then "Leo works it out and gets 19,900. Is that about right?"
 *
 * Templates use {Who} {He} {he} {his} {His} (a child), {Place}, the numbers {A} {B} {C} and
 * {M} (a budget or a limit), {N} (the number to round), {PLACE} ("hundred"), {X} {Y} {Z}
 * (things bought). Every number is 2 or more, so nouns are always plural.
 *
 * Pure logic, no page code. A classic <script> in the browser (global `ESStories`) and a
 * CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("../../../shared/stories.js").NumberToken} NumberToken */
/** @typedef {import("../../../shared/stories.js").Part} Part */
/** @typedef {"n" | "a+b" | "a+b+c" | "a-b" | "a×b" | "a÷b" | "a÷b+c" | "a×b+c" | "a×b-c" | "(a+b)÷c"} Shape */
/**
 * @typedef {object} Template
 * @property {string[]} text
 * @property {string} q
 * @property {string} [noun]       what an answer counts ("visitors"), shown next to the answer box
 * @property {[string, string]} [yesNo]  "enough" questions: the two answers ("Yes, enough money", "No, not enough")
 */
/**
 * @typedef {object} Context
 * @property {string} id
 * @property {Shape[]} shapes          the shapes it can tell
 * @property {Unit} unit
 * @property {number} max              the biggest number (or result) that sounds right
 * @property {number} [min]            the smallest number that sounds right
 * @property {Partial<Record<Shape, Partial<Record<"a" | "b" | "c", [number, number]>>>>} [ranges]
 *                                     ranges for single numbers in one shape (a ÷ b: 2 to 12 friends)
 * @property {boolean} [child]         a child is in the story ({Who})
 * @property {Partial<Record<string, Template>>} tell   "round", "about" (per shape: "about:a+b"), "enough:a+b+c"…
 * @property {{ text: string, unit: Unit, range: [number, number], what: string }[]} extras
 */
/**
 * @typedef {object} StoryRequest
 * @property {string} schema     round | about | enough | check
 * @property {Shape} shape
 * @property {Context} context
 * @property {number[]} terms
 * @property {number} [budget]   enough: the money or the limit
 * @property {number} [place]    round: the place to round to (10, 100, 1000; money 100 = a euro)
 * @property {number} [claim]    check: the answer someone got
 * @property {{ at: number, n: number } | null} extra
 * @property {Rng} rng
 */
/**
 * @typedef {object} Story
 * @property {Part[][]} sentences
 * @property {Part[]} question
 * @property {string} noun
 * @property {[string, string] | null} yesNo
 * @property {string} checker    check: who worked it out
 * @property {string | null} extraAbout
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.ESNumbers;
  /** @type {typeof import("../../../shared/stories.js")} */
  const Kit = node ? require("../../../shared/stories.js") : globalThis.MA.stories;
  // the story tools and the children in the stories, the same in every game (../../shared/stories.js)
  const { PEOPLE, PRONOUNS, tok, fill, capitalise, extraPlaces, plain, storyText } = Kit;

  /** Things to buy, and what they cost (cents), for shopping stories. */
  const SHOP = [
    ["comic", 250, 900], ["pen", 120, 450], ["football", 900, 2500], ["kite", 600, 1800], ["puzzle", 700, 2200],
    ["torch", 300, 1200], ["backpack", 1500, 4500], ["board game", 1200, 3900], ["water bottle", 350, 1200], ["cap", 500, 1600],
  ];

  const ROUND_Q = "How many is that to the nearest {PLACE}?";

  /** @type {Context[]} */
  const CONTEXTS = [
    // ---- rounding one number ----
    {
      id: "museum", shapes: ["n", "a+b", "a+b+c"], unit: "count", max: 99999, min: 12,
      tell: {
        round: { text: ["{N} people visited the science museum on Saturday."], q: ROUND_Q, noun: "people" },
        "about:a+b": { text: ["The science museum had {A} visitors on Friday and {B} on Saturday."], q: "About how many visitors came altogether?", noun: "visitors" },
        "about:a+b+c": { text: ["The science museum had {A} visitors on Friday, {B} on Saturday and {C} on Sunday."], q: "About how many visitors came altogether?", noun: "visitors" },
      },
      extras: [{ text: "A ticket costs {E}.", unit: "money", range: [450, 1500], what: "the price of a ticket" }],
    },
    {
      id: "fans", shapes: ["n", "a-b"], unit: "count", max: 99999, min: 50,
      tell: {
        round: { text: ["{N} fans watched the final at the stadium."], q: ROUND_Q, noun: "fans" },
        "about:a-b": { text: ["The stadium has {A} seats.", "{B} tickets have been sold for Saturday's match."], q: "About how many seats are still free?", noun: "seats" },
      },
      extras: [{ text: "The match starts at {E} o'clock.", unit: "count", range: [3, 8], what: "when the match starts" }],
    },
    {
      id: "pages", shapes: ["n", "a-b", "a÷b"], unit: "count", max: 2000, min: 12, child: true, ranges: { "a÷b": { b: [3, 30] } },
      tell: {
        round: { text: ["{Who}'s favourite book has {N} pages."], q: ROUND_Q, noun: "pages" },
        "about:a-b": { text: ["{Who}'s book has {A} pages.", "{He} has read {B} of them so far."], q: "About how many pages are left to read?", noun: "pages" },
        "about:a÷b": { text: ["{Who} wants to read a book with {A} pages in {B} days.", "{He} reads the same number of pages every day."], q: "About how many pages does {he} read each day?", noun: "pages" },
      },
      extras: [{ text: "The book has {E} chapters.", unit: "count", range: [8, 40], what: "the chapters" }],
    },
    {
      id: "steps", shapes: ["n", "a+b", "a+b+c"], unit: "count", max: 99999, min: 100, child: true,
      tell: {
        round: { text: ["{Who} walked {N} steps today."], q: ROUND_Q, noun: "steps" },
        "about:a+b": { text: ["{Who} walked {A} steps on Monday and {B} steps on Tuesday."], q: "About how many steps did {he} walk altogether?", noun: "steps" },
        "about:a+b+c": { text: ["{Who} walked {A} steps on Monday, {B} on Tuesday and {C} on Wednesday."], q: "About how many steps did {he} walk altogether?", noun: "steps" },
      },
      extras: [{ text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" }],
    },
    {
      id: "jet", shapes: ["n", "a+b", "a+b+c", "a×b", "a÷b"], unit: "km", max: 99999, min: 12, ranges: { "a×b": { a: [2, 60] }, "a÷b": { b: [2, 60] } },
      tell: {
        round: { text: ["The Squad jet flew {N} on its last mission."], q: "How many kilometres is that, to the nearest {PLACE}?", noun: "km" },
        "about:a+b": { text: ["The Squad jet flew {A} on Monday and {B} on Tuesday."], q: "About how many kilometres did it fly altogether?", noun: "km" },
        "about:a+b+c": { text: ["The Squad jet flew {A} on Monday, {B} on Tuesday and {C} on Wednesday."], q: "About how many kilometres did it fly altogether?", noun: "km" },
        "about:a×b": { text: ["Zoom flies {B} on patrol every day.", "She does this for {A} days."], q: "About how many kilometres does she fly altogether?", noun: "km" },
        "about:a÷b": { text: ["The Squad jet flies {A} in {B} days.", "It flies the same distance every day."], q: "About how many kilometres does it fly each day?", noun: "km" },
      },
      extras: [{ text: "The jet can carry {E} people.", unit: "count", range: [6, 40], what: "how many people the jet carries" }],
    },
    // ---- adding, taking away ----
    {
      id: "library", shapes: ["a+b", "a+b+c", "a-b"], unit: "count", max: 99999, min: 12,
      tell: {
        "about:a+b": { text: ["The city library lent out {A} books in May and {B} in June."], q: "About how many books did it lend out?", noun: "books" },
        "about:a+b+c": { text: ["The city library lent out {A} books in May, {B} in June and {C} in July."], q: "About how many books did it lend out?", noun: "books" },
        "about:a-b": { text: ["The city library has {A} books.", "{B} of them are out on loan."], q: "About how many books are on the shelves?", noun: "books" },
      },
      extras: [{ text: "The library is open {E} hours a week.", unit: "count", range: [20, 45], what: "the opening hours" }],
    },
    {
      id: "towers", shapes: ["a-b"], unit: "count", max: 900, min: 12,
      tell: {
        "about:a-b": { text: ["The Squad tower is {A} metres tall.", "The city bank is {B} metres tall."], q: "About how much taller is the Squad tower?", noun: "metres" },
      },
      extras: [{ text: "The bank has {E} windows.", unit: "count", range: [120, 600], what: "the windows" }],
    },
    // ---- money ----
    {
      id: "shopping", shapes: ["n", "a+b", "a+b+c", "a-b"], unit: "money", max: 100000, min: 50, child: true,
      tell: {
        round: { text: ["A new bike costs {N}."], q: "How much is that to the nearest {PLACE}?", noun: "" },
        "about:a+b": { text: ["{Who} buys a {X} for {A} and a {Y} for {B}."], q: "About how much does {he} spend?", noun: "" },
        "about:a+b+c": { text: ["{Who} buys a {X} for {A}, a {Y} for {B} and a {Z} for {C}."], q: "About how much does {he} spend?", noun: "" },
        "about:a-b": { text: ["{Who} has {A}.", "{He} spends {B} on a {X}."], q: "About how much money does {he} have left?", noun: "" },
        "enough:a+b": { text: ["{Who} has {M}.", "{He} wants to buy a {X} for {A} and a {Y} for {B}."], q: "Does {he} have enough money?", yesNo: ["Yes, enough money", "No, not enough"] },
        "enough:a+b+c": { text: ["{Who} has {M}.", "{He} wants to buy a {X} for {A}, a {Y} for {B} and a {Z} for {C}."], q: "Does {he} have enough money?", yesNo: ["Yes, enough money", "No, not enough"] },
      },
      extras: [{ text: "The shop closes at {E} o'clock.", unit: "count", range: [6, 8], what: "when the shop closes" }],
    },
    // ---- enough? (counting) ----
    {
      id: "bus", shapes: ["a+b", "a+b+c"], unit: "count", max: 200, min: 8,
      tell: {
        "enough:a+b": { text: ["A bus has {M} seats.", "{A} children from one class and {B} from another want to go on a trip."], q: "Are there enough seats for everyone?", yesNo: ["Yes, enough seats", "No, not enough seats"] },
        "enough:a+b+c": { text: ["A bus has {M} seats.", "Three classes want to go on a trip: {A}, {B} and {C} children."], q: "Are there enough seats for everyone?", yesNo: ["Yes, enough seats", "No, not enough seats"] },
      },
      extras: [{ text: "The trip is {E} long.", unit: "km", range: [20, 150], what: "how long the trip is" }],
    },
    {
      id: "hall", shapes: ["a+b", "a+b+c"], unit: "count", max: 2000, min: 20,
      tell: {
        "enough:a+b": { text: ["The school hall has {M} chairs.", "{A} parents and {B} grandparents are coming to the school play."], q: "Are there enough chairs for everyone?", yesNo: ["Yes, enough chairs", "No, not enough chairs"] },
        "enough:a+b+c": { text: ["The school hall has {M} chairs.", "{A} parents, {B} grandparents and {C} friends are coming to the school play."], q: "Are there enough chairs for everyone?", yesNo: ["Yes, enough chairs", "No, not enough chairs"] },
      },
      extras: [{ text: "The play lasts {E} minutes.", unit: "count", range: [40, 90], what: "how long the play lasts" }],
    },
    {
      id: "fuel", shapes: ["a+b", "a+b+c"], unit: "km", max: 99999, min: 50,
      tell: {
        "enough:a+b": { text: ["The Squad jet can fly {M} before it needs more fuel.", "Zoom wants to fly {A} to the harbour, then {B} back to HQ."], q: "Can the jet make the trip without more fuel?", yesNo: ["Yes, it can", "No, it can't"] },
        "enough:a+b+c": { text: ["The Squad jet can fly {M} before it needs more fuel.", "Zoom wants to fly {A} to the harbour, {B} to the mountains and {C} back to HQ."], q: "Can the jet make the trip without more fuel?", yesNo: ["Yes, it can", "No, it can't"] },
      },
      extras: [{ text: "The jet can carry {E} people.", unit: "count", range: [6, 40], what: "how many people the jet carries" }],
    },
    // ---- multiplying, dividing ----
    {
      id: "pencils", shapes: ["a×b", "a×b-c"], unit: "count", max: 99999, min: 2, ranges: { "a×b": { b: [5, 200] }, "a×b-c": { b: [5, 200] } },
      tell: {
        "about:a×b": { text: ["A shop has {A} boxes of pencils.", "Each box holds {B} pencils."], q: "About how many pencils does the shop have?", noun: "pencils" },
        "about:a×b-c": { text: ["A shop gets {A} boxes with {B} pencils in each.", "It sells {C} pencils."], q: "About how many pencils are left?", noun: "pencils" },
      },
      extras: [{ text: "A pencil costs {E}.", unit: "money", range: [40, 150], what: "the price of a pencil" }],
    },
    {
      id: "train", shapes: ["a×b"], unit: "count", max: 5000, min: 2, ranges: { "a×b": { a: [3, 20], b: [20, 120] } },
      tell: {
        "about:a×b": { text: ["A train has {A} carriages.", "Each carriage has {B} seats."], q: "About how many seats does the train have?", noun: "seats" },
      },
      extras: [{ text: "The train goes {E} an hour.", unit: "km", range: [80, 300], what: "how fast the train goes" }],
    },
    {
      id: "chairs", shapes: ["a×b"], unit: "count", max: 5000, min: 2, ranges: { "a×b": { a: [3, 60], b: [5, 60] } },
      tell: {
        "about:a×b": { text: ["The school hall has {A} rows of chairs.", "There are {B} chairs in each row."], q: "About how many chairs are there?", noun: "chairs" },
      },
      extras: [{ text: "The hall is {E} years old.", unit: "count", range: [20, 120], what: "how old the hall is" }],
    },
    {
      id: "stickers", shapes: ["a÷b", "a÷b+c"], unit: "count", max: 5000, min: 2, child: true, ranges: { "a÷b": { b: [2, 12] }, "a÷b+c": { b: [2, 12], c: [2, 90] } },
      tell: {
        "about:a÷b": { text: ["{Who} shares {A} stickers equally among {B} friends."], q: "About how many stickers does each friend get?", noun: "stickers" },
        "about:a÷b+c": { text: ["{Who} shares {A} stickers equally among {B} friends.", "Each friend already had {C} stickers."], q: "About how many stickers does each friend have now?", noun: "stickers" },
      },
      extras: [{ text: "{His} album has {E} pages.", unit: "count", range: [20, 90], what: "the pages of the album" }],
    },
    {
      id: "match", shapes: ["a×b+c"], unit: "count", max: 99999, min: 2, ranges: { "a×b+c": { a: [2, 40], b: [20, 70] } },
      tell: {
        "about:a×b+c": { text: ["{A} buses each bring {B} fans to the match.", "{C} more fans come by train."], q: "About how many fans come to the match?", noun: "fans" },
      },
      extras: [{ text: "The match lasts {E} minutes.", unit: "count", range: [90, 120], what: "how long the match lasts" }],
    },
    {
      id: "cans", shapes: ["(a+b)÷c"], unit: "count", max: 20000, min: 2, ranges: { "(a+b)÷c": { c: [2, 12] } },
      tell: {
        "about:(a+b)÷c": { text: ["Two classes collect {A} and {B} cans for recycling.", "They pack them equally into {C} bags."], q: "About how many cans go in each bag?", noun: "cans" },
      },
      extras: [{ text: "Each class has {E} children.", unit: "count", range: [20, 30], what: "how many children are in each class" }],
    },
  ];

  /** Place names for rounding: 10 -> "ten", 100 -> "hundred"; money in cents: 100 -> "euro". */
  function placeWord(/** @type {number} */ place, /** @type {Unit} */ unit) {
    if (unit === "money") return place === 100 ? "euro" : place === 1000 ? "ten euros" : "hundred euros";
    return place === 10 ? "ten" : place === 100 ? "hundred" : "thousand";
  }

  /** The template for a question type and shape. @param {Context} ctx @param {string} schema @param {Shape} shape */
  function templateFor(ctx, schema, shape) {
    const key = schema === "round" ? "round" : `${schema === "check" ? "about" : schema}:${shape}`;
    return ctx.tell[key] || null;
  }

  /** Sentences that lean on the one before. */
  const BACK_REFERENCE = /^(That|It|Its|She|He|Her|His|They|Each|Everyone|Three)\b/;

  /**
   * Tell the story for a problem.
   * @param {StoryRequest} r @returns {Story}
   */
  function tell(r) {
    const { schema, shape, context: ctx, terms, rng } = r;
    const t = templateFor(ctx, schema, shape);
    if (!t) throw new Error(`${ctx.id} can't tell ${schema} ${shape}`);
    /** @type {Record<string, any>} */
    const vars = {};
    if (shape === "n") vars.N = tok(terms[0], ctx.unit);
    else ["A", "B", "C"].forEach((k, i) => { if (i < terms.length) vars[k] = tok(terms[i], numberUnit(shape, i, ctx.unit)); });
    if (r.budget !== undefined) vars.M = tok(r.budget, ctx.unit);
    if (r.place !== undefined) vars.PLACE = placeWord(r.place, ctx.unit);
    const people = N.shuffle(rng, PEOPLE);
    const child = people[0];
    const pr = PRONOUNS[/** @type {"she" | "he"} */ (child.pronoun)];
    Object.assign(vars, { Who: child.name, he: pr.he, He: pr.He, his: pr.his, His: pr.His });
    const things = N.shuffle(rng, SHOP).map((x) => x[0]);
    Object.assign(vars, { X: things[0], Y: things[1], Z: things[2] });

    const sentences = t.text.map((line) => capitalise(fill(line, vars)));
    let question = capitalise(fill(t.q, vars));
    let checker = "";
    if (schema === "check") {
      checker = people[1].name;
      sentences.push(capitalise(fill("{Checker} works it out and gets {CLAIM}.", { Checker: checker, CLAIM: tok(/** @type {number} */ (r.claim), ctx.unit) })));
      question = [`Is ${checker}'s answer about right?`];
    }
    let extraAbout = null;
    if (r.extra) {
      const ex = ctx.extras[r.extra.at];
      if (!ex) throw new Error(`${ctx.id} has no extra #${r.extra.at}`);
      const sentence = capitalise(fill(ex.text, { ...vars, E: [tok(r.extra.n, ex.unit)] }));
      // after the first sentence, never before one that leans on it, never after the "check" line
      const at = N.pick(rng, extraPlaces(sentences, BACK_REFERENCE, schema === "check" ? sentences.length - 1 : sentences.length));
      sentences.splice(at, 0, sentence);
      extraAbout = ex.what.replace("{Who}", child.name);
      // just before the question: name who "he" / "it" is
      if (at === sentences.length - 1 && schema !== "check") {
        question = question.map((p) => (typeof p !== "string" ? p
          : ctx.child ? p.replace(/\b(does|did|do) (he|she)\b/, `$1 ${child.name}`)
            : p.replace(/\bdid it\b/, "did the jet").replace(/\bdoes she\b/, "does Zoom")));
      }
    }
    return { sentences, question, noun: t.noun === undefined ? "" : t.noun, yesNo: t.yesNo || null, checker, extraAbout };
  }

  /**
   * The unit of each number in a shape: money stories have money everywhere, except counts
   * (3 friends, 12 days): in a ÷ b and (a + b) ÷ c the divisor counts, in a × b the first
   * number counts (a boxes of b).
   * @param {Shape} shape @param {number} i @param {Unit} unit @returns {Unit}
   */
  function numberUnit(shape, i, unit) {
    if ((shape === "a÷b" || shape === "a÷b+c") && i === 1) return "count";
    if (shape === "(a+b)÷c" && i === 2) return "count";
    if ((shape === "a×b" || shape === "a×b+c" || shape === "a×b-c") && i === 0) return "count";
    return unit;
  }

  const api = { PEOPLE, SHOP, CONTEXTS, BACK_REFERENCE, tell, templateFor, numberUnit, placeWord, plain, storyText, fill };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.ESStories = api; // browser
  }
})();
