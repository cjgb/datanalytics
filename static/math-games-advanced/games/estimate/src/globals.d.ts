/// <reference path="../../../shared/ma.d.ts" />
// Type-checking only (never loaded by the browser).
// In the page, src/numbers.js … src/numberLine.js publish their exports as the globals below,
// which the other files and src/app.js read. This tells `npm run check` what they contain.
// The shared Number Squad scripts (../../shared) publish `MA` (with the mission screen, MA.game):
// its types are in shared/ma.d.ts.
declare var ESNumbers: typeof import("./numbers.js");
declare var ESStories: typeof import("./stories.js");
declare var ESProblems: typeof import("./problems.js");
declare var ESAdaptive: typeof import("./adaptive.js");
declare var ESRewards: typeof import("./rewards.js");
declare var ESProgress: typeof import("./progress.js");
declare var ESNumberLine: typeof import("./numberLine.js");

interface Window {
  ESNumbers: typeof import("./numbers.js");
  ESStories: typeof import("./stories.js");
  ESProblems: typeof import("./problems.js");
  ESAdaptive: typeof import("./adaptive.js");
  ESRewards: typeof import("./rewards.js");
  ESProgress: typeof import("./progress.js");
  ESNumberLine: typeof import("./numberLine.js");
}
