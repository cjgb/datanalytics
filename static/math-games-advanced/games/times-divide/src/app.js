/**
 * The browser game: Echo's word-problem missions with times and divide.
 *
 * The mission screen is the shared one (../../shared/game.js: the start, the meter and the
 * ranks, stars and hero gear, feedback, 👀 Show me, Legend). This file says what is Times &
 * Divide's own: the box says what the answer counts ("boxes"); a decimal typed for a number
 * of things (a calculator's 3.25 buses) is a mistake worth explaining, not a typo; the last
 * level is the calculator missions, where the skill is choosing × or ÷. Help by stage:
 * guided (Echo says how, the bar model is drawn, pick from four), hints (💡 shows the bar
 * model and the plan, for a star), on my own.
 *
 * Needs the shared scripts (MA) and src/numbers.js … src/barModel.js to be loaded first.
 * Grown-ups: open index.html?debug to see the skills and each problem's difficulty.
 */
(function () {
  "use strict";

  const N = window.TDNumbers;
  const P = window.TDProblems;
  const Bar = window.TDBarModel;

  /** @typedef {import("./problems.js").Problem} Problem */
  /** The tip for these numbers, if any, as a line. @param {Problem} p */
  const tipOf = (p) => { const tip = P.tipFor(p); return tip ? [tip] : []; };

  MA.game.start({
    hero: "echo",
    heroName: "Echo",
    legend: "You reached the top level of Times & Divide: every table, remainders that need thinking, and the calculator missions!",
    N, P, A: window.TDAdaptive, R: window.TDRewards, PR: window.TDProgress,
    page: { answerNoun: true },

    // the box says what the answer is: € in front of money, the thing counted after a number
    unit: (p) => p.answerUnit,
    unitAfter: (p) => (p.answerUnit === "money" ? "" : p.story.noun),
    newLevel: (f) => [`New level: ${f.icon} ${f.name}! `, f.about.replace("Like", "Numbers like"), "."],
    tagClasses: { "calculator-tag": (p) => p.calculator },
    intro(p, c, h) {
      const lines = [];
      if (h.plan || c.helped) {
        lines.push(P.plan(p));
        if (h.trickTip) lines.push(...tipOf(p));
      } else if (p.calculator) {
        lines.push("🧮 Calculator mission! Use a calculator for the numbers. You decide: × or ÷?");
      }
      if (!h.plan && !c.helped) {
        lines.push(h.bar === "button"
          ? "Read the story carefully and work it out. Stuck? 💡 shows a hint."
          : "You're on your own for this one, hero! Read it carefully. 💪");
      }
      if (h.choices) lines.push("Pick the right answer.");
      return lines;
    },
    choices: (p, h) => (h.choices
      ? P.choicesFor(p).map((ch) => {
        const noun = p.answerUnit === "count" && p.story.noun ? p.story.noun : "";
        return {
          label: N.format(ch.value, p.answerUnit) + (noun ? " " : ""), noun,
          data: { value: String(ch.value) }, value: ch.value, right: ch.value === p.answer,
        };
      })
      : null),
    // a calculator's 3.25 buses: a real mistake, about what the answer means
    read: (parsed) => (parsed.ok ? { value: parsed.value } : parsed.reason === "decimal" ? { wrong: { decimal: parsed.decimal } } : null),
    hintButton: (h) => h.bar === "button",
    // the bar model: from the start (guided), after 💡, or not at all; the ? filled in at the end
    picture(p, stage, { visible, c, h }) {
      const show = stage === "start" ? h.bar === "shown" || c.helped : stage === "solved" ? visible : true;
      return show ? Bar.svg(P.barModel(p), { reveal: stage === "solved" || stage === "shown" }) : null;
    },
    hint: (p) => ["Here's a hint: the bar model shows the story. The ? is what the question asks.", P.plan(p), ...tipOf(p)],
    showMe: (p) => [`Here's how to crack it: ${P.plan(p)}`, ...tipOf(p)],
    complete: (p) => [...P.calculation(p, true), " "],
    working: (p, shown) => [shown ? "The answer: " : "✔ ", ...P.calculation(p, true)],

    debugSkills: (sk) => `skills: multiplying ${sk.mul.toFixed(1)} · dividing ${sk.div.toFixed(1)}`,
    debugProblem: (p) => `problem: ${p.x} ${p.op} ${p.y}` + (p.r ? ` (remainder ${p.r})` : "") +
      ` -> answer ${p.answer} (${p.answerUnit}) · ${p.family} · ` +
      `${P.SCHEMAS[p.schema].name} · story "${p.context}"` + (p.spec.trick ? " · trick numbers" : "") +
      (p.extra ? ` · extra number ${p.extra.n}` : ""),
  });
})();
