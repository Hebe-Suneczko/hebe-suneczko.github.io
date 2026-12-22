// "Eight small fixes" on the Playable Ads page. Each canvas shows one problem, before on the left and after on the right.
// draw(g, w, h, t, fixed): w and h are the size of one half, t runs from 0 to 1 and starts again.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#efeee7', DIM = '#a3a59c', LINE = '#3a3e38', ORANGE = '#ff9f2e', BLUE = '#4f9dea', GREEN = '#5cc873', PINK = '#d765d0', DARK = '#070807';
const lerp = (a, b, k) => a + (b - a) * k, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const smooth = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out = t => 1 - (1 - t) ** 3;
function box(g, x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); g.fill(); }
function dot(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function jelly(g, x, y, s, fill, squash = 0) {
  g.save(); g.translate(x, y + s / 2); g.scale(1 + squash, 1 - squash);
  box(g, 0, -s / 2, s, s, s * .28, fill); dot(g, -s * .17, -s * .55, s * .07, DARK); dot(g, s * .17, -s * .55, s * .07, DARK);
  g.restore();
}
function hand(g, x, y, s) {   // x, y is the fingertip
  g.save(); g.translate(x, y); g.rotate(-.35); g.fillStyle = INK; g.strokeStyle = DARK; g.lineWidth = 2;
  g.beginPath(); g.roundRect(-s * .13, 0, s * .26, s * .7, s * .13); g.roundRect(-s * .3, s * .45, s * .72, s * .55, s * .2); g.stroke(); g.fill(); g.restore();
}
function trail(g, f, to) {
  g.strokeStyle = DIM; g.lineWidth = 2; g.setLineDash([3, 6]); g.beginPath();
  for (let i = 0; i <= 40; i++) { const p = f(to * i / 40); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
  g.stroke(); g.setLineDash([]);
}

const FIX = {
  // Friction with the wrong sign pushes instead of slowing down.
  cup: { s: 3, at: .5, draw(g, w, h, t, fixed) {
    const m = w / 2, top = h * .2, low = h * .92, far = Math.min(w * .24, h * .3), near = far * 1.45;
    g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(m - far, top); g.lineTo(m + far, top); g.lineTo(m + near, low); g.lineTo(m - near, low); g.closePath(); g.stroke();
    const at = p => [m - (fixed ? 0 : p ** 2.4 * far * 1.75), lerp(low - 22, top + 26, fixed ? out(p) : p)], p = part(t, .08, .7), [x, y] = at(p);
    trail(g, at, p); dot(g, x, y, 15, INK); dot(g, x, y, 11, '#6b3f22'); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x + 17, y, 6, -1.5, 1.5); g.stroke();
  } },
  // Two lifts added together.
  jump: { s: 2.4, at: .38, draw(g, w, h, t, fixed) {
    const s = Math.min(38, w * .2), a = [w * .24, h * .84 - s / 2], b = [w * .74, h * .62 - s / 2], lift = h * (fixed ? .24 : .5), p = part(t, .15, .62);
    const at = k => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(Math.PI * k) * lift], q = smooth(p), [x, y] = at(q);
    g.fillStyle = LINE; g.fillRect(a[0] - s, a[1] + s / 2, s * 2, 3); g.fillRect(b[0] - s, b[1] + s / 2, s * 2, 3);
    trail(g, at, q); jelly(g, x, y, s, GREEN, p === 0 ? Math.sin(part(t, 0, .15) * Math.PI) * .22 : Math.sin(part(t, .62, .76) * Math.PI) * .28);
  } },
  // The hand was loaded twice. One moved, the other stayed.
  hand: { s: 3.6, at: .75, draw(g, w, h, t, fixed) {
    const cw = Math.min(58, w * .29), ch = cw * 1.35, y = h * .54, go = smooth(part(t, .36, .52));
    [[-1, ORANGE, BLUE], [1, PINK, GREEN]].forEach(([k, one, two]) => {
      box(g, w / 2 + k * cw * .62 - go * w, y, cw, ch, 9, one); box(g, w / 2 + k * cw * .62 + (1 - go) * w, y, cw, ch, 9, two);
    });
    const tap = Math.sin(part(t, .2, .32) * Math.PI), x = w / 2 - cw * .5, hy = y + 6 - tap * 7;
    if (!fixed) hand(g, x, y + 6, 46);
    g.globalAlpha = 1 - part(t, .32, .42); hand(g, x, hy, 46); g.globalAlpha = 1;
  } },
  // The end card swaps sides while it can still be seen.
  blink: { s: 3.6, at: .2, draw(g, w, h, t, fixed) {
    const step = w * .27, cw = Math.min(62, w * .235), move = [0, 1, 2].reduce((n, i) => n + smooth(part(t, i / 3 + .06, i / 3 + .27)), 0);
    const all = [ORANGE, BLUE, GREEN].map((c, i) => { let u = i - 1 - move; while (u < -1.5) u += 3; return [u, c]; }).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
    for (const [u, c] of all) {
      const far = Math.abs(u), k = 1.12 - far * .22;
      g.globalAlpha = fixed ? Math.min(1, Math.max(0, (1.5 - far) / .55)) : 1 - Math.max(0, far - .5) * .55;
      box(g, w / 2 + u * step, h * .54, cw * k, cw * 1.4 * k, 9, c);
    }
    g.globalAlpha = 1;
  } },
  // The remembered target was overwritten by the next block checked.
  shot: { s: 2.2, at: .4, draw(g, w, h, t, fixed) {
    const n = 5, s = Math.min(30, w * .15), row = [BLUE, ORANGE, GREEN, PINK, BLUE], x = i => w / 2 + (i - (n - 1) / 2) * s * 1.14, y = h * .3, hit = fixed ? 1 : 4;
    const p = part(t, .15, .5), from = [w / 2, h * .8], pop = part(t, .5, .68);
    row.forEach((c, i) => { const gone = fixed && i === hit ? pop : 0; g.globalAlpha = 1 - gone; box(g, x(i), y, s * (1 + gone * .6), s * (1 + gone * .6), 6, c); g.globalAlpha = 1; });
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(x(1) - s / 2 - 4, y - s / 2 - 4, s + 8, s + 8, 9); g.stroke();
    jelly(g, from[0], from[1], 36, ORANGE, Math.sin(part(t, .1, .22) * Math.PI) * .16);
    if (p > 0 && p < 1) {
      const at = k => [lerp(from[0], x(hit), k), lerp(from[1] - 20, y + s / 2, k)], a = at(Math.max(0, p - .3)), b = at(p), f = g.createLinearGradient(...a, ...b);
      f.addColorStop(0, '#ff9f2e00'); f.addColorStop(1, ORANGE); g.strokeStyle = f; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.lineCap = 'butt'; dot(g, ...b, 6, INK);
    }
  } },
  // The waiting jelly counted itself, so the belt always looked full.
  belt: { s: 4, at: .62, draw(g, w, h, t, fixed) {
    const rx = Math.min(w * .34, 92), ry = h * .2, cy = h * .4, s = 25, on = a => [w / 2 + Math.cos(a) * rx, cy + Math.sin(a) * ry], way = Math.PI / 2;
    g.strokeStyle = LINE; g.lineWidth = 20; g.beginPath(); g.ellipse(w / 2, cy, rx, ry, 0, 0, 7); g.stroke();
    const turn = (t - .4) * Math.PI * 2, wait = [w / 2, h * .86], join = smooth(part(t, .32, .4)), shake = Math.sin(t * 110) * 2 * part(t, .4, .44) * (1 - part(t, .56, .6));
    const all = [1, 2, 3, 4].map((i, n) => [on(way + turn - i * Math.PI * .4), [BLUE, GREEN, PINK, BLUE][n]]);
    if (fixed) { const [x, y] = t < .4 ? on(way) : on(way + turn); all.push([[lerp(wait[0], x, join), lerp(wait[1], y, join)], ORANGE]); } else all.push([[wait[0] + shake, wait[1]], ORANGE]);
    all.sort((a, b) => a[0][1] - b[0][1]).forEach(([[x, y], c]) => jelly(g, x, y - 5, s, c));
  } },
  // A narrow 1 makes the whole number shift.
  clock: { s: 6, at: .3, draw(g, w, h, t, fixed) {
    const left = 81 - Math.floor(t * 12), text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, size = Math.min(76, w * .33), y = h * .58;
    g.font = `700 ${size}px "Inter Tight",Arial,sans-serif`; g.textBaseline = 'middle'; g.fillStyle = INK; g.textAlign = 'center';
    const cell = g.measureText('0').width, gap = g.measureText(':').width, full = cell * 3 + gap; let x = w / 2 - full / 2;
    g.strokeStyle = LINE; g.lineWidth = 2; for (const e of [x, x + full]) { g.beginPath(); g.moveTo(e, y - size * .7); g.lineTo(e, y + size * .6); g.stroke(); }
    if (fixed) for (const c of text) { const k = c === ':' ? gap : cell; g.fillText(c, x + k / 2, y); x += k; } else g.fillText(text, w / 2, y);
    g.textBaseline = 'alphabetic';
  } },
  // The head side comes back while the blocks are still being shot.
  gap: { s: 3.4, at: .4, draw(g, w, h, t, fixed) {
    const N = 5, s = Math.min(17, w / 17), y = x => h * .52 + Math.sin(x / w * 7) * h * .13, x0 = w / 2 - 6.2 * s * 1.08;
    const gone = i => part(t, .12 + i * .09, .18 + i * .09), shut = fixed ? [0, 1, 2, 3, 4].reduce((n, i) => n + smooth(part(t, .14 + i * .09, .25 + i * .09)), 0) : N * smooth(part(t, .72, .86));
    const put = (i, c, k = 0) => { const x = x0 + i * s * 1.08; g.globalAlpha = 1 - k; box(g, x, y(x), s * (1 + k * .8), s * 1.7 * (1 + k * .4), 4, c); g.globalAlpha = 1; };
    for (let i = 0; i < 4; i++) put(i, BLUE);
    for (let i = 0; i < N; i++) if (gone(i) < 1) put(4 + i - (fixed ? [0, 1, 2, 3, 4].filter(j => j < i).reduce((n, j) => n + smooth(part(t, .14 + j * .09, .25 + j * .09)), 0) : 0), ORANGE, gone(i));
    for (let i = 0; i < 3; i++) put(4 + N + i - shut, GREEN);
    const x = x0 + (12.35 - shut) * s * 1.08; dot(g, x, y(x), s * 1.05, GREEN); dot(g, x + s * .35, y(x) - s * .35, s * .2, DARK); dot(g, x + s * .35, y(x) + s * .35, s * .2, DARK);
  } }
};

function run(c) {
  const f = FIX[c.dataset.fix];
  function draw(t) {
    const k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight, half = w / 2;
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    for (const fixed of [false, true]) {
      g.save(); g.translate(fixed ? half : 0, 0); g.beginPath(); g.rect(0, 0, half, h); g.clip();
      f.draw(g, half, h, t, fixed);
      g.font = '14px "IBM Plex Mono",monospace'; g.textAlign = 'left'; g.fillStyle = DIM; g.fillText(fixed ? 'After' : 'Before', 16, 26); g.restore();
    }
    g.fillStyle = '#2b2e2a'; g.fillRect(Math.round(half), 0, 1, h);
  }
  if (calm) { document.fonts.ready.then(() => draw(f.at)); return; }
  (function frame(now) {
    if (!c.isConnected) return;
    const b = c.getBoundingClientRect();
    if (b.bottom > 0 && b.top < innerHeight) draw(now / 1000 / f.s % 1);
    requestAnimationFrame(frame);
  })(performance.now());
}
addEventListener('page', e => { if (e.detail) document.querySelectorAll('#case [data-fix]').forEach(run); });
}
