/// <reference path="../../../shared/ma.d.ts" />
// Type-checking only (never loaded by the browser).
// In the page, src/stories.js … src/stepMap.js publish their exports as the globals below,
// which the other files and src/app.js read. This tells `npm run check` what they contain.
// The shared Number Squad scripts (../../shared) publish `MA` (with the mission screen, MA.game):
// its types are in shared/ma.d.ts.
declare var MSStories: typeof import("./stories.js");
declare var MSProblems: typeof import("./problems.js");
declare var MSAdaptive: typeof import("./adaptive.js");
declare var MSRewards: typeof import("./rewards.js");
declare var MSProgress: typeof import("./progress.js");
declare var MSStepMap: typeof import("./stepMap.js");

interface Window {
  MSStories: typeof import("./stories.js");
  MSProblems: typeof import("./problems.js");
  MSAdaptive: typeof import("./adaptive.js");
  MSRewards: typeof import("./rewards.js");
  MSProgress: typeof import("./progress.js");
  MSStepMap: typeof import("./stepMap.js");
}
