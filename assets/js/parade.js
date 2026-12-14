// Movement types + the "parade": vehicles moving across a road/sky scene.
// Used by the big screen (interactive) and by the road strip in the draw app.

export const MOVEMENTS = [
  { id: 'rijden', label: 'Rijden', hint: 'Gewoon lekker over de weg', lane: 'road', speed: 4.2 },
  { id: 'vliegen', label: 'Vliegen', hint: 'Hoog boven het verkeer', lane: 'sky', speed: 5 },
  { id: 'stuiteren', label: 'Stuiteren', hint: 'Boing, boing, boing', lane: 'road', speed: 3.2 },
  { id: 'zweven', label: 'Zweven', hint: 'Rustig dobberen in de lucht', lane: 'sky', speed: 1.9 },
  { id: 'rollen', label: 'Rollen', hint: 'Kopje over, steeds weer', lane: 'road', speed: 3 },
  { id: 'kruipen', label: 'Kruipen', hint: 'Slakkengang, geen haast', lane: 'road', speed: 1.2 },
];
export const movementById = (id) => MOVEMENTS.find((m) => m.id === id) || MOVEMENTS[0];

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Offset/rotation/scale for a vehicle of height h at time t, having travelled dist px. */
export function pose(id, t, dist, h, k = 1) {
  switch (id) {
    case 'vliegen':
      return { y: Math.sin(t * 1.6) * 0.32 * h * k, rot: Math.cos(t * 1.6) * 9 * k, sx: 1, sy: 1, origin: '50% 50%' };
    case 'zweven':
      return { y: Math.sin(t * 0.9) * 0.14 * h * k, rot: Math.sin(t * 0.6) * 4 * k, sx: 1, sy: 1, origin: '50% 50%' };
    case 'stuiteren': {
      const p = (t * 1.25) % 1;
      const y = -4 * p * (1 - p) * 0.6 * h * k;
      const ground = p < 0.07 || p > 0.95;
      return { y, rot: 0, sx: ground ? 1 + 0.1 * k : 1 - 0.03 * k, sy: ground ? 1 - 0.14 * k : 1 + 0.05 * k, origin: '50% 100%' };
    }
    case 'rollen':
      return { y: 0, rot: (dist / (h * 0.5)) * (180 / Math.PI) * (k < 1 ? 0.2 : 1), sx: 1, sy: 1, origin: '50% 50%' };
    case 'kruipen': {
      const s = Math.sin(t * 3.4);
      return { y: 0, rot: 0, sx: 1 + 0.07 * s * k, sy: 1 - 0.06 * s * k, origin: '0% 100%' };
    }
    default: // rijden
      return { y: -Math.abs(Math.sin(t * 9)) * 0.035 * h * k, rot: Math.sin(t * 9) * 1.3 * k, sx: 1, sy: 1, origin: '50% 100%' };
  }
}

export function applyPose(bodyEl, ps) {
  // The origin is fixed per movement: only write it when it changes.
  if (bodyEl._origin !== ps.origin) { bodyEl.style.transformOrigin = ps.origin; bodyEl._origin = ps.origin; }
  bodyEl.style.transform = `rotate(${ps.rot.toFixed(2)}deg) scale(${ps.sx.toFixed(3)}, ${ps.sy.toFixed(3)})`;
}

/* ---------- Layouts ---------- */
export const screenLayout = (W, H) => ({
  road: [
    { base: H * 0.765, h: H * 0.15, z: 2 },
    { base: H * 0.955, h: H * 0.19, z: 3 },
  ],
  sky: { from: H * 0.3, to: H * 0.49, h: H * 0.13, z: 1 },
});

export const stripLayout = (W, H) => ({
  road: [{ base: H - 12, h: Math.min(H * 0.5, 110), z: 2 }],
  sky: { from: H * 0.18, to: H * 0.3, h: Math.min(H * 0.3, 70), z: 1 },
});

/* ---------- Parade ---------- */
export class Parade {
  constructor(root, { layout = screenLayout, interactive = false, onSelect = null, speedScale = 1 } = {}) {
    this.root = root;
    this.layoutFn = layout;
    this.interactive = interactive;
    this.onSelect = onSelect;
    this.speedScale = speedScale;
    this.items = new Map();
    this.k = prefersReducedMotion() ? 0.25 : 1;
    this.frameHooks = [];
    this.running = false;
    this._resize = () => this.layout();
    addEventListener('resize', this._resize);
    this.layout();
  }

  layout() {
    const r = this.root.getBoundingClientRect();
    const oldW = this.W || r.width;
    this.W = r.width; this.H = r.height;
    this.L = this.layoutFn(this.W, this.H);
    for (const it of this.items.values()) {
      it.x = (it.x / oldW) * this.W;
      this.size(it);
    }
  }

  size(it) {
    const lane = it.lane === 'sky' ? this.L.sky : this.L.road[it.laneIdx % this.L.road.length];
    let h = lane.h * (it.lane === 'sky' ? 1 : 1);
    let w = h * it.c.aspect;
    const maxW = h * 2.1;
    if (w > maxW) { w = maxW; h = w / it.c.aspect; }
    it.w = w; it.h = h; it.z = lane.z;
    it.base = it.lane === 'sky' ? lane.from + it.skyT * (lane.to - lane.from) + h / 2 : lane.base;
    Object.assign(it.el.style, { width: w + 'px', height: h + 'px', zIndex: it.z });
  }

  laneCounts() {
    const counts = this.L.road.map(() => 0);
    for (const it of this.items.values()) if (it.lane === 'road') counts[it.laneIdx % counts.length]++;
    return counts;
  }

  add(c, { enter = false, x = null } = {}) {
    if (this.items.has(c.id)) return this.items.get(c.id);
    const m = movementById(c.movement);
    const el = document.createElement(this.interactive ? 'button' : 'div');
    el.className = 'char';
    el.dataset.id = c.id;
    if (this.interactive) {
      el.type = 'button';
      el.setAttribute('aria-label', `${c.vehicleName}, getekend door ${c.maker.name}`);
    } else {
      el.setAttribute('aria-hidden', 'true');
    }
    el.innerHTML = `<span class="char__ring"></span><span class="char__body"><img alt="" draggable="false"></span><span class="char__tag" hidden></span>`;
    el.querySelector('img').src = c.image;
    const counts = this.laneCounts();
    const laneIdx = enter ? counts.length - 1 : counts.indexOf(Math.min(...counts));
    const it = {
      c, el, m,
      body: el.querySelector('.char__body'),
      lane: m.lane, laneIdx,
      skyT: Math.random(),
      mult: 0.85 + Math.random() * 0.3,
      t: Math.random() * 10, dist: 0,
      factor: 1, target: 1,
      x: 0,
    };
    this.items.set(c.id, it);
    this.root.appendChild(el);
    this.size(it);
    if (x !== null) it.x = x;
    else if (enter) it.x = -it.w - 10;
    else it.x = Math.random() * (this.W + it.w) - it.w;
    if (this.interactive && this.onSelect) el.addEventListener('click', () => this.onSelect(it));
    return it;
  }

  /** Spread items evenly per lane so the scene doesn't start in a clump. */
  spread() {
    const groups = {};
    for (const it of this.items.values()) {
      const key = it.lane === 'sky' ? 'sky' : 'road' + (it.laneIdx % this.L.road.length);
      (groups[key] ||= []).push(it);
    }
    for (const list of Object.values(groups)) {
      list.sort(() => Math.random() - 0.5);
      const step = (this.W + 200) / list.length;
      list.forEach((it, i) => { it.x = -100 + i * step + Math.random() * step * 0.4; });
    }
  }

  setAll(list) {
    const ids = new Set(list.map((c) => c.id));
    for (const [id, it] of this.items) if (!ids.has(id)) { it.el.remove(); this.items.delete(id); }
    for (const c of list) this.add(c);
  }

  get(id) { return this.items.get(id); }

  hold(id, on) {
    const it = this.items.get(id);
    if (it) it.target = on ? 0 : 1;
  }

  tag(id, text) {
    const it = this.items.get(id);
    if (!it) return;
    const tag = it.el.querySelector('.char__tag');
    tag.textContent = text || '';
    tag.hidden = !text;
  }

  /** Current box of an item in root coordinates. */
  rect(id) {
    const it = this.items.get(id);
    if (!it) return null;
    return { x: it.x, y: it.base - it.h + (it.lastY || 0), w: it.w, h: it.h, lane: it.lane };
  }

  onFrame(fn) { this.frameHooks.push(fn); }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.step(dt);
      for (const fn of this.frameHooks) fn(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  step(dt) {
    const W = this.W;
    const speedK = this.k < 1 ? 0.5 : 1;
    for (const it of this.items.values()) {
      // A held vehicle that is still entering keeps rolling until it is fully in view.
      const target = it.target === 0 && it.x < W * 0.03 ? 1 : it.target;
      it.factor += (target - it.factor) * Math.min(1, dt * 5);
      const v = it.m.speed * (W / 100) * it.mult * this.speedScale * speedK * it.factor;
      it.x += v * dt;
      it.dist += v * dt;
      it.t += dt * (0.35 + 0.65 * it.factor);
      if (it.x > W + 30 && it.target > 0) it.x = -it.w - Math.random() * W * 0.25;
      const ps = pose(it.m.id, it.t, it.dist, it.h, this.k);
      it.lastY = ps.y;
      it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${(it.base - it.h + ps.y).toFixed(1)}px, 0)`;
      applyPose(it.body, ps);
    }
  }

  destroy() {
    this.stop();
    removeEventListener('resize', this._resize);
    for (const it of this.items.values()) it.el.remove();
    this.items.clear();
  }
}
