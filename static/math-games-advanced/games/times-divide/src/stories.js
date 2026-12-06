/**
 * The stories: word-problem templates for multiplying and dividing ("A farm has 50 eggs. It
 * packs them in boxes of 6. How many boxes can it fill completely?").
 *
 * Every problem is made of two numbers, n and s: n equal groups (boxes, rows, buses, weeks…)
 * of s each (eggs in a box, seats in a row, euros a week…), which make a total T = n × s.
 * A problem with a remainder has T = n × s + r. The STORY TYPE (schema, see src/problems.js)
 * decides what the story gives and what it asks: the total, the size of a share, the number
 * of groups, what is left over, how many are needed…
 *
 * A CONTEXT is a setting (eggs in boxes, a school trip, the cinema, Echo's superpower,
 * comics at the shop…). It says which story types it can tell (a short template each),
 * which group sizes and numbers of groups sound right there (a minibus seats 8 to 60
 * children), and its extra sentences with a number that isn't needed.
 *
 * Templates use {Who} {He} {he} {his} {His} (a child), {A} {B} (two children or things),
 * and the numbers {N} (groups), {S} (size), {T} (total), {K} (times). A template for a story
 * type with a remainder says what it divides by: "size" (boxes of 6: what's left is less
 * than 6) or "groups" (shared among 6 friends: what's left is less than 6 too).
 *
 * Pure logic, no page code. A classic <script> in the browser (global `TDStories`) and a
 * CommonJS module in Node/Jest.
 */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./numbers.js").Rng} Rng */
/** @typedef {import("../../../shared/stories.js").NumberToken} NumberToken */
/** @typedef {import("../../../shared/stories.js").Part} Part */
/**
 * @typedef {object} Template
 * @property {string[]} text    the sentences
 * @property {string} q         the question
 * @property {string} [noun]    what the answer counts ("boxes"), shown next to the answer box
 * @property {"size" | "groups"} [by]  story types with a remainder: what the total is divided by
 */
/**
 * @typedef {object} Extra  a sentence with a number the problem doesn't need
 * @property {string} text     "{He} also has {E} marbles."
 * @property {Unit} unit       the unit of {E}
 * @property {[number, number]} range  where {E} comes from (cents for money)
 * @property {string} what     what it is about, for the feedback ("the marbles")
 */
/**
 * @typedef {object} Context
 * @property {string} id
 * @property {"groups" | "times"} kind   equal groups, or "… times as many …"
 * @property {Unit} unit       the unit of a group's size and of the total (count, money, km)
 * @property {number} max      the biggest total that still sounds right
 * @property {number} [min]    the smallest total that still sounds right (a stadium seats 1,000 or more)
 * @property {[number, number]} size     group sizes (or, for "times", the smaller amount) that sound right
 * @property {[number, number]} groups   numbers of groups (or, for "times", how many times) that sound right
 * @property {"child" | "two" | null} people  a child ({Who}), two children ({A}, {B}), or none
 * @property {[string, string]} [pair]  fixed names for {A} and {B} ("the helmet", "the bike")
 * @property {string} [ref]    who "it" / "they" is in the questions ("the farm"): when an extra
 *                             sentence comes just before the question, the question names them
 * @property {boolean} [refPlural]  the name is plural ("the children": "do the children need")
 * @property {Partial<Record<string, Template>>} tell  the story types it can tell
 * @property {Extra[]} extras
 */
/** @typedef {Record<string, Part[] | Part>} Vars */
/**
 * @typedef {object} StoryRequest
 * @property {string} schema
 * @property {Context} context
 * @property {{ n: number, s: number, t: number, r: number }} values  groups, size, total, remainder
 * @property {{ at: number, n: number } | null} extra  the unneeded number: which extra, and its value
 * @property {Rng} rng
 */
/**
 * @typedef {object} Story
 * @property {Part[][]} sentences
 * @property {Part[]} question
 * @property {string} noun            what the answer counts ("" for money)
 * @property {string[]} names         who appears
 * @property {string | null} extraAbout
 */

(function () {
  "use strict";

  const node = typeof module === "object" && module.exports;
  /** @type {typeof import("./numbers.js")} */
  const N = node ? require("./numbers.js") : globalThis.TDNumbers;
  /** @type {typeof import("../../../shared/stories.js")} */
  const Kit = node ? require("../../../shared/stories.js") : globalThis.MA.stories;
  // the story tools and the children in the stories, the same in every game (../../shared/stories.js)
  const { PEOPLE, PRONOUNS, tok, fill, capitalise, extraPlaces, plain, storyText } = Kit;

  // ---------------------------------------------------------------- equal groups

  /** @type {Context[]} */
  const GROUPS = [
    {
      id: "eggs", ref: "the farm", kind: "groups", unit: "count", max: 2000, size: [4, 30], groups: [2, 200], people: null,
      tell: {
        "groups-total": { text: ["A farm packs its eggs in boxes of {S}.", "Today it fills {N} boxes."], q: "How many eggs does it pack today?", noun: "eggs" },
        group: { text: ["A farm has {T} eggs.", "It packs them all in boxes of {S}, and every box is full."], q: "How many boxes does it fill?", noun: "boxes" },
        "remainder-left": { text: ["A farm has {T} eggs.", "It packs them in boxes of {S}."], q: "How many eggs are left over when all the full boxes are packed?", noun: "eggs", by: "size" },
        "round-down": { text: ["A farm has {T} eggs.", "It packs them in boxes of {S}."], q: "How many boxes can it fill completely?", noun: "boxes", by: "size" },
        "round-up": { text: ["A farm has {T} eggs.", "Each box holds {S} eggs."], q: "How many boxes does it need to pack all the eggs?", noun: "boxes", by: "size" },
      },
      extras: [
        { text: "The farm has {E} hens.", unit: "count", range: [40, 400], what: "the hens" },
        { text: "A box of eggs costs {E}.", unit: "money", range: [150, 450], what: "the price of a box" },
      ],
    },
    {
      id: "stickers", kind: "groups", unit: "count", max: 1000, size: [2, 60], groups: [2, 12], people: "child",
      tell: {
        "groups-total": { text: ["{Who} gives {S} stickers to each of {his} {N} friends."], q: "How many stickers does {he} give away?", noun: "stickers" },
        share: { text: ["{Who} shares {T} stickers equally among {N} friends."], q: "How many stickers does each friend get?", noun: "stickers" },
        "remainder-left": { text: ["{Who} shares {T} stickers equally among {N} friends.", "Each friend gets as many as possible."], q: "How many stickers are left over?", noun: "stickers", by: "groups" },
        "round-down": { text: ["{Who} shares {T} stickers equally among {N} friends.", "Each friend gets as many as possible."], q: "How many stickers does each friend get?", noun: "stickers", by: "groups" },
      },
      extras: [
        { text: "{His} album has {E} pages.", unit: "count", range: [20, 120], what: "the pages of the album" },
        { text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" },
      ],
    },
    {
      id: "buses", kind: "groups", unit: "count", max: 1000, size: [8, 60], groups: [2, 20], people: null,
      tell: {
        "groups-total": { text: ["{N} buses take a school on a trip.", "Each bus carries {S} children."], q: "How many children go on the trip?", noun: "children" },
        group: { text: ["{T} children go on a school trip.", "Each bus carries {S} children, and every bus is full."], q: "How many buses are there?", noun: "buses" },
        "round-up": { text: ["{T} children are going on a school trip.", "Each bus can carry {S} children."], q: "How many buses are needed so that everyone can go?", noun: "buses", by: "size" },
      },
      extras: [
        { text: "The trip is {E} long.", unit: "km", range: [20, 180], what: "how long the trip is" },
        { text: "{E} teachers go too, in their own car.", unit: "count", range: [2, 6], what: "the teachers (they go by car)" },
      ],
    },
    {
      id: "echo", ref: "Echo", kind: "groups", unit: "count", max: 2000, size: [2, 60], groups: [2, 40], people: null,
      tell: {
        // Echo's superpower: he turns into several Echoes. The stories always say how many
        // Echoes there are in all (never "copies", which could mean Echo plus 3 copies = 4)
        "groups-total": { text: ["Echo uses his superpower and turns into {N} Echoes.", "Each Echo carries {S} sandbags to the river."], q: "How many sandbags do the Echoes carry altogether?", noun: "sandbags" },
        share: { text: ["Echo turns into {N} Echoes to carry {T} crates to the river.", "Each Echo carries the same number of crates."], q: "How many crates does each Echo carry?", noun: "crates" },
        "round-up": { text: ["Echo has to carry {T} crates to the Squad HQ.", "He can turn into as many Echoes as he likes, and each Echo can carry {S} crates."], q: "How many Echoes are needed altogether?", noun: "Echoes", by: "size" },
        "remainder-left": { text: ["Echo turns into {N} Echoes to share out {T} energy bars.", "Each Echo gets the same number, as many as possible."], q: "How many energy bars are left over?", noun: "energy bars", by: "groups" },
      },
      extras: [
        { text: "Echo's superpower lasts {E} minutes.", unit: "count", range: [10, 90], what: "how long Echo's superpower lasts" },
        { text: "The river is {E} away.", unit: "km", range: [2, 30], what: "how far away the river is" },
      ],
    },
    {
      id: "cinema", ref: "the children", refPlural: true, kind: "groups", unit: "count", max: 2000, size: [6, 40], groups: [4, 50], people: null,
      tell: {
        "array-total": { text: ["A cinema has {N} rows of seats.", "Each row has {S} seats."], q: "How many seats are there in the cinema?", noun: "seats" },
        group: { text: ["A cinema has {T} seats.", "There are {S} seats in each row."], q: "How many rows are there?", noun: "rows" },
        "round-up": { text: ["{T} children come to see a film.", "Each row of the cinema has {S} seats."], q: "How many rows do they need?", noun: "rows", by: "size" },
      },
      extras: [
        { text: "A ticket costs {E}.", unit: "money", range: [450, 1200], what: "the price of a ticket" },
        { text: "The film lasts {E} minutes.", unit: "count", range: [85, 140], what: "how long the film is" },
      ],
    },
    {
      id: "orchard", kind: "groups", unit: "count", max: 1000, size: [3, 30], groups: [3, 30], people: null,
      tell: {
        "array-total": { text: ["An orchard has {N} rows of apple trees.", "There are {S} trees in each row."], q: "How many apple trees are there?", noun: "trees" },
        group: { text: ["An orchard has {T} apple trees.", "They are planted in rows of {S}."], q: "How many rows are there?", noun: "rows" },
      },
      extras: [{ text: "Each tree gives about {E} apples.", unit: "count", range: [40, 300], what: "the apples on each tree" }],
    },
    {
      id: "library", ref: "the school library", kind: "groups", unit: "count", max: 3000, size: [10, 60], groups: [2, 60], people: null,
      tell: {
        "groups-total": { text: ["The school library has {N} shelves.", "Each shelf holds {S} books."], q: "How many books fit on the shelves?", noun: "books" },
        group: { text: ["The school library puts {T} new books on shelves.", "Each shelf holds {S} books, and every shelf is full."], q: "How many shelves does it fill?", noun: "shelves" },
        "round-up": { text: ["The school library has {T} books.", "Each shelf holds {S} books."], q: "How many shelves does it need for all the books?", noun: "shelves", by: "size" },
        "remainder-left": { text: ["The school library has {T} books to put away.", "Each shelf holds {S} books, and it fills as many shelves as it can."], q: "How many books are left over?", noun: "books", by: "size" },
      },
      extras: [{ text: "The library is open {E} hours a week.", unit: "count", range: [20, 45], what: "the opening hours" }],
    },
    {
      id: "cards", kind: "groups", unit: "count", max: 500, size: [2, 20], groups: [2, 8], people: "child",
      tell: {
        share: { text: ["{Who} deals {T} cards equally to {N} players."], q: "How many cards does each player get?", noun: "cards" },
        "remainder-left": { text: ["{Who} deals {T} cards to {N} players.", "Everyone gets the same number, as many as possible."], q: "How many cards are left over?", noun: "cards", by: "groups" },
        "round-down": { text: ["{Who} deals {T} cards to {N} players.", "Everyone gets the same number, as many as possible."], q: "How many cards does each player get?", noun: "cards", by: "groups" },
      },
      extras: [{ text: "The game takes {E} minutes.", unit: "count", range: [15, 60], what: "how long the game takes" }],
    },
    {
      id: "teams", ref: "the children", refPlural: true, kind: "groups", unit: "count", max: 600, size: [2, 15], groups: [2, 40], people: null,
      tell: {
        "groups-total": { text: ["{N} teams play in a football tournament.", "Each team has {S} players."], q: "How many players are there altogether?", noun: "players" },
        group: { text: ["{T} children sign up for a football tournament.", "They make teams of {S}, and nobody is left out."], q: "How many teams are there?", noun: "teams" },
        "round-down": { text: ["{T} children sign up for a football tournament.", "Each team needs exactly {S} players."], q: "How many full teams can they make?", noun: "teams", by: "size" },
        "remainder-left": { text: ["{T} children sign up for a football tournament.", "Each team needs exactly {S} players, and they make as many teams as they can."], q: "How many children are not in a team?", noun: "children", by: "size" },
      },
      extras: [{ text: "Each match lasts {E} minutes.", unit: "count", range: [20, 40], what: "how long a match lasts" }],
    },
    {
      id: "robots", ref: "the workshop", kind: "groups", unit: "count", max: 5000, size: [2, 300], groups: [2, 31], people: null,
      tell: {
        "groups-total": { text: ["The Squad's workshop builds {S} robots every day.", "It works for {N} days."], q: "How many robots does it build?", noun: "robots" },
        share: { text: ["The Squad's workshop built {T} robots in {N} days.", "It built the same number every day."], q: "How many robots did it build each day?", noun: "robots" },
      },
      extras: [{ text: "Each robot has {E} wheels.", unit: "count", range: [3, 8], what: "the wheels" }],
    },
    {
      id: "pizza", kind: "groups", unit: "count", max: 400, size: [4, 12], groups: [2, 40], people: null,
      tell: {
        "groups-total": { text: ["At a party there are {N} pizzas.", "Each pizza is cut into {S} slices."], q: "How many slices are there?", noun: "slices" },
        "round-up": { text: ["{T} children are at a party, and each one wants a slice of pizza.", "Each pizza is cut into {S} slices."], q: "How many pizzas are needed?", noun: "pizzas", by: "size" },
      },
      extras: [{ text: "The party lasts {E} hours.", unit: "count", range: [2, 4], what: "how long the party lasts" }],
    },
    // ---- bigger numbers (the calculator missions) ----
    {
      id: "stadium", kind: "groups", unit: "count", max: 100000, min: 1000, size: [20, 150], groups: [10, 250], people: null,
      tell: {
        "array-total": { text: ["A stadium has {N} rows of seats.", "Each row has {S} seats."], q: "How many seats are there in the stadium?", noun: "seats" },
        group: { text: ["A stadium has {T} seats.", "There are {S} seats in each row."], q: "How many rows are there?", noun: "rows" },
        "round-up": { text: ["{T} fans are coming to the final.", "Each row of the stadium has {S} seats."], q: "How many rows will the fans need?", noun: "rows", by: "size" },
      },
      extras: [{ text: "A ticket costs {E}.", unit: "money", range: [1500, 9000], what: "the price of a ticket" }],
    },
    {
      id: "factory", ref: "the factory", kind: "groups", unit: "count", max: 100000, size: [6, 999], groups: [2, 9999], people: null,
      tell: {
        "groups-total": { text: ["A factory packs pencils in boxes of {S}.", "Today it packs {N} boxes."], q: "How many pencils does it pack today?", noun: "pencils" },
        group: { text: ["A factory makes {T} pencils.", "It packs them all in boxes of {S}, and every box is full."], q: "How many boxes does it fill?", noun: "boxes" },
        "round-up": { text: ["A factory has {T} pencils to send.", "Each box holds {S} pencils."], q: "How many boxes does it need for all the pencils?", noun: "boxes", by: "size" },
        "remainder-left": { text: ["A factory has {T} pencils.", "It packs them in boxes of {S}, and fills as many boxes as it can."], q: "How many pencils are left over?", noun: "pencils", by: "size" },
        "round-down": { text: ["A factory has {T} pencils.", "It packs them in boxes of {S}."], q: "How many boxes can it fill completely?", noun: "boxes", by: "size" },
      },
      extras: [{ text: "The factory has {E} workers.", unit: "count", range: [20, 400], what: "the workers" }],
    },
    {
      id: "charity", ref: "the charity", kind: "groups", unit: "count", max: 100000, size: [20, 9999], groups: [2, 99], people: null,
      tell: {
        "groups-total": { text: ["A charity sends {S} books to each of {N} schools."], q: "How many books does it send altogether?", noun: "books" },
        share: { text: ["A charity shares {T} books equally among {N} schools."], q: "How many books does each school get?", noun: "books" },
        "remainder-left": { text: ["A charity shares {T} books among {N} schools.", "Every school gets the same number, as many as possible."], q: "How many books are left over?", noun: "books", by: "groups" },
        "round-down": { text: ["A charity shares {T} books among {N} schools.", "Every school gets the same number, as many as possible."], q: "How many books does each school get?", noun: "books", by: "groups" },
      },
      extras: [{ text: "The charity has {E} volunteers.", unit: "count", range: [12, 90], what: "the volunteers" }],
    },
    // ---- money ----
    {
      id: "comics", kind: "groups", unit: "money", max: 10000, size: [50, 2500], groups: [2, 12], people: "child",
      tell: {
        "groups-total": { text: ["A comic costs {S}.", "{Who} buys {N} comics."], q: "How much does {he} pay?", noun: "" },
        share: { text: ["{Who} buys {N} comics for {T} altogether.", "They all cost the same."], q: "How much does one comic cost?", noun: "" },
        group: { text: ["{Who} spends {T} on comics.", "Each comic costs {S}."], q: "How many comics does {he} buy?", noun: "comics" },
        "round-down": { text: ["{Who} has {T}.", "A comic costs {S}."], q: "How many comics can {he} buy?", noun: "comics", by: "size" },
        "remainder-left": { text: ["{Who} has {T}.", "{He} buys as many comics as {he} can, at {S} each."], q: "How much money does {he} have left?", noun: "", by: "size" },
      },
      extras: [
        { text: "{Who} is {E} years old.", unit: "count", range: [8, 11], what: "how old {Who} is" },
        { text: "The shop sells {E} different comics.", unit: "count", range: [30, 200], what: "how many comics the shop sells" },
      ],
    },
    {
      id: "tickets", ref: "the class", kind: "groups", unit: "money", max: 100000, size: [200, 3000], groups: [2, 40], people: null,
      tell: {
        "groups-total": { text: ["A ticket for the science museum costs {S}.", "A class buys {N} tickets."], q: "How much do they pay altogether?", noun: "" },
        share: { text: ["{N} tickets for the science museum cost {T} altogether."], q: "How much does one ticket cost?", noun: "" },
        group: { text: ["A class spends {T} on tickets for the science museum.", "Each ticket costs {S}."], q: "How many tickets does the class buy?", noun: "tickets" },
        "round-down": { text: ["A class has {T} to spend on museum tickets.", "Each ticket costs {S}."], q: "How many tickets can they buy?", noun: "tickets", by: "size" },
      },
      extras: [{ text: "The museum opens at {E} o'clock.", unit: "count", range: [9, 10], what: "when the museum opens" }],
    },
    {
      id: "present", kind: "groups", unit: "money", max: 20000, size: [100, 3000], groups: [2, 10], people: null,
      tell: {
        "groups-total": { text: ["{N} friends each pay {S} towards a birthday present."], q: "How much does the present cost?", noun: "" },
        share: { text: ["{N} friends buy a birthday present for {T}.", "They share the cost equally."], q: "How much does each friend pay?", noun: "" },
      },
      extras: [{ text: "The birthday party starts at {E} o'clock.", unit: "count", range: [3, 5], what: "when the party starts" }],
    },
    {
      id: "savings", kind: "groups", unit: "money", max: 50000, size: [50, 2500], groups: [2, 40], people: "child",
      tell: {
        "groups-total": { text: ["{Who} saves {S} every week.", "{He} does this for {N} weeks."], q: "How much has {he} saved?", noun: "" },
        share: { text: ["{Who} saved {T} in {N} weeks.", "{He} saved the same amount every week."], q: "How much did {he} save each week?", noun: "" },
        "round-up": { text: ["{Who} wants a skateboard that costs {T}.", "{He} saves {S} every week."], q: "How many weeks does {he} need to save?", noun: "weeks", by: "size" },
      },
      extras: [{ text: "The skate park is {E} away.", unit: "km", range: [2, 15], what: "how far away the skate park is" }],
    },
  ];

  // ---------------------------------------------------------------- "… times as many …"

  /** @type {Context[]} */
  const TIMES = [
    {
      id: "card-collections", kind: "times", unit: "count", max: 5000, size: [2, 800], groups: [2, 12], people: "two",
      tell: {
        "times-bigger": { text: ["{A} has {S} trading cards.", "{B} has {K} times as many."], q: "How many trading cards does {B} have?", noun: "cards" },
        "times-smaller": { text: ["{B} has {T} trading cards.", "That is {K} times as many as {A} has."], q: "How many trading cards does {A} have?", noun: "cards" },
        "times-factor": { text: ["{A} has {S} trading cards.", "{B} has {T} trading cards."], q: "How many times bigger is {B}'s collection than {A}'s?", noun: "times" },
      },
      extras: [{ text: "{A} also has {E} stamps.", unit: "count", range: [10, 90], what: "the stamps" }],
    },
    {
      id: "game-points", kind: "times", unit: "count", max: 100000, size: [10, 9999], groups: [2, 12], people: "two",
      tell: {
        "times-bigger": { text: ["{A} scored {S} points in a video game.", "{B} scored {K} times as many points."], q: "How many points did {B} score?", noun: "points" },
        "times-smaller": { text: ["{B} scored {T} points in a video game.", "That is {K} times as many points as {A} scored."], q: "How many points did {A} score?", noun: "points" },
        "times-factor": { text: ["{A} scored {S} points in a video game, and {B} scored {T} points."], q: "How many times as many points as {A} did {B} score?", noun: "times" },
      },
      extras: [{ text: "The game has {E} levels.", unit: "count", range: [20, 150], what: "the levels" }],
    },
    {
      id: "towers", kind: "times", unit: "count", max: 1000, size: [8, 120], groups: [2, 9], people: null, pair: ["the bank", "the Squad tower"],
      tell: {
        "times-bigger": { text: ["The bank is {S} metres tall.", "The Squad tower is {K} times as tall."], q: "How tall is the Squad tower?", noun: "metres" },
        "times-smaller": { text: ["The Squad tower is {T} metres tall.", "That is {K} times as tall as the bank."], q: "How tall is the bank?", noun: "metres" },
        "times-factor": { text: ["The bank is {S} metres tall, and the Squad tower is {T} metres tall."], q: "How many times as tall as the bank is the Squad tower?", noun: "times" },
      },
      extras: [{ text: "The Squad tower has {E} windows.", unit: "count", range: [200, 900], what: "the windows" }],
    },
    {
      id: "prices", kind: "times", unit: "money", max: 100000, size: [200, 9000], groups: [2, 10], people: null, pair: ["the helmet", "the bike"],
      tell: {
        "times-bigger": { text: ["A helmet costs {S}.", "A bike costs {K} times as much."], q: "How much does the bike cost?", noun: "" },
        "times-smaller": { text: ["A bike costs {T}.", "That is {K} times as much as a helmet."], q: "How much does the helmet cost?", noun: "" },
        "times-factor": { text: ["A helmet costs {S}, and a bike costs {T}."], q: "How many times as much as the helmet does the bike cost?", noun: "times" },
      },
      extras: [{ text: "The shop has {E} bikes.", unit: "count", range: [12, 80], what: "how many bikes the shop has" }],
    },
    {
      id: "flights", kind: "times", unit: "km", max: 20000, size: [10, 2000], groups: [2, 12], people: null, pair: ["Nova", "Echo"],
      tell: {
        "times-bigger": { text: ["Nova flew {S} on patrol.", "Echo flew {K} times as far."], q: "How many kilometres did Echo fly?", noun: "km" },
        "times-smaller": { text: ["Echo flew {T} on patrol.", "That is {K} times as far as Nova flew."], q: "How many kilometres did Nova fly?", noun: "km" },
        "times-factor": { text: ["Nova flew {S} on patrol, and Echo flew {T}."], q: "How many times as far as Nova did Echo fly?", noun: "times" },
      },
      extras: [{ text: "They took off at {E} o'clock.", unit: "count", range: [6, 9], what: "when they took off" }],
    },
  ];

  const CONTEXTS = [...GROUPS, ...TIMES];

  // ---------------------------------------------------------------- building text

  /** Sentences that lean on the one before ("That is …", "It …", "Each …", "They …"). */
  const BACK_REFERENCE = /^(That|It|Its|She|He|Her|His|They|Each|Everyone|Today|There are|The rest)\b/;

  /**
   * "How many boxes does it fill?" -> "How many boxes does the farm fill?" ("do they" becomes
   * "does the class", or "do the children"; "himself" stays).
   * @param {Part[]} question @param {string} ref @param {boolean} [plural] @returns {Part[]}
   */
  function named(question, ref, plural = false) {
    if (!ref) return question;
    return question.map((p) => (typeof p !== "string" ? p
      : p.replace(/\bdo they\b/, `${plural ? "do" : "does"} ${ref}`).replace(/\b(does|did|can|will|has) (it|he|she|they)\b/, `$1 ${ref}`)));
  }

  /**
   * Tell the story for a problem.
   * @param {StoryRequest} r @returns {Story}
   */
  function tell(r) {
    const { schema, context: ctx, values, rng } = r;
    const t = ctx.tell[schema];
    if (!t) throw new Error(`${ctx.id} can't tell ${schema}`);
    /** @type {Vars} */
    const vars = {
      N: tok(values.n, "count"), K: tok(values.n, "count"),
      S: tok(values.s, ctx.unit), T: tok(values.t, ctx.unit),
    };
    /** @type {string[]} */
    let names = [];
    if (ctx.people === "child") {
      const p = N.pick(rng, PEOPLE);
      const pr = PRONOUNS[p.pronoun];
      Object.assign(vars, { Who: p.name, he: pr.he, He: pr.He, his: pr.his, His: pr.His });
      names = [p.name];
    } else if (ctx.people === "two") {
      const [a, b] = N.shuffle(rng, PEOPLE).slice(0, 2).map((p) => p.name);
      Object.assign(vars, { A: a, B: b });
      names = [a, b];
    } else if (ctx.pair) {
      names = [...ctx.pair];
    }
    const sentences = t.text.map((line) => capitalise(fill(line, vars)));
    let question = capitalise(fill(t.q, vars));

    let extraAbout = null;
    if (r.extra) {
      const ex = ctx.extras[r.extra.at];
      if (!ex) throw new Error(`${ctx.id} has no extra #${r.extra.at}`);
      const sentence = capitalise(fill(ex.text, { ...vars, E: [tok(r.extra.n, ex.unit)] }));
      // after the first sentence, never just before one that leans on the sentence before it
      // ("… times as many" leans on whatever came just before it: in those stories the extra
      // sentence goes at the end)
      const places = ctx.kind === "times" ? [sentences.length] : extraPlaces(sentences, BACK_REFERENCE);
      const at = N.pick(rng, places);
      sentences.splice(at, 0, sentence);
      extraAbout = ex.what.replace("{Who}", names[0] || "").replace("{A}", names[0] || "");
      // just before the question, a pronoun there could point at the extra sentence: name them
      if (at === sentences.length - 1) question = named(question, ctx.ref || names[0] || "", !!ctx.refPlural);
    }
    return { sentences, question, noun: t.noun || "", names, extraAbout };
  }

  const api = { PEOPLE, GROUPS, TIMES, CONTEXTS, BACK_REFERENCE, tell, plain, storyText, fill, named };

  if (typeof module === "object" && module.exports) {
    module.exports = api; // Node / Jest
  } else {
    globalThis.TDStories = api; // browser
  }
})();
