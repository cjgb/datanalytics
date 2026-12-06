/* Display and accessibility helpers shared by all lessons. Load it just before a page's own <script>.
   1. Sharp canvases: the drawing code keeps using the canvas's logical size (the width/height attributes),
      while the backing store is scaled to the screen's pixel density, so lines and text are crisp.
   2. A slightly larger default canvas font for readability.
   3. Toggle buttons: the tools mark the active option with class "on"; mirror that in aria-pressed
      so screen readers announce which option is selected. */
(function () {
  if (typeof window === 'undefined' || !document.querySelectorAll) return;   // e.g. the Node test suite
  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  document.querySelectorAll('canvas').forEach((c) => {
    const w = c.width, h = c.height;                    // logical coordinate system used by the tools
    c.style.aspectRatio = w + ' / ' + h;
    if (dpr !== 1) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const x = c.getContext('2d');
    x.scale(c.width / w, c.height / h);
    x.font = '12px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  });

  const sync = (b) => b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false');
  document.querySelectorAll('button.on').forEach((b) => {
    Array.from(b.parentElement.children).filter((e) => e.tagName === 'BUTTON').forEach(sync);   // its toggle group
  });
  const obs = new MutationObserver((records) => records.forEach((r) => sync(r.target)));
  document.querySelectorAll('button').forEach((b) => obs.observe(b, { attributes: true, attributeFilter: ['class'] }));
})();
