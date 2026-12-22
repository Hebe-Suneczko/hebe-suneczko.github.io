// The hangar on the Gaxos page: a ship follows the pointer, banks as one solid piece, fires, and can be looked at up close.
{
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// jets and guns are places on the picture, from 0 to 1.
const SHIPS = [
  { glow: '120,150,255', jets: [[.424, .955, 1], [.581, .955, 1]], guns: [[.262, .5], [.738, .5]] },
  { glow: '255,140,50', jets: [[.5, .985, 1.15], [.42, .93, .6], [.58, .93, .6]], guns: [[.4, .02], [.6, .02]] },
  { glow: '110,220,245', jets: [[.425, .925, 1], [.573, .925, 1]], guns: [[.35, .4], [.65, .4]] },
  { glow: '170,150,255', jets: [[.424, .965, 1], [.576, .965, 1]], guns: [[.41, .03], [.59, .03]] },
  { glow: '255,110,40', jets: [[.5, .95, 1.3]], guns: [[.06, .3], [.94, .3]] }];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hangar(box) {
  const sky = box.querySelector('.sky'), c = sky.querySelector('canvas'), img = sky.querySelector('img'), hint = sky.querySelector('.hint');
  const pick = [...box.querySelectorAll('[data-ship]')], look = box.querySelector('[data-look]');
  let now = 0, next = -1, slide = 0, zoom = 1, near = false, x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0;
  let last = 0, touched = 0, fire = false, wait = 0, side = 0, shots = [], running = false, seen = false, w = 0, h = 0, g;
  const stars = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() ** 2 * .75 }));

  function fitCanvas() {
    const k = Math.min(devicePixelRatio || 1, 2); w = sky.clientWidth; h = sky.clientHeight;
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
  }
  function draw(dt, t) {
    fitCanvas();
    const size = Math.min(h * .8, w * .84), s = SHIPS[now];
    img.style.width = img.style.height = size + 'px';
    if (dt) {
      if (t - touched > 2500 && !near) { tx = Math.sin(t / 1300) * .42; ty = Math.sin(t / 1900) * .25; }   // flies by itself until someone takes over
      const reach = near ? size * zoom * .42 : Math.max(0, w / 2 - size * .36), rise = near ? size * zoom * .42 : h * .1;
      const gx = (near ? -tx : tx) * reach, gy = (near ? -ty : ty) * rise;
      vx += ((gx - x) * 38 - vx * 10) * dt; vy += ((gy - y) * 38 - vy * 10) * dt; x += vx * dt; y += vy * dt;
      zoom += ((near ? 2.3 : 1) - zoom) * Math.min(1, dt * 7);
      if (next >= 0) {                                   // the old ship leaves at the top, the new one comes in from below
        slide -= dt * 3.4 * (.35 + Math.abs(slide));
        if (slide < -1.25) { now = next; next = -1; img.src = `work/gaxos/ship${now + 1}.webp`; img.alt = pick[now].getAttribute('aria-label'); slide = 1.25; x = vx = 0; }
      } else slide += -slide * Math.min(1, dt * 5);
    }
    const calmTilt = near ? .15 : 1, ry = clamp(vx / w * 42, -38, 38) * calmTilt, rx = clamp(-vy / h * 26, -14, 14) * calmTilt, rz = clamp(vx / w * 11, -11, 11) * calmTilt;
    const cx = w / 2 + x, cy = h * .5 + y + slide * h;
    img.style.transform = `translate(${cx - size / 2}px,${cy - size / 2}px) perspective(${size * 1.7}px) rotateZ(${rz}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${zoom})`;

    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    const haze = g.createRadialGradient(cx, cy, 0, cx, cy, size * .8); haze.addColorStop(0, `rgba(${s.glow},.2)`); haze.addColorStop(1, `rgba(${s.glow},0)`);
    g.fillStyle = haze; g.fillRect(0, 0, w, h);
    const rush = near ? .25 : 1 + Math.abs(slide) * 4;
    g.fillStyle = '#efeee7';
    for (const p of stars) {
      p.y += dt * p.z * .5 * rush; if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); }
      g.globalAlpha = p.z * .8; const px = ((p.x - x / w * p.z * .12) % 1 + 1) % 1; g.fillRect(px * w, p.y * h, p.z * 2, 1.5 + p.z * p.z * 16 * Math.min(rush, 3));
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const a = rz * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), flat = Math.cos(ry * Math.PI / 180);
    const at = ([u, v]) => { const X = (u - .5) * size * zoom * flat, Y = (v - .5) * size * zoom; return [cx + X * cos - Y * sin, cy + X * sin + Y * cos]; };
    for (const j of s.jets) {
      const [jx, jy] = at(j), len = size * zoom * j[2] * (.17 + (next >= 0 ? .25 : 0) + clamp(-vy / h, -.05, .12)) * (still ? 1 : .86 + Math.random() * .28), wide = size * zoom * .021 * j[2];
      g.save(); g.translate(jx, jy); g.rotate(a);
      for (const [k, l, col] of [[2.1, 1, `rgba(${s.glow},.5)`], [1, .62, 'rgba(255,250,240,.95)']]) {
        const f = g.createLinearGradient(0, -wide, 0, len * l); f.addColorStop(0, col); f.addColorStop(1, `rgba(${s.glow},0)`);
        g.fillStyle = f; g.beginPath(); g.moveTo(-wide * k, -wide); g.quadraticCurveTo(-wide * k * .9, len * l * .5, 0, len * l); g.quadraticCurveTo(wide * k * .9, len * l * .5, wide * k, -wide); g.fill();
      }
      g.restore();
    }
    wait -= dt;
    if (fire && !near && next < 0 && wait <= 0) { const [sx, sy] = at(s.guns[side++ % s.guns.length]); shots.push({ x: sx, y: sy, a, life: 0 }); wait = .1; }
    shots = shots.filter(b => b.y > -80);
    for (const b of shots) {
      b.life += dt; b.x += Math.sin(b.a) * h * 1.9 * dt; b.y -= Math.cos(b.a) * h * 1.9 * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a);
      g.fillStyle = `rgba(${s.glow},.45)`; g.beginPath(); g.roundRect(-5, -34, 10, 58, 5); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-1.8, -30, 3.6, 48, 2); g.fill();
      if (b.life < .06) { g.fillStyle = `rgba(${s.glow},.8)`; g.beginPath(); g.arc(0, 10, 16, 0, 7); g.fill(); }
      g.restore();
    }
  }
  function frame(t) {
    if (!c.isConnected || !seen) { running = false; return; }
    draw(Math.min(.04, (t - last) / 1000), t); last = t; requestAnimationFrame(frame);
  }
  function wake() { if (still) { draw(0, 0); return; } if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function aim(e) {
    const r = sky.getBoundingClientRect(); touched = performance.now(); hint.hidden = true;
    tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    if (still && near) { const s = Math.min(h * .8, w * .84) * zoom * .42; x = -tx * s; y = -ty * s; draw(0, 0); }
  }
  function choose(i) {
    if (i === now && next < 0) return;
    pick.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    if (still) { now = i; img.src = `work/gaxos/ship${i + 1}.webp`; img.alt = pick[i].getAttribute('aria-label'); draw(0, 0); return; }
    if (next < 0) slide = Math.min(slide, 0);
    next = i; wake();
  }
  function closer(on) {
    near = on; fire = false; look.textContent = on ? 'Fly again' : 'Look closer'; sky.classList.toggle('near', on);
    if (still) { zoom = on ? 2.3 : 1; x = y = 0; draw(0, 0); }
  }
  sky.addEventListener('pointermove', aim);
  sky.addEventListener('pointerdown', e => { if (e.button) return; aim(e); fire = true; if (e.pointerType === 'mouse') sky.setPointerCapture(e.pointerId); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture', 'blur']) sky.addEventListener(n, () => { fire = false; });
  sky.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.35], ArrowDown: [0, .35] }[e.key];
    if (d) { if (performance.now() - touched > 2500) tx = ty = 0; tx = clamp(tx + d[0], -1, 1); ty = clamp(ty + d[1], -1, 1); if (still && near) { const s = Math.min(h * .8, w * .84) * zoom * .42; x = -tx * s; y = -ty * s; draw(0, 0); } }
    else if (e.key === ' ') fire = true; else return;
    touched = performance.now(); hint.hidden = true; e.preventDefault();
  });
  sky.addEventListener('keyup', e => { if (e.key === ' ') fire = false; });
  pick.forEach((b, i) => b.addEventListener('click', () => choose(i)));
  look.addEventListener('click', () => closer(!near));
  let loaded = false;
  new IntersectionObserver(([e], o) => {
    if (!c.isConnected) { o.disconnect(); return; }
    seen = e.isIntersecting; if (!seen) { fire = false; return; }
    if (!loaded) { loaded = true; SHIPS.forEach((_, i) => { new Image().src = `work/gaxos/ship${i + 1}.webp`; }); }
    wake();
  }, { rootMargin: '100px' }).observe(sky);
  new ResizeObserver(() => { if (c.isConnected && (still || !running)) draw(0, 0); }).observe(sky);
}
addEventListener('page', e => { if (e.detail) document.querySelectorAll('#case [data-hangar]').forEach(hangar); });
}
