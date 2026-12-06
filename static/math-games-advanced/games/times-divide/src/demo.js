/**
 * Console demo (Node only; not used by the page): `npm run demo:times-divide [level]`.
 * Prints a few random missions from one level (default: every level), with the answer, the
 * plan, the trick and the difficulty: a quick way to read what the game deals.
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
  for (const op of /** @type {("×" | "÷")[]} */ (["×", "÷"])) {
    const schemas = P.schemasFor(op);
    /** @type {import("./problems.js").Problem | null} */
    let p = null;
    for (let k = 0; !p && k < schemas.length; k++) {
      const spec = {
        family: family.id,
        seed: `demo:${seed}:${n++}`,
        schema: schemas[(seed + n + k) % schemas.length],
        extra: n % 3 === 0,
        trick: n % 2 === 0,
      };
      try { p = P.makeProblem(spec); } catch { /* this level has no story of that type: try the next */ }
    }
    if (!p) continue;
    console.log(`\n  ${St.storyText(p.story)}`);
    console.log(`    answer: ${St.plain(P.calculation(p, true))}   (difficulty ${P.difficultyOf(p)}, ${P.SCHEMAS[p.schema].name})`);
    console.log(`    plan:   ${P.plan(p)}`);
    const tip = P.tipFor(p);
    if (tip) console.log(`    trick:  ${St.plain(tip)}`);
  }
}
