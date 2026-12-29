// Page content and controls. Works on its own if the 3D scene cannot start.
{
const KIND = { game: 'Games and 3D', ui: 'UI/UX and graphic', web: 'Web development' };
const PROJECTS = [
  { t: 'Playable Ads', y: 2026, k: 'game', r: 'Technical artist, game developer', i: 'playables', page: 'playable-ads', lock: true },
  { t: 'Tokyo Survival', y: 2024, k: 'game', r: 'Unreal Engine game programming', i: 'tokyo', page: 'tokyo-survival' },
  { t: 'Gaxos Mobile Game', y: 2024, k: 'ui', r: 'UI/UX and website design', i: 'gaxos', page: 'gaxos' },
  { t: 'Mobile Graphic Project', y: 2023, k: 'ui', r: 'Summer promotion design', i: 'bread', page: 'mobile-graphic-project' },
  { t: 'Concept for Trellis', y: 2022, k: 'game', r: 'Game concept', i: 'trellis', page: 'concept-for-trellis' },
  { t: 'Miami English', y: 2022, k: 'game', r: 'Level design, Unity technical art', i: 'miami', page: 'miami-english' },
  { t: 'Stories', y: 2021, k: 'game', r: 'Level design', i: 'stores', page: 'stories' },
  { t: 'Ankh Tower', y: 2020, k: 'game', r: 'Game environment art', i: 'ankh', page: 'ankh-tower' },
  { t: 'Hiking Guide', y: 2020, k: 'web', r: 'Front-end development', i: 'hiking', page: 'hiking-guide' },
  { t: 'Weather Journal', y: 2020, k: 'web', r: 'Front-end development, API', i: 'weather', page: 'weather-journal' },
  { t: 'DiveLife', y: 2020, k: 'web', r: 'Front-end development', i: 'divelife', page: 'divelife' },
  { t: 'SAMESAME', y: 2020, k: 'ui', r: 'Website and UI/UX design', i: 'samesame', page: 'samesame' },
  { t: 'Svedia Website', y: 2020, k: 'ui', r: 'Website, UI/UX and research design', i: 'svedia', page: 'svedia-website' },
  { t: 'Urban Drone Flightpath', y: 2019, k: 'game', r: 'Unity simulation and demo film', i: 'drone', page: 'urban-drone-flightpath' },
  { t: 'Marvel vs. Capcom: Infinite', y: 2016, k: 'game', r: 'Texture and concept art', i: 'marvel', page: 'marvel-vs-capcom-infinite' },
  { t: 'Street Fighter V: Costume', y: 2016, k: 'game', r: 'Texture art', i: 'sfv', page: 'street-fighter-v-costume' },
  { t: 'Temple Run 2', y: 2015, k: 'game', r: 'Concept, level, UI and 3D art', i: 'temple', page: 'temple-run-2' },
  { t: 'Highnoon 1/2', y: 2010, k: 'ui', r: 'UI/UX and graphic design', i: 'highnoon', page: 'highnoon' },
];
// Playable Ads is open to everyone until 2 January 2027, 16:00 in Warsaw. After that the password is needed again.
const free = Date.now() < Date.UTC(2027, 0, 2, 15);
if (free) PROJECTS.forEach(p => { p.lock = false; });
const link = p => '#' + p.page;
const LOCK = '<svg class="lock" viewBox="3.5 .8 17 21.2" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4" y="10" width="16" height="12" rx="2.5" fill="currentColor"/></svg>';
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('projects'), peek = $('peek');
const pic = peek.querySelector('img'), cap = peek.querySelector('figcaption');
let kind = 'all', active = null;

// Pictures are fetched a little ahead of the visitor, never on a connection that asks to save data.
const thrifty = navigator.connection?.saveData;
const loaded = img => img.complete || new Promise(done => { img.onload = img.onerror = done; });
// Pointing at a project fetches its opening picture before the click.
const warmed = new Set();
function warm(p) {
  if (thrifty || p.lock || warmed.has(p.page)) return;
  warmed.add(p.page);
  const top = $(p.page).content.querySelector('.top :is(img,video)');
  if (!top) return;
  const img = new Image();
  if (top.srcset) { img.sizes = top.sizes; img.srcset = top.srcset; }
  img.src = top.poster || top.getAttribute('src');
}
// Once the opening picture is in, the rest of the page follows from top to bottom, two at a time.
async function fetchAhead() {
  if (thrifty) return;
  const top = page.querySelector('.top img'), rest = [...page.querySelectorAll('img[loading=lazy]')];
  await Promise.race([top ? loaded(top) : 0, new Promise(r => setTimeout(r, 4000))]);
  const lane = async () => {
    for (let img; (img = rest.shift()) && img.isConnected;) {
      if (img.complete && img.naturalWidth) continue;
      img.fetchPriority = 'low'; img.loading = 'eager';
      await loaded(img);
    }
  };
  lane(); lane();
}
// The small covers on the home page wait until everything else there has arrived, and pause while a project is open.
addEventListener('load', () => setTimeout(async () => {
  if (thrifty) return;
  for (const p of PROJECTS) {
    while (open) await new Promise(done => addEventListener('page', done, { once: true }));
    const img = new Image(); img.fetchPriority = 'low'; img.src = `img/${p.i}.jpg`;
    await loaded(img);
  }
}, 1500));

function draw() {
  hide();
  box.innerHTML = PROJECTS.filter(p => kind === 'all' || p.k === kind).map(p =>
    `<a data-i="${p.i}" href="${link(p)}"${p.lock ? ` aria-label="${p.t}, password needed"` : ''}><b>${p.t}${p.lock ? LOCK : ''}</b><small>${p.r}, ${p.y}</small></a>`).join('');
  fit();
}
// One size for every title; a title too long for the screen is set smaller.
function fit() {
  const w = box.clientWidth, size = w < 700 ? w * .098 : Math.min(w * .062, 120);
  box.style.setProperty('--row', (w < 700 ? size * 1.15 + 34 : size * 1.06) + 'px');
  for (const b of box.querySelectorAll('b')) {
    b.style.setProperty('--fs', size + 'px');
    const over = b.offsetWidth / (w * .97);
    if (over > 1) b.style.setProperty('--fs', size / over + 'px');
  }
  dispatchEvent(new Event('rows'));   // scene.js redraws its titles
}
$('filters').innerHTML = [['all', 'All'], ...Object.entries(KIND)].map(([k, name]) =>
  `<button type="button" data-k="${k}" style="--c:var(--${k === 'all' ? 'ink' : k})" aria-pressed="${k === 'all'}">${name} (${k === 'all' ? PROJECTS.length : PROJECTS.filter(p => p.k === k).length})</button>`).join('');
const press = (group, b) => group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
$('filters').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  kind = b.dataset.k; press($('filters'), b); draw();
  dispatchEvent(new CustomEvent('tint', { detail: kind }));   // the particle wave takes the category colour
});
// The cover follows the pointer. Keyboard focus and touch scrolling show it at the side.
function show(a, x, y) {
  if (a !== active) {
    active?.classList.remove('on');
    active = a; a.classList.add('on'); box.classList.add('busy');
    const p = PROJECTS.find(p => p.i === a.dataset.i);
    pic.src = `img/${p.i}.jpg`; warm(p); cap.textContent = `${p.r}, ${p.y}`;
    dispatchEvent(new Event('active'));
  }
  const w = peek.offsetWidth, h = peek.offsetHeight;
  const t = a.firstElementChild.getBoundingClientRect();
  if (t.right + 24 + w < innerWidth - 16) x = Math.max(x + 32, t.right + 24);              // beside the title
  else if (x < innerWidth) { x += 32; y = t.bottom + 12 + h < innerHeight ? t.bottom + 12 + h / 2 : t.top - 12 - h / 2; }   // or clear of it
  x = Math.min(x, innerWidth - w - 16);
  peek.style.transform = `translate(${Math.max(16, x)}px,${Math.max(72, Math.min(y - h / 2, innerHeight - h - 16))}px)`;
  peek.style.opacity = 1;
}
function hide() {
  peek.style.opacity = 0;
  if (!active) return;
  active.classList.remove('on'); box.classList.remove('busy'); active = null;
  dispatchEvent(new Event('active'));
}
let mx = -1, my = -1;
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  mx = e.clientX; my = e.clientY;
  const a = e.target.closest?.('#projects a');
  if (a) show(a, mx, my); else hide();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mx = -1; hide(); });
box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(e.target, innerWidth, innerHeight / 2); });
box.addEventListener('focusout', hide);
const touch = matchMedia('(hover: none)').matches;
addEventListener('scroll', () => {
  const x = touch ? innerWidth / 2 : mx, y = touch ? innerHeight * .45 : my;
  if (x < 0) return;
  const a = document.elementFromPoint(x, y)?.closest('#projects a');
  if (!a) hide(); else if (touch) show(a, innerWidth, innerHeight); else show(a, x, y);
}, { passive: true });
draw();
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; fit(); } });
document.fonts.load('700 80px "Inter Tight"').then(fit, () => {});

// Project names that decode themselves in the hero.
const note = $('note'), GLYPHS = '/\\|<>[]#+=';
function decode(p) {
  const text = `${p.t}\n${p.r}\n${p.y}`;
  note.href = link(p);
  if (calm) { note.textContent = text; return; }
  const t0 = performance.now();
  (function step(t) {
    const shown = Math.floor((t - t0) / 16);
    note.textContent = [...text].map((c, i) => i < shown || c === '\n' || c === ' ' ? c : i < shown + 8 ? GLYPHS[(i * 7 + shown) % GLYPHS.length] : '').join('');
    if (shown < text.length) requestAnimationFrame(step);
  })(t0);
}
let at = 0;
decode(PROJECTS[0]);
if (!calm) setInterval(() => { if (!document.hidden && scrollY < innerHeight && !note.matches(':hover,:focus')) decode(PROJECTS[++at % PROJECTS.length]); }, 4200);
if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Touch and hold to scatter';
if (calm) $('hint').remove();

// Enter screen. It only shows at the top of the page; links to a section or project go straight there.
const intro = $('intro'), root = document.documentElement, rest = [document.querySelector('header'), $('home'), document.querySelector('footer')];
const mess = (text, lost) => [...text].map((c, i) => c !== ' ' && lost(i) ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : c).join('');
if (calm || location.hash.length > 1) { intro.remove(); window.introDone = true; }
else {
  const word = $('word'), name = word.textContent, enter = $('enter'), t0 = performance.now();
  const lines = ['hebe@studio:~$ ./portfolio --start', '[ ok ] games and 3D', '[ ok ] interfaces', '[ ok ] web'];
  if (touch) intro.querySelector('.sub').textContent = 'Touch the duck, it looks at you';
  let left = 0;                                                                            // when Enter was pressed
  intro.hidden = false; root.classList.add('waiting'); rest.forEach(x => { x.inert = true; });
  const two = x => String(x).padStart(2, '0');
  (function tick(t) {
    if (!intro.isConnected) return;
    const d = new Date(), off = -d.getTimezoneOffset(), age = t - t0, gone = left ? (t - left) / 620 : 0;
    $('day').textContent = `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
    $('clock').textContent = `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
    $('zone').textContent = `UTC${off < 0 ? '-' : '+'}${two(Math.floor(Math.abs(off) / 60))}:${two(Math.abs(off) % 60)}`;
    const full = Math.max(0, Math.min(1, left ? 1 - gone : age / 1100)), bar = Math.round(full * 24);
    $('boot').textContent = lines.slice(0, 1 + Math.floor(age / 220)).join('\n') + `\n[${'#'.repeat(bar)}${'.'.repeat(24 - bar)}] ${String(Math.round(full * 100)).padStart(3, '0')}%`
      + (left ? '\n[ >> ] entering' : age > 1100 ? '\n[ ok ] ready, press enter' : '');
    word.textContent = left ? mess(name, i => (i * 7 % 13) / 13 < gone * 1.2) : mess(name, i => age < 250 + i * 55);
    if (age > 1100 && !intro.classList.contains('ready')) { intro.classList.add('ready'); enter.focus({ preventScroll: true, focusVisible: false }); }
    requestAnimationFrame(tick);
  })(t0);
  const go = () => {
    if (left) return;
    left = performance.now(); intro.classList.add('leaving');
    setTimeout(() => { intro.classList.add('out'); $('flash').classList.add('on'); window.entered = window.introDone = true; }, 640);
    setTimeout(() => {
      intro.remove(); root.classList.remove('waiting'); rest.forEach(x => { x.inert = false; });
      document.querySelectorAll('h1 span').forEach((s, k) => {                             // the name decodes out of the light
        const text = s.textContent, from = performance.now() + k * 160;
        (function step(t) { const on = Math.floor((t - from) / 55); s.textContent = mess(text, i => i >= on); if (on < text.length) requestAnimationFrame(step); })(from);
      });
    }, 1250);
    setTimeout(() => $('flash').remove(), 2600);
  };
  enter.addEventListener('click', go);
  addEventListener('keydown', e => { if (e.key === 'Enter' && intro.classList.contains('ready')) go(); });
}

const home = $('home'), page = $('case');
// The bio is set as large as the screen allows.
const story = $('story');
function fitStory() {
  if (home.hidden) return;
  const box = story.parentNode, css = getComputedStyle(box);
  const room = innerHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  const small = matchMedia('(max-width:720px),(max-height:560px)').matches;
  let lo = 12, hi = small ? 18 : Math.max(14, innerWidth * .0125);   // 1.25% of the width, smaller only if it would not fit
  story.style.setProperty('--story', hi + 'px');
  if (story.offsetHeight <= room) lo = hi;
  else for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; story.style.setProperty('--story', mid + 'px'); if (story.offsetHeight <= room) lo = mid; else hi = mid; }
  story.style.setProperty('--story', Math.max(lo, small ? 14 : 12) + 'px');
  dispatchEvent(new Event('story'));   // scene.js picks up the new letter positions
}
let shape = '';
function refit() { const now = innerWidth + (touch ? '' : 'x' + innerHeight); if (now !== shape) { shape = now; fitStory(); } }
addEventListener('resize', refit);
document.fonts.ready.then(() => { shape = ''; refit(); });

// Project pages: #tokyo-survival shows that page in place of the home page, and Back returns to the same spot.
let back = 0, open = null;
// Password for a locked project. The games are stored encrypted, and the password makes the key that opens them.
let key = null;
const bytes = hex => Uint8Array.from(hex.match(/../g), h => parseInt(h, 16));
if (free) key = crypto.subtle.importKey('raw', bytes('4b287410b943acb729a2142b3557a0d84ccd3970caa9167e3c9ddcb5de771164'), 'AES-GCM', false, ['decrypt']);
const unseal = (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
async function unlock(password) {
  const { salt, rounds, check } = await (await fetch('play/lock.json')).json();
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { await unseal(k, bytes(check)); } catch { return false; }
  key = k; return true;
}
addEventListener('click', e => { if (!open && e.target.closest?.('a[href^="#"]')) back = scrollY; }, true);
const paint = code => code.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/\b(void|bool|const|if|true|false)\b/g, '<i>$1</i>').replace(/\b(U[A-Z]\w+|DOREPLIFETIME|Super|TArray|FLifetimeProperty)\b/g, '<u>$1</u>');
const seen = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting: on }) => on ? v.play().catch(() => {}) : v.pause()), { threshold: .2 });
function route() {
  const id = location.hash.slice(1), at = PROJECTS.findIndex(p => p.page && p.page === id);
  hide();
  seen.disconnect();
  if (at < 0) {
    if (!open) return;
    page.replaceChildren(); page.hidden = true; home.hidden = false; open = null;
    document.title = 'Sunyuxin Hebe portfolio';
    fit(); fitStory();
    dispatchEvent(new CustomEvent('page', { detail: false }));
    const spot = id && id !== 'back' && $(id);
    if (spot && id !== 'top') spot.scrollIntoView({ behavior: 'instant' });
    else scrollTo({ top: id === 'top' ? 0 : back, behavior: 'instant' });
    return;
  }
  open = id;
  const shut = PROJECTS[at].lock && !key;
  page.replaceChildren($(shut ? 'locked' : id).content.cloneNode(true));
  if (shut) page.querySelector('h1').textContent = PROJECTS[at].t;
  page.querySelectorAll('pre').forEach(x => { x.innerHTML = paint(x.textContent); });
  const next = PROJECTS[(at + 1) % PROJECTS.length];
  page.insertAdjacentHTML('beforeend', `<a class="next" href="${link(next)}"><small>Next project</small><b>${next.t}${next.lock ? LOCK : ''}</b></a>`);
  home.hidden = true; page.hidden = false;
  document.title = PROJECTS[at].t + ' by Sunyuxin Hebe';
  dispatchEvent(new CustomEvent('page', { detail: true }));
  scrollTo({ top: 0, behavior: 'instant' });
  page.querySelector('h1').focus({ preventScroll: true });
  page.querySelectorAll('video[loop]').forEach(v => { if (!calm) seen.observe(v); else if (!v.closest('.wipe')) v.controls = true; });
  fetchAhead();
}
addEventListener('hashchange', route);

// YouTube is contacted only when a film's Play button is pressed.
page.addEventListener('click', e => {
  const b = e.target.closest('[data-film]'); if (!b) return;
  const film = document.createElement('iframe');
  film.src = `https://www.youtube-nocookie.com/embed/${b.dataset.film}?autoplay=1&rel=0`;
  film.title = b.getAttribute('aria-label').replace('Play the film: ', '');
  film.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; film.allowFullscreen = true;
  film.referrerPolicy = 'strict-origin-when-cross-origin';
  b.replaceWith(film); film.focus();
});

// Concept pictures open large, one at a time. Arrow keys and the buttons move through all of them.
const look = $('look'), views = () => [...page.querySelectorAll('[data-look]')];
let view = 0;
function enlarge(n) {
  const all = views(), img = all[view = (n + all.length) % all.length].firstElementChild, big = look.querySelector('img');
  big.src = img.srcset ? img.srcset.split(', ').pop().split(' ')[0] : img.src;
  big.alt = img.alt;
  look.querySelector('p').textContent = `${view + 1} / ${all.length}  ${img.alt}`;
}
page.addEventListener('click', e => {
  const b = e.target.closest('[data-look]');
  if (b) { enlarge(views().indexOf(b)); look.showModal(); }
});
look.addEventListener('click', e => {
  if (e.target.dataset.step) enlarge(view + +e.target.dataset.step);
  else if (e.target !== look.querySelector('p')) look.close();
});
look.addEventListener('keydown', e => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step) { e.preventDefault(); enlarge(view + step); }
});
addEventListener('hashchange', () => look.close());

// Playable ads run in a sandboxed frame, one at a time, and only after Play is pressed.
// When a game wants to open the app store it sends a message, and the choice is shown under the game.
const play = $('play'), stage = play.querySelector('.stage'), end = play.querySelector('.end');
let game = '', visited = -2000;
// The arrows move the row of games by whole cards and switch off at either end.
page.addEventListener('click', e => {
  const b = e.target.closest('[data-slide]'); if (!b) return;
  const row = page.querySelector('.games'), card = row.children[1].offsetLeft - row.children[0].offsetLeft;
  row.scrollBy({ left: b.dataset.slide * card * Math.max(1, Math.floor(row.clientWidth / card) - 1), behavior: calm ? 'instant' : 'smooth' });
});
function edges() {
  const row = page.querySelector('.games'); if (!row) return;
  const [back, on] = page.querySelectorAll('[data-slide]');
  back.disabled = row.scrollLeft < 8; on.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 8;
}
page.addEventListener('scroll', e => { if (e.target.classList?.contains('games')) edges(); }, true);
addEventListener('page', edges); addEventListener('resize', edges);
// An upright-only game needs about 800 pixels of height, so on a lower screen it is drawn at that size and scaled down.
new ResizeObserver(() => stage.style.setProperty('--k', Math.min(1, stage.clientHeight / 800 || 1))).observe(stage);
async function start() {
  const id = game, wait = document.createElement('p');
  end.hidden = true; wait.textContent = 'Loading'; stage.replaceChildren(wait);
  let html;
  try {
    const file = await fetch(`play/${id}.bin`);
    if (!file.ok) throw 0;
    let data = new Uint8Array(await unseal(await key, new Uint8Array(await file.arrayBuffer())));
    if (data[0] === 0x1f && data[1] === 0x8b) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    html = new TextDecoder().decode(data);
  } catch { if (wait.isConnected) wait.textContent = 'The game did not load. Close it and try again.'; return; }
  if (!wait.isConnected) return;   // closed or restarted while loading
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts'); frame.allow = 'autoplay'; frame.title = $('play-name').textContent; frame.srcdoc = html;
  stage.replaceChildren(frame); frame.focus();
}
page.addEventListener('submit', async e => {
  e.preventDefault();
  const input = e.target.password, say = e.target.querySelector('[role=status]'), id = open;
  if (!input.value || e.target.busy) return;
  e.target.busy = true; say.textContent = 'Checking';
  let ok, failed;
  try { ok = await unlock(input.value.trim()); } catch { failed = true; }
  e.target.busy = false;
  if (ok) { if (open === id) route(); return; }
  say.textContent = failed ? 'The page could not check the password. Reload and try again.' : 'That password is not right.';
  input.setAttribute('aria-invalid', !failed); input.select();
});
page.addEventListener('click', e => {
  const b = e.target.closest('[data-play]');
  if (!b) return;
  game = b.dataset.play; stage.toggleAttribute('data-tall', 'tall' in b.dataset);
  $('play-name').textContent = b.parentNode.querySelector('b').textContent;
  $('play-store').textContent = (b.dataset.app === 'Helmet Buddies' ? 'Visit ' : 'Get ') + b.dataset.app + ' ↗';
  play.showModal(); start();
});
addEventListener('message', e => {
  const url = e.source === stage.firstChild?.contentWindow && e.data?.store;
  if (typeof url !== 'string' || !/^https:\/\/((apps\.apple|play\.google)\.com|helmetbuddies\.pl)\//.test(url)) return;
  $('play-store').href = url; end.hidden = false;
  // Helmet Buddies buttons open the site at once, in a new tab. The link under the game stays for browsers that block it.
  if (url.startsWith('https://helmetbuddies.pl/') && e.timeStamp - visited > 1500) { visited = e.timeStamp; window.open(url, '_blank', 'noopener'); }
});
$('play-again').addEventListener('click', start);
$('play-close').addEventListener('click', () => play.close());
play.addEventListener('close', () => stage.replaceChildren());
addEventListener('hashchange', () => play.close());
route();
refit();
}
