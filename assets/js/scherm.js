import { injectIcons } from './icons.js';
import { cloud, svgToUrl } from './doodle.js';
import { Parade, screenLayout } from './parade.js';
import { REACTIONS, TOPICS, allCharacters, reactionsFor, addReaction, onStoreChange, firstName } from './store.js';

injectIcons();

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const IDLE_MS = (Number(params.get('idle')) || 120) * 1000; // demo: ?idle=15
const AUTO_CLOSE_S = 25;

const scene = $('#scene');
const bubble = $('#bubble');
const invite = $('#invite');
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
  if (msg?.type === 'reaction') { if (openItem) renderReactions(openItem.c, false); return; }
  for (const c of allCharacters()) if (!parade.get(c.id)) arrive(c);
});

/* ---------- Detail bubble ---------- */
let openItem = null;
let closeTimer = null;
let sentThisOpen = new Set();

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
  renderReactions(c, true);

  bubble.hidden = false;
  bubble.style.animation = 'none';
  void bubble.offsetWidth;
  bubble.style.animation = '';
  placeBubble();
  restartTimer();
}

function renderReactions(c, rebuild) {
  const counts = reactionsFor(c);
  const box = $('#b-reactions');
  if (rebuild) {
    box.innerHTML = REACTIONS.map((r) => `
      <button class="react" type="button" data-r="${r.id}" aria-pressed="false">
        <span class="react__emoji" aria-hidden="true">${r.emoji}</span>
        <span class="react__label">${r.label}</span>
        <span class="react__count" aria-label="${counts[r.id]} keer"></span>
      </button>`).join('');
  }
  for (const btn of box.querySelectorAll('.react')) {
    const n = counts[btn.dataset.r];
    const countEl = btn.querySelector('.react__count');
    countEl.textContent = n;
    countEl.setAttribute('aria-label', `${n} keer`);
  }
}

$('#b-reactions').addEventListener('click', (e) => {
  const btn = e.target.closest('.react');
  if (!btn || !openItem) return;
  markActive();
  restartTimer();
  const r = REACTIONS.find((x) => x.id === btn.dataset.r);
  const c = openItem.c;
  if (!sentThisOpen.has(r.id)) {
    sentThisOpen.add(r.id);
    addReaction(c, r.id);
    renderReactions(c, false);
    btn.classList.add('is-sent');
    btn.setAttribute('aria-pressed', 'true');
    const count = btn.querySelector('.react__count');
    count.style.animation = 'none'; void count.offsetWidth; count.style.animation = '';
    $('#b-sent').textContent = `${r.label.replace('!', '').replace('?', '')} is verstuurd. ${firstName(c.maker.name)} ziet je reactie in de app.`;
  }
  burst(openItem, r.emoji);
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

function placeBubble() {
  if (!openItem) return;
  const it = openItem;
  const W = parade.W, H = parade.H;
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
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
  if (e.key === 'i' && !e.ctrlKey && !e.metaKey) showIdle(); // demo shortcut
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
  renderQR();
  invite.hidden = false;
  scene.classList.add('is-idle');
  pickPoke();
}
function hideIdle() {
  idle = false;
  invite.hidden = true;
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

let qrDone = false;
function renderQR() {
  if (qrDone) return;
  const url = new URL('../teken/', location.href).href;
  const box = $('#qr');
  if (typeof window.qrcode !== 'function') {
    box.innerHTML = `<p class="qr-fallback">${url}</p>`;
    return;
  }
  const qr = window.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  box.innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR-code naar de tekenpagina"><path d="${d}" fill="#1d3787"/></svg>`;
  qrDone = true;
}
