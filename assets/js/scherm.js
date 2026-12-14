import { injectIcons } from './icons.js';
import { cloud, svgToUrl } from './doodle.js';
import { Parade, screenLayout } from './parade.js';
import { REACTIONS, DEPARTMENTS, TOPICS, allCharacters, reactionsFor, reactionCounts, messagesFor, phrasesFor, fromLabel, addReaction, onStoreChange, firstName } from './store.js';

injectIcons();

const $ = (s) => document.querySelector(s);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const params = new URLSearchParams(location.search);
const IDLE_MS = (Number(params.get('idle')) || 120) * 1000; // demo: ?idle=15
const AUTO_CLOSE_S = 30;

const scene = $('#scene');
const bubble = $('#bubble');
const poke = $('#poke');

/* ---------- Clouds ---------- */
document.querySelectorAll('.cloud').forEach((img, i) => { img.src = svgToUrl(cloud(5 + i * 13)); });

/* ---------- Parade ---------- */
const parade = new Parade($('#parade'), { layout: screenLayout, interactive: true, onSelect: (it) => open(it) });
const newId = params.get('nieuw');
for (const c of allCharacters()) if (c.id !== newId) parade.add(c);
parade.spread();
const updateCount = () => { $('#count').textContent = parade.items.size; };
updateCount();
parade.start();

/* ---------- Arrivals ---------- */
function arrive(c) {
  parade.add(c, { enter: true });
  parade.tag(c.id, 'Nieuw!');
  setTimeout(() => parade.tag(c.id, null), 45000);
  updateCount();
  toast(c);
}

let toastTimer;
function toast(c) {
  const el = $('#toast');
  el.innerHTML = `<img alt=""><span>Nieuw op de weg: <strong></strong> van <span></span></span>`;
  el.querySelector('img').src = c.image;
  el.querySelector('strong').textContent = c.vehicleName;
  el.querySelector('span span').textContent = firstName(c.maker.name);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 7000);
}

if (newId) {
  const c = allCharacters().find((x) => x.id === newId);
  if (c) setTimeout(() => arrive(c), 600);
}

onStoreChange((msg) => {
  if (msg?.type === 'reset') { location.href = location.pathname; return; }
  if (msg?.type === 'reaction') { if (openItem && compose.step === 'pick') renderCompose(); return; }
  for (const c of allCharacters()) if (!parade.get(c.id)) arrive(c);
});

/* ---------- Detail bubble ---------- */
let openItem = null;
let closeTimer = null;
let sentThisOpen = new Set();
// Reaction composer: pick → phrase → from → done. Everything is a tap, no keyboard.
let compose = { step: 'pick', r: null, text: '', from: '' };

function open(it) {
  markActive();
  if (openItem === it) { restartTimer(); return; }
  if (openItem) release(openItem);
  openItem = it;
  sentThisOpen = new Set();
  parade.hold(it.c.id, true);
  it.el.classList.add('is-selected');
  hidePoke();

  const c = it.c;
  $('#b-img').src = c.image;
  $('#b-vehicle').textContent = c.vehicleName;
  $('#b-name').textContent = c.maker.name;
  $('#b-role').textContent = [c.maker.role, c.maker.department].filter(Boolean).join(', ');
  const chips = [];
  if (c.maker.tenure) chips.push(`<span class="chip ${c.maker.tenure === 'Net begonnen' ? 'chip--new' : ''}">${c.maker.tenure}</span>`);
  if (TOPICS[c.topic]) chips.push(`<span class="chip">${TOPICS[c.topic]}</span>`);
  $('#b-chips').innerHTML = chips.join('');
  $('#b-msg').textContent = `“${c.message}”`;
  $('#b-sent').textContent = '';
  compose = { step: 'pick', r: null, text: '', from: '' };
  renderCompose();

  bubble.hidden = false;
  bubble.style.animation = 'none';
  void bubble.offsetWidth;
  bubble.style.animation = '';
  placeBubble();
  restartTimer();
}

const STEP_LABEL = { phrase: 'Stap 2 van 3', from: 'Stap 3 van 3' };

function renderCompose() {
  if (!openItem) return;
  const c = openItem.c;
  const first = esc(firstName(c.maker.name));
  const box = $('#b-compose');
  bubble.dataset.compose = compose.step;
  const r = REACTIONS.find((x) => x.id === compose.r);
  const head = (label) => `
    <div class="compose__head">
      <button class="compose__back" type="button" data-act="back" aria-label="Terug"><svg class="i"><use href="#i-back"/></svg></button>
      <p class="compose__label" id="b-react-label">${label}</p>
      <span class="compose__step">${STEP_LABEL[compose.step] || ''}</span>
    </div>`;

  if (compose.step === 'pick') {
    const counts = reactionCounts(c);
    const msgs = messagesFor(c).slice(0, 2);
    box.innerHTML = `
      <div class="compose__head"><p class="compose__label" id="b-react-label">Zeg iets terug tegen ${first}</p><span class="compose__step">Stap 1 van 3</span></div>
      <div class="reactions" role="group" aria-labelledby="b-react-label">
        ${reactionsFor(c).map((x) => `
          <button class="react ${sentThisOpen.has(x.id) ? 'is-sent' : ''}" type="button" data-act="pick" data-r="${x.id}">
            <span class="react__emoji" aria-hidden="true">${x.emoji}</span>
            <span class="react__label">${x.label}</span>
            <span class="react__count" aria-label="${counts[x.id]} keer">${counts[x.id]}</span>
          </button>`).join('')}
      </div>
      <div class="feed">
        <p class="feed__title">Al gezegd</p>
        ${msgs.length ? `<ul class="feed__list">${msgs.map((m) => `
          <li><span class="feed__emoji" aria-hidden="true">${REACTIONS.find((x) => x.id === m.r)?.emoji || '💬'}</span>
          <span class="feed__text">“${esc(m.text)}”</span><span class="feed__from">${esc(fromLabel(m.from))}</span></li>`).join('')}</ul>`
        : `<p class="feed__empty">Nog niemand. Jij bent de eerste!</p>`}
      </div>`;
  } else if (compose.step === 'phrase') {
    box.innerHTML = head(`${r.emoji} Wat wil je zeggen?`) + `
      <div class="phrases" role="group" aria-labelledby="b-react-label">
        ${phrasesFor(r.id, c).map((t) => `<button class="phrase" type="button" data-act="phrase" data-text="${esc(t)}">${esc(t)}</button>`).join('')}
      </div>`;
  } else if (compose.step === 'from') {
    box.innerHTML = head('Van welke afdeling ben jij?') + `
      <p class="compose__preview"><span aria-hidden="true">${r.emoji}</span> “${esc(compose.text)}”</p>
      <div class="depts" role="group" aria-labelledby="b-react-label">
        ${DEPARTMENTS.map((d) => `<button class="dept ${d === c.maker.department ? 'is-same' : ''}" type="button" data-act="from" data-from="${esc(d)}">${esc(d === 'Een andere afdeling' ? 'Andere afdeling' : d)}</button>`).join('')}
        <button class="dept dept--anon" type="button" data-act="from" data-from="">Zeg ik liever niet</button>
      </div>`;
  } else {
    box.innerHTML = `
      <div class="sent">
        <span class="sent__emoji" aria-hidden="true">${r.emoji}</span>
        <div>
          <p class="sent__text">“${esc(compose.text)}”</p>
          <p class="sent__from">van ${esc(fromLabel(compose.from))}</p>
          <p class="sent__note"><svg class="i"><use href="#i-check"/></svg> Verstuurd! ${first} krijgt je bericht in de app.</p>
        </div>
      </div>
      <div class="sent__actions">
        <button class="btn btn--plain" type="button" data-act="again">Nog iets zeggen</button>
        <button class="btn btn--navy" type="button" data-act="close">Klaar</button>
      </div>`;
  }
}

$('#b-compose').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || !openItem) return;
  markActive();
  restartTimer();
  const c = openItem.c;
  const act = btn.dataset.act;
  if (act === 'pick') { compose = { step: 'phrase', r: btn.dataset.r, text: '', from: '' }; }
  else if (act === 'phrase') { compose.text = btn.dataset.text; compose.step = 'from'; }
  else if (act === 'back') { compose.step = compose.step === 'from' ? 'phrase' : 'pick'; }
  else if (act === 'again') { compose = { step: 'pick', r: null, text: '', from: '' }; }
  else if (act === 'close') { close(); return; }
  else if (act === 'from') {
    compose.from = btn.dataset.from;
    compose.step = 'done';
    sentThisOpen.add(compose.r);
    addReaction(c, { r: compose.r, text: compose.text, from: compose.from });
    const r = REACTIONS.find((x) => x.id === compose.r);
    burst(openItem, r.emoji);
    $('#b-sent').textContent = `Verstuurd: ${compose.text} ${firstName(c.maker.name)} krijgt je bericht in de app.`;
  }
  renderCompose();
  bubble.querySelector('#b-compose button')?.focus({ preventScroll: true });
});

function burst(it, emoji) {
  const fx = $('#fx');
  const cx = it.x + it.w / 2;
  const top = it.base - it.h;
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('span');
    s.className = 'float';
    s.textContent = emoji;
    s.style.left = cx + (i - 1) * it.w * 0.22 + 'px';
    s.style.top = top + 'px';
    s.style.setProperty('--dx', (i - 1) * 40 + 'px');
    s.style.animationDelay = i * 0.12 + 's';
    fx.appendChild(s);
    setTimeout(() => s.remove(), 2400);
  }
}

// Bubble size is cached: reading offsetWidth every frame (after the parade wrote its
// transforms) would force a full layout pass per frame.
const bubbleSize = { w: 0, h: 0 };
new ResizeObserver(([e]) => {
  const b = e.borderBoxSize?.[0];
  bubbleSize.w = b ? b.inlineSize : bubble.offsetWidth;
  bubbleSize.h = b ? b.blockSize : bubble.offsetHeight;
}).observe(bubble);

function placeBubble() {
  if (!openItem) return;
  const it = openItem;
  const W = parade.W, H = parade.H;
  const bw = bubbleSize.w || bubble.offsetWidth, bh = bubbleSize.h || bubble.offsetHeight;
  const gap = H * 0.035;
  const cx = it.x + it.w / 2;
  const below = it.lane === 'sky';
  let top = below ? it.base + gap : it.base - it.h - bh - gap - (it.m.id === 'stuiteren' ? it.h * 0.6 : 0);
  top = Math.max(16, Math.min(top, H - bh - 16));
  const left = Math.max(24, Math.min(cx - bw / 2, W - bw - 24));
  bubble.classList.toggle('is-below', below);
  bubble.style.left = left + 'px';
  bubble.style.top = top + 'px';
  bubble.style.setProperty('--tail-x', Math.max(40, Math.min(cx - left, bw - 40)) + 'px');
}

function restartTimer() {
  clearTimeout(closeTimer);
  const bar = $('#b-timer');
  bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  bubble.style.setProperty('--dur', AUTO_CLOSE_S + 's');
  closeTimer = setTimeout(close, AUTO_CLOSE_S * 1000);
}

function release(it) {
  parade.hold(it.c.id, false);
  it.el.classList.remove('is-selected');
}

function close() {
  clearTimeout(closeTimer);
  if (!openItem) return;
  const it = openItem;
  release(it);
  openItem = null;
  bubble.hidden = true;
  if (document.activeElement && bubble.contains(document.activeElement)) it.el.focus({ preventScroll: true });
}

$('#b-close').addEventListener('click', close);
bubble.addEventListener('pointerdown', () => { markActive(); restartTimer(); });
scene.addEventListener('pointerdown', (e) => {
  if (!openItem) return;
  if (bubble.contains(e.target) || e.target.closest('.char')) return;
  close();
});
addEventListener('keydown', (e) => {
  markActive();
  if (e.key === 'Escape') close();
  if (e.key === 'i' && !e.ctrlKey && !e.metaKey) showIdle(); // demo shortcut: 'Tik op mij!' hint
});

/* ---------- Idle call to action ---------- */
let lastActive = performance.now();
let idle = false;
let pokeItem = null;

function markActive() {
  lastActive = performance.now();
  if (idle) hideIdle();
}
scene.addEventListener('pointerdown', markActive, { capture: true });

function showIdle() {
  if (idle) return;
  idle = true;
  if (openItem) close();
  scene.classList.add('is-idle');
  pickPoke();
}
function hideIdle() {
  idle = false;
  scene.classList.remove('is-idle');
  hidePoke();
}
function hidePoke() { pokeItem = null; poke.hidden = true; }

function pickPoke() {
  const W = parade.W;
  const candidates = [...parade.items.values()].filter((it) => it.lane === 'road' && it.x > W * 0.12 && it.x + it.w < W * 0.6);
  const pool = candidates.length ? candidates : [...parade.items.values()].filter((it) => it.lane === 'road');
  pokeItem = pool.sort((a, b) => a.m.speed - b.m.speed)[0] || null;
  poke.hidden = !pokeItem;
}

setInterval(() => {
  if (!idle && !openItem && performance.now() - lastActive > IDLE_MS) showIdle();
}, 1000);

parade.onFrame(() => {
  if (openItem) placeBubble();
  if (pokeItem) {
    if (pokeItem.x > parade.W * 0.85) { pickPoke(); if (!pokeItem) return; }
    const y = pokeItem.base - pokeItem.h + (pokeItem.lastY || 0) - parade.H * 0.02;
    poke.style.transform = `translate(${pokeItem.x + pokeItem.w / 2}px, ${y}px) translate(-50%, -100%)`;
  }
});
