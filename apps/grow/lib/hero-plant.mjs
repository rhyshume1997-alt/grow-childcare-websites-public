// The hero plant: one shared stem rises from roots and forks into a branch for each business. The shared stem carries the
// values both businesses share; each branch carries its own. Every value is a leaf: a leaf-shaped label that carries its
// word along its centre vein, turned to follow the leaf, so the word and the leaf are one thing (there are no separate
// handwritten words). Smaller leaves with no words fill the plant out. Pure geometry and markup (no DOM), so Node can test it.
//
// Two compositions are drawn, wide (a landscape plate) and narrow (portrait), and CSS shows the right one. Growth is plain
// CSS animation driven by the --t (delay) and --d (duration) values written into the markup, so it runs once, needs no
// script, and is switched off (the finished plant shows) by prefers-reduced-motion.
import { rng, leaf, blossom } from './botanical.mjs';
import { spline, taper, scatter, indexAtLen, tangentAt } from './spine.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const deg = (r) => (r * 180) / Math.PI;

// fs is the lettering size in plate units. It is drawn at the same size in the markup, so the leaf is sized to hold it.
export const HERO_MODES = {
  wide: { width: 1280, height: 520, fs: 16, trunk: 172, base: 462, nameBox: { w: 340, h: 56 } },
  narrow: { width: 390, height: 700, fs: 13.5, trunk: 240, base: 650, nameBox: { w: 170, h: 66 } },
};

const MAX_TILT = 76; // degrees: steeper lettering is hard to read, so no value leaf leans further than this
const textWidth = (text, fs) => text.length * fs * 0.46;
// three circles along a leaf's axis stand in for its outline when checking for collisions
const circlesOf = (x, y, aDeg, L) => {
  const a = (aDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  // five circles that follow the leaf's real width (widest about 40% along), plus a pixel of margin
  return [0.12, 0.3, 0.48, 0.66, 0.84].map((u) => ({ x: x + c * L * u, y: y + s * L * u, r: L * 0.165 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.85) + 2.5 }));
};
const circleHitsRect = (c, r, pad = 0) => { const nx = Math.max(r.x1, Math.min(c.x, r.x2)), ny = Math.max(r.y1, Math.min(c.y, r.y2)); return Math.hypot(c.x - nx, c.y - ny) < c.r + pad; };
const circlesHit = (A, B, slack = -3) => A.some((a) => B.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - slack));
const circleNearPoints = (c, pts, pad) => pts.some((p) => Math.hypot(c.x - p.x, c.y - p.y) < c.r + pad);

// where each branch ends. Two businesses: one left, one right, level. Other counts fan out and stagger.
function branchEnds(n, mode) {
  const { width: W } = HERO_MODES[mode], cx = W / 2;
  if (mode === 'wide') {
    if (n === 1) return [{ x: cx, y: 120, side: 'centre' }];
    if (n === 2) return [{ x: cx - 250, y: 112, side: 'left' }, { x: cx + 250, y: 106, side: 'right' }];
    const gap = Math.min(320, 820 / (n - 1));
    return Array.from({ length: n }, (_, i) => { const x = cx + (i - (n - 1) / 2) * gap; return { x, y: i % 2 ? 168 : 88, side: x < cx - 40 ? 'left' : x > cx + 40 ? 'right' : 'centre' }; });
  }
  if (n === 1) return [{ x: cx, y: 170, side: 'centre' }];
  if (n === 2) return [{ x: cx - 112, y: 136, side: 'centre' }, { x: cx + 112, y: 128, side: 'centre' }];
  const gap = Math.min(120, 320 / (n - 1));
  return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * gap, y: i % 2 ? 230 : 136, side: 'centre' }));
}

// the box the printed name needs, so leaves keep clear of it (the name itself is real HTML text)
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
  const stems = [], items = [], words = [], labels = [];
  const stemPts = []; // every sampled point of every stem
  const add = (st) => { stems.push(st); stemPts.push(...st.c.pts); return stems.length - 1; };

  // -- roots: fine hairlines fanning below the stem, each with two rootlets
  const B = { x: cx, y: M.base };
  const rootSpec = wide ? [[-205, 52], [-120, 60], [-48, 50], [52, 50], [128, 60], [212, 54]] : [[-120, 44], [-62, 54], [-22, 44], [24, 44], [66, 54], [124, 46]];
  const roots = [];
  rootSpec.forEach(([dx, dy], i) => {
    const e = { x: cx + dx, y: Math.min(H - 8, B.y + dy + (rand() - 0.5) * 10) };
    const sw = (rand() - 0.5) * (wide ? 26 : 14);
    const c = spline([B, { x: lerp(B.x, e.x, 0.22) + sw * 0.3, y: B.y + 9 + rand() * 4 }, { x: lerp(B.x, e.x, 0.5) + sw, y: lerp(B.y, e.y, 0.45) + 2 }, { x: lerp(B.x, e.x, 0.8) - sw * 0.5, y: lerp(B.y, e.y, 0.82) }, e], 5);
    roots.push({ c, edges: taper(c, 1.5 - i * 0.05, 0.2, 999) });
    [0.45, 0.72].forEach((f, k) => {
      const j = indexAtLen(c, c.L * f), p = c.pts[j], sg = (k + i) % 2 ? 1 : -1, len = (wide ? 34 : 20) * (0.8 + rand() * 0.5);
      const a = tangentAt(c, j) + sg * (0.6 + rand() * 0.35);
      const t = { x: p.x + Math.cos(a) * len, y: Math.min(H - 6, p.y + Math.abs(Math.sin(a)) * len * 0.8 + 4) };
      const rc = spline([p, { x: lerp(p.x, t.x, 0.5), y: lerp(p.y, t.y, 0.5) + 2 }, t], 4);
      roots.push({ c: rc, edges: taper(rc, 0.7, 0.15, 999) });
    });
  });
  roots.forEach((r) => add({ id: 'root', kind: 'root', parent: null, c: r.c, edges: r.edges.edges, hatch: '' }));

  // -- trunk, then one branch per business forking from its top
  const F = { x: cx + (wide ? 2 : 1), y: M.base - M.trunk };
  const trunk = spline([B, { x: cx + 3, y: B.y - M.trunk * 0.3 }, { x: cx - 4, y: B.y - M.trunk * 0.62 }, { x: cx + 2, y: B.y - M.trunk * 0.86 }, F], 6);
  const te = taper(trunk, wide ? 3.4 : 2.7, wide ? 2.5 : 2.0, wide ? 36 : 30);
  const trunkIdx = add({ id: 'trunk', kind: 'trunk', parent: null, c: trunk, edges: te.edges, hatch: te.hatch });
  const ends = branchEnds(services.length, mode);
  const reserved = ends.map((e) => nameRect(e, mode));
  const branchIdx = services.map((svc, i) => {
    const e = ends[i], dx = e.x - F.x, dy = e.y - F.y, dir = Math.sign(dx) || (i % 2 ? 1 : -1), tilt = i % 2 ? 0.06 : 0.1;
    const via = [{ x: F.x + dx * tilt, y: F.y + dy * 0.3 }, { x: F.x + dx * (0.44 + (i % 2) * 0.06), y: F.y + dy * 0.7 }, { x: F.x + dx * 0.86, y: F.y + dy * 0.94 }];
    const arm = spline([F, ...via, { x: e.x - dir * 4, y: e.y + 4 }], 5);
    const ed = taper(arm, wide ? 3.0 : 2.2, wide ? 1.0 : 0.8, wide ? 44 : 36);
    return add({ id: `branch-${svc.key}`, kind: 'branch', key: svc.key, parent: trunkIdx, c: arm, edges: ed.edges, hatch: ed.hatch, end: { x: e.x, y: e.y } });
  });

  // -- timing (seconds): roots, then the trunk, then the branches. Anything on a stem appears as the stem reaches it.
  const T = { rootStart: 0.1, rootDur: 0.9, trunkStart: 0.45, trunkDur: 1.25, branchStart: 1.6, branchDur: 1.7 };
  stems.forEach((st, si) => {
    if (st.kind === 'root') { st.t = r1(T.rootStart + (si % 3) * 0.08); st.d = T.rootDur; }
    else if (st.kind === 'trunk') { st.t = T.trunkStart; st.d = T.trunkDur; }
    else if (st.kind === 'branch') { st.t = T.branchStart; st.d = T.branchDur; }
  });
  const reachTime = (si, s) => { const st = stems[si]; return st.t + st.d * Math.pow(Math.min(1, s / (st.c.L || 1)), 0.9); };

  // -- the value leaves: each word sits along the centre vein of its own leaf, which grows from the stem that carries it.
  const placedCircles = [], placedText = [];
  const textBox = (x, y, aDeg, L, tw) => { const a = (aDeg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a), cx0 = x + c * L * 0.5, cy0 = y + sn * L * 0.5, h = fs * 1.4, W2 = tw * 1.06, hw = Math.abs(c) * W2 / 2 + Math.abs(sn) * h / 2, hh = Math.abs(sn) * W2 / 2 + Math.abs(c) * h / 2; return { x1: cx0 - hw, x2: cx0 + hw, y1: cy0 - hh, y2: cy0 + hh }; };
  const boxHit = (a, b, pad = 2) => a.x1 < b.x2 + pad && a.x2 > b.x1 - pad && a.y1 < b.y2 + pad && a.y2 > b.y1 - pad;
  const dropped = [];
  const wordLeaf = (text, group, si, f, sideHint) => {
    const c = stems[si].c, tw = textWidth(text, fs), L = r1(Math.max(wide ? 72 : 64, tw / 0.74));
    for (const df of [0, -0.04, 0.04, -0.08, 0.08, -0.13, 0.13, -0.2, 0.2, -0.28, 0.28, -0.36, 0.36]) for (const sg of [sideHint, -sideHint]) for (const spread of [56, 46, 66, 38, 76, 30, 86, 22, 94]) {
      const s = c.L * Math.min(0.94, Math.max(0.05, f + df)), i = indexAtLen(c, s), p = c.pts[i], a = deg(tangentAt(c, i)) + sg * spread;
      const tilt = Math.abs(((a + 90) % 180 + 180) % 180 - 90); // how far the lettering leans from horizontal, whichever way it is flipped
      if (tilt > MAX_TILT) continue;
      const circ = circlesOf(p.x, p.y, a, L);
      const inside = circ.every((q) => q.x - q.r > bounds.x1 && q.x + q.r < bounds.x2 && q.y - q.r > bounds.y1 && q.y + q.r < bounds.y2);
      if (!inside) continue;
      if (circ.some((q) => reserved.some((r) => circleHitsRect(q, r, 4)))) continue;
      if (placedCircles.some((o) => circlesHit(circ, o))) continue;
      const tb = textBox(p.x, p.y, a, L, tw); if (placedText.some((o) => boxHit(tb, o))) continue; if (reserved.some((r) => boxHit(tb, r))) continue;
      const others = stemPts.filter((q) => !stems[si].c.pts.includes(q));
      if (circ.some((q) => circleNearPoints(q, others, 4))) continue;
      placedCircles.push(circ); placedText.push(tb);
      const shape = leaf(L, 'broad', rand);
      const w = { text, group, stem: si, s: r1(s), x: r1(p.x), y: r1(p.y), a: r1(a), L, fold: r1(-sg * (38 + rand() * 12)), shape, circles: circ, flip: Math.cos((a * Math.PI) / 180) < 0, tw: r1(tw), t: r1(reachTime(si, s) + 0.05) };
      words.push(w); return true;
    }
    return false;
  };
  // the longest words go first, while there is room for their long leaves; each keeps its own place along the stem
  const spread = (list, group, si, f0, f1, hint) => list.map((text, i) => ({ text, f: lerp(f0, f1, (i + 0.5) / list.length), side: i % 2 ? -hint : hint }))
    .sort((a, b) => b.text.length - a.text.length).forEach(({ text, f, side }) => {
      if (wordLeaf(text, group, si, f, side)) return;
      if ([0.5, 0.35, 0.65, 0.22, 0.8, 0.9, 0.12, 0.42, 0.58, 0.72, 0.28].some((g) => wordLeaf(text, group, si, g, side) || wordLeaf(text, group, si, g, -side))) return;
      dropped.push(text);
    });
  // shared values up the trunk (the first two low down, over the roots); each business's own along its branch
  spread(shared, 'shared', trunkIdx, 0.06, 0.88, 1);
  services.forEach((svc, i) => spread(svc.values ?? [], svc.key, branchIdx[i], 0.1, 0.93, ends[i].x < cx ? -1 : 1));

  // -- smaller branches and plain leaves, in whatever room the value leaves leave
  const wordAvoid = placedCircles.flat().map((q) => ({ x: q.x - q.r, y: q.y - q.r, w: q.r * 2, h: q.r * 2 }));
  const avoid = [...reserved.map((r) => ({ x: r.x1, y: r.y1, w: r.x2 - r.x1, h: r.y2 - r.y1 })), ...wordAvoid];
  const clearOfWords = (box) => !placedCircles.some((cs) => cs.some((q) => circleHitsRect(q, box, 2)));
  const twigAt = (parent, fracs, lens) => {
    const c = stems[parent].c;
    fracs.forEach((f, k) => {
      const s = c.L * f, i = indexAtLen(c, s), p = c.pts[i], side = k % 2 ? 1 : -1;
      const ang = tangentAt(c, i) + side * (0.95 + rand() * 0.25), len = lens * (0.8 + rand() * 0.5), dx = Math.cos(ang), dy = Math.sin(ang);
      const tp = [p, { x: p.x + dx * len * 0.45, y: p.y + dy * len * 0.45 - 3 }, { x: p.x + dx * len, y: p.y + dy * len - len * 0.12 }];
      const box = { x1: Math.min(...tp.map((q) => q.x)) - 8, x2: Math.max(...tp.map((q) => q.x)) + 8, y1: Math.min(...tp.map((q) => q.y)) - 8, y2: Math.max(...tp.map((q) => q.y)) + 8 };
      if (box.x1 < bounds.x1 || box.x2 > bounds.x2 || box.y1 < bounds.y1 || box.y2 > bounds.y2 || reserved.some((r) => box.x1 < r.x2 && box.x2 > r.x1 && box.y1 < r.y2 && box.y2 > r.y1) || !clearOfWords(box)) return;
      const tc = spline(tp, 4), ed = taper(tc, wide ? 1.2 : 0.9, 0.3, 999);
      const idx = add({ id: `twig${stems.length}`, kind: 'twig', parent, at: r1(s), c: tc, edges: ed.edges, hatch: '' });
      const ps = stems[parent]; stems[idx].t = r1(ps.t + ps.d * (s / ps.c.L) + 0.1); stems[idx].d = 0.85;
    });
  };
  twigAt(trunkIdx, [0.3, 0.6, 0.84], wide ? 44 : 26);
  branchIdx.forEach((bi) => twigAt(bi, [0.16, 0.32, 0.5, 0.68, 0.84], wide ? 50 : 28));

  // -- POOL of shapes for the small plain leaves, reused with <use>, so the page stays light
  const POOL = new Map();
  const classes = wide ? [14, 20, 28] : [11, 16, 22];
  const poolShape = (kind, L) => {
    const cl = classes.reduce((a, b) => (Math.abs(b - L) < Math.abs(a - L) ? b : a)), v = Math.floor(rand() * 2), key = `${kind}-${cl}-${v}`;
    if (!POOL.has(key)) POOL.set(key, leaf(cl, kind, rng(cl * 31 + v * 7 + (kind === 'slender' ? 5 : 1))));
    return { key, k: r1(L / cl) };
  };
  const kindOf = (svc) => (svc.motif === 'blossom' ? 'slender' : 'broad');
  stems.forEach((st, si) => {
    if (st.kind === 'root') return;
    const svc = st.kind === 'branch' ? services.find((x) => x.key === st.key) : null, kind = svc ? kindOf(svc) : 'broad';
    const opts = st.kind === 'trunk' ? { from: 24, to: st.c.L - 30, gap: wide ? [44, 60] : [34, 46], sizes: wide ? [26, 22] : [20, 16], spread: [48, 66] }
      : st.kind === 'branch' ? { from: 40, to: st.c.L - 12, gap: wide ? [46, 62] : [34, 46], sizes: wide ? [28, 20] : [20, 15], spread: [44, 62] }
        : { from: 8, to: st.c.L - 2, gap: wide ? [24, 32] : [18, 24], sizes: wide ? [24, 18] : [16, 12], spread: [44, 60] };
    const made = scatter(st.c, si, { ...opts, kind, avoid, bounds, rand });
    made.forEach((it) => { if (it.type === 'leaf') { it.pool = poolShape(kind, it.shape.L); it.t = r1(reachTime(si, it.s) + 0.05); items.push(it); } });
  });
  // terminal flourish at each branch tip
  branchIdx.forEach((bi, i) => {
    const st = stems[bi], e = st.c.pts[st.c.pts.length - 1], ta = deg(tangentAt(st.c, st.c.pts.length - 1)), t = r1(reachTime(bi, st.c.L) + 0.05);
    if (kindOf(services[i]) === 'slender') items.push({ stem: bi, s: r1(st.c.L), type: 'bloom', x: r1(e.x), y: r1(e.y), a: r1(rand() * 40 - 20), fold: 0, shape: blossom(wide ? 11 : 8, rand), t });
    else { const sh = leaf(wide ? 24 : 18, 'broad', rand); items.push({ stem: bi, s: r1(st.c.L), type: 'leaf', x: r1(e.x), y: r1(e.y), a: r1(ta), fold: -35, shape: sh, pool: poolShape('broad', sh.L), t }); }
  });
  items.sort((a, b) => a.stem - b.stem || a.s - b.s);

  // -- labels: where each business name goes (fractions of the plate, for the HTML link to sit on)
  services.forEach((svc, i) => {
    const e = ends[i], st = stems[branchIdx[i]];
    labels.push({ key: svc.key, side: e.side, x: r1((e.x / W) * 100), y: r1((e.y / H) * 100), t: r1(st.t + st.d - 0.15) });
  });
  const total = Math.max(...items.map((i) => i.t), ...words.map((n) => n.t + 0.95), ...labels.map((l) => l.t)) + 0.8;
  return { mode, width: W, height: H, fs, stems, items, words, labels, dropped, total: r1(total), pool: Object.fromEntries(POOL) };
}

// ---- markup ------------------------------------------------------------------------------------------------------
const st = (t, d) => `style="--t:${t}s;--d:${d}s"`;
export function heroSvg(data) {
  const { width: W, height: H, stems, items, words, pool = {}, mode = 'wide', fs } = data;
  const used = new Set(items.map((i) => i.pool?.key).filter(Boolean));
  // Shapes inside <use> do not see stylesheet rules (Chromium matches them in the <defs>), so these carry their own inline style.
  // The colours are custom properties, which do pass through from the <use>.
  const LO = 'fill:var(--wash);stroke:var(--ink);stroke-width:.9;stroke-linejoin:round', LV = 'fill:none;stroke:var(--ink-2);stroke-width:.55;stroke-linecap:round', LH = 'fill:none;stroke:var(--ink-2);stroke-width:.45;stroke-linecap:round';
  const defs = `<defs>${[...used].map((k) => `<g id="hp-${mode[0]}-${k}"><path style="${LO}" d="${pool[k].outline}"/><path style="${LV}" d="${pool[k].veins}"/>${pool[k].hatch ? `<path style="${LH}" d="${pool[k].hatch}"/>` : ''}</g>`).join('')}</defs>`;
  const byStem = stems.map(() => []);
  items.forEach((it) => byStem[it.stem].push(it));
  const wordsByStem = stems.map(() => []);
  words.forEach((w) => wordsByStem[w.stem].push(w));
  const groups = stems.map((s, si) => {
    const parts = s.edges.map((d) => `<path class="hp-stem${s.kind === 'twig' ? ' hp-twig' : ''}" pathLength="1" ${st(s.t, s.d)} d="${d}"/>`);
    if (s.hatch) parts.push(`<path class="hp-hatch" pathLength="1" ${st(s.t, s.d)} d="${s.hatch}"/>`);
    for (const it of byStem[si]) {
      const pos = `translate(${it.x} ${it.y}) rotate(${it.a})`;
      if (it.type === 'bloom') parts.push(`<g transform="${pos}"><g class="hp-item hp-bloom" ${st(it.t, 1.1)}>${it.shape.petals.map((p) => `<g transform="rotate(${p.a})"><path class="lo" d="${p.d}"/><path class="lv" d="${p.rib}"/></g>`).join('')}<path class="lv" d="${it.shape.stamens}"/><circle class="lo" r="${it.shape.centre}"/></g></g>`);
      else parts.push(`<g transform="${pos}"><g class="hp-item hp-leaf" style="--t:${it.t}s;--d:0.95s;--fold:${it.fold}deg"><use href="#hp-${mode[0]}-${it.pool.key}"${it.pool.k !== 1 ? ` transform="scale(${it.pool.k})"` : ''}/></g></g>`);
    }
    // a value leaf: leaf outline with an inner contour, the centre vein broken where the word sits, and the word along it
    for (const w of wordsByStem[si]) {
      const L = w.L, vein = `M0 0L${r1(L * 0.1)} 0M${r1(L * 0.9)} 0L${r1(L * 0.97)} 0`;
      parts.push(`<g transform="translate(${w.x} ${w.y}) rotate(${w.a})"><g class="hp-item hp-leaf hp-word" data-group="${esc(w.group)}" style="--t:${w.t}s;--d:0.95s;--fold:${w.fold}deg"><path class="lo" d="${w.shape.outline}"/><path class="lv" d="${w.shape.outline}" transform="translate(${r1(L * 0.06)} 0) scale(0.88 0.6)"/><path class="lv" d="${vein}"/><text transform="translate(${r1(L / 2)} 0)${w.flip ? ' rotate(180)' : ''}" y="${r1(fs * 0.3)}" text-anchor="middle" textLength="${w.tw}" lengthAdjust="spacing" style="font-size:${fs}px">${esc(w.text)}</text></g></g>`);
    }
    return `<g class="hp-g hp-${s.kind}"${s.key ? ` data-svc="${esc(s.key)}"` : ''}>${parts.join('')}</g>`;
  }).join('');
  return `<svg class="hp-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${defs}${groups}</svg>`;
}
