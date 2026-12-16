// Drift Detection Method (DDM) on a synthetic stream.
class DDMDetector {
  constructor(minInstances = 30, warnZ = 2.0, driftZ = 3.0) {
    this.minInstances = minInstances;
    this.warnZ = warnZ;
    this.driftZ = driftZ;
    this.reset();
  }
  reset() {
    this.n = 0;
    this.p = 1.0;
    this.s = 0.0;
    this.pMin = Infinity;
    this.sMin = Infinity;
    this.state = 'NOMINAL';
  }
  update(isError /* 0 or 1 */) {
    // Running error rate and its binomial standard deviation
    this.n += 1;
    this.p += (isError - this.p) / this.n;
    this.s = Math.sqrt((this.p * (1 - this.p)) / this.n);
    if (this.n < this.minInstances) return this.state;
    // Keep the best operating point seen so far
    if (this.p + this.s <= this.pMin + this.sMin) {
      this.pMin = this.p;
      this.sMin = this.s;
    }
    // Compare the current level with that minimum
    const level = this.p + this.s;
    if (level >= this.pMin + this.driftZ * this.sMin) {
      this.state = 'DRIFT';
    } else if (level >= this.pMin + this.warnZ * this.sMin) {
      this.state = 'WARNING';
    } else {
      this.state = 'NOMINAL';
    }
    return this.state;
  }
}

const WINDOW = 160;
const $ = (key) => document.querySelector(`[data-ddm=${key}]`);
const canvas = $('chart'), ctx = canvas.getContext('2d'), pause = $('pause'), pill = $('pill'), code = $('code');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ddm = new DDMDetector();
let history, drifts, pTrue, shifting, debt, visible, running = !reduced;

function retrain() {
  [pTrue, debt, shifting] = [0.05, 0.5, false];
  ddm.reset();
}

function sample() {
  if (shifting) pTrue = Math.min(0.28, pTrue + 0.006);
  // Stratified stream: evenly spaced errors plus jitter
  debt += pTrue * (0.8 + 0.4 * Math.random());
  const isError = +(debt >= 1);
  debt -= isError;
  const end = ddm.update(isError) === 'DRIFT';
  history = [...history, { ...ddm, end }].slice(-WINDOW);
  if (end) { drifts += 1; retrain(); }
}

function advance(count) {
  while (count--) sample();
  const { n, p, s } = history.at(-1);
  // Hold the alarm on screen while the new model settles
  const state = drifts && ddm.n < 48 ? 'DRIFT → RETRAIN' : ddm.state;
  if (pill.textContent !== state) pill.textContent = pill.dataset.state = state;
  const stats = { n, p: p.toFixed(3), s: s.toFixed(3), drifts };
  for (const key in stats) $(key).textContent = stats[key];
  $('inject').disabled = shifting;
  draw();
}

function reset() {
  [history, drifts] = [[], 0];
  retrain();
  advance(240);
}

const warnAt = (d) => d.pMin + 2 * d.sMin, driftAt = (d) => d.pMin + 3 * d.sMin;

function draw() {
  const { clientWidth: w, clientHeight: h } = canvas, dpr = devicePixelRatio;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.font = '10.5px "JetBrains Mono", monospace';
  const [accent, muted, grid, warn, drift, band] = ['accent', 'ink-muted', 'line-subtle', 'warn', 'drift', 'band']
    .map((name) => getComputedStyle(canvas).getPropertyValue(`--${name}`));
  const L = 38, R = w - 62, T = 24, B = h - 12, dx = (R - L) / (WINDOW - 1);
  // Thresholds are infinite during the 30-sample warm-up
  const yMax = 1.1 * Math.max(0.12, ...history.flatMap((d) => [d.p + d.s, driftAt(d)]).filter(isFinite));
  const x = (i) => R - dx * (history.length - 1 - i);
  const y = (v) => B - ((B - T) * Math.max(v, 0)) / yMax;

  const line = (color, width, dash, value) => {
    Object.assign(ctx, { strokeStyle: color, lineWidth: width });
    ctx.setLineDash(dash);
    ctx.beginPath();
    let pen = 'moveTo';
    history.forEach((d, i) => {
      if (!isFinite(value(d))) return;
      ctx[pen](x(i), y(value(d)));
      pen = d.end ? 'moveTo' : 'lineTo'; // a retrain ends the run
    });
    ctx.stroke();
  };
  const text = (str, tx, ty, color, align = 'left', base = 'middle') => {
    Object.assign(ctx, { fillStyle: color, textAlign: align, textBaseline: base });
    ctx.fillText(str, tx, ty);
  };

  for (let v = 0; v < yMax; v += 0.05) {
    ctx.fillStyle = grid;
    ctx.fillRect(L, y(v), R - L, 1);
    text(v.toFixed(2), L - 8, y(v), muted, 'right');
  }
  ctx.fillStyle = band;
  ctx.beginPath();
  history.forEach(({ p, s }, i) => ctx.rect(x(i), y(p + s), -dx, y(p - s) - y(p + s)));
  ctx.fill();
  line(warn, 1.25, [5, 4], warnAt);
  line(drift, 1.25, [], driftAt);
  line(accent, 2, [], (d) => d.p);
  history.forEach((d, i) => {
    if (!d.end) return;
    text('RETRAIN', x(i), T - 12, accent, 'center');
    for (let dash = T; dash < B; dash += 6) ctx.fillRect(x(i), dash, 1, 3);
  });
  const now = history.at(-1);
  text('DRIFT', R + 8, y(driftAt(now)) + 1, drift, 'left', 'bottom');
  text('WARNING', R + 8, y(warnAt(now)) - 1, warn, 'left', 'top');
}

if (reduced) pause.textContent = 'Step +25';
pause.onclick = () => {
  if (reduced) return advance(25);
  running = !running;
  pause.textContent = running ? 'Pause' : 'Resume';
};
$('inject').onclick = () => {
  if (!running && !reduced) pause.onclick();
  shifting = true;
  advance(1);
};
$('reset').onclick = reset;
code.textContent = DDMDetector; // prints the class running above
$('view').onclick = (e) => { e.target.ariaExpanded = !code.toggleAttribute('hidden'); };

reset();
new ResizeObserver(draw).observe(canvas);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
document.fonts.ready.then(draw);
setInterval(() => running && visible && advance(3), 125);
