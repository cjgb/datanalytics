/// <reference path="../../../shared/ma.d.ts" />
// Type-checking only (never loaded by the browser).
// In the page, src/numbers.js … src/barModel.js publish their exports as the globals below,
// which the other files and src/app.js read. This tells `npm run check` what they contain.
// The shared Number Squad scripts (../../shared) publish `MA` (with the mission screen, MA.game):
// its types are in shared/ma.d.ts.
declare var PMNumbers: typeof import("./numbers.js");
declare var PMStories: typeof import("./stories.js");
declare var PMProblems: typeof import("./problems.js");
declare var PMAdaptive: typeof import("./adaptive.js");
declare var PMRewards: typeof import("./rewards.js");
declare var PMProgress: typeof import("./progress.js");
declare var PMBarModel: typeof import("./barModel.js");

interface Window {
  PMNumbers: typeof import("./numbers.js");
  PMStories: typeof import("./stories.js");
  PMProblems: typeof import("./problems.js");
  PMAdaptive: typeof import("./adaptive.js");
  PMRewards: typeof import("./rewards.js");
  PMProgress: typeof import("./progress.js");
  PMBarModel: typeof import("./barModel.js");
  MA: typeof MA;
}
