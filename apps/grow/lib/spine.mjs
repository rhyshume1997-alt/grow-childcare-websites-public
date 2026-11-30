// The Grow "spine": one botanical stem that grows down the page and branches to each business.
// Pure geometry, no DOM, so it can be tested in Node. The browser script measures the real page, hands the measurements
// to layoutFromRects(), then to buildSpine(), and draws the result. Same fine-line engraving vocabulary as botanical.mjs.
//
// Time is not in here. Growth follows the visitor: every stem has a polyline, and the browser draws as much of it as the
// "growth front" (a page y position that follows scrolling) has reached. Leaves unfold as the stem passes them.
import { rng, leaf, blossom, bud } from './botanical.mjs';

const rad = (d) => (d * Math.PI) / 180;
const r1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];

// ---- curves ---------------------------------------------------------------------------------------------------
// Centripetal Catmull-Rom (Barry-Goldman form). The uniform kind overshoots and loops when a short segment sits next to a
// long one, which drew a small kink at every fork. This kind cannot loop or form a cusp.
const cr = (p0, p1, p2, p3, t) => {
  const d = (a, b) => Math.max(Math.pow(Math.hypot(a.x - b.x, a.y - b.y), 0.5), 1e-4);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => ({ x: ((tb - u) * a.x + (u - ta) * b.x) / (tb - ta), y: ((tb - u) * a.y + (u - ta) * b.y) / (tb - ta) });
  const A1 = mix(p0, p1, t0, t1), A2 = mix(p1, p2, t1, t2), A3 = mix(p2, p3, t2, t3);
  const B1 = mix(A1, A2, t0, t2), B2 = mix(A2, A3, t1, t3);
  return mix(B1, B2, t1, t2);
};

// A smooth curve through the points (Catmull-Rom), sampled about every `step` px, with arc length and a running max of y.
export function spline(points, step = 7) {
  const P = [points[0], ...points, points[points.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const d = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y), n = Math.max(2, Math.ceil(d / step));
    for (let k = 0; k < n; k++) out.push(cr(P[i - 1], P[i], P[i + 1], P[i + 2], k / n));
  }
  out.push({ ...points[points.length - 1] });
  const len = [0], ymax = [out[0].y];
  for (let i = 1; i < out.length; i++) { len.push(len[i - 1] + Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y)); ymax.push(Math.max(ymax[i - 1], out[i].y)); }
  return { pts: out, len, ymax, L: len[len.length - 1] };
}

export const tangentAt = (c, i) => { const a = c.pts[Math.max(0, i - 1)], b = c.pts[Math.min(c.pts.length - 1, i + 1)]; return Math.atan2(b.y - a.y, b.x - a.x); };
export const indexAtLen = (c, s) => { let lo = 0, hi = c.len.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c.len[m] < s) lo = m + 1; else hi = m; } return lo; };
// How much of a stem has been drawn once the growth front has reached page position y (first sample whose running max y passes it).
export function reachLen(c, y) { let lo = 0, hi = c.ymax.length - 1; if (y >= c.ymax[hi]) return c.L; if (y < c.ymax[0]) return 0; while (lo < hi) { const m = (lo + hi) >> 1; if (c.ymax[m] <= y) lo = m + 1; else hi = m; } return c.len[lo]; }

// Two fine lines that close together, tapering from w0 to w1, with a few cross hatches between them.
export function taper(c, w0, w1, hatchEvery = 34) {
  const left = [], right = [], ticks = [];
  let nextHatch = hatchEvery * 0.5;
  for (let i = 0; i < c.pts.length; i++) {
    const a = tangentAt(c, i), t = c.len[i] / (c.L || 1), w = lerp(w0, w1, Math.pow(t, 0.85));
    const nx = -Math.sin(a), ny = Math.cos(a), p = c.pts[i];
    left.push({ x: p.x + nx * w, y: p.y + ny * w }); right.push({ x: p.x - nx * w, y: p.y - ny * w });
    if (c.len[i] >= nextHatch && w > 1.3) { ticks.push(`M${r1(left[i].x)} ${r1(left[i].y)}L${r1(right[i].x)} ${r1(right[i].y + 2.4)}`); nextHatch += hatchEvery; }
  }
  const line = (a) => 'M' + a.map((q) => `${r1(q.x)} ${r1(q.y)}`).join('L');
  return { edges: [line(left), line(right)], hatch: ticks.join('') };
}

export const hits = (rects, b) => rects.some((r) => b.x1 < r.x + r.w && b.x2 > r.x && b.y1 < r.y + r.h && b.y2 > r.y);
export const bboxOfLeaf = (x, y, aDeg, L) => { const a = rad(aDeg), tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, pad = L * 0.34; return { x1: Math.min(x, tx) - pad * 0.6, x2: Math.max(x, tx) + pad * 0.6, y1: Math.min(y, ty) - pad * 0.6, y2: Math.max(y, ty) + pad * 0.6 }; };

// ---- leaves along a stem ------------------------------------------------------------------------------------------
// Places leaves (and optional buds and blossoms) along a stem by arc length. A leaf that would land on content tries the
// other side, then a smaller size, then is dropped, so the plant never covers text or a picture window.
export function scatter(c, stemIdx, { from = 18, to = c.L - 8, gap = [44, 62], sizes = [60, 38], kind = 'broad', spread = [50, 66], avoid = [], bounds, rand, bloomEvery = 0, budEvery = 0, hang = true, split = null, skip = 0 }) {
  const items = [];
  let s = from, k = 0, side = rand() < 0.5 ? 1 : -1;
  while (s < to) {
    const i = indexAtLen(c, s), p = c.pts[i], tAng = (tangentAt(c, i) * 180) / Math.PI;
    const t = s / (c.L || 1), baseLen = lerp(sizes[0], sizes[1], t) * (0.88 + rand() * 0.24);
    const isBloom = bloomEvery && k % bloomEvery === bloomEvery - 1, isBud = !isBloom && budEvery && k % budEvery === budEvery - 1;
    let placed = false;
    if (skip && rand() < skip) { s += lerp(gap[0], gap[1], rand()) * 0.6; k++; continue; } // a pause, so the rhythm is not a ladder
    for (const sd of [side, -side]) for (const f of [1, 0.7, 0.5]) {
      const L = baseLen * f, ang = tAng + sd * (spread[0] + rand() * (spread[1] - spread[0])) * (hang ? 1 : 0.8);
      const box = isBloom ? { x1: p.x - L * 0.5, x2: p.x + L * 0.5, y1: p.y - L * 0.5, y2: p.y + L * 0.5 } : bboxOfLeaf(p.x, p.y, ang, L);
      if (bounds && (box.x1 < bounds.x1 || box.x2 > bounds.x2 || box.y1 < bounds.y1 || box.y2 > bounds.y2)) continue;
      if (hits(avoid, box)) continue;
      if (split != null && box.y1 < split + 3 && box.y2 > split - 3) continue; // never straddle the line where the ink changes
      const base = { stem: stemIdx, s: r1(s), x: r1(p.x), y: r1(p.y), a: r1(ang), fold: r1(-sd * (38 + rand() * 14)) };
      if (isBloom) items.push({ ...base, type: 'bloom', a: r1(rand() * 50 - 25), shape: blossom(L * 0.42, rand) });
      else if (isBud) items.push({ ...base, type: 'bud', shape: bud(L * 0.42) });
      else items.push({ ...base, type: 'leaf', shape: leaf(L, kind, rand) });
      placed = true; break;
    }
    if (placed) side = -side;
    s += lerp(gap[0], gap[1], rand()); k++;
  }
  return items;
}

// ---- the page layout, from measurements ---------------------------------------------------------------------------
// rects are plain {x,y,w,h} in px relative to the spine host. `mode` is 'wide' (the stem winds down the gap between each
// business's picture window and its text) or 'narrow' (the stem runs down the left margin and each branch reaches in).
// services[i] = { key, frame, body, label, side: 'left'|'right' (which side the picture window is on, wide screens) }
export function layoutFromRects(m) {
  const { mode, width, height, start, startWrap, services, sectionHead, after, avoid = [] } = m;
  const sv = services;
  const main = [], forks = [];
  const bottom = (r) => r.y + r.h;
  let seed;
  const labelMid = (s) => ({ x: s.label.x + s.label.w, y: s.label.y + s.label.h / 2 });
  const labelMidL = (s) => ({ x: s.label.x, y: s.label.y + s.label.h / 2 });

  if (mode === 'wide') {
    const W = startWrap, H = start.h;
    const cx = sv.map((s) => (s.side === 'left' ? (s.frame.x + s.frame.w + s.body.x) / 2 : (s.body.x + s.body.w + s.frame.x) / 2));
    const headX = sectionHead ? Math.max(cx[0], sectionHead.x + sectionHead.w + 44) : cx[0];
    // the page-length stem starts as a small shoot at the foot of the hero, under the hero plant's roots, and grows down from there
    const rootX = m.rootX ?? W.x + W.w / 2;
    seed = { x: rootX, y: bottom(start) - 4 };
    main.push(seed, { x: lerp(rootX, headX, 0.5) + 6, y: bottom(start) + 22 }, { x: headX, y: bottom(start) + 48 });
    if (sectionHead) main.push({ x: headX, y: bottom(sectionHead) + 12 });
    sv.forEach((s, i) => {
      const lm = s.side === 'left' ? labelMid(s) : labelMidL(s), x = cx[i];
      const prev = main[main.length - 1];
      const forkY = Math.max(lm.y - 138, prev.y + 52); // never above the stem's own last point, so the path cannot double back
      if (forkY - prev.y > 120) main.push({ x: lerp(prev.x, x, 0.55) + (i % 2 ? -10 : 10), y: lerp(prev.y, forkY, 0.55) });
      const dir = s.side === 'left' ? -1 : 1;
      const fork = { x, y: forkY };
      main.push(fork);
      const E = { x: lm.x + (s.side === 'left' ? 19 : -19), y: lm.y }, d = lm.y - forkY;
      // the branch peels away from the stem, sweeps out, and curls in to the end of its printed label
      forks.push({ key: s.key, at: fork, via: [{ x: x + dir * 30, y: forkY + d * 0.38 }, { x: lerp(x, E.x, 0.82), y: forkY + d * 0.84 }], end: E });
      main.push({ x: x - dir * 5, y: Math.max(bottom(s.body), bottom(s.frame)) - 8 });
      const nextTop = sv[i + 1] ? (sv[i + 1].label.y - 138) : bottom(s.body) + 40;
      if (sv[i + 1]) { const last = main[main.length - 1]; main.push({ x: lerp(x, cx[i + 1], 0.5) + (i % 2 ? 8 : -8), y: lerp(last.y, Math.max(nextTop, last.y + 60), 0.5) }); }
    });
  } else {
    const gx = m.gutterX ?? 16;
    seed = { x: gx, y: bottom(start) - 4 };
    main.push(seed, { x: gx + 3, y: bottom(start) + 30 });
    if (sectionHead) main.push({ x: gx - 2, y: bottom(sectionHead) });
    sv.forEach((s, i) => {
      const lm = labelMidL(s), prev = main[main.length - 1];
      const forkY = Math.max(lm.y - 78, prev.y + 40);
      if (forkY - prev.y > 80) main.push({ x: gx + (i % 2 ? -3 : 4), y: lerp(prev.y, forkY, 0.5) });
      const fork = { x: gx, y: forkY }, d = lm.y - forkY, E = { x: lm.x - 17, y: lm.y };
      main.push(fork);
      forks.push({ key: s.key, at: fork, via: [{ x: gx + Math.min(14, (E.x - gx) * 0.4), y: forkY + d * 0.4 }, { x: gx + (E.x - gx) * 0.75, y: forkY + d * 0.86 }], end: E });
      main.push({ x: gx + (i % 2 ? 4 : -3), y: bottom(s.body) - 6 });
    });
  }
  const last = main[main.length - 1];
  const end = { x: last.x, y: last.y + 6 };
  main[main.length - 1] = { x: last.x, y: last.y };
  main.push(end);
  return { mode, width, height, seed, main, forks, end, avoid, gutterX: m.gutterX ?? 16, split: bottom(start), scale: mode === 'wide' ? 1 : 0.5 };
}

// ---- the plant, from a layout -------------------------------------------------------------------------------------
export function buildSpine(layout, services, { seed: sd = 20261129 } = {}) {
  const rand = rng(sd);
  const { mode, width, height, avoid, scale, split } = layout;
  const bounds = { x1: 2, x2: width - 2, y1: 0, y2: height };
  const wide = mode === 'wide';
  const stems = [], items = [], labels = [];

  // main stem
  const main = spline(layout.main, wide ? 7 : 6);
  const mainEdges = taper(main, wide ? 3.1 : 2.7, wide ? 1.1 : 1.0, wide ? 38 : 30);
  stems.push({ id: 'main', kind: 'main', parent: null, c: main, edges: mainEdges.edges, hatch: mainEdges.hatch });
  const avoidMain = avoid;
  const leafSizes = wide ? [62, 40] : [30, 20];
  items.push(...scatter(main, 0, { from: 40, gap: wide ? [46, 66] : [36, 62], sizes: leafSizes, avoid: avoidMain, bounds, rand, budEvery: 6, spread: wide ? [52, 68] : [56, 76], split, skip: wide ? 0.08 : 0.2 }));

  // twigs: short side shoots that start where the main stem has reached and carry a few leaves
  const twigSpots = [];
  for (let s = main.L * 0.09; s < main.L * 0.97; s += main.L / (wide ? 9 : 6)) twigSpots.push(s + (rand() - 0.5) * 60);
  twigSpots.forEach((s, k) => {
    const i = indexAtLen(main, clamp(s, 20, main.L - 20)), p = main.pts[i], ang = tangentAt(main, i) + (k % 2 ? 1 : -1) * rad(58 + rand() * 14);
    const len = (wide ? 70 : 26) * (0.8 + rand() * 0.45), dx = Math.cos(ang), dy = Math.sin(ang);
    const tp = [p, { x: p.x + dx * len * 0.45, y: p.y + dy * len * 0.45 + 3 }, { x: p.x + dx * len, y: p.y + dy * len + len * 0.28 }];
    const box = { x1: Math.min(...tp.map((q) => q.x)) - 8, x2: Math.max(...tp.map((q) => q.x)) + 8, y1: Math.min(...tp.map((q) => q.y)) - 8, y2: Math.max(...tp.map((q) => q.y)) + 8 };
    if (hits(avoidMain, box) || box.x1 < bounds.x1 || box.x2 > bounds.x2 || (box.y1 < split + 3 && box.y2 > split - 3)) return;
    const tc = spline(tp, 5), edges = taper(tc, wide ? 1.1 : 0.8, 0.3, 999);
    const idx = stems.length;
    stems.push({ id: `twig${k}`, kind: 'twig', parent: 0, at: r1(clamp(s, 20, main.L - 20)), c: tc, edges: edges.edges, hatch: '' });
    items.push(...scatter(tc, idx, { from: 10, to: tc.L - 2, gap: [20, 30], sizes: wide ? [40, 30] : [17, 13], avoid: avoidMain, bounds, rand, spread: [46, 60], split }));
  });

  // branches, one per service
  const bounds2 = bounds;
  layout.forks.forEach((f, bi) => {
    const svc = services.find((x) => x.key === f.key) ?? services[bi] ?? {};
    const kind = svc.motif === 'blossom' ? 'slender' : 'broad';
    const arm = spline([f.at, ...f.via, f.end], 5);
    const edges = taper(arm, wide ? 2.0 : 1.4, wide ? 0.8 : 0.6, 999);
    const idx = stems.length;
    stems.push({ id: `branch-${f.key}`, kind: 'branch', key: f.key, parent: null, c: arm, edges: edges.edges, hatch: '', ink: svc.ink, ink2: svc.ink2, wash: svc.wash });
    const sizes = wide ? (kind === 'slender' ? [34, 24] : [38, 27]) : [18, 13];
    items.push(...scatter(arm, idx, { from: 12, to: arm.L - 10, gap: wide ? [30, 40] : [18, 24], sizes, kind, avoid: avoid.filter((r) => !r.label), bounds: bounds2, rand, spread: [44, 58], bloomEvery: kind === 'slender' ? 4 : 0 }));
    // the tip: a terminal leaf (broad) or a blossom with buds (slender)
    const e = arm.pts[arm.pts.length - 1], ta = (tangentAt(arm, arm.pts.length - 1) * 180) / Math.PI;
    if (kind === 'slender') items.push({ stem: idx, s: r1(arm.L), type: 'bloom', x: r1(e.x), y: r1(e.y), a: r1(rand() * 40 - 20), fold: 0, shape: blossom(wide ? 12 : 7, rand) });
    else items.push({ stem: idx, s: r1(arm.L), type: 'leaf', x: r1(e.x), y: r1(e.y), a: r1(ta), fold: r1(-35), shape: leaf(wide ? 18 : 10, 'broad', rand) });
    labels.push({ key: f.key, index: bi, numeral: ROMAN[bi] ?? String(bi + 1), tip: { x: r1(e.x), y: r1(e.y) } });
  });

  // seed and the finishing flower
  const seedItem = { stem: 0, s: 0, type: 'seed', x: r1(layout.seed.x), y: r1(layout.seed.y), a: -18, fold: 0, shape: null };
  const e = main.pts[main.pts.length - 1];
  const fin = [{ stem: 0, s: r1(main.L), type: 'bloom', x: r1(e.x), y: r1(e.y + 2), a: r1(rand() * 40 - 20), fold: 0, shape: blossom(wide ? 17 : 9, rand) }];
  items.push(seedItem, ...fin);
  items.sort((a, b) => a.stem - b.stem || a.s - b.s);
  return { width, height, mode, split: layout.split, stems, items, labels, count: items.length };
}
