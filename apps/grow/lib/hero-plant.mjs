// The hero plant: one shared stem rises from roots and forks into a branch for each business. The shared stem and roots
// carry the values both businesses share; each branch carries its own. Words are set as small italic annotations beside
// leaves, joined by a hairline, like labels on a botanical plate. Pure geometry and markup (no DOM), so Node can test it.
//
// Two compositions are drawn, wide (a landscape plate) and narrow (portrait), and CSS shows the right one. Growth is plain
// CSS animation driven by the --t (delay) and --d (duration) values written into the markup, so it runs once, needs no
// script, and is switched off (the finished plant shows) by prefers-reduced-motion.
import { rng, leaf, blossom, bud } from './botanical.mjs';
import { spline, taper, scatter, hits, indexAtLen, tangentAt } from './spine.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const deg = (r) => (r * 180) / Math.PI;

export const HERO_MODES = {
  wide: { width: 1200, height: 520, fs: 17, trunk: 150, base: 462, nameBox: { w: 400, h: 56 } },
  narrow: { width: 390, height: 520, fs: 14.5, trunk: 126, base: 462, nameBox: { w: 170, h: 66 } },
};

const textBox = (text, fs, x, y, anchor) => {
  const w = text.length * fs * 0.45 + 4, h = fs * 1.2;
  const x1 = anchor === 'end' ? x - w : x;
  return { x1, x2: x1 + w, y1: y - fs * 0.86, y2: y - fs * 0.86 + h, w };
};
const overlap = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
const near = (pts, box, pad) => pts.some((p) => p.x > box.x1 - pad && p.x < box.x2 + pad && p.y > box.y1 - pad && p.y < box.y2 + pad);
const leafBox = (it) => {
  const a = (it.a * Math.PI) / 180, L = (it.shape?.L ?? 20), tx = it.x + Math.cos(a) * L, ty = it.y + Math.sin(a) * L, w = L * 0.17;
  return { x1: Math.min(it.x, tx) - w, x2: Math.max(it.x, tx) + w, y1: Math.min(it.y, ty) - w, y2: Math.max(it.y, ty) + w };
};

// where each branch ends. Two businesses: one left, one right, level. Other counts fan out and stagger.
function branchEnds(n, mode) {
  const { width: W } = HERO_MODES[mode], cx = W / 2;
  if (mode === 'wide') {
    if (n === 1) return [{ x: cx, y: 120, side: 'centre' }];
    if (n === 2) return [{ x: cx - 200, y: 88, side: 'left' }, { x: cx + 200, y: 84, side: 'right' }];
    const gap = Math.min(300, 760 / (n - 1));
    return Array.from({ length: n }, (_, i) => { const x = cx + (i - (n - 1) / 2) * gap; return { x, y: i % 2 ? 168 : 88, side: x < cx - 40 ? 'left' : x > cx + 40 ? 'right' : 'centre' }; });
  }
  if (n === 1) return [{ x: cx, y: 150, side: 'centre' }];
  if (n === 2) return [{ x: cx - 100, y: 168, side: 'centre' }, { x: cx + 105, y: 160, side: 'centre' }];
  const gap = Math.min(110, 300 / (n - 1));
  return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * gap, y: i % 2 ? 230 : 168, side: 'centre' }));
}

// the box the printed name needs, so leaves and words keep clear of it (the name itself is real HTML text)
function nameRect(e, mode) {
  const { nameBox: b } = HERO_MODES[mode];
  if (mode === 'wide') {
    if (e.side === 'left') return { x1: e.x - 14 - b.w, x2: e.x + 6, y1: e.y - b.h / 2, y2: e.y + b.h / 2 + 22 };
    if (e.side === 'right') return { x1: e.x - 6, x2: e.x + 14 + b.w, y1: e.y - b.h / 2, y2: e.y + b.h / 2 + 22 };
    return { x1: e.x - b.w / 2, x2: e.x + b.w / 2, y1: e.y - b.h - 8, y2: e.y + 4 };
  }
  return { x1: e.x - b.w / 2, x2: e.x + b.w / 2, y1: e.y - b.h - 18, y2: e.y + 2 };
}

export function heroPlant(services, shared, { mode = 'wide', seed = 20261201 } = {}) {
  const M = HERO_MODES[mode], { width: W, height: H, fs } = M, wide = mode === 'wide';
  const rand = rng(seed + (wide ? 0 : 7));
  const cx = W / 2, bounds = { x1: 6, x2: W - 6, y1: 4, y2: H - 4 };
  const stems = [], items = [], notes = [], labels = [];
  const stemPts = []; // every sampled point of every stem, so words keep clear of lines
  const add = (st) => { stems.push(st); stemPts.push(...st.c.pts); return stems.length - 1; };

  // -- roots: fine hairlines fanning below the stem. They carry the first shared words.
  const B = { x: cx, y: M.base };
  const rootSpec = wide ? [[-205, 52], [-120, 60], [-48, 50], [52, 50], [128, 60], [212, 54]] : [[-120, 44], [-62, 54], [-22, 44], [24, 44], [66, 54], [124, 46]];
  const roots = [];
  rootSpec.forEach(([dx, dy], i) => {
    const e = { x: cx + dx, y: Math.min(H - 8, B.y + dy + (rand() - 0.5) * 10) };
    const sw = (rand() - 0.5) * (wide ? 26 : 14);
    const c = spline([B, { x: lerp(B.x, e.x, 0.22) + sw * 0.3, y: B.y + 9 + rand() * 4 }, { x: lerp(B.x, e.x, 0.5) + sw, y: lerp(B.y, e.y, 0.45) + 2 }, { x: lerp(B.x, e.x, 0.8) - sw * 0.5, y: lerp(B.y, e.y, 0.82) }, e], 5);
    roots.push({ c, edges: taper(c, 1.5 - i * 0.05, 0.2, 999) });
    // two rootlets leave each root
    [0.45, 0.72].forEach((f, k) => {
      const j = indexAtLen(c, c.L * f), p = c.pts[j], sg = (k + i) % 2 ? 1 : -1, len = (wide ? 34 : 20) * (0.8 + rand() * 0.5);
      const a = tangentAt(c, j) + sg * (0.6 + rand() * 0.35);
      const t = { x: p.x + Math.cos(a) * len, y: Math.min(H - 6, p.y + Math.abs(Math.sin(a)) * len * 0.8 + 4) };
      const rc = spline([p, { x: lerp(p.x, t.x, 0.5), y: lerp(p.y, t.y, 0.5) + 2 }, t], 4);
      roots.push({ c: rc, edges: taper(rc, 0.7, 0.15, 999) });
    });
  });
  const rootIdx = roots.map((r) => add({ id: 'root', kind: 'root', parent: null, c: r.c, edges: r.edges.edges, hatch: '' }));
  const mainRootIdx = rootIdx.filter((_, k) => k % 3 === 0);

  // -- trunk
  const F = { x: cx + (wide ? 2 : 1), y: M.base - M.trunk };
  const trunkPts = [B, { x: cx + 3, y: B.y - M.trunk * 0.3 }, { x: cx - 4, y: B.y - M.trunk * 0.62 }, { x: cx + 2, y: B.y - M.trunk * 0.86 }, F];
  const trunk = spline(trunkPts, 6);
  const te = taper(trunk, wide ? 3.4 : 2.7, wide ? 2.5 : 2.0, wide ? 36 : 30);
  const trunkIdx = add({ id: 'trunk', kind: 'trunk', parent: null, c: trunk, edges: te.edges, hatch: te.hatch });

  // -- one branch per business, forking from the top of the trunk
  const ends = branchEnds(services.length, mode);
  const reserved = ends.map((e) => nameRect(e, mode));
  const branchIdx = services.map((svc, i) => {
    const e = ends[i], dx = e.x - F.x, dy = e.y - F.y, dir = Math.sign(dx) || (i % 2 ? 1 : -1), tilt = i % 2 ? 0.06 : 0.1;
    const via = [{ x: F.x + dx * tilt, y: F.y + dy * 0.3 }, { x: F.x + dx * (0.44 + (i % 2) * 0.06), y: F.y + dy * 0.7 }, { x: F.x + dx * 0.86, y: F.y + dy * 0.94 }];
    const arm = spline([F, ...via, { x: e.x - dir * 4, y: e.y + 4 }], 5);
    const ed = taper(arm, wide ? 3.0 : 2.2, wide ? 1.0 : 0.8, wide ? 44 : 36);
    return add({ id: `branch-${svc.key}`, kind: 'branch', key: svc.key, parent: trunkIdx, c: arm, edges: ed.edges, hatch: ed.hatch, end: { x: e.x, y: e.y } });
  });

  // -- smaller branches: twigs that leave the trunk and each branch
  const twigAt = (parent, fracs, lens) => {
    const c = stems[parent].c;
    fracs.forEach((f, k) => {
      const s = c.L * f, i = indexAtLen(c, s), p = c.pts[i], side = k % 2 ? 1 : -1;
      const ang = tangentAt(c, i) + side * (0.95 + rand() * 0.25), len = lens * (0.8 + rand() * 0.5), dx = Math.cos(ang), dy = Math.sin(ang);
      const tp = [p, { x: p.x + dx * len * 0.45, y: p.y + dy * len * 0.45 - 3 }, { x: p.x + dx * len, y: p.y + dy * len - len * 0.12 }];
      const box = { x1: Math.min(...tp.map((q) => q.x)) - 8, x2: Math.max(...tp.map((q) => q.x)) + 8, y1: Math.min(...tp.map((q) => q.y)) - 8, y2: Math.max(...tp.map((q) => q.y)) + 8 };
      if (box.x1 < bounds.x1 || box.x2 > bounds.x2 || box.y1 < bounds.y1 || box.y2 > bounds.y2 || reserved.some((r) => overlap(box, r))) return;
      const tc = spline(tp, 4), ed = taper(tc, wide ? 1.2 : 0.9, 0.3, 999);
      add({ id: `twig${stems.length}`, kind: 'twig', parent, at: r1(s), c: tc, edges: ed.edges, hatch: '' });
    });
  };
  twigAt(trunkIdx, [0.22, 0.46, 0.7], wide ? 60 : 34);
  branchIdx.forEach((bi) => twigAt(bi, [0.2, 0.36, 0.52, 0.68, 0.82], wide ? 74 : 40));

  // -- leaves. Drawn from a small pool of shapes (a few sizes and variants per kind), reused with <use>, so the page stays light.
  const POOL = new Map();
  const classes = wide ? [18, 26, 36, 48] : [14, 20, 28, 38];
  const poolShape = (kind, L) => {
    const cl = classes.reduce((a, b) => (Math.abs(b - L) < Math.abs(a - L) ? b : a)), v = Math.floor(rand() * 2), key = `${kind}-${cl}-${v}`;
    if (!POOL.has(key)) POOL.set(key, leaf(cl, kind, rng(cl * 31 + v * 7 + (kind === 'slender' ? 5 : 1))));
    return { key, k: r1(L / cl) };
  };
  const avoid = reserved.map((r) => ({ x: r.x1, y: r.y1, w: r.x2 - r.x1, h: r.y2 - r.y1 }));
  const kindOf = (svc) => (svc.motif === 'blossom' ? 'slender' : 'broad');
  stems.forEach((st, si) => {
    if (st.kind === 'root') return;
    const svc = st.kind === 'branch' ? services.find((x) => x.key === st.key) : null;
    const kind = svc ? kindOf(svc) : 'broad';
    const opts = st.kind === 'trunk' ? { from: 26, to: st.c.L - 34, gap: wide ? [34, 46] : [30, 40], sizes: wide ? [46, 38] : [30, 24], spread: [48, 66] }
      : st.kind === 'branch' ? { from: 52, to: st.c.L - 12, gap: wide ? [36, 50] : [28, 38], sizes: wide ? [50, 30] : [30, 20], spread: [44, 62], bloomEvery: kind === 'slender' ? 5 : 0, budEvery: 5 }
        : { from: 8, to: st.c.L - 2, gap: wide ? [22, 30] : [18, 24], sizes: wide ? [36, 26] : [22, 16], spread: [44, 60] };
    const made = scatter(st.c, si, { ...opts, kind, avoid, bounds, rand });
    made.forEach((it) => { if (it.type === 'leaf') it.pool = poolShape(kind, it.shape.L); });
    items.push(...made);
  });
  // terminal flourish at each branch tip, and a bud at the top of the trunk's fork
  branchIdx.forEach((bi, i) => {
    const st = stems[bi], e = st.c.pts[st.c.pts.length - 1], ta = deg(tangentAt(st.c, st.c.pts.length - 1));
    if (kindOf(services[i]) === 'slender') items.push({ stem: bi, s: r1(st.c.L), type: 'bloom', x: r1(e.x), y: r1(e.y), a: r1(rand() * 40 - 20), fold: 0, shape: blossom(wide ? 11 : 8, rand) });
    else { const sh = leaf(wide ? 30 : 20, 'broad', rand); items.push({ stem: bi, s: r1(st.c.L), type: 'leaf', x: r1(e.x), y: r1(e.y), a: r1(ta), fold: -35, shape: sh, pool: poolShape('broad', sh.L) }); }
  });
  items.sort((a, b) => a.stem - b.stem || a.s - b.s);

  // -- timing (seconds): roots, then the trunk, then the branches, then twigs. Items and words follow the stem that carries them.
  const T = { rootStart: 0.1, rootDur: 0.9, trunkStart: 0.45, trunkDur: 1.25, branchStart: 1.6, branchDur: 1.7 };
  stems.forEach((st, si) => {
    if (st.kind === 'root') { st.t = r1(T.rootStart + (si % 3) * 0.08); st.d = T.rootDur; }
    else if (st.kind === 'trunk') { st.t = T.trunkStart; st.d = T.trunkDur; }
    else if (st.kind === 'branch') { st.t = T.branchStart; st.d = T.branchDur; }
  });
  stems.forEach((st) => { if (st.kind === 'twig') { const p = stems[st.parent]; st.t = r1(p.t + p.d * (st.at / p.c.L) + 0.1); st.d = 0.85; } });
  const reachTime = (si, s) => { const st = stems[si]; return st.t + st.d * Math.pow(Math.min(1, s / (st.c.L || 1)), 0.9); };
  items.forEach((it) => { it.t = r1(reachTime(it.stem, it.s) + 0.05); });

  // -- words: each placed beside a leaf tip if one is free, otherwise in clear space beside the stem
  const placed = [], leafBoxes = items.filter((i) => i.type === 'leaf' || i.type === 'bud').map((it) => ({ it, box: leafBox(it) }));
  const fine = (box, ignore) => box.x1 >= bounds.x1 + 2 && box.x2 <= bounds.x2 - 2 && box.y1 >= bounds.y1 && box.y2 <= bounds.y2
    && !reserved.some((r) => overlap(box, r)) && !placed.some((p) => overlap(box, p.box)) && !near(stemPts, box, 4)
    && !leafBoxes.some((l) => l.it !== ignore && overlap(box, l.box));
  const family = (list) => list.flatMap((si) => [si, ...stems.map((q, k) => (q.kind === 'twig' && q.parent === si ? k : -1)).filter((k) => k >= 0)]);
  const putWord = (text, group, stemIdxs0, f, sideHint) => {
    const stemIdxs = family(stemIdxs0), cand = [];
    // beside leaf tips on those stems
    for (const l of leafBoxes.filter((q) => stemIdxs.includes(q.it.stem) && q.it.type === 'leaf')) {
      const a = (l.it.a * Math.PI) / 180, Lf = l.it.shape.L, c = Math.cos(a);
      if (Math.abs(c) < 0.3) continue;
      const sg = c > 0 ? 1 : -1, tip = { x: l.it.x + Math.cos(a) * Lf, y: l.it.y + Math.sin(a) * Lf };
      const x = tip.x + sg * 15, y = tip.y + 4 + Math.sin(a) * 4, anchor = sg > 0 ? 'start' : 'end';
      const st = stems[l.it.stem];
      cand.push({ x, y, anchor, from: tip, rank: Math.abs(l.it.s / st.c.L - f), ignore: l.it, leaf: l.it });
    }
    // clear space beside the stem
    for (const si of stemIdxs0) {
      const c = stems[si].c;
      for (const df of [0, -0.05, 0.05, -0.1, 0.1, -0.16, 0.16, -0.24, 0.24]) for (const d of [30, 46, 64, 84, 108]) for (const sg of [sideHint, -sideHint]) {
        const s = c.L * Math.min(0.97, Math.max(0.03, f + df)), i = indexAtLen(c, s), p = c.pts[i], ta = tangentAt(c, i);
        const nx = -Math.sin(ta) * sg, ny = Math.cos(ta) * sg, q = { x: p.x + nx * d, y: p.y + ny * d };
        const anchor = nx >= 0 ? 'start' : 'end';
        cand.push({ x: q.x + (nx >= 0 ? 3 : -3), y: q.y + 4, anchor, from: { x: p.x + nx * 5, y: p.y + ny * 5 }, rank: 2 + Math.abs(df) * 2 + d / 200, si, s });
      }
    }
    cand.sort((a, b) => a.rank - b.rank);
    for (const c of cand) {
      const box = textBox(text, fs, c.x, c.y, c.anchor);
      if (!fine(box, c.ignore)) continue;
      const rot = r1(Math.max(-5, Math.min(5, (c.from.y - c.y) * 0.12 + (rand() - 0.5) * 4)));
      const sx = c.anchor === 'start' ? c.x - 2 : c.x + 2, sy = c.y - fs * 0.3;
      const leader = `M${r1(c.from.x)} ${r1(c.from.y)}Q${r1((c.from.x + sx) / 2)} ${r1(c.from.y + (sy - c.from.y) * 0.2 + 2)} ${r1(sx)} ${r1(sy)}`;
      const stemI = c.leaf ? c.leaf.stem : c.si, when = c.leaf ? c.leaf.t : reachTime(c.si, c.s);
      const note = { text, group, x: r1(c.x), y: r1(c.y), anchor: c.anchor, rot, leader, t: r1(when + 0.5), box };
      placed.push(note); notes.push(note); return true;
    }
    return false;
  };
  const dropped = [];
  const spread = (words, group, stemIdxs, f0, f1, hint) => words.forEach((w, i) => {
    const f = lerp(f0, f1, (i + 0.5) / words.length);
    if (putWord(w, group, stemIdxs, f, i % 2 ? -hint : hint)) return;
    // nothing free near its place: look anywhere along the branch
    if ([0.5, 0.35, 0.65, 0.22, 0.8, 0.9, 0.12].some((g) => putWord(w, group, stemIdxs, g, hint) || putWord(w, group, stemIdxs, g, -hint))) return;
    dropped.push(w);
  });
  // shared values: the first two beside the roots' stem, the rest up the trunk
  const sh = [...shared];
  const [onRoot, onTrunk] = [sh.slice(0, 2), sh.slice(2)];
  spread(onRoot, 'shared', [mainRootIdx[1], mainRootIdx[mainRootIdx.length - 2]], 0.45, 0.8, 1);
  spread(onTrunk, 'shared', [trunkIdx], 0.12, 0.92, 1);
  services.forEach((svc, i) => spread(svc.values ?? [], svc.key, [branchIdx[i]], 0.14, 0.96, ends[i].x < cx ? -1 : 1));

  // -- labels: where each business name goes (fractions of the plate, for the HTML link to sit on)
  services.forEach((svc, i) => {
    const e = ends[i], st = stems[branchIdx[i]];
    labels.push({ key: svc.key, side: e.side, x: r1((e.x / W) * 100), y: r1((e.y / H) * 100), t: r1(st.t + st.d - 0.15) });
  });
  const total = Math.max(...items.map((i) => i.t), ...notes.map((n) => n.t), ...labels.map((l) => l.t)) + 1;
  return { mode, width: W, height: H, fs, stems, items, notes, labels, dropped, total: r1(total), pool: Object.fromEntries(POOL) };
}

// ---- markup ------------------------------------------------------------------------------------------------------
const st = (t, d) => `style="--t:${t}s;--d:${d}s"`;
export function heroSvg(data) {
  const { width: W, height: H, stems, items, notes, pool = {}, mode = 'wide' } = data;
  const used = new Set(items.map((i) => i.pool?.key).filter(Boolean));
  // Shapes inside <use> do not see stylesheet rules (Chromium matches them in the <defs>), so these carry their own inline style.
  // The colours are custom properties, which do pass through from the <use>.
  const LO = 'fill:var(--wash);stroke:var(--ink);stroke-width:.9;stroke-linejoin:round', LV = 'fill:none;stroke:var(--ink-2);stroke-width:.55;stroke-linecap:round', LH = 'fill:none;stroke:var(--ink-2);stroke-width:.45;stroke-linecap:round';
  const defs = `<defs>${[...used].map((k) => `<g id="hp-${mode[0]}-${k}"><path style="${LO}" d="${pool[k].outline}"/><path style="${LV}" d="${pool[k].veins}"/>${pool[k].hatch ? `<path style="${LH}" d="${pool[k].hatch}"/>` : ''}</g>`).join('')}</defs>`;
  const byStem = stems.map(() => []);
  items.forEach((it) => byStem[it.stem].push(it));
  const groups = stems.map((s, si) => {
    const parts = s.edges.map((d) => `<path class="hp-stem${s.kind === 'twig' ? ' hp-twig' : ''}" pathLength="1" ${st(s.t, s.d)} d="${d}"/>`);
    if (s.hatch) parts.push(`<path class="hp-hatch" pathLength="1" ${st(s.t, s.d)} d="${s.hatch}"/>`);
    for (const it of byStem[si]) {
      const pos = `translate(${it.x} ${it.y}) rotate(${it.a})`;
      if (it.type === 'bloom') parts.push(`<g transform="${pos}"><g class="hp-item hp-bloom" ${st(it.t, 1.1)}>${it.shape.petals.map((p) => `<g transform="rotate(${p.a})"><path class="lo" d="${p.d}"/><path class="lv" d="${p.rib}"/></g>`).join('')}<path class="lv" d="${it.shape.stamens}"/><circle class="lo" r="${it.shape.centre}"/></g></g>`);
      else if (it.pool) parts.push(`<g transform="${pos}"><g class="hp-item hp-leaf" style="--t:${it.t}s;--d:0.95s;--fold:${it.fold}deg"><use href="#hp-${mode[0]}-${it.pool.key}"${it.pool.k !== 1 ? ` transform="scale(${it.pool.k})"` : ''}/></g></g>`);
      else parts.push(`<g transform="${pos}"><g class="hp-item hp-leaf" style="--t:${it.t}s;--d:0.95s;--fold:${it.fold}deg"><path class="lo" d="${it.shape.outline}"/><path class="lv" d="${it.shape.veins}"/>${it.shape.hatch ? `<path class="lh" d="${it.shape.hatch}"/>` : ''}</g></g>`);
    }
    return `<g class="hp-g hp-${s.kind}"${s.key ? ` data-svc="${esc(s.key)}"` : ''}>${parts.join('')}</g>`;
  }).join('');
  const words = notes.map((n) => `<g class="hp-note" data-group="${esc(n.group)}" style="--t:${n.t}s;--d:0.9s"><path class="hp-leader" d="${n.leader}"/><text x="${n.x}" y="${n.y}" text-anchor="${n.anchor}" transform="rotate(${n.rot} ${n.x} ${n.y})">${esc(n.text)}</text></g>`).join('');
  return `<svg class="hp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${defs}${groups}${words}</svg>`;
}
