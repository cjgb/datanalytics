/**
 * Console demo (Node only; not used by the page): `npm run demo:plus-minus [level]`.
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
  for (const op of /** @type {("+" | "-")[]} */ (["+", "-"])) {
    const schemas = P.schemasFor(op);
    const spec = {
      family: family.id,
      seed: `demo:${seed}:${n++}`,
      schema: schemas[(seed + n) % schemas.length],
      extra: n % 3 === 0,
      trick: !!family.trick && n % 2 === 0,
    };
    const p = P.makeProblem(spec);
    console.log(`\n  ${St.storyText(p.story)}`);
    console.log(`    answer: ${St.plain(P.calculation(p, true))}   (difficulty ${P.difficultyOf(p)}, ${P.SCHEMAS[p.schema].name})`);
    console.log(`    plan:   ${P.plan(p)}`);
    const tip = P.trickTip(p);
    if (tip) console.log(`    trick:  ${St.plain(tip)}`);
  }
}
