import { injectIcons, icon } from './icons.js';
import { mascot, PASTEL } from './doodle.js';
import { Sketch } from './sketch.js';
import { MOVEMENTS, movementById, pose, applyPose, Parade, stripLayout, prefersReducedMotion } from './parade.js';
import { THEME, TOPICS, seedCharacters, addCharacter } from './store.js';

injectIcons();

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const state = {
  isNew: false,
  maker: { name: '', department: '', role: '', tenure: '' },
  topic: 'hobby',
  message: '',
  drawing: null,
  movement: 'rijden',
  vehicleName: '',
  sent: null,
};

/* ---------- Mascots ---------- */
const MASCOTS = {
  pink: () => mascot({ color: PASTEL.pink, ball: '#f4a88c', seed: 4 }),
  green: () => mascot({ color: PASTEL.green, ball: '#9b6ad6', seed: 9 }),
  'butter-hat': () => mascot({ color: PASTEL.butter, top: 'hat', seed: 12 }),
};
for (const el of $$('[data-mascot]')) el.innerHTML = MASCOTS[el.dataset.mascot]();

/* ---------- Step navigation ---------- */
const steps = $$('[data-step]');
const enter = {};
const leave = {};
let current = null;

const makerReady = () => state.maker.name && state.maker.department && state.message;
function resolve(name) {
  if (name === 'klaar' && !state.sent) return 'start';
  if (['teken', 'beweging', 'check'].includes(name) && !makerReady()) return 'vertel';
  if (['beweging', 'check'].includes(name) && !state.drawing) return 'teken';
  if (name === 'check' && !state.vehicleName) return 'beweging';
  return name;
}

function go(name, { push = true } = {}) {
  name = resolve(steps.some((s) => s.dataset.step === name) ? name : 'start');
  if (name === current) return;
  if (current) leave[current]?.();
  for (const s of steps) s.hidden = s.dataset.step !== name;
  current = name;
  if (push) history.pushState({ step: name }, '', '#' + name);
  window.scrollTo(0, 0);
  enter[name]?.();
  const h = $(`[data-step="${name}"] [tabindex="-1"]`);
  h?.focus({ preventScroll: true });
}

addEventListener('popstate', () => go(location.hash.slice(1) || 'start', { push: false }));
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-go]');
  if (!btn) return;
  let target = btn.dataset.go;
  if (btn.closest('.topnav') && target === 'vertel' && makerReady()) target = 'teken';
  if (target === 'uitleg') showSlide(0);
  go(target);
});

/* ---------- Road strips ---------- */
function makeStrip(el, chars, opts = {}) {
  const parade = new Parade(el, { layout: stripLayout, speedScale: opts.speedScale ?? 1.3 });
  for (const c of chars) parade.add(c);
  parade.spread();
  return parade;
}

let startStrip = null;
enter.start = () => {
  if (!startStrip) {
    const seeds = seedCharacters();
    const pick = ['seed-takeltom', 'seed-propellie', 'seed-boing', 'seed-kampeerkoos', 'seed-rolmops', 'seed-wolkie', 'seed-tandemtijn'];
    startStrip = makeStrip($('[data-strip="start"]'), seeds.filter((c) => pick.includes(c.id)));
  }
  startStrip.layout();
  startStrip.start();
};
leave.start = () => startStrip?.stop();

$$('[data-start]').forEach((b) => b.addEventListener('click', () => {
  state.isNew = b.dataset.start === 'nieuw';
  if (state.isNew && !state.maker.tenure) { $('#f-tenure').value = 'Net begonnen'; state.maker.tenure = 'Net begonnen'; }
  if (state.isNew) { showSlide(0); go('uitleg'); } else go('vertel');
}));

/* ---------- Uitleg ---------- */
let slide = 0;
const slides = $$('[data-slide]');
const nextBtn = $('[data-next]');
function showSlide(i) {
  slide = i;
  slides.forEach((s, k) => { s.hidden = k !== i; });
  $$('.dots span').forEach((d, k) => d.classList.toggle('is-on', k === i));
  $('#uitleg-count').textContent = `Zo werkt het, ${i + 1} van ${slides.length}`;
  const last = i === slides.length - 1;
  nextBtn.innerHTML = last
    ? `Snap ik, ik ga beginnen <span class="btn__icon">${icon('pencil')}</span>`
    : `Volgende <span class="btn__icon">${icon('arrow')}</span>`;
}
nextBtn.addEventListener('click', () => {
  if (slide < slides.length - 1) showSlide(slide + 1);
  else go('vertel');
});
$('[data-skip]').addEventListener('click', () => go('vertel'));

/* ---------- Draw-pas ---------- */
function passHTML({ animate = false } = {}) {
  const m = state.maker;
  const roleLine = [m.role, m.department].filter(Boolean).join(', ');
  const chips = [m.tenure, TOPICS[state.topic]].filter(Boolean).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
  const art = state.drawing
    ? `<div class="pass__art"><img src="${state.drawing.image}" alt="Jouw tekening" ${animate ? 'data-pose' : ''}></div>`
    : `<div class="pass__art pass__art--empty"><span>Hier komt je voertuig</span></div>`;
  return `
    <article class="pass">
      <header class="pass__head"><span class="pass__title">ANWB Draw-pas</span><span class="chip">Thema ${THEME.month}</span></header>
      <div class="pass__body">
        ${art}
        <div class="pass__who">
          <p class="pass__vehicle ${state.vehicleName ? '' : 'is-placeholder'}">${esc(state.vehicleName || 'Naam van je voertuig')}</p>
          <p class="pass__name">${esc(m.name || 'Je naam')}</p>
          <p class="pass__role">${esc(roleLine || 'Je afdeling')}</p>
          <div class="pass__chips">${chips}</div>
        </div>
      </div>
      <blockquote class="pass__msg ${state.message ? '' : 'is-placeholder'}">${state.message ? '“' + esc(state.message) + '”' : 'Je boodschap verschijnt hier.'}</blockquote>
    </article>`;
}
const renderLivePass = () => { $('[data-pass="live"]').innerHTML = passHTML(); };

/* ---------- Vertel (formulier) ---------- */
const form = $('#form-vertel');
const msg = $('#f-msg');
const PLACEHOLDERS = {
  hobby: 'Bijvoorbeeld: elke zondag fiets ik een rondje IJsselmeer. Wie fietst er een keer mee?',
  mezelf: 'Bijvoorbeeld: ik ben net verhuisd naar Den Haag en zoek nog een goede lunchplek.',
  project: 'Bijvoorbeeld: ik werk aan de nieuwe pechhulp-app. Benieuwd wat je ervan vindt!',
  werk: 'Bijvoorbeeld: ik plan de routes van de Wegenwacht. Vraag me gerust hoe dat werkt.',
};

function readForm() {
  const fd = new FormData(form);
  state.maker.name = (fd.get('name') || '').trim();
  state.maker.department = fd.get('department') || '';
  state.maker.role = (fd.get('role') || '').trim();
  state.maker.tenure = fd.get('tenure') || '';
  state.topic = fd.get('topic') || 'hobby';
  state.message = (fd.get('message') || '').trim();
  msg.placeholder = PLACEHOLDERS[state.topic];
  $('#msg-count').textContent = `${msg.value.length} / 160`;
}
form.addEventListener('input', (e) => {
  readForm();
  renderLivePass();
  const f = e.target;
  if (f.getAttribute('aria-invalid') === 'true' && f.value.trim()) setError(f, null);
});

function setError(field, show) {
  const err = $('#' + field.getAttribute('aria-describedby'));
  field.setAttribute('aria-invalid', show ? 'true' : 'false');
  if (err) err.hidden = !show;
}
[['#f-name', 'e-name'], ['#f-dept', 'e-dept'], ['#f-msg', 'e-msg']].forEach(([sel, id]) => $(sel).setAttribute('aria-describedby', id));

form.addEventListener('submit', (e) => {
  e.preventDefault();
  readForm();
  const checks = [[$('#f-name'), !state.maker.name], [$('#f-dept'), !state.maker.department], [$('#f-msg'), !state.message]];
  let first = null;
  for (const [field, bad] of checks) { setError(field, bad); if (bad && !first) first = field; }
  if (first) { first.focus(); return; }
  go('teken');
});
enter.vertel = () => { readForm(); renderLivePass(); };

/* ---------- Teken ---------- */
const COLORS = [
  ['Inktzwart', '#1f2033'], ['ANWB-blauw', '#1d3787'], ['Geel', '#f6c945'], ['Lichtblauw', '#7bb6e6'],
  ['Roze', '#f2a7c3'], ['Oranje', '#f4a261'], ['Groen', '#7cc79a'], ['Rood', '#e5484d'],
];
const SIZES = [['Fijn', 8, 7], ['Normaal', 16, 11], ['Dik', 30, 17], ['Kwast', 62, 25]];

const paper = $('.paper');
const undoBtn = $('#t-undo');
const eraserBtn = $('#t-eraser');
const clearBtn = $('#t-clear');
const drawError = $('#e-draw');
let warnedSmall = false;

const sketch = new Sketch($('#canvas'), {
  onChange() {
    paper.classList.toggle('has-ink', sketch.canUndo);
    undoBtn.disabled = !sketch.canUndo;
    clearBtn.disabled = !sketch.canUndo;
    drawError.hidden = true;
    warnedSmall = false;
  },
});
sketch.size = SIZES[1][1];
undoBtn.disabled = clearBtn.disabled = true;

function radioGroup(container, items, render, onPick) {
  container.innerHTML = items.map(render).join('');
  const btns = $$('button', container);
  btns.forEach((b, i) => b.addEventListener('click', () => {
    btns.forEach((o) => o.setAttribute('aria-checked', String(o === b)));
    onPick(items[i]);
  }));
}
radioGroup($('#colors'), COLORS,
  ([name, c], i) => `<button class="swatch" type="button" role="radio" aria-checked="${i === 0}" aria-label="${name}" title="${name}" style="--c:${c}"></button>`,
  ([, c]) => { sketch.color = c; setEraser(false); });
radioGroup($('#sizes'), SIZES,
  ([name, , d], i) => `<button class="size" type="button" role="radio" aria-checked="${i === 1}" aria-label="${name}" title="${name}"><i style="--d:${d}px"></i></button>`,
  ([, s]) => { sketch.size = s; });

function setEraser(on) {
  sketch.erase = on;
  eraserBtn.setAttribute('aria-pressed', String(on));
}
eraserBtn.addEventListener('click', () => setEraser(!sketch.erase));
undoBtn.addEventListener('click', () => sketch.undo());

let clearTimer;
clearBtn.addEventListener('click', () => {
  if (clearBtn.classList.contains('is-confirm')) {
    clearTimeout(clearTimer);
    resetClear();
    sketch.clear();
    return;
  }
  clearBtn.classList.add('is-confirm');
  clearBtn.querySelector('span').textContent = 'Zeker?';
  clearTimer = setTimeout(resetClear, 3000);
});
function resetClear() {
  clearBtn.classList.remove('is-confirm');
  clearBtn.querySelector('span').textContent = 'Wissen';
}

addEventListener('keydown', (e) => {
  if (current === 'teken' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); sketch.undo(); }
});

$('#draw-done').addEventListener('click', () => {
  const out = sketch.export();
  if (!out) {
    drawError.textContent = 'Je tekenvel is nog leeg. Teken eerst je voertuig.';
    drawError.hidden = false;
    return;
  }
  if (out.tooSmall && !warnedSmall) {
    warnedSmall = true;
    drawError.textContent = 'Je tekening is nog heel klein, op het grote scherm zie je hem dan slecht. Maak hem groter, of klik nog een keer om toch door te gaan.';
    drawError.hidden = false;
    return;
  }
  state.drawing = out;
  go('beweging');
});

/* ---------- Beweging ---------- */
const movesEl = $('#moves');
movesEl.insertAdjacentHTML('beforeend', MOVEMENTS.map((m) => `
  <label class="move">
    <input type="radio" name="movement" value="${m.id}" ${m.id === state.movement ? 'checked' : ''}>
    <span class="move__card">
      <span class="move__stage" data-move="${m.id}"><span class="char"><span class="char__body"><img alt=""></span></span></span>
      <span class="move__text">
        <span><span class="move__label">${m.label}</span><span class="move__hint">${m.hint}</span></span>
        <span class="move__check">${icon('check')}</span>
      </span>
    </span>
  </label>`).join(''));
movesEl.addEventListener('change', (e) => { state.movement = e.target.value; });

let previewRaf = 0;
function startPreviews() {
  const k = prefersReducedMotion() ? 0.25 : 1;
  const items = $$('.move__stage', movesEl).map((stage) => {
    const m = movementById(stage.dataset.move);
    const el = $('.char', stage);
    const img = $('img', el);
    img.src = state.drawing.image;
    return { stage, m, el, body: $('.char__body', el), x: Math.random() * 100, t: Math.random() * 5, dist: 0 };
  });
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const it of items) {
      const W = it.stage.clientWidth, H = it.stage.clientHeight;
      const sky = it.m.lane === 'sky';
      let h = sky ? H * 0.36 : H * 0.48;
      let w = h * state.drawing.aspect;
      if (w > W * 0.45) { w = W * 0.45; h = w / state.drawing.aspect; }
      const v = it.m.speed * W / 100 * 2.4 * (k < 1 ? 0.4 : 1);
      it.x += v * dt; it.dist += v * dt; it.t += dt;
      if (it.x > W + 10) it.x = -w - 10;
      const base = sky ? H * 0.42 + h / 2 : H - 14;
      const ps = pose(it.m.id, it.t, it.dist, h, k);
      Object.assign(it.el.style, { width: w + 'px', height: h + 'px', transform: `translate3d(${it.x}px, ${base - h + ps.y}px, 0)` });
      applyPose(it.body, ps);
    }
    previewRaf = requestAnimationFrame(tick);
  };
  previewRaf = requestAnimationFrame(tick);
}
enter.beweging = startPreviews;
leave.beweging = () => cancelAnimationFrame(previewRaf);

const NAMES = ['Wiebelwagen', 'Turbo-Toos', 'Pechpiet', 'Zoefie', 'Knalpot', 'Bolide Bert', 'Sjeesie', 'Rammelbak', 'Vroemvroem', 'Tuftuf', 'Snelle Jelle', 'Hobbelbob', 'Ronkie', 'Flitsie', 'Pruttel', 'Zwiep'];
const vname = $('#f-vname');
$('#name-dice').addEventListener('click', () => {
  let n;
  do { n = NAMES[Math.floor(Math.random() * NAMES.length)]; } while (n === vname.value && NAMES.length > 1);
  vname.value = n;
  vname.setAttribute('aria-invalid', 'false');
  $('#e-vname').hidden = true;
});
vname.setAttribute('aria-describedby', 'e-vname');
vname.addEventListener('input', () => { if (vname.value.trim()) { vname.setAttribute('aria-invalid', 'false'); $('#e-vname').hidden = true; } });

$('#move-done').addEventListener('click', () => {
  state.vehicleName = vname.value.trim();
  if (!state.vehicleName) {
    vname.setAttribute('aria-invalid', 'true');
    $('#e-vname').hidden = false;
    vname.focus();
    return;
  }
  go('check');
});

/* ---------- Check + versturen ---------- */
let checkRaf = 0;
enter.check = () => {
  $('[data-pass="final"]').innerHTML = passHTML({ animate: true });
  const img = $('[data-pass="final"] img');
  const k = prefersReducedMotion() ? 0.25 : 1;
  let t = 0, dist = 0, last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    t += dt; dist += dt * 60;
    const ps = pose(state.movement, t, dist, img.clientHeight || 100, k);
    img.style.transformOrigin = ps.origin;
    img.style.transform = `translateY(${ps.y * 0.5}px) rotate(${ps.rot}deg) scale(${ps.sx}, ${ps.sy})`;
    checkRaf = requestAnimationFrame(tick);
  };
  checkRaf = requestAnimationFrame(tick);
  $('#send').disabled = false;
};
leave.check = () => cancelAnimationFrame(checkRaf);

$('#send').addEventListener('click', async () => {
  const btn = $('#send');
  btn.disabled = true;
  const c = {
    id: 'u-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    vehicleName: state.vehicleName,
    image: state.drawing.image,
    aspect: state.drawing.aspect,
    movement: state.movement,
    maker: { ...state.maker },
    topic: state.topic,
    message: state.message,
    baseReactions: {},
    createdAt: Date.now(),
  };
  try {
    addCharacter(c);
  } catch {
    btn.disabled = false;
    alert('Je voertuig kon niet worden opgeslagen in deze browser. Wis de demo via de startpagina en probeer het opnieuw.');
    return;
  }
  state.sent = c;
  await flyOff($('[data-pass="final"] img'));
  go('klaar');
});

function flyOff(img) {
  if (!img || prefersReducedMotion()) return Promise.resolve();
  cancelAnimationFrame(checkRaf);
  const r = img.getBoundingClientRect();
  const clone = img.cloneNode();
  clone.removeAttribute('style');
  Object.assign(clone.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  $('#flyoff').appendChild(clone);
  img.style.visibility = 'hidden';
  const dx = innerWidth - r.left + 40;
  const anim = clone.animate([
    { transform: 'translate(0,0) rotate(0deg)' },
    { transform: 'translate(-18px, 4px) rotate(-4deg)', offset: 0.18 },
    { transform: `translate(${dx * 0.5}px, -28px) rotate(3deg)`, offset: 0.6 },
    { transform: `translate(${dx}px, 0) rotate(0deg)` },
  ], { duration: 1100, easing: 'cubic-bezier(.5,0,.6,1)' });
  return anim.finished.then(() => clone.remove());
}

/* ---------- Klaar ---------- */
let doneStrip = null;
enter.klaar = () => {
  const c = state.sent;
  $('#done-name').textContent = c.vehicleName;
  $('#to-screen').href = `../scherm/?nieuw=${encodeURIComponent(c.id)}`;
  doneStrip?.destroy();
  const seeds = seedCharacters().filter((s) => ['seed-amfi', 'seed-zoemzoem', 'seed-slakkie', 'seed-bliep', 'seed-zonnestraal'].includes(s.id));
  doneStrip = makeStrip($('[data-strip="done"]'), seeds, { speedScale: 1.1 });
  doneStrip.add(c, { x: doneStrip.W * 0.12 });
  doneStrip.tag(c.id, 'Jouw voertuig');
  doneStrip.start();
};
leave.klaar = () => doneStrip?.stop();

$('#again').addEventListener('click', () => {
  sketch.clear();
  state.drawing = null;
  state.vehicleName = '';
  state.sent = null;
  vname.value = '';
  go('teken');
});

/* ---------- Boot ---------- */
readForm();
const initial = location.hash.slice(1);
history.replaceState({ step: 'start' }, '', location.pathname + location.search);
go(initial === 'uitleg' ? 'uitleg' : 'start', { push: false });
if (initial === 'uitleg') showSlide(0);
