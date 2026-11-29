// Build-time generator for the Grow botanical illustration. Pure functions, no dependencies.
// Style: botanical engraving. Fine lines, tapered double-line stems, leaves with a midrib, veins and hatching.
// Everything is deterministic (seeded), so the same services always draw the same plant.
// One branch is drawn per service, so adding a service to data/services.mjs adds a branch.

const rad = (d) => (d * Math.PI) / 180;
const r1 = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => `${r1(x)} ${r1(y)}`;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const bez = (p, t) => { const u = 1 - t; return { x: u ** 3 * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t ** 3 * p[3].x, y: u ** 3 * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t ** 3 * p[3].y }; };
const bezTan = (p, t) => { const u = 1 - t; const x = 3 * u * u * (p[1].x - p[0].x) + 6 * u * t * (p[2].x - p[1].x) + 3 * t * t * (p[3].x - p[2].x); const y = 3 * u * u * (p[1].y - p[0].y) + 6 * u * t * (p[2].y - p[1].y) + 3 * t * t * (p[3].y - p[2].y); return Math.atan2(y, x); };
const lerp = (a, b, t) => a + (b - a) * t;

// A tapered stem drawn as two fine lines that close together toward the tip, with a few cross hatches between them.
function stem(p, w0, w1, hatchEvery = 5) {
  const N = 30, left = [], right = [], ticks = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = bez(p, t), a = bezTan(p, t);
    const w = lerp(w0, w1, Math.pow(t, 0.8));
    const nx = -Math.sin(a), ny = Math.cos(a);
    left.push({ x: c.x + nx * w, y: c.y + ny * w }); right.push({ x: c.x - nx * w, y: c.y - ny * w });
    if (i % hatchEvery === 2 && w > 1.1) ticks.push(`M${pt(left[i].x, left[i].y)}L${pt(right[i].x - nx * 0.4, right[i].y - ny * 0.4 + 2.2)}`);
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
  const half = (u) => w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(Math.max(u, 0), 1), 0.82)), 0.85);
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

// A five-petal blossom seen from the front, with stamens. Local coordinates centred on 0,0.
export function blossom(R, rand) {
  const petals = [], rib = [];
  const turn = rand() * 72;
  for (let k = 0; k < 5; k++) {
    const a = turn + k * 72 + (rand() - 0.5) * 8, r = R * (0.92 + rand() * 0.16);
    petals.push({ a: r1(a), d: `M0 0C${r1(-r * 0.5)} ${r1(-r * 0.3)} ${r1(-r * 0.46)} ${r1(-r * 0.98)} 0 ${r1(-r)}C${r1(r * 0.46)} ${r1(-r * 0.98)} ${r1(r * 0.5)} ${r1(-r * 0.3)} 0 0Z` });
    rib.push({ a: r1(a), d: `M0 ${r1(-r * 0.16)}L0 ${r1(-r * 0.72)}M${r1(-r * 0.1)} ${r1(-r * 0.4)}L${r1(-r * 0.04)} ${r1(-r * 0.62)}M${r1(r * 0.1)} ${r1(-r * 0.4)}L${r1(r * 0.04)} ${r1(-r * 0.62)}` });
  }
  let stamens = '';
  for (let k = 0; k < 9; k++) { const a = rad(k * 40 + rand() * 12), l = R * (0.3 + rand() * 0.14); stamens += `M0 0L${pt(Math.cos(a) * l, Math.sin(a) * l)}`; }
  return { petals, rib, stamens, centre: r1(R * 0.1) };
}

// A closed bud on a short stalk, drawn pointing along +x like a leaf.
export function bud(L) {
  const w = L * 0.3;
  return { outline: `M0 0C${r1(L * 0.2)} ${r1(-w)} ${r1(L * 0.8)} ${r1(-w)} ${r1(L)} 0C${r1(L * 0.8)} ${r1(w)} ${r1(L * 0.2)} ${r1(w)} 0 0Z`, veins: `M${r1(L * 0.1)} 0L${r1(L * 0.9)} 0M${r1(L * 0.35)} ${r1(-w * 0.55)}Q${r1(L * 0.55)} 0 ${r1(L * 0.35)} ${r1(w * 0.55)}`, hatch: '', L: r1(L) };
}

// Plants assembled from the services list. `motif`: 'leaf' (broad leaves) or 'blossom' (slender leaves and blossoms).
export function growth(services, { width = 520, height = 560, leaf: K = 1, forkAt = 0.64, reach = 0.62 } = {}) {
  const n = services.length;
  const S = height / 560; // every size scales with the canvas, so a small sprig keeps the same proportions as the hero
  const W = Math.max(S, 0.55); // stem line weights shrink more slowly
  const rand = rng(20261129);
  const base = { x: width / 2, y: height - 14 };
  const fork = { x: width / 2 - 2, y: height * forkAt };
  const trunkP = [base, { x: base.x - 5 * S, y: base.y - 60 * S }, { x: fork.x + 8 * S, y: fork.y + 66 * S }, fork];
  const trunk = stem(trunkP, 4.4 * W, 2.3 * W, 3);
  const spread = n === 1 ? [11] : services.map((_, i) => lerp(-34, 34, i / (n - 1)));
  let order = 0;
  const branches = services.map((svc, i) => {
    const a = rad(spread[i]), L = height * reach;
    const dir = (ang) => ({ x: Math.sin(ang), y: -Math.cos(ang) });
    const d1 = dir(a * 0.25), d2 = dir(a * 1.05);
    const tip = { x: fork.x + dir(a).x * L, y: fork.y + dir(a).y * L };
    const p = [fork, { x: fork.x + d1.x * L * 0.3, y: fork.y + d1.y * L * 0.3 }, { x: tip.x - d2.x * L * 0.32 + (spread[i] < 0 ? -10 * S : 10 * S), y: tip.y - d2.y * L * 0.32 }, tip];
    const body = stem(p, 2.4 * W, 0.5 * W, 4);
    const kind = svc.motif === 'blossom' ? 'slender' : 'broad';
    const items = []; // leaves, buds and blossoms in drawing order
    const place = (curve, t, side, len, type) => {
      const c = bez(curve, t), ang = bezTan(curve, t) + side * rad(46 + rand() * 18);
      items.push({ type, x: r1(c.x), y: r1(c.y), a: r1((ang * 180) / Math.PI), order: order++, shape: type === 'bud' ? bud(len) : leaf(len, kind, rand) });
    };
    // main branch leaves, longer near the base and smaller toward the tip
    const stops = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    stops.forEach((t, k) => place(p, t, k % 2 ? 1 : -1, lerp(kind === 'slender' ? 64 : 76, kind === 'slender' ? 38 : 44, t) * S * K, 'leaf'));
    // twigs: short side branches that carry their own leaves
    const twigs = [];
    [0.38, 0.62].forEach((t, k) => {
      const c = bez(p, t), side = (spread[i] <= 0 ? -1 : 1) * (k ? -1 : 1) * 1, ang = bezTan(p, t) + side * rad(50);
      const len = (84 - k * 20) * S, dx = Math.cos(ang), dy = Math.sin(ang);
      const tp = [c, { x: c.x + dx * len * 0.35, y: c.y + dy * len * 0.35 - 4 }, { x: c.x + dx * len * 0.7, y: c.y + dy * len * 0.7 - 12 }, { x: c.x + dx * len, y: c.y + dy * len - 16 }];
      twigs.push(stem(tp, 1.1 * W, 0.3 * W, 99).edges);
      [0.5, 0.8].forEach((u, j) => place(tp, u, j % 2 ? 1 : -1, (kind === 'slender' ? 38 : 44) * S * K, 'leaf'));
      if (kind === 'slender') items.push({ type: 'bloom', x: r1(tp[3].x), y: r1(tp[3].y), a: r1(rand() * 60 - 30), order: order++, shape: blossom((12 + k * 2) * S * K, rand) });
      else place(tp, 1, 1, 34 * S * K, 'leaf');
    });
    // the tip
    if (kind === 'slender') {
      items.push({ type: 'bloom', x: r1(tip.x), y: r1(tip.y - 6), a: r1(rand() * 40 - 20), order: order++, shape: blossom(23 * S * K, rand) });
      place(p, 0.74, 1, 24 * S * K, 'bud'); place(p, 0.56, -1, 22 * S * K, 'bud');
    } else place(p, 1, 1, 52 * S * K, 'leaf');
    return { key: svc.key, index: i, edges: body.edges, hatch: body.hatch, twigs: twigs.flat(), items };
  });
  return { width, height, trunk, branches, count: order };
}

// A small two-branch plant of one motif for the service panels, drawn with the same vocabulary as the hero illustration.
export function sprig(motif, { width = 350, height = 250 } = {}) {
  return growth([{ key: 'a', motif }, { key: 'b', motif }], { width, height, leaf: 1.5, forkAt: 0.58, reach: 0.7 });
}
