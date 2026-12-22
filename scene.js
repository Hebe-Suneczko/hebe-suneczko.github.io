// Three.js scene: one set of particles that is a rolling wave, and gathers into the duck logo.
import * as THREE from './three.module.min.js';

const canvas = document.getElementById('scene');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// The logo's points plus a mirrored twin for every point on the head, in random order, so any first part of the list is an even sample.
const D = window.DUCK, one = D.n, packed = new Uint16Array(bytes(D.pos).buffer), hue = bytes(D.col), hoop = bytes(D.ring), sight = bytes(D.vis);
const list = [];
for (let i = 0; i < one; i++) { list.push(i); if (!hoop[i]) list.push(i + one); }
for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
const n = list.length, duck = new Float32Array(n * 3), col = new Uint8Array(n * 3), ring = new Float32Array(n), twin = new Float32Array(n);
const visA = new Uint8Array(n * 4), visB = new Uint8Array(n * 4);
list.forEach((v, i) => {
  const s = v % one, m = v >= one; twin[i] = m ? 1 : 0; ring[i] = hoop[s];
  for (let c = 0; c < 3; c++) { duck[i * 3 + c] = (packed[s * 3 + c] / 65535 * 4 - 2) * (m && !c ? -1 : 1); col[i * 3 + c] = hue[s * 3 + c]; }
  for (let c = 0; c < 8; c++) (c < 4 ? visA : visB)[i * 4 + c % 4] = sight[s * 8 + (m ? 7 - c : c)];
});
const seed = Float32Array.from({ length: n }, Math.random);

// Wave grid, shuffled so that drawing only part of the points still covers it evenly.
const COLS = 200, wave = new Float32Array(n * 3);
list.forEach((v, i) => {
  const g = v % one;                                                                       // twins stay hidden in the wave
  wave[i * 3] = (g % COLS) / (COLS - 1) * 18 - 9;
  wave[i * 3 + 2] = 3.5 - Math.floor(g / COLS) / (one / COLS) * 13;
});

const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(wave, 3));
geo.setAttribute('duck', new THREE.BufferAttribute(duck, 3));
geo.setAttribute('col', new THREE.BufferAttribute(col, 3, true));
geo.setAttribute('ring', new THREE.BufferAttribute(ring, 1));
geo.setAttribute('twin', new THREE.BufferAttribute(twin, 1));
geo.setAttribute('visA', new THREE.BufferAttribute(visA, 4, true));
geo.setAttribute('visB', new THREE.BufferAttribute(visB, 4, true));
geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
geo.setAttribute('origin', new THREE.BufferAttribute(new Float32Array(n * 4).fill(.5), 4));   // the bio letter each particle breaks out of

const u = {
  time: { value: 0 }, morph: { value: 0 }, hold: { value: 0 }, fade: { value: 1 }, px: { value: 1 },
  mouse: { value: new THREE.Vector2(9, 9) }, aspect: { value: 1 },
  place: { value: new THREE.Vector3() }, size: { value: 1 }, turn: { value: new THREE.Matrix3() }, tilt: { value: new THREE.Matrix3() }, facing: { value: 0 }, boom: { value: -1 },
  tint: { value: new THREE.Color('#efeee7') }, tinted: { value: 0 },
  gather: { value: 0 }, view: { value: new THREE.Vector2(1, 1) },
};
// Shared by letters and particles, so both follow the same road: where a scattered letter floats (px), and the whirl into the duck.
const ROAD = `
    // a point of the duck in the scene: the head turns, the ring only tilts; most of the perspective is undone to keep the logo's shape
    vec3 posed(vec3 d, float ring, float time, mat3 turn, mat3 tilt, float size, vec3 place){
      float a = -time*.22, c = cos(a), s = sin(a);
      vec3 e = ring > .5 ? tilt*vec3(mat2(c, s, -s, c)*d.xy, d.z) : turn*d + vec3(.0125, .094, 0.);
      e *= size;
      return vec3(e.xy*(1. - .85*e.z/6.) + place.xy*(1. - e.z/6.), e.z + place.z);                 // camera is 6 away; seen square on wherever it stands
    }
    vec2 afloat(vec4 l, vec2 view, float time){ return (l.xy*1.08 - .04)*view + vec2(sin(time*.35 + l.w*40.), cos(time*.3 + l.z*40.))*10.; }
    vec2 whirl(vec2 from, vec2 to, vec2 mid, float m, float r){
      float a = sin(m*3.1416)*(.7 + r*.9), s = sin(a), c = cos(a);
      return mid + mat2(c, s, -s, c)*mix(from - mid, to - mid, m);
    }
    vec2 toPx(vec4 p, vec2 view){ return vec2(p.x/p.w + 1., 1. - p.y/p.w)*.5*view; }`;
const mat = new THREE.ShaderMaterial({
  uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute vec3 duck, col; attribute float ring, seed, twin; attribute vec4 origin, visA, visB;
    uniform float time, morph, hold, px, aspect, size, tinted, gather, facing, boom; uniform vec2 mouse, view; uniform vec3 place, tint; uniform mat3 turn, tilt;
    varying vec3 vCol; varying float vA;${ROAD}
    void main(){
      // rolling wave
      vec3 w = position;
      float h = sin(w.x*.8 + time*.5)*.34 + sin(w.z*1.1 - time*.62 + w.x*.45)*.3 + sin(w.x*2.3 + w.z*1.7 + time*.4)*.1;
      w.y = h - 1.75;
      // duck head, with the paint ring turning around it
      vec3 d = duck;
      d += .006*sin(time*2. + seed*40.);
      vec3 dir = normalize(d + vec3(.001)) + (fract(seed*vec3(17., 43., 91.)) - .5)*1.6;
      d += dir*hold*(.25 + seed*1.5);
      d = posed(d, ring, time, turn, tilt, size, place);
      float seen = dot(visA, max(vec4(0.), 1. - abs(facing - vec4(0., 1., 2., 3.)))) + dot(visB, max(vec4(0.), 1. - abs(facing - vec4(4., 5., 6., 7.))));
      // each particle travels at its own moment and arcs on the way
      float m = smoothstep(seed*.45, seed*.45 + .55, morph);
      float arc = sin(m*3.14159);
      vec3 p = mix(w, d, m);
      p.x += arc*sin(seed*31. + time)*.7; p.y += arc*(.35 + seed*.7); p.z += arc*cos(seed*57.)*.8;
      vec4 mv = modelViewMatrix*vec4(p, 1.);
      gl_Position = projectionMatrix*mv;
      // at the end of the page: out of a scattered letter of the bio, whirling into the duck
      float g = smoothstep(origin.w*.4, origin.w*.4 + .42 + seed*.18, gather);
      if (g > 0.) {
        vec4 there = projectionMatrix*modelViewMatrix*vec4(d, 1.), mid = projectionMatrix*modelViewMatrix*vec4(place, 1.);
        vec2 grain = (fract(seed*vec2(113., 271.)) - .5)*vec2(9., 14.);
        vec2 c2 = whirl(afloat(origin, view, time) + grain, toPx(there, view), toPx(mid, view), g, origin.z);
        gl_Position = vec4((c2.x/view.x*2. - 1.)*there.w, (1. - c2.y/view.y*2.)*there.w, there.z, there.w);
        mv.z = -there.w;
      }
      // pointer pushes nearby particles aside
      vec2 q = gl_Position.xy/gl_Position.w - mouse; q.x *= aspect;
      float f = exp(-dot(q, q)*26.)*.085*(1. - .86*max(m, g));                            // gentle on the duck, so its face keeps its shape
      vec2 push = normalize(q + vec2(.0001))*f; push.x /= aspect;
      gl_Position.xy += push*gl_Position.w;
      float crest = smoothstep(-.35, .6, h);
      vec3 wc = mix(mix(vec3(.62,.63,.58), col*1.25, .45), tint, tinted*.8)*(.28 + crest*1.05);
      vCol = mix(wc, col*1.12, m);
      vA = mix(smoothstep(-10., -3., w.z)*(.3 + crest*.6), .92, m);
      vA *= mix(1. - twin, seen, m)*(1. - smoothstep(0., .1, gather));
      if (g > 0.) { vCol = mix(vec3(1., .42, .12), col*1.12, smoothstep(.35, .9, g)); vA = .92*smoothstep(0., .3, g)*mix(1., seen, smoothstep(.5, 1., g)); m = g; }
      gl_PointSize = px*mix(1. + seed*1.5, 1.55 + seed*1.2, m)*(6./-mv.z);
      // entering the site: a white core and a shell of light running out through the particles
      if (boom >= 0.) {
        float r = length(p - vec3(0., -.7, 0.)), k = r - boom*7.5;
        float b = (exp(-k*k*1.6)*2.6*exp(-boom*.9) + exp(-r*r*.7)*5.*exp(-boom*2.6))*(1. - twin);
        vCol += vec3(.92, .97, 1.)*b; vA = min(1., vA + b*.7); gl_PointSize *= 1. + min(b, 3.)*.8;
      }
    }`,
  fragmentShader: `
    uniform float fade; varying vec3 vCol; varying float vA;
    void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .12, r); gl_FragColor = vec4(vCol, a*vA*fade); }`,
});
const points = new THREE.Points(geo, mat);
points.frustumCulled = false;
const scene = new THREE.Scene(); scene.add(points);
const cam = new THREE.PerspectiveCamera(45, 1, .1, 60); cam.position.z = 6;

let gl;
try { gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }); }
catch { canvas.remove(); }

if (gl) {
  let away = document.getElementById('home').hidden;                                      // a project page is open: no duck, no titles
  document.documentElement.classList.add('gl');
  gl.autoClear = false;

  // Project titles as glowing type seen through a lens: they bend, blur and split into colour towards the screen edges.
  const titles = new THREE.Scene(), shared = { view: { value: new THREE.Vector2(1, 1) }, speed: { value: 0 } };
  const strip = new THREE.PlaneGeometry(1, 1, 72, 4), made = new Map();
  let rows = [];
  function typeset(text, size) {
    const dpr = Math.min(devicePixelRatio, 2), px = Math.min(size * dpr, 180), pad = px * .95;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const font = `700 ${px}px "Inter Tight","Helvetica Neue",Arial,sans-serif`;
    const set = () => { g.font = font; if ('letterSpacing' in g) { g.letterSpacing = -.03 * px + 'px'; g.wordSpacing = .04 * px + 'px'; } g.textBaseline = 'middle'; g.textAlign = 'center'; };
    set();
    c.width = Math.ceil(g.measureText(text).width + pad * 2); c.height = Math.ceil(px + pad * 2);
    set();
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    // halo in the blue channel: the text itself is off the canvas and only its shadow lands on it
    g.fillStyle = '#fff'; g.shadowOffsetX = c.width * 2;
    for (const [blur, colour] of [[.14, '#0000a0'], [.5, '#0000c0'], [.95, '#0000ff']]) {
      g.shadowBlur = px * blur; g.shadowColor = colour;
      g.fillText(text, c.width / 2 - c.width * 2, c.height / 2 + px * .04);
    }
    g.shadowColor = 'transparent'; g.fillStyle = '#f00';                                  // letters in the red channel
    g.fillText(text, c.width / 2, c.height / 2 + px * .04);
    const map = new THREE.CanvasTexture(c);
    return { map, w: c.width / px, h: c.height / px };                                     // size in ems
  }
  function buildTitles() {
    for (const r of rows) { titles.remove(r.mesh); r.mesh.material.dispose(); }
    rows = [...document.querySelectorAll('#projects a')].map(a => {
      const b = a.firstElementChild, size = parseFloat(getComputedStyle(b).fontSize), text = b.textContent.toUpperCase();
      const loaded = document.fonts.check('700 80px "Inter Tight"'), key = `${text}|${size}|${loaded}`;
      const mesh = new THREE.Mesh(strip, new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,      // light added over a transparent canvas
        uniforms: { map: { value: null }, at: { value: new THREE.Vector2() }, box: { value: new THREE.Vector2(1, 1) }, lit: { value: 1 }, ...shared },
        vertexShader: `
          uniform vec2 at, box, view; uniform float speed; varying vec2 vUv, vQ;
          void main(){
            vUv = uv;
            vec2 q = (at + position.xy*box)/(view*.5);              // -1..1 across the screen
            vQ = q;
            float x = min(abs(q.x), 1.1), y = clamp(q.y, -1.4, 1.4);
            float wide = clamp(view.x/view.y/1.4, .35, 1.);
            float edge = smoothstep(.3, 1., abs(at.y/(view.y*.5)));
            q.y += y*x*x*x*(.1 + .4*edge)*wide + speed*(x*x - .2)*.12;
            q.x *= 1. + .05*edge*y*y;
            q.x += sign(q.x)*x*x*edge*.05*wide*sin(position.y*3.14159)*sign(y);  // outer letters lean
            gl_Position = vec4(q, 0., 1.);
          }`,
        fragmentShader: `
          uniform sampler2D map; uniform vec2 box, view; uniform float lit, speed; varying vec2 vUv, vQ;
          vec2 tap(vec2 uv, float r){
            if (r < .6) return texture2D(map, uv).rb;                 // sharp middle of the screen: one sample
            vec2 k = r/box; float b = log2(1. + r*.5);
            vec2 s = texture2D(map, uv, b).rb*2.;
            for (int i = 0; i < 6; i++){ float a = float(i)*1.0472 + .3; s += texture2D(map, uv + vec2(cos(a), sin(a))*k, b).rb; }
            return s*.125;
          }
          void main(){
            float ey = smoothstep(.5, 1.05, abs(vQ.y)), ex = smoothstep(.62, 1., abs(vQ.x));
            float blur = ey*box.y*.045 + ex*ey*box.y*.02;
            vec2 split = vec2(vQ.x, vQ.y*.4)*(.004*view.x)*(ex*.8 + ey*.7 + min(abs(speed), 1.)*.6)/box;
            vec2 r = tap(vUv + split, blur), g = tap(vUv, blur), b = tap(vUv - split, blur);
            vec3 ink = vec3(r.x, g.x, b.x), halo = vec3(r.y, g.y, b.y);
            vec3 c = (ink*.95 + halo*(.46 + .2*halo)*(1. - ink))*vec3(1., .995, .97);
            c *= lit*(1. - ey*.3);
            gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
          }`,
      }));
      mesh.frustumCulled = false; titles.add(mesh);
      return { a, mesh, text, key, size, lit: 1, y: 0 };
    });
    measure();
  }
  // Drawing the glow is slow, so a title is only set when it is about to scroll into view.
  function ready(r) {
    let m = made.get(r.text);
    if (!m || m.key !== r.key) { m?.type.map.dispose(); m = { key: r.key, type: typeset(r.text, r.size) }; made.set(r.text, m); }
    r.mesh.material.uniforms.map.value = m.type.map;
    r.mesh.material.uniforms.box.value.set(m.type.w * r.size, m.type.h * r.size);
    r.set = true;
  }
  function measure() {
    for (const r of rows) { const q = r.a.firstElementChild.getBoundingClientRect(); r.y = q.top + scrollY + q.height / 2; r.x = q.left + q.width / 2; }
  }
  let lastY = scrollY;
  function moveTitles(dt, ease) {
    const w = canvas.clientWidth, h = canvas.clientHeight, busy = rows.some(r => r.a.classList.contains('on'));
    shared.view.value.set(w, h);
    const v = calm || !dt ? 0 : Math.max(-1, Math.min(1, (scrollY - lastY) / dt / 3500)); lastY = scrollY;
    shared.speed.value += (v - shared.speed.value) * ease(6);
    let budget = 1;                                                                       // off screen: one per frame
    for (const r of rows) {
      const y = h / 2 - (r.y - scrollY), m = r.mesh, on = Math.abs(y) < h * .5 + r.size * 2;
      if (!r.set && (on || (Math.abs(y) < h * 1.1 && budget-- > 0))) ready(r);
      m.visible = on;
      m.material.uniforms.at.value.set(r.x - w / 2, y);
      r.lit += ((busy && !r.a.classList.contains('on') ? .28 : 1) - r.lit) * ease(9);
      m.material.uniforms.lit.value = r.lit;
    }
  }
  addEventListener('rows', () => { buildTitles(); if (calm) frame(0); });
  addEventListener('active', () => { if (calm) frame(0); });
  new ResizeObserver(() => { measure(); if (calm) frame(0); }).observe(document.body);

  // The bio: one small quad per letter. Words fade in at random, key words turn white, then every letter drifts off on its own.
  const about = document.getElementById('about'), story = document.getElementById('story');
  const talk = new THREE.Scene(), L = {
    map: { value: null }, view: shared.view, fine: { value: 1 }, top: { value: 0 }, show: { value: 0 }, key: { value: 0 }, apart: { value: 0 }, time: u.time,
    hand: { value: new THREE.Vector2(-999, -999) }, place: u.place, turn: u.turn, tilt: u.tilt, size: u.size, gather: u.gather, one: { value: new THREE.Color().setHex(0xff6a1f, THREE.LinearSRGBColorSpace) }, two: { value: new THREE.Color('#ffffff') },
  };
  const ink = new THREE.ShaderMaterial({
    uniforms: L, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      attribute vec4 spot, cell, luck, goal; attribute vec3 paint; attribute vec2 word;           // spot: centre and size in px; word: key word?, its own chance
      uniform vec2 view, hand; uniform float top, show, key, apart, time, fine, gather, size; uniform vec3 place; uniform mat3 turn, tilt; varying vec2 vUv; varying float vA, vK, vG; varying vec3 vP;${ROAD}
      void main(){
        float go = clamp((apart*1.45 - luck.z*.45), 0., 1.); go = go*go*(3. - 2.*go);
        vec2 from = vec2(spot.x, spot.y + top);
        vec2 to = afloat(luck, view, time);
        vec2 c = mix(from, to, go);
        c += vec2(sin(go*3.1416)*(luck.w - .5), -sin(go*3.1416)*luck.z*.5)*view.y*.35;   // arc on the way out
        vec2 d = c - hand; float f = exp(-dot(d, d)/9000.);
        c += normalize(d + .001)*f*70.*go;
        // then the letter shrinks and dissolves on its way into the duck (goal: its point on the duck, and whether that is the ring)
        float g = smoothstep(luck.w*.4, luck.w*.4 + .5, gather), small = 1. - .72*smoothstep(.1, .8, g);
        if (g > 0.) {
          c = whirl(c, toPx(projectionMatrix*viewMatrix*vec4(posed(goal.xyz, goal.w, time, turn, tilt, size, place), 1.), view), toPx(projectionMatrix*viewMatrix*vec4(place, 1.), view), g, luck.z);
        }
        vG = g; vP = paint;
        float a = g*(luck.x - .5)*9. + go*(luck.w - .5)*6.2832 + go*sin(time*.4 + luck.x*30.)*.25, s = sin(a), k = cos(a);
        float up = c.y - spot.w*.5; if (go == 0.) c.y += floor(up*fine + .5)/fine - up;             // whole pixels keep resting text sharp
        vec2 p = mat2(k, s, -s, k)*(position.xy*vec2(1., -1.)*spot.zw*small) + c;
        gl_Position = vec4(p.x/view.x*2. - 1., 1. - p.y/view.y*2., 0., 1.);
        vUv = cell.xy + (position.xy + .5)*cell.zw;
        vA = smoothstep(word.y*.7, word.y*.7 + .3, show)*(1. - smoothstep(.45, .95, g));
        vK = word.x*smoothstep(spot.y/view.y*.7, spot.y/view.y*.7 + .3, key);
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 one, two; varying vec2 vUv; varying float vA, vK, vG; varying vec3 vP;
      void main(){ float a = pow(texture2D(map, vUv).a, .72)*vA; if (a < .01) discard; gl_FragColor = vec4(mix(mix(one, two, vK), vP*1.12, smoothstep(.25, .8, vG)), a); }`,
  });
  let letters = null;
  const dots = geo.attributes;
  function spell() {
    if (calm || away) return;
    const box = story.parentNode.getBoundingClientRect(), css = getComputedStyle(story), size = parseFloat(css.fontSize);
    const dpr = Math.min(devicePixelRatio, 2), range = document.createRange(), list = [], chars = new Map();
    const walk = document.createTreeWalker(story, NodeFilter.SHOW_TEXT);
    let luck = Math.random();
    for (let t; (t = walk.nextNode());) {
      const bold = !!t.parentNode.closest('b');
      if (!t.parentNode.getClientRects().length) continue;                                  // left out on small screens
      for (let i = 0; i < t.data.length; i++) {
        const ch = t.data[i];
        if (/\s/.test(ch)) { luck = Math.random(); continue; }
        range.setStart(t, i); range.setEnd(t, i + 1);
        const q = range.getBoundingClientRect();
        if (!chars.has(ch)) chars.set(ch, chars.size);
        list.push({ ch, x: q.left - box.left + q.width / 2, y: q.top - box.top + q.height / 2, bold, luck });
      }
    }
    // every character once, drawn on a grid
    const cw = Math.ceil(size * 1.3 * dpr), chh = Math.ceil(size * 1.6 * dpr), cols = 12, lines = Math.ceil(chars.size / cols);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = cw * cols; c.height = chh * lines;
    g.font = `${css.fontWeight} ${size * dpr}px ${css.fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    const m = g.measureText('x'), base = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    chars.forEach((n, ch) => g.fillText(ch, (n % cols + .5) * cw, (Math.floor(n / cols) + .5) * chh + base));
    L.map.value?.dispose(); L.map.value = new THREE.CanvasTexture(c); L.map.value.generateMipmaps = false; L.map.value.minFilter = THREE.LinearFilter;
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), k = list.length;
    const put = (name, w, fn) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(fn)), w));
    put('spot', 4, o => [o.x, o.y, cw / dpr, chh / dpr]);
    put('cell', 4, o => { const n = chars.get(o.ch); return [(n % cols) / cols, 1 - (Math.floor(n / cols) + 1) / lines, 1 / cols, 1 / lines]; });
    const lucks = list.map(() => [Math.random(), Math.random(), Math.random(), Math.random()]);
    put('luck', 4, (o, i) => lucks[i]);
    // letter i breaks into particles i, i + k, i + 2k ... and heads for the first of them
    const paints = dots.col.array, rings = dots.ring.array, org = dots.origin;
    put('goal', 4, (o, i) => [duck[i * 3], duck[i * 3 + 1], duck[i * 3 + 2], rings[i]]);
    put('paint', 3, (o, i) => [paints[i * 3] / 255, paints[i * 3 + 1] / 255, paints[i * 3 + 2] / 255]);
    for (let i = 0; i < n; i++) org.array.set(lucks[i % k], i * 4);
    org.needsUpdate = true;
    put('word', 2, o => [o.bold ? 1 : 0, o.luck]);
    geo.instanceCount = k;
    if (letters) { talk.remove(letters); letters.geometry.dispose(); }
    letters = new THREE.Mesh(geo, ink); letters.frustumCulled = false; talk.add(letters);
  }
  let reading = 0;                                                                         // 1 while the bio is on screen
  function moveLetters(ease) {
    const q = about.getBoundingClientRect(), h = canvas.clientHeight, span = Math.max(1, q.height - h);
    const clip = x => Math.max(0, Math.min(1, x)), p = clip(-q.top / span);
    reading = q.top < h * .7 && q.bottom > h * .3 ? 1 : 0;
    talk.visible = !!letters && q.top < h && u.gather.value < .995;
    L.top.value = q.top > 0 ? q.top : Math.min(0, q.bottom - h);
    const near = (v, to, k) => { v.value += (to - v.value) * ease(k); };                    // follow the scroll softly
    near(L.show, clip((h * .55 - q.top) / (h * .7)), 6); near(L.key, clip((p - .06) / .24), 6); near(L.apart, clip((p - .36) / .5), 5);
    near(u.gather, clip((h * 1.35 - contact.getBoundingClientRect().top) / (h * 1.15)), 4);
    const x = (u.mouse.value.x + 1) / 2 * canvas.clientWidth, y = (1 - u.mouse.value.y) / 2 * h;
    L.hand.value.set(x, y);
  }
  if (!calm) document.documentElement.classList.add('moving');
  addEventListener('story', spell);

  const spot = { top: new THREE.Vector3(), contact: new THREE.Vector3() };
  const contact = document.getElementById('contact');
  let cap = 2, slow = 0;                                                                  // slow graphics get fewer pixels
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio, cap);
    gl.setPixelRatio(ratio); gl.setSize(w, h, false); L.fine.value = ratio; u.view.value.set(w, h);
    cam.aspect = u.aspect.value = w / h; cam.updateProjectionMatrix();
    u.px.value = ratio * Math.max(.8, Math.min(1.5, h / 900));
    const half = 2.485 * cam.aspect, phone = w <= 720;
    u.size.value = phone ? Math.min(1.25, half * .86) : Math.min(1.85, half * .5);
    spot.top.set(phone ? 0 : half * .46, phone ? .95 : .1, 0);
    spot.contact.set(phone ? 0 : half * .46, phone ? .95 : .1, 0);
    geo.setDrawRange(0, phone ? Math.round(n * .58) : n);
    if (calm) frame(0);
  }

  const aim = new THREE.Vector2(), look = new THREE.Vector2();
  const PHI = 24 * Math.PI / 180, FAR = 27 * Math.PI / 180, touch = matchMedia('(hover: none)').matches;   // PHI: the turn drawn in the logo
  let held = false, aimed = false, yaw = -PHI, morph = calm ? 1 : 0, start = calm ? 0 : Infinity;
  addEventListener('pointermove', e => {
    aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); aimed = true;
    if (e.pointerType === 'mouse') u.mouse.value.copy(aim);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { u.mouse.value.set(9, 9); aim.set(0, 0); aimed = false; });
  addEventListener('pointerdown', e => { if (e.button === 0 && !e.target.closest('a,button') && e.target.closest('#top,#contact')) held = true; });
  for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, () => { held = false; if (touch) aimed = false; });
  document.getElementById('top').addEventListener('contextmenu', e => { if (held) e.preventDefault(); });

  const tones = { game: '#ff9f2e', ui: '#d765d0', web: '#5cc873' };
  let tinted = 0;
  addEventListener('tint', e => { tinted = tones[e.detail] ? 1 : 0; if (tinted) u.tint.value.set(tones[e.detail]); if (calm) frame(0); });

  addEventListener('page', e => { away = e.detail; if (!away) spell(); if (calm) frame(0); });
  const e3 = new THREE.Euler(), m4 = new THREE.Matrix4();
  let last = 0, clock = 0, lit = -Infinity;                                               // lit: when the light of the Enter screen went off
  function frame(now) {
    const gap = now - last;
    slow = gap > 34 && gap < 2000 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && cap > .5) { cap = Math.min(cap, devicePixelRatio) * .7; slow = 0; resize(); }
    const dt = Math.min((now - last) / 1000, .05); last = now; clock += dt;
    const ease = k => calm ? 1 : 1 - Math.exp(-dt * k);
    const vh = innerHeight;
    const near = away ? 0 : Math.max(0, 1 - scrollY / (vh * .75));                                   // 1 at the top
    const end = away ? 0 : Math.max(0, Math.min(1, 1.25 - contact.getBoundingClientRect().top / vh)); // 1 at the contact section
    if (window.introDone && start === Infinity) { start = clock + (window.entered ? 1.1 : .5); if (window.entered) lit = clock; }   // show the wave first
    u.boom.value = clock - lit < 4 ? clock - lit : -1;
    const goal = clock >= start ? Math.max(Math.min(1, near * 1.4), calm ? end : 0) : 0;            // with motion, the letters make the duck at the end
    morph += (goal - morph) * ease(1.9);
    u.morph.value = morph;
    u.place.value.copy(end > near ? spot.contact : spot.top);
    u.hold.value += ((held ? 1 : 0) - u.hold.value) * ease(held ? 2.2 : 4.5);
    u.fade.value += ((Math.max(near, end) > .15 ? 1 : reading ? .06 : .3) - u.fade.value) * ease(3);
    u.tinted.value += (tinted - u.tinted.value) * ease(3);
    look.lerp(aim, ease(4));
    // the head looks at the pointer: the logo's pose to the left, face on when the pointer is over it, the mirrored pose to the right
    const side = u.place.value.x / (2.485 * cam.aspect), sway = calm ? 0 : Math.sin(clock * .5) * .04;
    const want = aimed ? Math.max(-1, Math.min(1, (aim.x - side) * 1.75)) * FAR : touch && !calm ? -PHI * Math.cos(clock * .35) : -PHI;
    yaw += (want - yaw) * ease(3.5);
    e3.set(-look.y * .2, yaw + sway, 0); u.turn.value.setFromMatrix4(m4.makeRotationFromEuler(e3));
    e3.set(-look.y * .2, (yaw + sway) * .4, 0); u.tilt.value.setFromMatrix4(m4.makeRotationFromEuler(e3));
    u.facing.value = Math.max(0, Math.min(7, (yaw + sway + PHI) / (2 * PHI) * 7));
    u.time.value = clock;
    if (!away) { moveTitles(dt, ease); if (!calm) moveLetters(ease); }
    gl.clear(); gl.render(scene, cam); if (!away) { gl.render(titles, cam); if (!calm) gl.render(talk, cam); }
  }
  buildTitles();
  spell();
  new ResizeObserver(resize).observe(canvas);
  resize();
  if (calm) addEventListener('scroll', () => requestAnimationFrame(() => frame(0)), { passive: true });
  else gl.setAnimationLoop(frame);
}
