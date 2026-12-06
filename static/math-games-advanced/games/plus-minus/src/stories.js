/**
 * The stories: word-problem templates that turn a calculation into a story ("Maya had 34
 * stickers. She got 25 from her uncle. How many stickers does she have now?").
 *
 * A story is put together from independent pieces, so the same calculation can be told in
 * hundreds of ways:
 *   - a STORY TYPE (schema, see src/problems.js): something grows or shrinks (change),
 *     two parts make a whole (combine), or two amounts are compared (compare);
 *   - WHAT IS UNKNOWN: the result, the change or the start; the whole or a part; the
 *     difference, the bigger or the smaller amount;
 *   - a CONTEXT (stickers, game coins, the Squad HQ, a bakery, pocket money, prices…), with
 *     its own actions ("got … from her uncle", "spent … on a comic") and words;
 *   - the PEOPLE (names with he/she), or a thing that owns the amount ("it");
 *   - now and then an EXTRA NUMBER that isn't needed ("The farm also has 23 cows." in a
 *     problem about birds): reading carefully is part of the skill.
 *
 * Every number in a story is 2 or more, so the nouns are always plural.
 *
 * A story is made of parts: plain text, and number tokens { n, unit } (the page shows them
 * in bold, the tests read them back). Pure logic, no page code. A classic <script> in the
 * browser (global `PMStories`) and a CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("../../../shared/stories.js").NumberToken} NumberToken */
/** @typedef {import("../../../shared/stories.js").Part} Part */
/** @typedef {"change" | "combine" | "compare"} StoryKind */
/**
 * @typedef {object} Person
 * @property {string} name
 * @property {"she" | "he" | "it"} pronoun
 * @property {string} [ref]   how to name a thing again mid-sentence ("the bakery" for "A bakery")
 */
/**
 * @typedef {object} Action  something that happens to the amount (a gain or a loss)
 * @property {string} past     "got {A} from {his} uncle"  ({A}: the amount)
 * @property {string} some     "got some more from {his} uncle"  (the amount unknown)
 * @property {string} q        "get from {his} uncle"  (for "How many … did she get from her uncle?")
 * @property {string} [subject]  someone else does it: "Sneaky Glitch" ("Sneaky Glitch stole …")
 * @property {string} [qSubject] and in the question: "Glitch" ("How many … did Glitch steal?")
 */
/**
 * @typedef {object} Extra  a sentence with a number the problem doesn't need
 * @property {string} text     "{He} also has {E} marbles."
 * @property {Unit} unit       the unit of {E}
 * @property {[number, number]} range  where {E} comes from (cents for money)
 * @property {string} what     what it is about, for the feedback ("the marbles")
 */
/**
 * @typedef {object} ChangeContext
 * @property {string} id
 * @property {"change"} kind
 * @property {Unit} unit
 * @property {number} max      the biggest amount that still sounds right (cents for money)
 * @property {number} [min]    the smallest amount that still sounds right (not counting changes
 *                             and differences): nobody walks 40 steps on a whole Saturday
 * @property {string} [noun]   what is counted (count only): "stickers"
 * @property {Person | null} owner  a fixed owner (a thing: "The Squad HQ"), or null: a child
 * @property {string} [had]    the first sentence: "{Who} had {X} in {his} piggy bank." (default "{Who} had {X}.")
 * @property {Action[]} gains
 * @property {Action[]} losses
 * @property {Extra[]} extras
 */
/**
 * @typedef {object} CombineContext
 * @property {string} id
 * @property {"combine"} kind
 * @property {Unit} unit
 * @property {number} max
 * @property {number} [min]
 * @property {[string, string]} labels   the two parts, short, for the bar model: ["hens", "ducks"]
 * @property {string} whole    the whole, short, for the bar model: "birds"
 * @property {(v: Vars) => StoryText} total   both parts given, the whole asked
 * @property {(v: Vars) => StoryText} part    the whole and one part given, the other part asked
 * @property {Extra[]} extras
 */
/**
 * @typedef {object} CompareContext
 * @property {string} id
 * @property {"compare"} kind
 * @property {Unit} unit
 * @property {number} max
 * @property {number} [min]
 * @property {string} [noun]   what is counted (count only): "points"
 * @property {string} v        the verb as used in statements: "scored", "has", "costs"
 * @property {string} base     …in questions: "score", "have", "cost"
 * @property {string} aux      "did", "does"
 * @property {string} [suffix] after the first amount: " in a video game"
 * @property {[Person, Person] | null} things  fixed things compared (prices), or null: two children
 * @property {string} [howMuch]  the money question ("How much" for prices; default "How much money")
 * @property {Extra[]} extras
 */
/** @typedef {ChangeContext | CombineContext | CompareContext} Context */
/** @typedef {Record<string, Part[] | Part>} Vars */
/** @typedef {{ sentences: Part[][], question: Part[] }} StoryText */
/**
 * @typedef {object} StoryRequest
 * @property {string} schema   see SCHEMAS in src/problems.js
 * @property {Context} context
 * @property {Record<string, number>} values   the amounts the schema uses (see tell*)
 * @property {{ at: number, n: number } | null} extra  the unneeded number: which of the
 *                                             context's extras (index) and its value; or null
 * @property {Rng} rng
 */
/**
 * @typedef {object} Story
 * @property {Part[][]} sentences
 * @property {Part[]} question
 * @property {string[]} names          who appears (for the bar model labels)
 * @property {string | null} extraAbout  what the unneeded number is about ("the cows (they aren't birds)")
 * @property {Record<string, string>} labels  short labels for the bar model
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.PMNumbers;
  /** @type {typeof import("../../../shared/stories.js")} */
  const Kit = node ? require("../../../shared/stories.js") : globalThis.MA.stories;
  // the story tools and the children in the stories, the same in every game (../../shared/stories.js)
  const { PEOPLE, PRONOUNS, tok, S, fill, capitalise, extraPlaces, plain, storyText } = Kit;

  // ---------------------------------------------------------------- the contexts

  /** @type {ChangeContext[]} */
  const CHANGE = [
    {
      id: "stickers", kind: "change", unit: "count", max: 1500, noun: "stickers", owner: null,
      gains: [
        { past: "got {A} from {his} uncle", some: "got some more from {his} uncle", q: "get from {his} uncle" },
        { past: "bought {A} at the shop", some: "bought some more at the shop", q: "buy at the shop" },
        { past: "won {A} in a swap game", some: "won some more in a swap game", q: "win in the swap game" },
      ],
      losses: [
        { past: "gave {A} to {his} best friend", some: "gave some to {his} best friend", q: "give to {his} best friend" },
        { past: "stuck {A} in {his} album", some: "stuck some in {his} album", q: "stick in {his} album" },
        { past: "traded away {A}", some: "traded some away", q: "trade away" },
      ],
      extras: [
        { text: "{He} also has {E} marbles.", unit: "count", range: [12, 240], what: "the marbles" },
        { text: "{His} album has {E} pages.", unit: "count", range: [24, 160], what: "the pages of the album" },
        { text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" },
      ],
    },
    {
      id: "coins", kind: "change", unit: "count", max: 10000, noun: "coins", owner: null,
      had: "{Who} had {X} in {his} video game.",
      gains: [
        { past: "won {A} in a bonus level", some: "won some more in a bonus level", q: "win in the bonus level" },
        { past: "found {A} in a secret cave", some: "found some more in a secret cave", q: "find in the secret cave" },
      ],
      losses: [
        { past: "spent {A} on a jetpack", some: "spent some on a jetpack", q: "spend on the jetpack" },
        { past: "lost {A} when {he} fell into the lava", some: "lost some when {he} fell into the lava", q: "lose in the lava" },
      ],
      extras: [
        { text: "The game has {E} levels.", unit: "count", range: [20, 150], what: "the levels" },
        { text: "{He} has played it for {E} days.", unit: "count", range: [10, 300], what: "the days" },
      ],
    },
    {
      id: "energy", kind: "change", unit: "count", max: 10000, min: 50, noun: "energy cells",
      owner: { name: "The Squad HQ", pronoun: "it", ref: "the Squad HQ" },
      had: "{Who} had {X} in its store.",
      gains: [
        { past: "got a delivery of {A}", some: "got a delivery of some more", q: "get in the delivery" },
        { past: "charged {A} with its solar panels", some: "charged some more with its solar panels", q: "charge with its solar panels" },
        { subject: "Nova", past: "brought in {A} from the power plant", some: "brought in some more from the power plant", q: "bring in from the power plant", qSubject: "Nova" },
      ],
      losses: [
        { past: "used {A} to power the Squad jet", some: "used some to power the Squad jet", q: "use to power the Squad jet" },
        { past: "sent {A} to the city hospital", some: "sent some to the city hospital", q: "send to the city hospital" },
        { subject: "Sneaky Glitch", past: "stole {A} from it", some: "stole some of them", q: "steal", qSubject: "Glitch" },
      ],
      extras: [
        { text: "The HQ has {E} rooms.", unit: "count", range: [12, 90], what: "the rooms" },
        { text: "The Squad jet can fly {E} without stopping.", unit: "km", range: [800, 3000], what: "how far the jet can fly" },
      ],
    },
    {
      id: "bakery", kind: "change", unit: "count", max: 5000, min: 20, noun: "bread rolls",
      owner: { name: "A bakery", pronoun: "it", ref: "the bakery" },
      gains: [
        { past: "baked another {A}", some: "baked some more", q: "bake" },
        { past: "got {A} from its second shop", some: "got some more from its second shop", q: "get from its second shop" },
      ],
      losses: [
        { past: "sold {A} in the morning", some: "sold some in the morning", q: "sell in the morning" },
        { past: "gave {A} to a school party", some: "gave some to a school party", q: "give to the school party" },
      ],
      extras: [
        { text: "It has {E} ovens.", unit: "count", range: [3, 12], what: "the ovens" },
        { text: "The bakery opened {E} years ago.", unit: "count", range: [5, 80], what: "how old the bakery is" },
      ],
    },
    {
      id: "bank", kind: "change", unit: "count", max: 10000, noun: "gold coins",
      owner: { name: "The city bank", pronoun: "it", ref: "the bank" },
      gains: [
        { subject: "Nova", past: "brought back {A} that had been stolen", some: "brought back some that had been stolen", q: "bring back", qSubject: "Nova" },
        { past: "got {A} from the mint", some: "got some more from the mint", q: "get from the mint" },
      ],
      losses: [
        { subject: "Sneaky Glitch", past: "stole {A}", some: "stole some", q: "steal", qSubject: "Glitch" },
        { past: "sent {A} to the museum", some: "sent some to the museum", q: "send to the museum" },
      ],
      extras: [
        { text: "The bank has {E} safes.", unit: "count", range: [4, 40], what: "the safes" },
        { text: "Glitch ran {E} away.", unit: "km", range: [3, 60], what: "how far Glitch ran" },
      ],
    },
    {
      id: "piggy", kind: "change", unit: "money", max: 10000, owner: null,
      had: "{Who} had {X} in {his} piggy bank.",
      gains: [
        { past: "earned {A} washing cars", some: "earned some money washing cars", q: "earn washing cars" },
        { past: "got {A} for {his} birthday", some: "got some money for {his} birthday", q: "get for {his} birthday" },
      ],
      losses: [
        { past: "spent {A} on a comic", some: "spent some of it on a comic", q: "spend on the comic" },
        { past: "spent {A} on a football", some: "spent some of it on a football", q: "spend on the football" },
        { past: "gave {A} to charity", some: "gave some of it to charity", q: "give to charity" },
      ],
      extras: [
        { text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" },
        { text: "A sticker book costs {E}.", unit: "money", range: [250, 1500], what: "the sticker book" },
      ],
    },
    {
      id: "cafe", kind: "change", unit: "money", max: 10000, owner: { name: "The school café", pronoun: "it", ref: "the café" },
      had: "{Who} had {X} in the till.",
      gains: [
        { past: "took {A} at lunchtime", some: "took some more money at lunchtime", q: "take at lunchtime" },
        { past: "took {A} at the school fair", some: "took some more money at the school fair", q: "take at the school fair" },
      ],
      losses: [
        { past: "paid {A} for new cups", some: "paid some of it for new cups", q: "pay for the new cups" },
        { past: "paid {A} for fruit", some: "paid some of it for fruit", q: "pay for the fruit" },
      ],
      extras: [
        { text: "It sold {E} sandwiches.", unit: "count", range: [20, 150], what: "the sandwiches" },
        { text: "A juice costs {E}.", unit: "money", range: [80, 250], what: "the price of a juice" },
      ],
    },
  ];

  /** @type {CombineContext[]} */
  const COMBINE = [
    {
      id: "library", kind: "combine", unit: "count", max: 10000, min: 100, labels: ["fiction", "non-fiction"], whole: "books",
      total: (v) => ({
        sentences: [S(["The city library has ", v.X, " fiction books and ", v.Y, " non-fiction books."])],
        question: ["How many books does it have altogether?"],
      }),
      part: (v) => ({
        sentences: [S(["The city library has ", v.W, " books."]), S([v.X, " of them are fiction books. The rest are non-fiction books."])],
        question: ["How many non-fiction books does it have?"],
      }),
      extras: [{ text: "The library is open {E} hours a week.", unit: "count", range: [30, 60], what: "the opening hours" }],
    },
    {
      id: "stadium", kind: "combine", unit: "count", max: 10000, min: 100, labels: ["adults", "children"], whole: "people",
      total: (v) => ({
        sentences: [S(["At the football stadium, there were ", v.X, " adults and ", v.Y, " children."])],
        question: ["How many people were there in total?"],
      }),
      part: (v) => ({
        sentences: [S(["There were ", v.W, " people at the football stadium."]), S([v.X, " of them were adults. The rest were children."])],
        question: ["How many children were there?"],
      }),
      extras: [{ text: "The match lasted {E} minutes.", unit: "count", range: [90, 120], what: "how long the match lasted" }],
    },
    {
      id: "museum", kind: "combine", unit: "count", max: 10000, labels: ["Saturday", "Sunday"], whole: "visitors",
      total: (v) => ({
        sentences: [S(["On Saturday, ", v.X, " people visited the science museum."]), S(["On Sunday, ", v.Y, " people visited it."])],
        question: ["How many people visited the museum over the weekend?"],
      }),
      part: (v) => ({
        sentences: [S(["Over the weekend, ", v.W, " people visited the science museum."]), S(["On Saturday, ", v.X, " people came."])],
        question: ["How many people came on Sunday?"],
      }),
      extras: [{ text: "A ticket costs {E}.", unit: "money", range: [450, 1500], what: "the price of a ticket" }],
    },
    {
      id: "farm", kind: "combine", unit: "count", max: 1000, labels: ["hens", "ducks"], whole: "birds",
      total: (v) => ({
        sentences: [S(["A farm has ", v.X, " hens and ", v.Y, " ducks."])],
        question: ["How many birds does the farm have altogether?"],
      }),
      part: (v) => ({
        sentences: [S(["A farm has ", v.W, " birds."]), S([v.X, " of them are hens and the rest are ducks."])],
        question: ["How many ducks are there?"],
      }),
      extras: [{ text: "The farm also has {E} cows.", unit: "count", range: [12, 90], what: "the cows (they aren't birds)" }],
    },
    {
      id: "patrol", kind: "combine", unit: "km", max: 5000, labels: ["Monday", "Tuesday"], whole: "both days",
      total: (v) => ({
        sentences: [S(["On Monday, Nova flew ", v.X, " on patrol."]), S(["On Tuesday, she flew ", v.Y, "."])],
        question: ["How many kilometres did she fly on the two days altogether?"],
      }),
      part: (v) => ({
        sentences: [S(["Nova flew ", v.W, " on patrol on Monday and Tuesday."]), S(["On Monday, she flew ", v.X, "."])],
        question: ["How many kilometres did she fly on Tuesday?"],
      }),
      extras: [{ text: "Her jet can carry {E} people.", unit: "count", range: [6, 40], what: "how many people the jet carries" }],
    },
    {
      id: "robots", kind: "combine", unit: "count", max: 5000, labels: ["May", "June"], whole: "robots",
      total: (v) => ({
        sentences: [S(["The Squad's workshop built ", v.X, " robots in May and ", v.Y, " robots in June."])],
        question: ["How many robots did the workshop build in the two months?"],
      }),
      part: (v) => ({
        sentences: [S(["The Squad's workshop built ", v.W, " robots in May and June."]), S([v.X, " of them were built in May."])],
        question: ["How many robots were built in June?"],
      }),
      extras: [{ text: "Each robot has {E} wheels.", unit: "count", range: [3, 8], what: "the wheels" }],
    },
    {
      id: "shopping", kind: "combine", unit: "money", max: 10000, labels: ["{one}", "{two}"], whole: "together",
      total: (v) => ({
        sentences: [S([v.ONE_A, " costs ", v.X, " and ", v.TWO_A, " costs ", v.Y, "."])],
        question: ["How much do they cost altogether?"],
      }),
      part: (v) => ({
        sentences: [S(["Together, ", v.one_a, " and ", v.TWO_A, " cost ", v.W, "."]), S(["The ", v.ONE, " costs ", v.X, "."])],
        question: S(["How much does the ", v.TWO, " cost?"]),
      }),
      extras: [{ text: "The shop has {E} other toys.", unit: "count", range: [20, 300], what: "the other toys" }],
    },
    {
      id: "trip", kind: "combine", unit: "money", max: 10000, labels: ["bus", "tickets"], whole: "the trip",
      total: (v) => ({
        sentences: [S(["The school trip costs ", v.X, " for the bus and ", v.Y, " for the museum tickets."])],
        question: ["How much does the trip cost altogether?"],
      }),
      part: (v) => ({
        sentences: [S(["The school trip costs ", v.W, " in total."]), S(["The bus costs ", v.X, "."])],
        question: ["How much do the museum tickets cost?"],
      }),
      extras: [{ text: "{E} children are going on the trip.", unit: "count", range: [20, 60], what: "how many children are going" }],
    },
  ];

  /** Things bought together (the "shopping" context). */
  const SHOPPING = [
    ["skateboard", "helmet"], ["football", "pump"], ["backpack", "pencil case"], ["board game", "puzzle"],
    ["kite", "ball"], ["tennis racket", "cap"], ["guitar", "songbook"],
  ];

  /** @type {CompareContext[]} */
  const COMPARE = [
    {
      id: "points", kind: "compare", unit: "count", max: 10000, noun: "points", v: "scored", base: "score", aux: "did",
      suffix: " in a video game", things: null,
      extras: [{ text: "The game has {E} levels.", unit: "count", range: [20, 150], what: "the levels" }],
    },
    {
      id: "cards", kind: "compare", unit: "count", max: 2000, noun: "trading cards", v: "has", base: "have", aux: "does",
      things: null,
      extras: [{ text: "{A} also has {E} stamps.", unit: "count", range: [12, 200], what: "the stamps" }],
    },
    {
      id: "pages", kind: "compare", unit: "count", max: 2000, noun: "pages", v: "read", base: "read", aux: "did",
      suffix: " this month", things: null,
      extras: [{ text: "Their class library has {E} books.", unit: "count", range: [80, 600], what: "the class library" }],
    },
    {
      id: "steps", kind: "compare", unit: "count", max: 10000, min: 500, noun: "steps", v: "walked", base: "walk", aux: "did",
      suffix: " on Saturday", things: null,
      extras: [{ text: "{A} is {E} years old.", unit: "count", range: [8, 11], what: "how old {A} is" }],
    },
    {
      id: "cycling", kind: "compare", unit: "km", max: 1500, min: 20, v: "cycled", base: "cycle", aux: "did",
      suffix: " this summer", things: null,
      extras: [{ text: "{A}'s bike has {E} gears.", unit: "count", range: [3, 24], what: "the gears" }],
    },
    {
      id: "savings", kind: "compare", unit: "money", max: 10000, v: "saved", base: "save", aux: "did",
      suffix: " for the summer", things: null,
      extras: [{ text: "The summer holiday lasts {E} days.", unit: "count", range: [40, 80], what: "how long the holiday is" }],
    },
    {
      id: "prices", kind: "compare", unit: "money", max: 10000, min: 2500, v: "costs", base: "cost", aux: "does", howMuch: "How much",
      things: [{ name: "the red bike", pronoun: "it" }, { name: "the blue bike", pronoun: "it" }],
      extras: [{ text: "The shop has {E} bikes.", unit: "count", range: [12, 80], what: "how many bikes the shop has" }],
    },
  ];

  const CONTEXTS = [...CHANGE, ...COMBINE, ...COMPARE];

  /** Sentences that lean on the one before ("That is …", "It …", "Now she …"). */
  const BACK_REFERENCE = /^(That|It|Its|She|He|Her|His|Now|The rest|On Sunday|On Tuesday)\b/;

  // ---------------------------------------------------------------- building text

  /** "a skateboard", "an umbrella". @param {string} noun */
  const withArticle = (noun) => (/^[aeiou]/i.test(noun) ? "an " : "a ") + noun;

  /** The words for an amount of a context: { amt(n), howMany, … }. @param {{ unit: Unit, noun?: string }} ctx */
  function wordsFor(ctx) {
    const count = ctx.unit === "count";
    const noun = ctx.noun || "";
    return {
      /** "25 stickers", "€12.75", "250 km" @param {number} n */
      amt: (n) => (count ? [tok(n, "count"), " " + noun] : [tok(n, ctx.unit)]),
      /** "some stickers", "some money" */
      some: count ? `some ${noun}` : ctx.unit === "money" ? "some money" : "some kilometres",
      howMany: count ? `How many ${noun}` : ctx.unit === "money" ? "How much money" : "How many kilometres",
      howManyMore: count ? `How many more ${noun}` : ctx.unit === "money" ? "How much more money" : "How many more kilometres",
      howManyFewer: count ? `How many fewer ${noun}` : ctx.unit === "money" ? "How much less money" : "How many fewer kilometres",
      /** "25 more points", "€12.75 more" @param {number} n */
      more: (n) => (count ? [tok(n, "count"), ` more ${noun}`] : [tok(n, ctx.unit), " more"]),
      /** "25 fewer points", "€12.75 less" @param {number} n */
      fewer: (n) => (count ? [tok(n, "count"), ` fewer ${noun}`] : [tok(n, ctx.unit), " less"]),
    };
  }

  /** Pronoun words for templates. @param {Person} p @param {string} [who] the name as written */
  function personVars(p, who) {
    const pr = PRONOUNS[p.pronoun];
    return { Who: who || p.name, he: pr.he, He: pr.He, his: pr.his, His: pr.His };
  }

  // ---------------------------------------------------------------- the story types


  /**
   * A change story: someone (or something) had an amount, gained or lost some.
   * values: start, change, result (one of them is the unknown, see schema).
   * @param {StoryRequest} r @param {ChangeContext} ctx @returns {Story}
   */
  function tellChange(r, ctx) {
    const { schema, values, rng } = r;
    /** @type {Person} */
    const person = ctx.owner || N.pick(rng, PEOPLE);
    const gain = schema.startsWith("join");
    const action = N.pick(rng, gain ? ctx.gains : ctx.losses);
    const W = wordsFor(ctx);
    const pv = personVars(person);
    const had = ctx.had || "{Who} had {X}.";
    const { start, change, result } = values;
    const unknown = schema.split("-")[1]; // result | change | start

    /** the action sentence, with the amount given or unknown @param {boolean} known */
    const act = (known) => {
      const text = known ? action.past : action.some;
      const subject = action.subject || "{He}";
      return capitalise(fill(`${subject} ${text}.`, { ...pv, A: W.amt(change) }));
    };
    const leftWord = gain ? "" : " left";
    const nowHas = capitalise(fill(`Now {he} has {Z}${leftWord}.`, { ...pv, Z: W.amt(result) }));
    const hadSome = ctx.had
      ? fill(had.replace("{X}", "{SOME}"), { ...pv, SOME: W.some })
      : fill("{Who} had {SOME}.", { ...pv, SOME: W.some });

    /** @type {Part[][]} */
    let sentences;
    /** @type {Part[]} */
    let question;
    // With an extra sentence, the question names the owner: a pronoun could point at the
    // extra sentence's subject instead ("The Squad jet can fly … How many did it have?").
    const named = !!r.extra;
    const qv = named ? { ...pv, he: person.ref || person.name } : pv;
    const doer = action.subject ? action.qSubject || action.subject : qv.he;
    if (unknown === "result") {
      sentences = [fill(had, { ...pv, X: W.amt(start) }), act(true)];
      question = fill(`${W.howMany} does {he} have ${gain ? "now" : "left"}?`, qv);
    } else if (unknown === "change") {
      sentences = [fill(had, { ...pv, X: W.amt(start) }), act(false), nowHas];
      question = fill(`${W.howMany} did ${doer} ${action.q}?`, qv);
    } else {
      sentences = [hadSome, act(true), nowHas];
      question = fill(`${W.howMany} did {he} have at the start?`, qv);
    }
    const labels = gain
      ? { start: "at the start", change: "more", result: "now" }
      : { start: "at the start", change: action.subject ? "taken" : "gone", result: "left" };
    return { sentences: sentences.map(capitalise), question: capitalise(question), names: [pv.Who], extraAbout: null, labels };
  }

  /**
   * A combine story: two parts make a whole. values: a, b, whole.
   * @param {StoryRequest} r @param {CombineContext} ctx @returns {Story}
   */
  function tellCombine(r, ctx) {
    const { schema, values, rng } = r;
    // the templates say what is counted themselves ("… fiction books and … non-fiction books")
    const amount = (/** @type {number} */ n) => [tok(n, ctx.unit)];
    /** @type {Vars} */
    const v = { X: amount(values.a), Y: amount(values.b), W: amount(values.whole) };
    let labels = { a: ctx.labels[0], b: ctx.labels[1], whole: ctx.whole };
    if (ctx.id === "shopping") {
      const [one, two] = N.pick(rng, SHOPPING);
      Object.assign(v, { ONE: one, TWO: two, ONE_A: capitalise([withArticle(one)]), one_a: withArticle(one), TWO_A: withArticle(two) });
      labels = { a: one, b: two, whole: "together" };
    }
    const told = schema === "combine-whole" ? ctx.total(v) : ctx.part(v);
    return { sentences: told.sentences.map(capitalise), question: capitalise(told.question), names: [], extraAbout: null, labels };
  }

  /**
   * A compare story: A has more than B. values: big, small, diff.
   * @param {StoryRequest} r @param {CompareContext} ctx @returns {Story}
   */
  function tellCompare(r, ctx) {
    const { schema, values, rng } = r;
    const W = wordsFor(ctx);
    let A, B;
    if (ctx.things) [A, B] = N.shuffle(rng, ctx.things).map((t) => t.name);
    else [A, B] = N.shuffle(rng, PEOPLE).slice(0, 2).map((p) => p.name);
    const Cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
    const suffix = ctx.suffix || "";
    const howMany = ctx.unit === "money" && ctx.howMuch ? ctx.howMuch : W.howMany;
    const howManyMore = ctx.unit === "money" && ctx.howMuch ? `${ctx.howMuch} more` : W.howManyMore;
    const howManyFewer = ctx.unit === "money" && ctx.howMuch ? `${ctx.howMuch} less` : W.howManyFewer;
    const { big, small, diff } = values;
    const says = (/** @type {string} */ who, /** @type {Part[]} */ what, /** @type {string} */ end = "") => S([Cap(who), ` ${ctx.v} `, what, end, "."]);
    /** @type {Part[][]} */
    let sentences;
    /** @type {Part[]} */
    let question;
    switch (schema) {
      case "compare-diff": {
        sentences = [says(A, W.amt(big), suffix), says(B, W.amt(small))];
        question = rng() < 0.5
          ? [`${howManyMore} ${ctx.aux} ${A} ${ctx.base} than ${B}?`]
          : [`${howManyFewer} ${ctx.aux} ${B} ${ctx.base} than ${A}?`];
        break;
      }
      case "compare-more":
        sentences = [says(B, W.amt(small), suffix), says(A, W.more(diff), ` than ${B}`)];
        question = [`${howMany} ${ctx.aux} ${A} ${ctx.base}?`];
        break;
      case "compare-fewer":
        sentences = [says(A, W.amt(big), suffix), says(B, W.fewer(diff), ` than ${A}`)];
        question = [`${howMany} ${ctx.aux} ${B} ${ctx.base}?`];
        break;
      case "compare-more-inv":
        sentences = [says(A, W.amt(big), suffix), S(["That is ", W.more(diff), ` than ${B} ${ctx.v}.`])];
        question = [`${howMany} ${ctx.aux} ${B} ${ctx.base}?`];
        break;
      case "compare-fewer-inv":
        sentences = [says(B, W.amt(small), suffix), S(["That is ", W.fewer(diff), ` than ${A} ${ctx.v}.`])];
        question = [`${howMany} ${ctx.aux} ${A} ${ctx.base}?`];
        break;
      default:
        throw new Error(`not a compare story: ${schema}`);
    }
    return {
      sentences: sentences.map(capitalise), question: capitalise(question), names: [A, B], extraAbout: null,
      labels: { big: A, small: B, diff: "difference" },
    };
  }

  /**
   * Tell a story for a calculation. With `extra`, a sentence with a number the problem
   * doesn't need goes in before the question.
   * @param {StoryRequest} r @returns {Story}
   */
  function tell(r) {
    const ctx = r.context;
    const story = ctx.kind === "change" ? tellChange(r, ctx) : ctx.kind === "combine" ? tellCombine(r, ctx) : tellCompare(r, ctx);
    if (r.extra) {
      const ex = ctx.extras[r.extra.at];
      if (!ex) throw new Error(`${ctx.id} has no extra #${r.extra.at}`);
      const who = story.names[0] || "";
      const person = PEOPLE.find((p) => p.name === who) || (ctx.kind === "change" && ctx.owner) || { name: who, pronoun: "it" };
      /** @type {Vars} */
      const vars = { ...personVars(person, who), A: who, E: [tok(r.extra.n, ex.unit)] };
      const sentence = capitalise(fill(ex.text, vars));
      // after the first sentence, never just before one that points back at the one before it
      story.sentences.splice(N.pick(r.rng, extraPlaces(story.sentences, BACK_REFERENCE)), 0, sentence);
      story.extraAbout = ex.what.replace("{Who}", who).replace("{A}", who);
    }
    return story;
  }

  /** The extras a context can add (range and unit), for choosing the unneeded number. @param {Context} ctx */
  const extrasOf = (ctx) => ctx.extras;

  const api = { PEOPLE, CHANGE, COMBINE, COMPARE, CONTEXTS, SHOPPING, tell, extrasOf, plain, storyText, fill, withArticle };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.PMStories = api; // browser
  }
})();
