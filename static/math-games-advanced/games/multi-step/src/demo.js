/**
 * Console demo (Node only; not used by the page): `npm run demo:multi-step [level]`.
 * Prints a few random missions from one level (default: every level), each with its steps.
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
  for (let k = 0; k < 2; k++) {
    const p = P.makeProblem({ family: family.id, seed: `demo:${seed}:${n++}`, extra: n % 3 === 0 });
    console.log(`\n  ${St.storyText(p.story)}`);
    for (const line of P.walkthrough(p)) console.log(`    ${St.plain(line)}`);
    console.log(`    hint: ${St.plain(P.hint(p))}   (difficulty ${P.difficultyOf(p)})`);
  }
}
