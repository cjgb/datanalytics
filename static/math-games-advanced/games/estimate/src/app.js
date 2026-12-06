/**
 * The browser game: Zoom's estimating missions (rounding, and getting close with every
 * operation).
 *
 * The mission screen is the shared one (../../shared/game.js: the start, the meter and the
 * ranks, stars and hero gear, feedback, 👀 Show me, Legend). This file says what is
 * Estimate!'s own: a problem is a story, then the best estimate picked (options ten times
 * apart, twice apart or neighbours) or typed (close is right: within 15%), a number rounded,
 * "is there enough?" or "is that answer about right?". A wrong yes / no is explained at once.
 * Help by stage: Zoom's trick shown (guided), on 💡 (hints), none.
 *
 * Needs the shared scripts (MA) and src/numbers.js … src/numberLine.js to be loaded first.
 * Grown-ups: open index.html?debug to see the skills and each problem's difficulty.
 */
(function () {
  "use strict";

  const N = window.ESNumbers;
  const P = window.ESProblems;
  const Line = window.ESNumberLine;

  /** @typedef {import("./problems.js").Problem} Problem */
  /** Yes or no, about right or not: answers in words. @param {Problem} p */
  const inWords = (p) => p.schema === "enough" || p.schema === "check";
  /** The number line, with the real answer on it or not. @param {Problem} p @param {boolean} reveal */
  const line = (p, reveal) => { const model = P.numberLine(p, reveal); return model ? Line.svg(model) : null; };

  MA.game.start({
    hero: "zoom",
    heroName: "Zoom",
    legend: "You reached the top level of Estimate!: big numbers, money, two operations, and estimates you make all by yourself!",
    rankColor: "#e8590c",
    N, P, A: window.ESAdaptive, R: window.ESRewards, PR: window.ESProgress,
    page: { placeholder: "about…", answerNoun: true },

    unitAfter: (p) => (p.unit === "money" ? "" : p.story.noun),
    intro(p, c, h) {
      const typed = p.options.length === 0;
      const lines = [];
      if (h.tip === "shown" || c.helped) lines.push(P.tip(p));
      else lines.push(h.tip === "button"
        ? "No need to work it out exactly: get close! Stuck? 💡 shows Zoom's trick."
        : "You're on your own for this one, hero! Get close, fast. 💪");
      if (p.schema === "about" && !typed) lines.push("Pick the best estimate: the one nearest the real answer.");
      if (p.schema === "about" && typed) lines.push("Type your estimate. A round number close to the real answer is perfect.");
      return lines;
    },
    // the answers to pick from (estimates, yes or no, about right or not), or typed
    choices: (p) => (p.options.length
      ? p.options.map((opt) => {
        const value = opt.value !== undefined ? opt.value : opt.key;
        return {
          label: opt.label,
          noun: !inWords(p) && p.story.noun && p.unit !== "money" ? ` ${p.story.noun}` : "",
          data: { key: opt.key }, value, right: P.isRight(p, value),
        };
      })
      : null),
    wordChoices: inWords,
    // an estimate may have decimals (about 13.5 pages a day): that's a number too
    read: (parsed) => (parsed.ok ? { value: parsed.value } : parsed.reason === "decimal" ? { value: parsed.decimal } : null),
    nudges: { money: ["Type an amount of money, like ", { n: 1250, unit: "money" }, "."], number: "Type your answer as a number, like 400." },
    isRight: (p, value) => P.isRight(p, /** @type {number | string} */ (value)),
    tidy: () => null, // an estimate stays as the child typed it
    // yes or no: once one is wrong, the other is no choice at all
    endsOnWrong: (p) => p.options.length === 2,
    hintButton: (h) => h.tip === "button",
    // Zoom's trick comes with the number line (for rounding): from the start, after 💡, or
    // never; once solved or shown, the line with the real answer on it
    picture(p, stage, { c, h }) {
      if (stage === "start") return h.tip === "shown" || c.helped ? line(p, false) : null;
      return line(p, stage !== "hint");
    },
    hint: (p) => [P.tip(p)],
    showMe: (p) => ["Here's how to crack it:", P.tip(p)],
    complete: () => [],
    working: (p, shown) => [shown ? "The answer: " : "✔ ", ...P.explain(p)],

    debugSkills: (sk) => `skills: rounding, adding and taking away ${sk.addsub.toFixed(1)} · multiplying and dividing ${sk.muldiv.toFixed(1)}`,
    debugProblem(p) {
      const a = p.answer;
      return `problem: ${p.shape} [${p.terms.join(", ")}] = ${Math.round(p.exact * 100) / 100} · ` +
        `answer ${a.kind === "choice" ? a.key : a.value + (a.tolerance ? ` (±${a.tolerance * 100}%)` : "")} · ${p.family} · ` +
        `${P.SCHEMAS[p.schema].name} · mode ${p.mode} · story "${p.context}"` + (p.spec.trick ? " · with a trap" : "") +
        (p.extra ? ` · extra number ${p.extra.n}` : "");
    },
  });
})();
