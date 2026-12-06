/**
 * The browser game: Nova's word-problem missions with plus and minus.
 *
 * The mission screen is the shared one (../../shared/game.js: the start, the meter and the
 * ranks, stars and hero gear, feedback, 👀 Show me, Legend). This file says what is Plus &
 * Minus's own: a problem is a story to read, then the answer typed (or, with the most help,
 * picked from four). Help by stage: guided (Nova says how, the bar model is drawn, pick from
 * four), hints (💡 shows the bar model and the plan, for a star), on my own.
 *
 * Needs the shared scripts (MA) and src/numbers.js … src/barModel.js to be loaded first.
 * Grown-ups: open index.html?debug to see the skills and each problem's difficulty.
 */
(function () {
  "use strict";

  const N = window.PMNumbers;
  const P = window.PMProblems;
  const Bar = window.PMBarModel;

  /** @typedef {import("./problems.js").Problem} Problem */
  /** The trick numbers' tip, if any, as a line. @param {Problem} p */
  const tipOf = (p) => { const tip = P.trickTip(p); return tip ? [tip] : []; };

  MA.game.start({
    hero: "nova",
    heroName: "Nova",
    legend: "You reached the top level of Plus & Minus: the hardest word problems there are, up to 10,000 and big money!",
    N, P, A: window.PMAdaptive, R: window.PMRewards, PR: window.PMProgress,

    unitAfter: (p) => (p.unit === "km" ? "km" : ""),
    newLevel: (f) => [`New level: ${f.icon} ${f.name}! `, f.about.replace("Like", "Numbers like"), "."],
    intro(p, c, h) {
      const lines = [];
      if (h.plan || c.helped) {
        lines.push(P.plan(p));
        if (h.trickTip) lines.push(...tipOf(p));
      } else {
        lines.push(h.bar === "button"
          ? "Read the story carefully and work it out. Stuck? 💡 shows a hint."
          : "You're on your own for this one, hero! Read it carefully. 💪");
      }
      if (h.choices) lines.push("Pick the right answer.");
      return lines;
    },
    choices: (p, h) => (h.choices
      ? P.choicesFor(p).map((ch) => ({ label: N.format(ch.value, p.unit), data: { value: String(ch.value) }, value: ch.value, right: ch.value === p.answer }))
      : null),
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

    debugSkills: (sk) => `skills: adding ${sk.add.toFixed(1)} · taking away ${sk.sub.toFixed(1)}`,
    debugProblem: (p) => `problem: ${p.x} ${p.op === "+" ? "+" : "−"} ${p.y} = ${p.answer} (${p.unit}) · ${p.family} · ` +
      `${P.SCHEMAS[p.schema].name} · story "${p.context}"` + (p.trick ? ` · trick ${p.trick.id}` : "") +
      (p.extra ? ` · extra number ${p.extra.n}` : ""),
  });
})();
