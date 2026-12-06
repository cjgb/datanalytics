/**
 * Console demo (Node only; not used by the page): `npm run demo:estimate [level]`.
 * Prints a few random missions from one level (default: every level), with the options, the
 * answer, Zoom's trick and the explanation.
 */
const P = require("./problems.js");
const St = require("./stories.js");

const only = process.argv[2];
const families = P.FAMILIES.filter((f) => !only || f.id === only);
if (!families.length) {
  console.log(`Unknown level "${only}". Levels: ${P.FAMILIES.map((f) => f.id).join(", ")}`);
  process.exit(1);
}
const seed = Date.now();
let n = 0;
for (const family of families) {
  console.log(`\n${family.icon}  ${family.name} (${family.about})`);
  for (const schema of family.schemas) {
    const modes = P.SCHEMAS[schema].modes;
    const spec = { family: family.id, seed: `demo:${seed}:${n++}`, schema, mode: modes[(seed + n) % modes.length], extra: n % 3 === 0, trick: n % 2 === 0 };
    let p;
    try { p = P.makeProblem(spec); } catch { continue; }
    console.log(`\n  ${St.storyText(p.story)}`);
    if (p.options.length) console.log(`    options: ${p.options.map((o) => St.plain(o.label)).join(" | ")}`);
    else console.log("    (typed)");
    const a = p.answer;
    console.log(`    answer:  ${a.kind === "choice" ? a.key : St.plain([{ n: a.value, unit: p.unit }])}${a.kind === "number" && a.tolerance ? " (or anything within 15%)" : ""}   (difficulty ${P.difficultyOf(p)}, ${P.SCHEMAS[p.schema].name}, ${p.mode})`);
    console.log(`    trick:   ${St.plain(P.tip(p))}`);
    console.log(`    why:     ${St.plain(P.explain(p))}`);
  }
}
