// The small experiments on the Playable Ads page: the table edges, the tap spark and the swipe hint.
// The last two are redrawn for this page from the numbers used in the games.
{
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAPS = [
  { ms: 420, say: 'Eleven diamond spikes with a pink glow.' },
  { ms: 480, say: 'Slimmer spikes that open away from the finger, so the hand does not hide them.' },
  { ms: 260, say: 'A flash under the finger first, then the spikes fly out. Almost twice as fast.' },
  { ms: 180, say: 'One clean ring, brightest at the moment of touch. This one went into the game.' }];
const PINK = '#ff9cf0', out = t => 1 - (1 - t) ** 3, smooth = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const LONG = [1, .72, .9, .64, 1, .78, .94, .68, .86, .74, .96];

// Sharp canvas that follows its box. Returns the size in CSS pixels.
function size(c) {
  const k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
  return { g, w, h };
}
function spike(g, a, from, to, wide, diamond) {
  g.save(); g.rotate(a); g.beginPath();
  if (diamond) { g.moveTo(from, 0); g.lineTo((from + to) / 2, -wide); g.lineTo(to, 0); g.lineTo((from + to) / 2, wide); }
  else { g.moveTo(from, -wide); g.lineTo(to, 0); g.lineTo(from, wide); }
  g.fill(); g.restore();
}
function spark(g, { x, y, v, r }, t) {
  const e = out(t), fade = 1 - t * t;
  g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.fillStyle = g.strokeStyle = '#fff'; g.shadowColor = PINK; g.shadowBlur = r * .22;
  if (v === 0) {
    g.globalAlpha = fade;
    for (let i = 0; i < 11; i++) spike(g, i / 11 * Math.PI * 2, r * .3 * e, r * (.3 + .7 * e) * (.75 + .25 * LONG[i]), r * .07 * (1 - t), true);
  } else if (v === 1) {
    g.globalAlpha = fade;
    for (let i = 0; i < 9; i++) spike(g, (-90 + (i / 8 - .5) * 230) * Math.PI / 180, r * .28 * e, r * (.28 + .8 * e) * LONG[i], r * .045 * (1 - t), false);
  } else if (v === 2) {
    if (t < .5) { g.globalAlpha = (1 - t * 2) * .9; g.beginPath(); g.arc(0, 0, r * (.18 + .3 * t), 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 - Math.PI / 2;
      g.globalAlpha = fade * (Math.sin(a) > .3 ? .3 : 1);
      spike(g, a, r * (.2 + .5 * e), r * (.3 + .75 * e) * (.7 + .3 * LONG[i]), r * .04 * (1 - t), false);
    }
  } else {
    g.globalAlpha = fade; g.lineWidth = Math.max(2, r * .07 * (1 - t * .5));
    g.beginPath(); g.arc(0, 0, r * (.15 + .75 * e), 0, 7); g.stroke();
  }
  g.restore();
}

function taps(box) {
  const pad = box.querySelector('.pad'), c = pad.querySelector('canvas'), say = box.querySelector('.say'), hint = pad.querySelector('span');
  const pick = [...box.querySelectorAll('[data-v]')], slow = box.querySelector('[data-slow]');
  let v = 3, live = [], on = false, used = false;
  function frame(now) {
    if (!c.isConnected) return;
    const { g } = size(c);
    live = live.filter(s => now - s.at < s.ms);
    live.forEach(s => spark(g, s, Math.max(0, now - s.at) / s.ms));
    on = live.length > 0;
    if (on) requestAnimationFrame(frame);
  }
  function add(x, y) {
    const lazy = slow.getAttribute('aria-pressed') === 'true';
    live.push({ x, y, v, at: performance.now(), ms: TAPS[v].ms * (lazy ? 8 : 1), r: Math.min(130, c.clientWidth * .3) });
    if (!on) { on = true; requestAnimationFrame(frame); }
  }
  const middle = () => add(c.clientWidth / 2, c.clientHeight / 2);
  function use() { used = true; hint.hidden = true; }
  pad.addEventListener('pointerdown', e => { const b = c.getBoundingClientRect(); use(); add(e.clientX - b.left, e.clientY - b.top); });
  pad.addEventListener('click', e => { if (e.detail === 0) { use(); middle(); } });   // keyboard
  pick.forEach((b, i) => b.addEventListener('click', () => {
    v = i; pick.forEach(o => o.setAttribute('aria-pressed', o === b)); say.textContent = TAPS[i].say; used = true; live = []; middle();
  }));
  slow.addEventListener('click', () => { slow.setAttribute('aria-pressed', slow.getAttribute('aria-pressed') !== 'true'); used = true; live = []; middle(); });
  say.textContent = TAPS[v].say;
  // Until someone taps, the box taps itself.
  if (!still) (function self() {
    if (!c.isConnected || used) return;
    const b = c.getBoundingClientRect();
    if (!document.hidden && b.bottom > 0 && b.top < innerHeight) add(b.width * (.2 + .6 * Math.random()), b.height * (.25 + .5 * Math.random()));
    setTimeout(self, 1100);
  })();
}

// In landscape the hand moved 144 pixels while the card moved 296.
const HAND = 144, CARD = 296, GLIDE = 426;
const GO = (() => { let t = 0; while (smooth(t) * CARD < HAND) t += .001; return t; })();   // the moment the finger lets go
function swipes(c) {
  const PAUSE = 500, REST = 900, SLOW = 3, loop = PAUSE + GLIDE * SLOW + REST;
  function lane(g, w, top, h, name, card, hand, lift) {
    const k = Math.min(1, (w - 60) / 420), cw = 96 * k, ch = Math.min(h - 58, 124 * k), x0 = w / 2 + (CARD * k) / 2 - card * k, y = top + 40 + ch / 2;
    g.font = '14px "IBM Plex Mono",monospace'; g.fillStyle = '#a3a59c'; g.textAlign = 'left'; g.fillText(name, 20, top + 26);
    g.fillStyle = '#ff9f2e'; g.beginPath(); g.roundRect(x0 - cw / 2, y - ch / 2, cw, ch, 14 * k); g.fill();
    g.fillStyle = '#070807'; g.beginPath(); g.arc(x0, y, 5, 0, 7); g.fill();                       // the point the finger took
    const fx = w / 2 + (CARD * k) / 2 - hand * k, fy = y - lift * 34;
    if (lift < .05 && Math.abs(fx - x0) > 2) { g.strokeStyle = '#efeee7'; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(x0, y); g.lineTo(fx, fy); g.stroke(); g.setLineDash([]); }
    g.globalAlpha = 1 - lift; g.strokeStyle = '#efeee7'; g.lineWidth = 3; g.fillStyle = '#efeee740'; g.beginPath(); g.arc(fx, fy, 17, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1;
  }
  function draw(t) {
    const { g, w, h } = size(c), p = smooth(t);
    lane(g, w, 0, h / 2, 'Before', CARD * p, HAND * p, 0);
    lane(g, w, h / 2, h / 2, 'After', CARD * p, Math.min(HAND, CARD * p), Math.min(1, Math.max(0, (t - GO) / .35)));
    g.fillStyle = '#2b2e2a'; g.fillRect(0, Math.round(h / 2), w, 1);
  }
  if (still) { draw(GO); return; }
  (function frame(now) {
    if (!c.isConnected) return;
    const b = c.getBoundingClientRect();
    if (b.bottom > 0 && b.top < innerHeight) draw(Math.min(1, Math.max(0, now % loop - PAUSE) / (GLIDE * SLOW)));
    requestAnimationFrame(frame);
  })(performance.now());
}
// One video holds the same moment twice: plain on top, with the debug drawing below. The slider decides where one turns into the other.
function wipe(box) {
  const v = box.querySelector('video'), c = box.querySelector('canvas'), at = box.querySelector('input');
  function draw() {
    const { g, w, h } = size(c), s = v.videoWidth, x = w * at.value / 100;
    if (!s || v.readyState < 2) return;
    g.drawImage(v, 0, 0, s, s, 0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, x, h); g.clip(); g.drawImage(v, 0, s, s, s, 0, 0, w, h); g.restore();
    g.fillStyle = '#efeee7'; g.fillRect(x - 1.5, 0, 3, h);
    g.beginPath(); g.arc(x, h * .86, 21, 0, 7); g.fill();
    g.strokeStyle = '#070807'; g.lineWidth = 2.5; g.beginPath();
    g.moveTo(x - 5, h * .86 - 6); g.lineTo(x - 11, h * .86); g.lineTo(x - 5, h * .86 + 6); g.moveTo(x + 5, h * .86 - 6); g.lineTo(x + 11, h * .86); g.lineTo(x + 5, h * .86 + 6); g.stroke();
  }
  at.addEventListener('input', draw); v.addEventListener('loadeddata', draw); v.addEventListener('seeked', draw);
  if (still) { v.loop = false; v.preload = 'auto'; v.currentTime = 2; return; }
  (function frame() {
    if (!c.isConnected) return;
    if (!v.paused) draw();
    requestAnimationFrame(frame);
  })();
}
addEventListener('page', e => {
  if (!e.detail) return;
  document.querySelectorAll('#case .wipe').forEach(wipe);
  document.querySelectorAll('#case .taps').forEach(taps);
  document.querySelectorAll('#case .swipes canvas').forEach(swipes);
});
}
