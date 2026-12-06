/**
 * Runtime options from the URL (all optional, for grown-ups and tests):
 *   ?seed=123   replay the same puzzles
 *   ?fast       speed up every animation (used by automated tests)
 *   ?debug      expose FI.debug (current round data) for automated tests
 */
(function (FI) {
  'use strict';

  const params = new URLSearchParams(globalThis.location ? globalThis.location.search : '');
  const seedParam = params.get('seed');
  const reducedMotion = !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);

  FI.config = {
    seed: seedParam !== null && /^\d+$/.test(seedParam) ? Number(seedParam) : null,
    fast: params.has('fast'),
    debug: params.has('debug'),
    reducedMotion,
    /** Multiply every animation/wait by this. */
    speed: params.has('fast') ? 0.02 : 1,
  };
})(globalThis.FI = globalThis.FI || {});
