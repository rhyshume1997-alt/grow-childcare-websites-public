// Build-time generator for the Grow botanical illustration. Pure functions, no dependencies.
// Style: botanical engraving. Fine lines, tapered double-line stems, leaves with a midrib, veins and hatching.
// The plant physically grows: a seed, then a stem, then branches, with each leaf appearing at the moment the
// stem reaches it. Every element carries its own start time (ms), so the whole sequence is data, not hand-timed CSS.
// One branch is drawn per service, so adding a service to data/services.mjs adds a branch and its printed label.
// Deterministic (seeded): the same services always draw the same plant.

const rad = (d) => (d * Math.PI) / 180;
const r1 = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => `${r1(x)} ${r1(y)}`;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const bez = (p, t) => { const u = 1 - t; return { x: u ** 3 * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t ** 3 * p[3].x, y: u ** 3 * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t ** 3 * p[3].y }; };
const bezTan = (p, t) => { const u = 1 - t; const x = 3 * u * u * (p[1].x - p[0].x) + 6 * u * t * (p[2].x - p[1].x) + 3 * t * t * (p[3].x - p[2].x); const y = 3 * u * u * (p[1].y - p[0].y) + 6 * u * t * (p[2].y - p[1].y) + 3 * t * t * (p[3].y - p[2].y); return Math.atan2(y, x); };

// A tapered stem drawn as two fine lines that close together toward the tip, with a few cross hatches between them.
function stem(p, w0, w1, hatchEvery = 5) {
  const N = 30, left = [], right = [], ticks = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = bez(p, t), a = bezTan(p, t);
    const w = lerp(w0, w1, Math.pow(t, 0.8));
    const nx = -Math.sin(a), ny = Math.cos(a);
    left.push({ x: c.x + nx * w, y: c.y + ny * w }); right.push({ x: c.x - nx * w, y: c.y - ny * w });
    if (hatchEvery < 99 && i % hatchEvery === 2 && w > 1.1) ticks.push(`M${pt(left[i].x, left[i].y)}L${pt(right[i].x - nx * 0.4, right[i].y - ny * 0.4 + 2.2)}`);
  }
  const line = (a) => 'M' + a.map((q) => pt(q.x, q.y)).join('L');
  return { edges: [line(left), line(right)], hatch: ticks.join('') };
}

// A leaf in local coordinates: base at 0,0, tip at L,0. Returns outline, veins (including midrib) and shading hatches.
export function leaf(L, kind, rand) {
  const w = L * (kind === 'slender' ? 0.17 : 0.33) * (0.92 + rand() * 0.16);
  const bulge = kind === 'slender' ? 0.46 : 0.4;
  const lean = (rand() - 0.5) * L * 0.05;
  const outline = `M0 0C${r1(L * 0.18)} ${r1(-w * 0.95)} ${r1(L * bulge)} ${r1(-w + lean)} ${r1(L)} 0C${r1(L * bulge)} ${r1(w + lean)} ${r1(L * 0.18)} ${r1(w * 0.95)} 0 0Z`;
  const n = kind === 'slender' ? 4 : 6;
  // Half-width of the outline at position u along the leaf (0 to 1), so veins stop inside the edge instead of poking out.
  const half = (u) => w * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.82)), 0.85);
  let veins = `M0 0Q${r1(L * 0.5)} ${r1(lean * 0.6)} ${r1(L * 0.97)} 0`;
  let hatch = '';
  for (let k = 1; k <= n; k++) {
    const x0 = L * (0.1 + (k / (n + 1)) * 0.72), x1 = x0 + L * (kind === 'slender' ? 0.12 : 0.15);
    const reach = half(x1 / L) * 0.56;
    veins += `M${pt(x0, 0)}Q${pt(x0 + L * 0.05, -reach * 0.4)} ${pt(x1, -reach)}M${pt(x0, 0)}Q${pt(x0 + L * 0.05, reach * 0.4)} ${pt(x1, reach)}`;
    if (kind !== 'slender' && k % 2 === 1) { const hr = half((x0 + L * 0.1) / L) * 0.5; hatch += `M${pt(x0 + L * 0.03, w * 0.1)}L${pt(x0 + L * 0.08, hr * 0.7)}M${pt(x0 + L * 0.07, w * 0.1)}L${pt(x0 + L * 0.12, hr)}`; }
  }
  return { outline, veins, hatch, L: r1(L) };
}

// A five-petal blossom seen from the front, with stamens. Local coordinates centred on 0,0. Petals unfold one by one.
export function blossom(R, rand) {
  const petals = [];
  const turn = rand() * 72;
  for (let k = 0; k < 5; k++) {
    const a = turn + k * 72 + (rand() - 0.5) * 8, r = R * (0.92 + rand() * 0.16);
    petals.push({ a: r1(a), d: `M0 0C${r1(-r * 0.5)} ${r1(-r * 0.3)} ${r1(-r * 0.46)} ${r1(-r * 0.98)} 0 ${r1(-r)}C${r1(r * 0.46)} ${r1(-r * 0.98)} ${r1(r * 0.5)} ${r1(-r * 0.3)} 0 0Z`, rib: `M0 ${r1(-r * 0.16)}L0 ${r1(-r * 0.72)}M${r1(-r * 0.1)} ${r1(-r * 0.4)}L${r1(-r * 0.04)} ${r1(-r * 0.62)}M${r1(r * 0.1)} ${r1(-r * 0.4)}L${r1(r * 0.04)} ${r1(-r * 0.62)}` });
  }
  let stamens = '';
  for (let k = 0; k < 9; k++) { const a = rad(k * 40 + rand() * 12), l = R * (0.3 + rand() * 0.14); stamens += `M0 0L${pt(Math.cos(a) * l, Math.sin(a) * l)}`; }
  return { petals, stamens, centre: r1(R * 0.1) };
}

// A closed bud, drawn pointing along +x like a leaf.
export function bud(L) {
  const w = L * 0.3;
  return { outline: `M0 0C${r1(L * 0.2)} ${r1(-w)} ${r1(L * 0.8)} ${r1(-w)} ${r1(L)} 0C${r1(L * 0.8)} ${r1(w)} ${r1(L * 0.2)} ${r1(w)} 0 0Z`, veins: `M${r1(L * 0.1)} 0L${r1(L * 0.9)} 0M${r1(L * 0.35)} ${r1(-w * 0.55)}Q${r1(L * 0.55)} 0 ${r1(L * 0.35)} ${r1(w * 0.55)}`, hatch: '', L: r1(L) };
}

// The whole plant. `services` need { key, name, motif }. Options let a small sprig reuse the same generator.
export function growth(services, { width = 520, height = 600, leaf: K = 1, forkAt = 0.66, reach = 0.56, decor = true, speed = 1, seed = 20261129 } = {}) {
  const n = services.length;
  const S = height / 600; // every size scales with the canvas, so a small sprig keeps the proportions of the hero
  const W = Math.max(S, 0.55); // line weights shrink more slowly than the drawing
  const rand = rng(seed);
  const ms = (v) => Math.round(v * speed);
  const base = { x: width / 2, y: height - 18 * S };
  const fork = { x: width / 2 - 4 * S, y: height * forkAt };
  const T = { trunk: { start: 350, dur: 1200 }, branch: (i) => ({ start: 1150 + i * 220, dur: 1400 }) };

  // Seed and soil: a small almond seed with a few fine lines of ground. Decor only (the service sprigs omit them).
  const ground = decor ? {
    seed: { x: r1(base.x), y: r1(base.y), a: -18, d: `M0 ${r1(-9 * S)}C${r1(7 * S)} ${r1(-5 * S)} ${r1(7 * S)} ${r1(5 * S)} 0 ${r1(9 * S)}C${r1(-7 * S)} ${r1(5 * S)} ${r1(-7 * S)} ${r1(-5 * S)} 0 ${r1(-9 * S)}Z`, line: `M0 ${r1(-6 * S)}Q${r1(2 * S)} 0 0 ${r1(6 * S)}`, dl: 0, du: ms(450) },
    lines: [[52, 12], [34, 17], [18, 22]].map(([hw, dy]) => `M${pt(base.x - hw * S, base.y + dy * S)}L${pt(base.x + hw * S, base.y + dy * S)}`).join('') + [[-62, 12], [66, 13], [-40, 18], [44, 19]].map(([dx, dy]) => `M${pt(base.x + dx * S, base.y + dy * S)}l${r1(5 * S)} 0`).join(''),
  } : null;

  const trunkP = [{ x: base.x, y: base.y - 9 * S }, { x: base.x - 8 * S, y: base.y - 80 * S }, { x: fork.x + 16 * S, y: fork.y + 100 * S }, fork];
  const trunk = { ...stem(trunkP, 4.4 * W, 2.3 * W, 3), dl: ms(T.trunk.start), du: ms(T.trunk.dur) };
  const spread = n === 1 ? [11] : services.map((_, i) => lerp(-35, 35, i / (n - 1)) + (rand() - 0.5) * 5);
  const labels = [];

  const branches = services.map((svc, i) => {
    // Branches nearer the middle are shorter, so any number of them make a dome, not a spike.
    const dome = n === 1 ? 0.84 : 0.84 + 0.16 * Math.min(Math.abs(spread[i]) / 35, 1);
    const a = rad(spread[i]), L = height * reach * dome * (0.96 + rand() * 0.08);
    const dir = (ang) => ({ x: Math.sin(ang), y: -Math.cos(ang) });
    const d1 = dir(a * 0.22), d2 = dir(a * 1.05), side = spread[i] < 0 ? -1 : 1;
    const tip = { x: fork.x + dir(a).x * L, y: fork.y + dir(a).y * L };
    const p = [fork, { x: fork.x + d1.x * L * 0.3, y: fork.y + d1.y * L * 0.3 }, { x: tip.x - d2.x * L * 0.32 + side * (8 + rand() * 8) * S, y: tip.y - d2.y * L * 0.32 }, tip];
    const bt = T.branch(i), bStart = bt.start, bDur = bt.dur;
    const body = stem(p, 2.4 * W, 0.5 * W, 4);
    const kind = svc.motif === 'blossom' ? 'slender' : 'broad';
    const items = [];
    const reachAt = (hostStart, hostDur, t) => ms(hostStart + t * hostDur * 0.82 + 120); // a leaf starts when the stem gets there
    const place = (curve, t, sd, len, type, hostStart, hostDur, spread0 = 46) => {
      const c = bez(curve, t), ang = bezTan(curve, t) + sd * rad(spread0 + rand() * 18);
      items.push({ type, x: r1(c.x), y: r1(c.y), a: r1((ang * 180) / Math.PI), fold: r1(-sd * (38 + rand() * 14)), dl: reachAt(hostStart, hostDur, t), shape: type === 'bud' ? bud(len) : leaf(len, kind, rand) });
    };
    // main branch leaves, longer near the base, smaller toward the tip, with one opposite pair for a natural rhythm
    [0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.9].forEach((t, k) => {
      const tj = clamp(t + (rand() - 0.5) * 0.03, 0.2, 0.94), len = lerp(kind === 'slender' ? 66 : 78, kind === 'slender' ? 38 : 44, tj) * S * K * (0.9 + rand() * 0.22);
      place(p, tj, k % 2 ? 1 : -1, len, 'leaf', bStart, bDur);
      if (k === 3) place(p, tj, k % 2 ? -1 : 1, len * 0.8, 'leaf', bStart, bDur);
    });
    // twigs: side branches that start where the main branch has reached and carry their own leaves
    const twigs = [];
    [0.33, 0.57].forEach((t, k) => {
      const c = bez(p, t), sd = (side * (k ? -1 : 1)), ang = bezTan(p, t) + sd * rad(48 + rand() * 10);
      const len = (92 - k * 22) * S * (0.9 + rand() * 0.2), dx = Math.cos(ang), dy = Math.sin(ang);
      const tp = [c, { x: c.x + dx * len * 0.35, y: c.y + dy * len * 0.35 - 4 * S }, { x: c.x + dx * len * 0.7, y: c.y + dy * len * 0.7 - 12 * S }, { x: c.x + dx * len, y: c.y + dy * len - 18 * S }];
      const tStart = bStart + t * bDur * 0.82, tDur = 800;
      twigs.push({ edges: stem(tp, 1.1 * W, 0.3 * W, 99).edges, dl: ms(tStart), du: ms(tDur) });
      [0.45, 0.72].forEach((u, j) => place(tp, u, j % 2 ? 1 : -1, (kind === 'slender' ? 38 : 46) * S * K, 'leaf', tStart, tDur));
      if (kind === 'slender') items.push({ type: 'bloom', x: r1(tp[3].x), y: r1(tp[3].y), a: r1(rand() * 60 - 30), dl: ms(tStart + tDur * 0.9), shape: blossom((12 + k * 2) * S * K, rand) });
      else place(tp, 1, 1, 36 * S * K, 'leaf', tStart, tDur, 30);
    });
    // the tip
    if (kind === 'slender') {
      items.push({ type: 'bloom', x: r1(tip.x), y: r1(tip.y - 6 * S), a: r1(rand() * 40 - 20), dl: ms(bStart + bDur * 0.95), shape: blossom(23 * S * K, rand) });
      place(p, 0.74, 1, 24 * S * K, 'bud', bStart, bDur); place(p, 0.56, -1, 22 * S * K, 'bud', bStart, bDur);
    } else place(p, 1, 1, 54 * S * K, 'leaf', bStart, bDur, 20);
    items.sort((x, y) => x.dl - y.dl);

    // A printed label above the branch tip, joined to it by a fine leader. Labels are spread so they never collide.
    if (decor) {
      const ax = clamp(tip.x, width * 0.26, width * 0.74), ay = tip.y - (kind === 'slender' ? 62 : 58) * S;
      labels.push({ key: svc.key, name: svc.name, href: svc.routeHref ?? null, siteKey: svc.siteKey ?? svc.key, numeral: ROMAN[i] ?? String(i + 1), ax: r1(ax), ay: r1(ay), tipX: r1(tip.x), tipY: r1(tip.y), tipGap: (kind === 'slender' ? 34 : 24) * S, dl: ms(bStart + bDur + 150), du: 600, leader: '' });
    }
    return { key: svc.key, index: i, edges: body.edges, hatch: body.hatch, dl: ms(bStart), du: ms(bDur), twigs, items, tip };
  });
  // Lay the labels out in rows: left to right, each takes the lowest row where it clears every label already placed.
  // Two services share one row (as drawn). More services step up into further rows, so labels never overlap.
  const D = width * 0.36, GAP = 34 * S, placed = [];
  labels.map((l, i) => i).sort((x, y) => labels[x].ax - labels[y].ax).forEach((i) => {
    const l = labels[i], base = l.ay;
    let tier = 0;
    for (; tier < 8; tier++) {
      const y = base - tier * 44 * S;
      if (placed.every((q) => Math.abs(l.ax - q.ax) >= D || Math.abs(y - q.ay) >= GAP)) break;
    }
    l.tier = tier; l.ay = r1(base - tier * 44 * S); placed.push(l);
    l.leader = `M${pt(l.ax, l.ay + 8 * S)}C${pt(l.ax, l.ay + 26 * S)} ${pt(l.tipX, l.tipY - 44 * S)} ${pt(l.tipX, l.tipY - l.tipGap)}`;
  });
  // Give the canvas headroom if a label needs it, so any number of services stays inside the picture.
  const dy = labels.length ? Math.max(0, r1(54 * S - Math.min(...labels.map((l) => l.ay)))) : 0;
  const total = ms(Math.max(...branches.map((b) => b.dl + b.du), 0) + 1100);
  return { width, height: r1(height + dy), dy, ground, trunk, branches, labels, total, count: branches.reduce((s, b) => s + b.items.length, 0) };
}

// A small two-branch plant of one motif for the service windows, drawn with the same vocabulary as the hero illustration.
export function sprig(motif, { width = 350, height = 250 } = {}) {
  return growth([{ key: 'a', motif }, { key: 'b', motif }], { width, height, leaf: 1.5, forkAt: 0.58, reach: 0.7, decor: false, speed: 0.7 });
}
