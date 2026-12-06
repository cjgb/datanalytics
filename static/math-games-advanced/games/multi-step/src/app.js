/**
 * The browser game: Atlas's multi-step missions (problems that take two or three steps).
 *
 * The mission screen is the shared one (../../shared/game.js: the start, the meter and the
 * ranks, stars and hero gear, feedback, 👀 Show me, Legend). This file says what is
 * Multi-Step's own: a problem is a story, then the final answer typed (or, with the most
 * help, picked from four). A wrong answer that is really an earlier step's answer, or a step
 * done with the wrong operation, gets a reply about that; "Show me" walks through every step.
 * Help by stage: guided (Atlas's step-1 hint and the step map, pick from four), hints (💡
 * shows how to do step 1, for a star), on my own.
 *
 * Needs the shared scripts (MA) and src/stories.js … src/stepMap.js to be loaded first.
 * Grown-ups: open index.html?debug to see the skill and each problem's difficulty.
 */
(function () {
  "use strict";

  const N = MA.numbers;
  const P = window.MSProblems;
  const Map = window.MSStepMap;

  /** @typedef {import("./problems.js").Problem} Problem */
  /** The answer, and what it counts. @param {Problem} p @returns {import("../../../shared/stories.js").Part[]} */
  const answerWithNoun = (p) => [{ n: p.answer, unit: p.unit === "km" ? "count" : p.unit }, p.unit === "count" && p.story.noun ? ` ${p.story.noun}` : ""];

  MA.game.start({
    hero: "atlas",
    heroName: "Atlas",
    legend: "You reached the top level of Multi-Step: three-step missions with big numbers and money, planned and cracked on your own!",
    N, P, A: window.MSAdaptive, R: window.MSRewards, PR: window.MSProgress,
    page: { hintLabel: "💡 How to start (costs a ⭐)", answerNoun: true },

    // the box says what the answer is: € in front of money, the thing counted after a number
    unitAfter: (p) => (p.unit === "money" ? "" : p.story.noun),
    intro(p, c, h) {
      const lines = [];
      if (h.hint === "shown" || c.helped) lines.push(P.hint(p));
      else lines.push(h.hint === "button"
        ? `This mission takes ${p.steps.length} steps. Plan them, then work it out! Stuck? 💡 shows how to start.`
        : `${p.steps.length} steps, on your own. Plan first, hero! 💪`);
      if (h.choices) lines.push("Pick the right answer.");
      return lines;
    },
    choices: (p, h) => (h.choices
      ? P.choicesFor(p).map((ch) => {
        const noun = p.unit === "count" && p.story.noun ? p.story.noun : "";
        return {
          label: N.format(ch.value, p.unit) + (noun ? " " : ""), noun,
          data: { value: String(ch.value) }, value: ch.value, right: ch.value === p.answer,
        };
      })
      : null),
    // a number with a point, for a number of things: a mistake (every step here works out whole)
    read: (parsed) => (parsed.ok ? { value: parsed.value } : parsed.reason === "decimal" ? { wrong: parsed.decimal } : null),
    hintButton: (h) => h.hint === "button",
    // Atlas's step map: step 1 from the start (guided) or after 💡; every step, with its
    // result, once solved or shown
    picture(p, stage, { c, h }) {
      if (stage === "start" && h.hint !== "shown" && !c.helped) return null;
      return stage === "start" || stage === "hint" ? Map.svg(P.stepMap(p, 1, false)) : Map.svg(P.stepMap(p, p.steps.length, true));
    },
    hint: (p) => [P.hint(p), "Then keep going, one step at a time!"],
    showMe: (p) => ["Here's how to crack it, step by step:", ...p.story.steps],
    complete: (p) => [...answerWithNoun(p), " "],
    // (the step map above shows every step: here, just the answer)
    working: (p, shown) => [shown ? "The answer: " : "✔ The answer: ", ...answerWithNoun(p)],

    debugSkills: (sk) => `skill: ${sk.steps.toFixed(1)}`,
    debugProblem: (p) => `problem: ${p.shape} ${JSON.stringify(p.values)} -> steps ${p.steps.map((s) => s.result).join(", ")} · ` +
      `answer ${p.answer} (${p.unit}) · ${p.family} · story "${p.template}"` +
      (p.extra ? ` · extra number ${p.extra.n}` : ""),
  });
})();
