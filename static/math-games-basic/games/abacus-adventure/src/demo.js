// Tiny non-interactive demo: prints one random problem solved step by step.
// Run with: npm start   (or: node src/demo.js)
"use strict";
const { Abacus, generateProblem, solve, describeSteps } = require("./abacus.js");

function main() {
  const abacus = new Abacus(2, 0);
  const problem = generateProblem(0, 99);
  const { result } = solve(problem);

  console.log(`Solve: ${problem.a} ${problem.op} ${problem.b} = ?`);
  abacus.setValue(problem.a);
  console.log("Abacus set to:");
  console.log(abacus.render());
  for (const step of describeSteps(problem)) {
    console.log(`  ${step}`);
  }
  if (problem.op === "+") abacus.add(problem.b);
  else abacus.subtract(problem.b);
  console.log("Abacus now shows:");
  console.log(abacus.render());
  console.log(`Answer: ${result}`);
}

if (require.main === module) {
  main();
}
