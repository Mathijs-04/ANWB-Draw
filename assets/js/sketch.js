// Simple stroke-based drawing canvas with undo, eraser and a trimmed PNG export.

export class Sketch {
  constructor(canvas, { width = 1200, height = 840, onChange = () => {} } = {}) {
    this.c = canvas;
    this.c.width = width;
    this.c.height = height;
    this.ctx = canvas.getContext('2d');
    this.strokes = [];
    this.color = '#1f2033';
    this.size = 16;
    this.erase = false;
    this.cur = null;
    this.onChange = onChange;

    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => this.up(e));
    canvas.addEventListener('lostpointercapture', (e) => this.up(e));
  }

  pos(e) {
    const r = this.c.getBoundingClientRect();
    return [(e.clientX - r.left) * (this.c.width / r.width), (e.clientY - r.top) * (this.c.height / r.height)];
  }

  style(s) {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  down(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.cur || e.isPrimary === false) return;
    this.pointerId = e.pointerId;
    e.preventDefault();
    this.c.setPointerCapture?.(e.pointerId);
    const p = this.pos(e);
    this.cur = { color: this.color, size: this.size, erase: this.erase, pts: [p] };
    this.strokes.push(this.cur);
    this.style(this.cur);
    this.ctx.beginPath();
    this.ctx.arc(p[0], p[1], this.cur.size / 2, 0, Math.PI * 2);
    this.ctx.fill();
  }

  move(e) {
    if (!this.cur || e.pointerId !== this.pointerId) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    this.style(this.cur);
    for (const ev of events.length ? events : [e]) {
      const p = this.pos(ev);
      const prev = this.cur.pts[this.cur.pts.length - 1];
      if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 1.5) continue;
      this.cur.pts.push(p);
      this.ctx.beginPath();
      this.ctx.moveTo(prev[0], prev[1]);
      this.ctx.lineTo(p[0], p[1]);
      this.ctx.stroke();
    }
  }

  up(e) {
    if (!this.cur || (e && e.pointerId !== this.pointerId)) return;
    if (e?.type === 'pointerup') this.move(e);
    this.cur = null;
    this.pointerId = null;
    this.redraw();
    this.onChange();
  }

  drawStroke(s) {
    const ctx = this.ctx;
    const p = s.pts;
    this.style(s);
    ctx.beginPath();
    if (p.length < 3) {
      ctx.arc(p[0][0], p[0][1], s.size / 2, 0, Math.PI * 2);
      ctx.fill();
      if (p.length === 2) { ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.stroke(); }
      return;
    }
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
      ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
    }
    ctx.lineTo(...p[p.length - 1]);
    ctx.stroke();
  }

  redraw() {
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.clearRect(0, 0, this.c.width, this.c.height);
    for (const s of this.strokes) this.drawStroke(s);
    this.ctx.globalCompositeOperation = 'source-over';
  }

  undo() { this.up(); this.strokes.pop(); this.redraw(); this.onChange(); }
  clear() { this.up(); this.strokes = []; this.redraw(); this.onChange(); }
  get canUndo() { return this.strokes.length > 0; }

  /** Bounding box of painted pixels, or null when the canvas is empty. */
  bounds() {
    const { width: w, height: h } = this.c;
    const data = this.ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (data[(y * w + x) * 4 + 3] > 10) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;
    return { x0, y0, x1, y1 };
  }

  isEmpty() { return !this.bounds(); }

  /** Trimmed PNG (transparent background), max 480px on its longest side. */
  export(max = 480) {
    const b = this.bounds();
    if (!b) return null;
    const pad = 14;
    const sx = Math.max(0, b.x0 - pad), sy = Math.max(0, b.y0 - pad);
    const sw = Math.min(this.c.width, b.x1 + pad) - sx, sh = Math.min(this.c.height, b.y1 + pad) - sy;
    const scale = Math.min(1, max / Math.max(sw, sh));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(sw * scale));
    out.height = Math.max(1, Math.round(sh * scale));
    const octx = out.getContext('2d');
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(this.c, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return { image: out.toDataURL('image/png'), aspect: sw / sh, tooSmall: Math.max(sw, sh) < 120 };
  }
}
