const { generateProblem, solve, describeSteps, NumberLine } = require("./numberLine");

// Tiny non-interactive console demo. Run with: node src/game.js
function main() {
  const line = new NumberLine(0, 20, 0);
  const problem = generateProblem(0, 20);
  const { result } = solve(problem);

  console.log(`Solve: ${problem.a} ${problem.op} ${problem.b} = ?`);
  console.log(`Start at ${problem.a} on the number line.`);
  for (const step of describeSteps(problem)) {
    console.log(`  ${step}`);
  }
  line.reset(problem.a);
  if (problem.op === "+") line.moveRight(problem.b);
  else line.moveLeft(problem.b);
  console.log(`You land on ${line.position}. Answer: ${result}`);
}

if (require.main === module) {
  main();
}
