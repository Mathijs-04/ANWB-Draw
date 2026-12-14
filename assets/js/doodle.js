// Hand-drawn SVG doodles: the mascot (Pip) and the demo vehicles.
// Style from the wireframes: wobbly ink outline, pastel fill printed slightly off-register.

export const INK = '#1f2033';
export const PASTEL = {
  pink: '#f2c4d6', orange: '#f7c08e', green: '#a9dcb5', blue: '#a9c8ee',
  butter: '#f8e39a', yellow: '#f6c945', sky: '#7bb6e6', red: '#e8655a',
  glass: '#dcebfa', grey: '#d9deea', lilac: '#c9b6ec',
};

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${f(p[0])},${f(p[1])}`;

function closedPath(pts) {
  const n = pts.length;
  let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d + 'Z';
}

function openPath(pts) {
  const n = pts.length;
  let d = `M${pt(pts[0])}`;
  if (n === 2) return d + `L${pt(pts[1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return d;
}

const jit = (r, a) => (r() - 0.5) * 2 * a;
const wob = (r, pts, a) => pts.map(([x, y]) => [x + jit(r, a), y + jit(r, a)]);

function rrPoints(x, y, w, h, rad, step = 16) {
  rad = Math.min(rad, w / 2, h / 2);
  const pts = [];
  const edge = (ax, ay, bx, by) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
  };
  const arc = (cx, cy, a0) => {
    for (let k = 0; k < 3; k++) {
      const a = (a0 + k * 30) * Math.PI / 180;
      pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
    }
  };
  edge(x + rad, y, x + w - rad, y); arc(x + w - rad, y + rad, -90);
  edge(x + w, y + rad, x + w, y + h - rad); arc(x + w - rad, y + h - rad, 0);
  edge(x + w - rad, y + h, x + rad, y + h); arc(x + rad, y + h - rad, 90);
  edge(x, y + h - rad, x, y + rad); arc(x + rad, y + rad, 180);
  return pts;
}

function subdivide(pts, step = 14) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}

function ellPoints(cx, cy, rx, ry, n = 12, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}

/* ---------- Drawing primitives (closure over an rng) ---------- */
function pen(r, { off = [-4, 3], sw = 4.2 } = {}) {
  const out = [];
  const shapeD = (d, fill, base = '#fff') => {
    out.push(`<path d="${d}" fill="${base}"/>`);
    if (fill) out.push(`<path d="${d}" fill="${fill}" transform="translate(${off[0]} ${off[1]})"/>`);
    out.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`);
  };
  const api = {
    rect(x, y, w, h, rad, fill, a = 1.5) { shapeD(closedPath(wob(r, rrPoints(x, y, w, h, rad), a)), fill); return api; },
    ell(cx, cy, rx, ry, fill, a = 1.3, n = 12) { shapeD(closedPath(wob(r, ellPoints(cx, cy, rx, ry, n, r() * 0.5), a)), fill); return api; },
    poly(pts, fill, a = 1.4) { shapeD(closedPath(wob(r, subdivide(pts), a)), fill); return api; },
    blob(pts, fill, a = 1.4) { shapeD(closedPath(wob(r, pts, a)), fill); return api; },
    line(pts, w = sw, color = INK, a = 1) {
      out.push(`<path d="${openPath(wob(r, pts, a))}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
      return api;
    },
    dot(cx, cy, rad, color = INK) { out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${rad}" fill="${color}"/>`); return api; },
    flat(d, fill) { out.push(`<path d="${d}" fill="${fill}"/>`); return api; },
    raw(s) { out.push(s); return api; },
    eyes(x, y, s = 1, look = 1) {
      for (const dx of [-9.5 * s, 9.5 * s]) {
        api.ell(x + dx, y, 8.6 * s, 9 * s, null, 0.6, 10);
        api.dot(x + dx + 2.4 * s * look, y + 1.2 * s, 3.7 * s);
        api.dot(x + dx + 1.2 * s * look, y - 0.6 * s, 1.2 * s, '#fff');
      }
      return api;
    },
    smile(x, y, w = 14) { return api.line([[x - w / 2, y], [x, y + w * 0.38], [x + w / 2, y - 1]], 3.6); },
    wheel(cx, cy, rad, fill = PASTEL.grey) { api.ell(cx, cy, rad, rad, fill, 1, 12); api.dot(cx, cy, Math.max(3, rad * 0.22)); return api; },
    antenna(x0, y0, x1, y1, ball) { api.line([[x0, y0], [x1, y1]], 3.4); api.dot(x1, y1, 5.2, ball); return api; },
    svg(vb) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${out.join('')}</svg>`; },
    get parts() { return out; },
  };
  return api;
}

/* ---------- Mascot ---------- */
export function mascot({ color = PASTEL.pink, top = 'antennae', ball = '#f4a88c', seed = 7, wave = true } = {}) {
  const r = rng(seed);
  const p = pen(r);
  if (top === 'antennae') {
    p.antenna(62, 52, 52, 22, ball).antenna(88, 52, 98, 22, ball);
  }
  p.line([[40, 104], [26, 112], [14, 106]], 3.6);
  p.line([[26, 112], [20, 120]], 3.2);
  const armOpen = wave ? `<g class="wave-arm" style="--ox:110px;--oy:92px">` : '<g>';
  p.raw(armOpen);
  p.line([[110, 92], [126, 76], [132, 58]], 3.6);
  p.line([[132, 58], [128, 48]], 3.2).line([[132, 58], [140, 50]], 3.2);
  p.raw('</g>');
  p.line([[63, 138], [61, 160], [48, 161]], 3.6);
  p.line([[88, 138], [90, 160], [103, 161]], 3.6);
  p.blob(ellPoints(75, 94, 38, 47, 14, 0.3).map(([x, y]) => [x, y + (y > 94 ? (y - 94) * 0.08 : 0)]), color, 1.6);
  if (top === 'hat') {
    p.poly([[58, 56], [74, 12], [92, 54]], PASTEL.red, 1);
    p.dot(74, 11, 5, PASTEL.red);
  }
  if (top === 'hair') {
    for (const x of [62, 70, 78, 86]) p.line([[x, 52], [x - 2, 38], [x + 4, 32]], 3);
  }
  p.eyes(75, 82, 1.05, 0.6).smile(75, 99, 16);
  return p.svg('0 0 150 170');
}

/* ---------- Vehicles (viewBox 240x170, facing right, ground at y≈160) ---------- */
const VB = '0 0 240 170';

const ARCH = {
  // Wegenwacht-auto met zwaailicht
  car(p, c, x = {}) {
    if (x.propeller) {
      p.line([[120, 44], [120, 18]], 4);
      p.ell(120, 15, 42, 6, PASTEL.glass, 1, 10);
    }
    if (x.arm) {
      p.line([[74, 66], [52, 52], [44, 34]], 3.6);
      p.line([[44, 34], [38, 26]], 3.2).line([[44, 34], [48, 24]], 3.2);
    }
    p.rect(68, 42, 104, 52, 22, c.body);
    if (!x.propeller) { p.rect(104, 30, 32, 14, 6, PASTEL.orange, 1); }
    p.rect(26, 80, 190, 62, 24, c.body);
    p.rect(30, 98, 182, 12, 5, c.stripe || PASTEL.yellow, 0.8);
    p.rect(118, 52, 44, 32, 11, PASTEL.glass, 1.2);
    p.eyes(140, 68, 0.82, 1);
    p.ell(205, 92, 7, 8, PASTEL.butter, 0.6, 8);
    p.smile(190, 120, 16);
    p.wheel(70, 142, 20).wheel(174, 142, 20);
  },
  // Caravan op pootjes
  caravan(p, c) {
    p.antenna(150, 52, 160, 22, c.ball || PASTEL.red);
    p.line([[78, 140], [76, 160], [64, 161]], 3.8);
    p.line([[112, 140], [112, 160], [100, 161]], 3.8);
    p.line([[150, 140], [152, 160], [140, 161]], 3.8);
    p.line([[186, 140], [188, 160], [176, 161]], 3.8);
    p.line([[208, 124], [230, 126]], 4).dot(231, 126, 5);
    p.rect(36, 50, 176, 96, 30, c.body);
    p.rect(52, 68, 52, 36, 12, PASTEL.glass);
    p.rect(150, 70, 40, 60, 10, c.door || PASTEL.sky);
    p.dot(182, 102, 3.4);
    p.eyes(78, 85, 0.9, 1);
    p.line([[64, 122], [118, 122]], 3, INK, 1.4);
  },
  // Rolbol
  ball(p, c) {
    p.antenna(118, 30, 108, 8, c.ball || PASTEL.yellow);
    p.ell(120, 92, 66, 66, c.body, 1.6, 16);
    p.line([[64, 62], [96, 58], [118, 60]], 3.2, INK, 1.2);
    p.line([[62, 124], [100, 132], [140, 128]], 3.2, INK, 1.2);
    p.ell(148, 84, 28, 26, PASTEL.glass, 1, 12);
    p.eyes(148, 82, 0.82, 1);
    p.smile(148, 104, 14);
    p.wheel(84, 98, 10, c.stripe || PASTEL.yellow);
  },
  // Wolk-zeppelin
  zeppelin(p, c) {
    p.poly([[46, 70], [16, 38], [34, 70], [14, 100]], c.fin || PASTEL.yellow, 1);
    p.line([[100, 106], [96, 122]], 3).line([[150, 106], [154, 122]], 3);
    p.ell(124, 70, 96, 42, c.body, 1.6, 16);
    p.line([[70, 56], [160, 50]], 3, INK, 1.4);
    p.line([[64, 84], [150, 90]], 3, INK, 1.4);
    p.eyes(184, 64, 0.9, 1);
    p.smile(190, 86, 14);
    p.rect(92, 118, 70, 28, 11, c.gondola || PASTEL.butter);
    p.rect(118, 124, 22, 14, 5, PASTEL.glass, 0.6);
    p.line([[86, 132], [72, 132]], 3).ell(68, 132, 5, 14, PASTEL.grey, 0.6, 8);
  },
  // Springscooter
  spring(p, c, x = {}) {
    if (x.hat) { p.poly([[132, 46], [146, 10], [162, 46]], PASTEL.red, 1); p.dot(146, 9, 5, PASTEL.red); }
    p.line([[186, 70], [196, 28]], 4.2).line([[184, 28], [208, 26]], 4.6);
    p.line([[122, 112], [108, 120], [136, 128], [108, 136], [136, 144], [116, 152]], 4, INK, 0.6);
    p.rect(92, 148, 60, 12, 6, PASTEL.grey, 0.8);
    p.rect(58, 52, 40, 16, 7, c.seat || PASTEL.sky, 1);
    p.rect(60, 62, 136, 52, 24, c.body);
    p.eyes(160, 82, 0.86, 1);
    p.smile(160, 100, 12);
    p.ell(196, 80, 6, 7, PASTEL.butter, 0.5, 8);
  },
  // Lange bus
  bus(p, c) {
    p.rect(90, 30, 64, 16, 6, PASTEL.yellow, 1);
    p.rect(14, 44, 212, 96, 22, c.body);
    for (let i = 0; i < 4; i++) p.rect(28 + i * 40, 58, 30, 30, 9, PASTEL.glass, 1);
    p.rect(186, 58, 30, 34, 9, PASTEL.glass, 1);
    p.eyes(176, 112, 0.78, 1);
    p.line([[20, 104], [140, 104]], 3, INK, 1.2);
    p.wheel(52, 142, 18).wheel(118, 142, 18).wheel(184, 142, 18);
  },
  // Raketwagen
  rocket(p, c) {
    p.poly([[38, 92], [6, 74], [14, 98], [2, 118], [38, 108]], PASTEL.orange, 2);
    p.poly([[70, 70], [52, 38], [100, 70]], c.fin || PASTEL.sky, 1);
    p.poly([[70, 124], [52, 152], [100, 124]], c.fin || PASTEL.sky, 1);
    p.poly([[186, 70], [234, 97], [186, 126]], c.nose || PASTEL.red, 1.2);
    p.rect(34, 68, 162, 58, 28, c.body);
    p.ell(146, 96, 24, 22, PASTEL.glass, 0.8, 12);
    p.eyes(146, 94, 0.78, 1);
    p.line([[60, 88], [60, 108]], 3).line([[74, 86], [74, 110]], 3);
    p.wheel(80, 138, 12).wheel(160, 138, 12);
  },
  // Slakcamper
  snail(p, c) {
    p.antenna(198, 66, 190, 36, c.ball || PASTEL.orange).antenna(212, 66, 224, 38, c.ball || PASTEL.orange);
    p.rect(176, 62, 46, 78, 22, c.body);
    p.ell(112, 86, 60, 56, c.shell || PASTEL.butter, 1.6, 14);
    p.line([[112, 86], [124, 82], [126, 98], [106, 104], [94, 84], [108, 62], [138, 66], [152, 92], [136, 122]], 3.4, INK, 1);
    p.rect(22, 118, 200, 30, 14, c.body);
    p.eyes(200, 86, 0.78, 1);
    p.smile(201, 108, 12);
    p.wheel(52, 150, 12).wheel(112, 150, 12).wheel(176, 150, 12);
  },
  // Boot op wielen
  boat(p, c) {
    p.line([[116, 98], [116, 14]], 4);
    p.poly([[110, 20], [116, 18], [118, 30]], PASTEL.red, 0.5);
    p.poly([[122, 22], [176, 90], [122, 90]], c.sail || '#fff', 1.4);
    p.poly([[72, 28], [110, 30], [110, 90], [58, 90]], c.sail2 || PASTEL.butter, 1.4);
    p.poly([[14, 92], [226, 92], [198, 140], [42, 140]], c.body, 1.6);
    p.ell(176, 114, 13, 13, PASTEL.glass, 0.6, 10);
    p.eyes(170, 114, 0.7, 1);
    p.line([[30, 104], [210, 104]], 3, INK, 1);
    p.wheel(70, 148, 13).wheel(170, 148, 13);
  },
  // Wegenwacht-motor met koffer
  moto(p, c) {
    p.rect(12, 70, 46, 40, 10, c.box || PASTEL.yellow);
    p.line([[40, 128], [86, 130]], 5, '#8a94ab');
    p.line([[184, 138], [166, 76]], 4.4).line([[156, 72], [178, 68]], 4.6);
    p.poly([[66, 112], [92, 82], [150, 80], [172, 102], [152, 122], [84, 126]], c.body, 1.4);
    p.rect(52, 86, 56, 14, 7, c.seat || PASTEL.grey, 0.8);
    p.ell(176, 94, 8, 9, PASTEL.butter, 0.6, 8);
    p.eyes(126, 98, 0.74, 1);
    p.smile(128, 112, 12);
    p.wheel(64, 138, 22).wheel(184, 138, 22);
  },
  // Helikopter
  heli(p, c) {
    p.line([[118, 50], [118, 24]], 4);
    p.ell(118, 20, 92, 6, PASTEL.glass, 1, 12);
    p.poly([[36, 80], [96, 74], [96, 98], [36, 90]], c.body, 1);
    p.ell(30, 80, 11, 20, c.fin || PASTEL.sky, 0.8, 10);
    p.line([[100, 132], [96, 150]], 3.6).line([[172, 132], [176, 150]], 3.6);
    p.line([[74, 152], [198, 152], [210, 142]], 4.2);
    p.ell(140, 94, 62, 42, c.body, 1.6, 16);
    p.ell(168, 86, 28, 24, PASTEL.glass, 0.8, 12);
    p.eyes(168, 84, 0.8, 1);
    p.smile(172, 106, 12);
    p.rect(96, 104, 40, 10, 4, c.stripe || PASTEL.butter, 0.6);
  },
  // Takelwagen met kraan
  tow(p, c) {
    p.line([[44, 92], [44, 40], [20, 28]], 4.6);
    p.line([[20, 28], [20, 64]], 3).line([[20, 64], [16, 72], [24, 76]], 3.4);
    p.rect(12, 92, 126, 26, 8, c.bed || PASTEL.grey);
    p.rect(158, 36, 30, 14, 6, PASTEL.orange, 1);
    p.rect(130, 48, 90, 94, 22, c.body);
    p.rect(130, 108, 90, 10, 4, c.stripe || PASTEL.sky, 0.6);
    p.rect(156, 60, 48, 32, 10, PASTEL.glass, 1);
    p.eyes(180, 76, 0.8, 1);
    p.smile(194, 128, 12);
    p.wheel(50, 142, 18).wheel(104, 142, 18).wheel(182, 142, 20);
  },
  // Stoomtreintje met wagon
  train(p, c) {
    p.ell(210, 14, 14, 9, '#fff', 1, 10).ell(194, 22, 9, 6, '#fff', 0.8, 8);
    p.rect(14, 74, 92, 66, 16, c.wagon || PASTEL.butter);
    p.rect(28, 86, 26, 24, 7, PASTEL.glass, 0.8).rect(64, 86, 26, 24, 7, PASTEL.glass, 0.8);
    p.line([[104, 126], [122, 126]], 4);
    p.rect(198, 34, 22, 36, 6, PASTEL.grey, 1);
    p.rect(120, 40, 54, 102, 16, c.body);
    p.rect(130, 52, 34, 30, 9, PASTEL.glass, 1);
    p.rect(162, 68, 70, 74, 26, c.body2 || c.body);
    p.eyes(206, 96, 0.76, 1);
    p.smile(208, 118, 12);
    p.wheel(38, 146, 13).wheel(84, 146, 13).wheel(146, 144, 16).wheel(204, 144, 16);
  },
  // Duikboot die door de lucht zwemt
  sub(p, c) {
    p.line([[150, 50], [150, 22], [168, 22]], 4);
    p.rect(118, 42, 50, 30, 10, c.tower || PASTEL.butter);
    p.line([[22, 96], [8, 96]], 4).ell(8, 96, 5, 16, PASTEL.grey, 0.6, 8);
    p.ell(122, 96, 100, 40, c.body, 1.6, 16);
    p.ell(70, 96, 11, 11, PASTEL.glass, 0.6, 10).ell(104, 96, 11, 11, PASTEL.glass, 0.6, 10);
    p.eyes(178, 90, 0.84, 1);
    p.smile(184, 110, 12);
    p.ell(232, 62, 5, 5, '#fff', 0.4, 8).ell(226, 46, 3.5, 3.5, '#fff', 0.3, 8);
  },
  // Trekker met grote achterband
  tractor(p, c) {
    p.line([[176, 84], [176, 46]], 4.4).ell(176, 40, 7, 5, PASTEL.grey, 0.5, 8);
    p.rect(44, 34, 72, 68, 16, c.cab || c.body);
    p.rect(56, 44, 48, 34, 10, PASTEL.glass, 1);
    p.rect(100, 80, 116, 52, 18, c.body);
    p.line([[118, 96], [150, 96]], 3, INK, 1).line([[118, 110], [150, 110]], 3, INK, 1);
    p.eyes(186, 100, 0.8, 1);
    p.smile(192, 120, 12);
    p.wheel(72, 122, 40, c.rim || PASTEL.grey).wheel(190, 142, 20);
  },
};

export function vehicle(arch, colors = {}, extras = {}, seed = 1) {
  const r = rng(seed);
  const p = pen(r);
  ARCH[arch](p, colors, extras);
  return p.svg(VB);
}

export const svgToUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

/* ---------- Clouds for the big screen ---------- */
export function cloud(seed = 3) {
  const r = rng(seed);
  const p = pen(r, { off: [-5, 4], sw: 3.4 });
  p.blob([
    [30, 80], [20, 62], [38, 46], [60, 48], [72, 28], [100, 24], [118, 38], [138, 30], [160, 44], [164, 64], [182, 72], [176, 88], [150, 92], [60, 92],
  ], '#e3ebf7', 2);
  return p.svg('0 0 200 110');
}
