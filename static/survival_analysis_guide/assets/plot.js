/* Small drawing helpers shared by the interactive tools (canvas 2D context).
   frame(...)      maps data coordinates to a rectangle of the canvas
   drawAxes(...)   axes with tick marks, tick labels and axis titles (the y title sits above the axis:
                   leave about 22 px above the frame)
   drawStep(...)   a step function (horizontal, then vertical): survival curves must be drawn this way
   fillStepBand(...) the shaded region between two step functions (e.g. a confidence band) */

/* Map the data window [xmin, xmax] × [ymin, ymax] onto the pixel rectangle from (x0, y0) (top left)
   to (x1, y1) (bottom right). With logY the vertical axis is logarithmic (ymin must be > 0). */
function frame(x0, y0, x1, y1, xmin, xmax, ymin, ymax, logY) {
  const ty = logY ? Math.log10 : (v) => v;
  const X = (v) => x0 + (v - xmin) / (xmax - xmin) * (x1 - x0);
  const Y = (v) => y1 - (ty(v) - ty(ymin)) / (ty(ymax) - ty(ymin)) * (y1 - y0);
  return { x0, y0, x1, y1, xmin, xmax, ymin, ymax, X, Y };
}

/* Axes along the left and bottom edges of the frame, with ticks and labels. */
function drawAxes(ctx, f, o) {
  o = o || {};
  const fmt = (v) => (Math.abs(v) >= 1000 ? v.toLocaleString('en') : String(+v.toFixed(3)));
  ctx.save();
  ctx.strokeStyle = '#888'; ctx.lineWidth = 1; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x0, f.y1); ctx.lineTo(f.x1, f.y1); ctx.stroke();
  ctx.fillStyle = '#555'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  (o.xticks || []).forEach((v) => {
    const px = f.X(v); ctx.beginPath(); ctx.moveTo(px, f.y1); ctx.lineTo(px, f.y1 + 4); ctx.stroke();
    ctx.fillText(o.fmtX ? o.fmtX(v) : fmt(v), px, f.y1 + 6);
  });
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  (o.yticks || []).forEach((v) => {
    const py = f.Y(v); ctx.beginPath(); ctx.moveTo(f.x0 - 4, py); ctx.lineTo(f.x0, py); ctx.stroke();
    ctx.fillText(o.fmtY ? o.fmtY(v) : fmt(v), f.x0 - 6, py);
  });
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  if (o.xlabel) ctx.fillText(o.xlabel, (f.x0 + f.x1) / 2, f.y1 + 20);        // below the tick labels
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  if (o.ylabel) ctx.fillText(o.ylabel, f.x0 - 12, f.y0 - 8);                 // above the axis, clear of the curves
  ctx.restore();
}

/* "Nice" tick values covering [lo, hi] (the first tick is at or below lo, the last at or above hi),
   with steps of 1, 2, 2.5 or 5 times a power of ten. Use the first and last ticks as the axis range. */
function niceTicks(lo, hi, n) {
  const raw = (hi - lo) / (n || 4), p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  const out = [];
  for (let v = Math.floor(lo / step + 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toPrecision(12));
  if (out[out.length - 1] < hi - step * 1e-9) out.push(+(out[out.length - 1] + step).toPrecision(12));
  return out;
}

/* Step function through points [[t0, y0], [t1, y1], ...] sorted by t: the value y_i holds from t_i
   until t_{i+1}; the last value is extended to `until` (default: the right edge of the frame). */
function drawStep(ctx, f, pts, o) {
  o = o || {};
  ctx.save();
  ctx.strokeStyle = o.color || '#000'; ctx.lineWidth = o.width || 2; ctx.setLineDash(o.dash || []);
  ctx.beginPath(); ctx.moveTo(f.X(pts[0][0]), f.Y(pts[0][1]));
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(f.X(pts[i][0]), f.Y(pts[i - 1][1]));       // horizontal
    ctx.lineTo(f.X(pts[i][0]), f.Y(pts[i][1]));           // vertical
  }
  ctx.lineTo(f.X(o.until === undefined ? f.xmax : o.until), f.Y(pts[pts.length - 1][1]));
  ctx.stroke();
  ctx.restore();
}

/* Shade between two step functions given as [[t, lower, upper], ...] sorted by t. */
function fillStepBand(ctx, f, rows, fill, until) {
  const end = until === undefined ? f.xmax : until;
  ctx.save(); ctx.fillStyle = fill;
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i][0], b = i + 1 < rows.length ? rows[i + 1][0] : end;
    const top = f.Y(rows[i][2]), bottom = f.Y(rows[i][1]);
    ctx.fillRect(f.X(a), top, f.X(b) - f.X(a), bottom - top);
  }
  ctx.restore();
}
