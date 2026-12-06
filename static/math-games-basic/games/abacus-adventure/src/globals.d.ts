/// <reference path="../../../shared/ma.d.ts" />
// Type-checking only (never loaded by the browser).
// In the page, src/abacus.js, src/beads.js, src/levels.js, src/adventure.js,
// src/bead-art.js and src/minigames.js publish their exports as the globals
// `AbacusLib`, `AbacusBeads`, `AbacusLevels`, `AbacusAdventure`, `AbacusArt`
// and `AbacusGames`, which src/app.js reads. This tells `npm run check` what those globals contain.
// The shared Math Adventures scripts (../../shared) publish `MA`: its types are in shared/ma.d.ts.
declare var AbacusLib: typeof import("./abacus.js");
declare var AbacusBeads: typeof import("./beads.js");
declare var AbacusLevels: typeof import("./levels.js");
declare var AbacusAdventure: typeof import("./adventure.js");
declare var AbacusArt: typeof import("./bead-art.js");
declare var AbacusGames: typeof import("./minigames.js");
