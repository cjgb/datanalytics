/// <reference path="../../../shared/ma.d.ts" />
// Type-checking only (never loaded by the browser).
// In the page, src/numbers.js … src/barModel.js publish their exports as the globals below,
// which the other files and src/app.js read. This tells `npm run check` what they contain.
// The shared Number Squad scripts (../../shared) publish `MA` (with the mission screen, MA.game):
// its types are in shared/ma.d.ts.
declare var TDNumbers: typeof import("./numbers.js");
declare var TDStories: typeof import("./stories.js");
declare var TDProblems: typeof import("./problems.js");
declare var TDAdaptive: typeof import("./adaptive.js");
declare var TDRewards: typeof import("./rewards.js");
declare var TDProgress: typeof import("./progress.js");
declare var TDBarModel: typeof import("./barModel.js");

interface Window {
  TDNumbers: typeof import("./numbers.js");
  TDStories: typeof import("./stories.js");
  TDProblems: typeof import("./problems.js");
  TDAdaptive: typeof import("./adaptive.js");
  TDRewards: typeof import("./rewards.js");
  TDProgress: typeof import("./progress.js");
  TDBarModel: typeof import("./barModel.js");
}
