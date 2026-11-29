/**
 * TeamLanyardRail
 *
 * Original component: "Team Lanyard Rail" by DHxWhy, published on 21st.dev
 *   https://21st.dev/@dhxwhy/components/team-lanyard-rail
 * Licence: MIT. Copyright (c) DHxWhy.
 * The licence was checked by the project owner on the component's 21st.dev page (2026-11-29). The licence covers the
 * component code only. It does not cover the demonstration photographs or the demonstration names that came with it,
 * and none of those are used here. See apps/cass/THIRD-PARTY-NOTICES.md.
 *
 * MIT licence
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * Changes made for Clarkston After School Service (CASS). The physics, pointer and keyboard code is the original's.
 *   - Removed the generated QR code, the barcode and the 9 digit ID number from the badge faces.
 *   - Removed autoplay (automatic flipping) and the swing that played on load.
 *   - Removed the heading, eyebrow and action props. The page supplies its own heading.
 *   - Badge text is larger, with a floor of 12px, and the badge is larger and slightly taller (104:62, was 96:62), so it
 *     stays readable on a phone.
 *   - The portrait is optional. Without one the badge shows a plain silhouette. A footnote line replaces the barcode.
 *   - The caption uses a comma, not an em dash. The hint text says "tap", not "click".
 *   - Tailwind classes and shadcn colour tokens are ported to plain CSS (lanyard.css) and mapped to the CASS palette.
 *   - Before it has measured itself (on the server and the first client render) it renders an empty section, so the page
 *     never shows stacked badges and nothing shifts when it starts. The contact list sits outside it, in the page.
 *   - The edge fade on the carousel is narrow (1rem, was 3rem), so on a phone the centre badge is prominent and its
 *     neighbours are clearly partly visible.
 *   - On touch and narrow screens the carousel is a native scroll-snap scroller (LanyardCarousel.tsx), not the original's
 *     pointer tracking and spring simulation, which lagged and swiped unreliably on a phone (measured, see DESIGN-NOTES.md).
 *     The browser owns the horizontal against vertical decision, there is no pull physics on touch, and the swing is a
 *     compositor animation using the original's pendulum constants. The desktop rail keeps the original simulation.
 *   - The badge, strap, clip, geometry and type pieces that both modes use are in lanyard-shared.tsx, moved unchanged.
 *   - In the carousel the middle badge faces front from the start, tapping it turns it over, and tapping a neighbour
 *     brings it to the middle. The carousel has its own caption ("Swipe...").
 *   - Carousel dots are real 44px targets. Contact links can carry data attributes for analytics.
 *   - The badge button has no aria-label. Its name comes from the face that is showing, and the other face is hidden from
 *     assistive technology, so the name is always what is printed on the badge (WCAG 2.5.3) and the front and back are
 *     never read together.
 */
import * as React from "react";
import "./lanyard.css";
import {
  BadgeFaces, ClipAssembly, StrapAssembly, LinkIcon, DESIGN_W, DROPS, EM, MAX_W, METAL, MIN_RAIL_W, PERSPECTIVE, PLASTIC, RATIO, REST_Y, REST_Z, SWING_DAMP, SWING_K, LAG, TONES, clamp, geometry,
  type Geo, type LanyardLink, type LanyardMember, type TeamLanyardRailLabels,
} from "./lanyard-shared";
import { LanyardCarousel, type CarouselApi } from "./LanyardCarousel";
export type { LanyardLink, LanyardMember, TeamLanyardRailLabels };

export interface TeamLanyardRailProps extends React.ComponentProps<"section"> {
  items: LanyardMember[];
  /** Accessible name of the rail. */
  label?: string;
  /** Shown under the rail while nobody is selected. */
  caption?: string;
  /** Shown instead of the caption on narrow screens, where the badges are swiped. */
  captionCarousel?: string;
  /** Badge facing the front (controlled). */
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Badge turned to its back (controlled). */
  flipped?: number | null;
  onFlippedChange?: (index: number | null) => void;
  labels?: TeamLanyardRailLabels;
}

const RAIL_PITCH_MIN = 1.16;
const RAIL_PITCH_MAX = 1.62;
const CAROUSEL_PITCH = 1.2; // tried 1.08: neighbours overlapped at rest and the collision code never settled (animation loop never stopped)
const GAP = 0.07;
const REEL_K = 220;
const REEL_ZETA = 0.5;
const DEFAULT_LABELS: TeamLanyardRailLabels = {
  flip: "Tap or press Enter to turn the badge over",
  back: "Tap again or press Esc to turn it back",
  show: "Show",
};


function soft(distance: number, max: number) {
  const knee = max * 0.75;
  if (distance <= knee) return distance;
  return knee + (max - knee) * (1 - Math.exp(-(distance - knee) / (max - knee)));
}

function layoutTargets(width: number, W: number, carousel: boolean, center: number | null, count: number) {
  if (!carousel) {
    const pitch = clamp((width - 40 - W * 0.6) / Math.max(1, count), W * RAIL_PITCH_MIN, W * RAIL_PITCH_MAX);
    const start = width / 2 - (pitch * (count - 1)) / 2;
    return { xs: Array.from({ length: count }, (_, i) => start + i * pitch), total: 0 };
  }
  const pitch = W * CAROUSEL_PITCH;
  const total = pitch * count;
  const cyclic = count > 2 && total >= width + W * 2;
  const c = center ?? 0;
  const xs = Array.from({ length: count }, (_, i) => {
    let k = i - c;
    if (cyclic) {
      k = ((k % count) + count) % count;
      if (k >= count / 2) k -= count;
    }
    return width / 2 + k * pitch;
  });
  return { xs, total: cyclic ? total : 0 };
}

type Sim = {
  x: number[]; vx: number[]; px: number[]; tx: number[];
  sw: number[]; vsw: number[]; beta: number[];
  ry: number[]; vry: number[]; tr: number[];
  rz: number[]; vrz: number[]; tz: number[];
  lift: number[]; vlift: number[]; tl: number[];
  pop: number[]; vpop: number[]; tp: number[];
  st: number[]; vst: number[];
  drag: number; grab: number; pull: number; free: number; last: number; raf: number; carousel: boolean | null;
};

function emptySim(): Sim {
  return {
    x: [], vx: [], px: [], tx: [], sw: [], vsw: [], beta: [], ry: [], vry: [], tr: [], rz: [], vrz: [], tz: [],
    lift: [], vlift: [], tl: [], pop: [], vpop: [], tp: [], st: [], vst: [],
    drag: -1, grab: 0, pull: -1, free: 0, last: 0, raf: 0, carousel: null,
  };
}

function spring(value: number[], velocity: number[], target: number, i: number, k: number, zeta: number, h: number) {
  const v = velocity[i] ?? 0;
  const x = value[i] ?? 0;
  const next = v + (-k * (x - target) - 2 * zeta * Math.sqrt(k) * v) * h;
  velocity[i] = next;
  value[i] = x + next * h;
}

function badgeWidth(s: Sim, W: number, i: number) {
  return W * (1 + 0.08 * (s.pop[i] ?? 0));
}

function minGap(s: Sim, W: number, a: number, b: number) {
  return (badgeWidth(s, W, a) + badgeWidth(s, W, b)) / 2 + W * GAP;
}

function stops(s: Sim, W: number, width: number, count: number) {
  return [W * 0.32 + badgeWidth(s, W, 0) / 2, width - W * 0.32 - badgeWidth(s, W, count - 1) / 2] as const;
}

type EdgeGeometry = { W: number; H: number; pivotY: number; clipTops: number[]; cardTops: number[] };

function cardEdge(s: Sim, g: EdgeGeometry, i: number, side: 1 | -1) {
  const theta = ((s.sw[i] ?? 0) * Math.PI) / 180;
  const psi = (((s.beta[i] ?? 0) + (s.rz[i] ?? 0)) * Math.PI) / 180;
  const scale = 1 + 0.08 * (s.pop[i] ?? 0);
  const clipDepth = (g.clipTops[i] ?? 0) + (s.st[i] ?? 0) - 4 * (s.lift[i] ?? 0) - g.pivotY;
  const offset = (g.cardTops[i] ?? 0) - (g.clipTops[i] ?? 0);
  const cx = (s.x[i] ?? 0) - clipDepth * Math.sin(theta);
  const half = (g.W / 2) * scale * Math.cos(psi) * side;
  return [
    cx + half - offset * scale * Math.sin(psi),
    cx + half - (offset + g.H) * scale * Math.sin(psi),
    clipDepth + offset * scale,
    clipDepth + (offset + g.H) * scale,
  ] as const;
}

export function TeamLanyardRail({
  items,
  label,
  caption,
  captionCarousel,
  active: activeProp,
  onActiveChange,
  flipped: flippedProp,
  onFlippedChange,
  labels = DEFAULT_LABELS,
  className,
  ...rest
}: TeamLanyardRailProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const count = items.length;
  const stageRef = React.useRef(null as HTMLDivElement | null);
  const slots = React.useRef([] as (HTMLDivElement | null)[]);
  const swings = React.useRef([] as (HTMLSpanElement | null)[]);
  const straps = React.useRef([] as (HTMLSpanElement | null)[]);
  const cords = React.useRef([] as (HTMLSpanElement | null)[]);
  const hangs = React.useRef([] as (HTMLSpanElement | null)[]);
  const buttons = React.useRef([] as (HTMLButtonElement | null)[]);
  const flips = React.useRef([] as (HTMLSpanElement | null)[]);
  const shadows = React.useRef([] as (HTMLSpanElement | null)[]);
  const linkLayers = React.useRef([] as (HTMLDivElement | null)[]);
  const sim = React.useRef(emptySim());
  const [size, setSize] = React.useState({ width: 0, W: MAX_W, carousel: false });
  const [innerActive, setInnerActive] = React.useState(null as number | null);
  const [innerFlipped, setInnerFlipped] = React.useState(null as number | null);
  const [focusIndex, setFocusIndex] = React.useState(0);
  const [reduced, setReduced] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  React.useLayoutEffect(() => { setMounted(true); }, []);
  const pendingOpen = React.useRef(-1);
  const pointer = React.useRef({ id: -1, index: -1, x: 0, y: 0, mode: "", kind: "", lastX: 0, lastY: 0, lastT: 0, v: 0, swipe: 0, angle: 0, hoverX: 0, hoverT: 0, hoverHit: -1 });
  const valid = (value: number | null | undefined) => (value === null || value === undefined || value < 0 || value >= count ? null : value);
  const active = valid(activeProp !== undefined ? activeProp : innerActive);
  const flipped = valid(flippedProp !== undefined ? flippedProp : innerFlipped);
  const geo = React.useMemo(() => geometry(size.W, items), [size.W, items]);
  const live = React.useRef({ active, flipped, size, geo, reduced, count, carouselIndex: 0, cyclic: false, activeControlled: false, flippedControlled: false });
  live.current = { ...live.current, active, flipped, size, geo, reduced, count, activeControlled: activeProp !== undefined, flippedControlled: flippedProp !== undefined };
  const callbacks = React.useRef({ onActiveChange, onFlippedChange });
  callbacks.current = { onActiveChange, onFlippedChange };

  const setActive = React.useCallback((index: number | null) => {
    const L = live.current;
    if (L.active === index) return;
    L.active = index;
    if (index !== null) L.carouselIndex = index;
    if (!L.activeControlled) setInnerActive(index);
    callbacks.current.onActiveChange?.(index);
  }, []);

  const setFlipped = React.useCallback((index: number | null) => {
    const L = live.current;
    if (L.flipped === index) return;
    const old = L.flipped;
    // the contact links unmount with the back face: keep keyboard focus on the badge instead of dropping it to <body>
    const carouselLinks = stageRef.current?.querySelector(`[data-lanyard="${old}"] [data-links]`);
    if (old !== null && (linkLayers.current[old]?.contains(document.activeElement) || carouselLinks?.contains(document.activeElement))) buttons.current[old]?.focus({ preventScroll: true });
    L.flipped = index;
    if (!L.flippedControlled) setInnerFlipped(index);
    callbacks.current.onFlippedChange?.(index);
  }, []);

  // Touch and narrow screens use LanyardCarousel (a native scroll-snap scroller). It reports the badge in the middle. When the
  // middle badge changes, a badge that was turned over turns back.
  const carouselApi = React.useRef(null as CarouselApi | null);
  const handleCentre = React.useCallback((index: number) => {
    setActive(index);
    if (live.current.flipped !== null && live.current.flipped !== index) setFlipped(null);
  }, [setActive, setFlipped]);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (width: number) => {
      const n = Math.max(1, live.current.count);
      const railW = Math.min(MAX_W, (width - 40) / (n * RAIL_PITCH_MIN + 0.4));
      const carousel = railW < MIN_RAIL_W;
      const W = Math.round((carousel ? clamp(width * 0.46, 150, 184) : railW) * 4) / 4;
      setSize((old) => (Math.abs(old.width - width) < 0.5 && old.carousel === carousel && old.W === W ? old : { width, W, carousel }));
    };
    measure(stage.clientWidth);
    const observer = new ResizeObserver((entries) => { const box = entries[0]; if (box) measure(box.contentRect.width); });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [count, mounted]);

  const paint = React.useCallback((i: number) => {
    const s = sim.current;
    const g = live.current.geo;
    const slot = slots.current[i];
    if (!slot) return;
    slot.style.transform = `translate3d(${((s.x[i] ?? 0) - g.W / 2).toFixed(2)}px,0,0)`;
    const sw = s.sw[i] ?? 0;
    const swing = swings.current[i];
    if (swing) swing.style.transform = `rotate(${sw.toFixed(3)}deg)`;
    const st = s.st[i] ?? 0;
    straps.current[i]?.style.setProperty("--stretch", `${st.toFixed(2)}px`);
    const cord = cords.current[i];
    if (cord) cord.style.transform = `scaleY(${Math.max(0.12, (g.cordRest + st) / g.cordRest).toFixed(4)})`;
    const lift = s.lift[i] ?? 0;
    const pop = s.pop[i] ?? 0;
    const hang = hangs.current[i];
    if (hang) hang.style.transform = `translate3d(0,${(st - 4 * lift).toFixed(2)}px,0) rotate(${((s.beta[i] ?? 0) - sw + (s.rz[i] ?? 0)).toFixed(3)}deg) scale(${(1 + 0.08 * pop).toFixed(4)})`;
    const ry = s.ry[i] ?? 0;
    const flip = flips.current[i];
    const facing = Math.abs(Math.cos((ry * Math.PI) / 180));
    if (flip) {
      flip.style.transform = `perspective(${PERSPECTIVE}px) rotateY(${ry.toFixed(2)}deg)`;
      flip.style.setProperty("--shade", ((1 - facing) * 0.45).toFixed(3));
      const phi = ((((ry + 90) % 180) + 180) % 180) - 90;
      flip.style.setProperty("--gx", `${(phi * 0.9).toFixed(1)}%`);
    }
    const shadow = shadows.current[i];
    if (shadow) {
      shadow.style.transform = `translate3d(${(g.W * 0.045 + lift * 3 * g.u).toFixed(2)}px,${(g.H * 0.03 + lift * 7 * g.u).toFixed(2)}px,0) scale(${(Math.max(0.12, facing) * (1 + 0.03 * lift + 0.05 * pop)).toFixed(3)},${(1 + 0.03 * lift + 0.05 * pop).toFixed(3)})`;
      shadow.style.opacity = (0.72 + 0.28 * lift).toFixed(3);
    }
    const layer = linkLayers.current[i];
    // shown from 9° off the back, kept through the spring overshoot (±24°) so focused links never blink out
    const on = !!layer && Math.abs(ry - 180) < (layer.style.visibility === "visible" ? 24 : 9);
    if (layer) {
      layer.style.opacity = on ? "1" : "0";
      layer.style.visibility = on ? "visible" : "hidden";
    }
    flip?.style.setProperty("--drawn", on ? "0" : "1");
  }, []);

  const step = React.useCallback((now: number) => {
    const s = sim.current;
    const L = live.current;
    const n = L.count;
    const g = L.geo;
    const { width, carousel } = L.size;
    const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 1 / 60;
    s.last = now;
    // sub-steps of at most ~6 ms keep the springs accurate when frames arrive slowly (60 fps → 3)
    const sub = Math.max(3, Math.ceil(dt / 0.006));
    const h = dt / sub;
    let busy = false;
    for (let k = 0; k < sub; k++) {
      for (let i = 0; i < n; i++) {
        const before = s.vx[i] ?? 0;
        if (i !== s.drag) {
          const restoring = now > s.free;
          const ax = restoring ? -130 * ((s.x[i] ?? 0) - (s.tx[i] ?? 0)) - 2 * Math.sqrt(130) * 0.86 * before : -3.2 * before;
          s.vx[i] = before + ax * h;
          s.x[i] = (s.x[i] ?? 0) + (s.vx[i] ?? 0) * h;
        }
      }
      if (!carousel && n > 0) {
        const [left, right] = stops(s, g.W, width, n);
        if (s.drag >= 0) {
          const d = s.drag;
          for (let j = d - 1; j >= 0; j--) {
            const limit = (s.x[j + 1] ?? 0) - minGap(s, g.W, j, j + 1);
            if ((s.x[j] ?? 0) > limit) { s.x[j] = limit; s.vx[j] = Math.min(s.vx[j] ?? 0, s.vx[j + 1] ?? 0); }
          }
          for (let j = d + 1; j < n; j++) {
            const limit = (s.x[j - 1] ?? 0) + minGap(s, g.W, j - 1, j);
            if ((s.x[j] ?? 0) < limit) { s.x[j] = limit; s.vx[j] = Math.max(s.vx[j] ?? 0, s.vx[j - 1] ?? 0); }
          }
        } else {
          for (let pass = 0; pass < 3; pass++) {
            for (let j = 0; j < n - 1; j++) {
              const a = s.x[j] ?? 0;
              const b = s.x[j + 1] ?? 0;
              const overlap = minGap(s, g.W, j, j + 1) - (b - a);
              if (overlap <= 0) continue;
              s.x[j] = a - overlap / 2;
              s.x[j + 1] = b + overlap / 2;
              const va = s.vx[j] ?? 0;
              const vb = s.vx[j + 1] ?? 0;
              if (va > vb) { const shared = (va + vb) / 2; s.vx[j] = shared; s.vx[j + 1] = shared; }
            }
          }
          if ((s.x[0] ?? 0) < left) { s.x[0] = left; s.vx[0] = Math.abs(s.vx[0] ?? 0) * 0.3; }
          for (let j = 1; j < n; j++) s.x[j] = Math.max(s.x[j] ?? 0, (s.x[j - 1] ?? 0) + minGap(s, g.W, j - 1, j));
          if ((s.x[n - 1] ?? 0) > right) { s.x[n - 1] = right; s.vx[n - 1] = -Math.abs(s.vx[n - 1] ?? 0) * 0.3; }
          for (let j = n - 2; j >= 0; j--) s.x[j] = Math.min(s.x[j] ?? 0, (s.x[j + 1] ?? 0) - minGap(s, g.W, j, j + 1));
        }
      }
      for (let i = 0; i < n; i++) {
        const dv = (s.vx[i] ?? 0) - (s.px[i] ?? 0);
        s.px[i] = s.vx[i] ?? 0;
        if (i !== s.pull) {
          const sw = s.sw[i] ?? 0;
          const vsw = clamp((s.vsw[i] ?? 0) + (g.couple[i] ?? 0.07) * clamp(dv, -900, 900), -90, 90);
          const next = vsw + (-(g.swingK[i] ?? SWING_K) * sw - SWING_DAMP * vsw) * h;
          s.vsw[i] = next;
          s.sw[i] = clamp(sw + next * h, -18, 18);
        }
        s.beta[i] = (s.beta[i] ?? 0) + ((s.sw[i] ?? 0) - (s.beta[i] ?? 0)) * Math.min(1, h / LAG);
        spring(s.ry, s.vry, s.tr[i] ?? 0, i, 170, 0.62, h);
        spring(s.rz, s.vrz, s.tz[i] ?? 0, i, 120, 0.8, h);
        spring(s.lift, s.vlift, s.tl[i] ?? 0, i, 200, 0.75, h);
        spring(s.pop, s.vpop, s.tp[i] ?? 0, i, 160, 0.55, h);
        if (i !== s.pull) {
          spring(s.st, s.vst, 0, i, REEL_K, REEL_ZETA, h);
          s.st[i] = Math.max(-g.cordRest * 0.85, s.st[i] ?? 0);
        }
      }
      for (let a = 0; a < n - 1; a++) {
        const b = a + 1;
        if ((s.x[b] ?? 0) <= (s.x[a] ?? 0)) continue;
        const [aTop, aBottom, aArmTop, aArmBottom] = cardEdge(s, g, a, 1);
        const [bTop, bBottom, bArmTop, bArmBottom] = cardEdge(s, g, b, -1);
        const topExcess = aTop - bTop + 2;
        const bottomExcess = aBottom - bBottom + 2;
        const excess = Math.max(topExcess, bottomExcess);
        if (excess <= 0) continue;
        const arm = Math.max(40, topExcess > bottomExcess ? (aArmTop + bArmTop) / 2 : (aArmBottom + bArmBottom) / 2);
        const push = (Math.asin(clamp(excess / arm, 0, 1)) * 180) / Math.PI;
        const share = a === s.pull ? 0 : b === s.pull ? 1 : 0.5;
        s.sw[a] = clamp((s.sw[a] ?? 0) + push * share, -18, 18);
        s.beta[a] = (s.beta[a] ?? 0) + push * share;
        s.sw[b] = clamp((s.sw[b] ?? 0) - push * (1 - share), -18, 18);
        s.beta[b] = (s.beta[b] ?? 0) - push * (1 - share);
        const va = s.vsw[a] ?? 0;
        const vb = s.vsw[b] ?? 0;
        if (vb - va > 0) {
          const mean = (va + vb) / 2;
          if (a !== s.pull) s.vsw[a] = mean + (vb - va) * 0.15;
          if (b !== s.pull) s.vsw[b] = mean - (vb - va) * 0.15;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      paint(i);
      if (
        Math.abs(s.vx[i] ?? 0) > 0.4 || (now > s.free && Math.abs((s.x[i] ?? 0) - (s.tx[i] ?? 0)) > 0.25) ||
        Math.abs((s.ry[i] ?? 0) - (s.tr[i] ?? 0)) > 0.05 || Math.abs(s.vry[i] ?? 0) > 0.05 ||
        Math.abs((s.rz[i] ?? 0) - (s.tz[i] ?? 0)) > 0.02 || Math.abs(s.vrz[i] ?? 0) > 0.05 ||
        Math.abs((s.lift[i] ?? 0) - (s.tl[i] ?? 0)) > 0.002 || Math.abs(s.vlift[i] ?? 0) > 0.01 ||
        Math.abs((s.pop[i] ?? 0) - (s.tp[i] ?? 0)) > 0.002 || Math.abs(s.vpop[i] ?? 0) > 0.01 ||
        Math.abs(s.sw[i] ?? 0) > 0.02 || Math.abs(s.vsw[i] ?? 0) > 0.05 || Math.abs((s.beta[i] ?? 0) - (s.sw[i] ?? 0)) > 0.01 ||
        Math.abs(s.st[i] ?? 0) > 0.05 || Math.abs(s.vst[i] ?? 0) > 0.1
      ) busy = true;
    }
    if (s.drag >= 0 || s.pull >= 0 || now < s.free) busy = true;
    if (busy) s.raf = requestAnimationFrame(step);
    else {
      s.raf = 0;
      s.last = 0;
      for (let i = 0; i < n; i++) {
        if (now > s.free) { s.x[i] = s.tx[i] ?? 0; s.vx[i] = 0; s.px[i] = 0; }
        s.sw[i] = 0; s.vsw[i] = 0; s.beta[i] = 0; s.st[i] = 0; s.vst[i] = 0;
        s.ry[i] = s.tr[i] ?? 0; s.vry[i] = 0; s.rz[i] = s.tz[i] ?? 0; s.vrz[i] = 0;
        s.lift[i] = s.tl[i] ?? 0; s.vlift[i] = 0; s.pop[i] = s.tp[i] ?? 0; s.vpop[i] = 0;
        paint(i);
      }
    }
  }, [paint]);

  const snap = React.useCallback(() => {
    const s = sim.current;
    for (let i = 0; i < live.current.count; i++) {
      s.x[i] = s.tx[i] ?? 0; s.vx[i] = 0; s.px[i] = 0;
      s.sw[i] = 0; s.vsw[i] = 0; s.beta[i] = 0;
      if (i !== s.pull) { s.st[i] = 0; s.vst[i] = 0; }
      s.ry[i] = s.tr[i] ?? 0; s.vry[i] = 0; s.rz[i] = s.tz[i] ?? 0; s.vrz[i] = 0;
      s.lift[i] = s.tl[i] ?? 0; s.vlift[i] = 0; s.pop[i] = s.tp[i] ?? 0; s.vpop[i] = 0;
      paint(i);
    }
  }, [paint]);

  const kick = React.useCallback(() => {
    const s = sim.current;
    if (live.current.reduced) { cancelAnimationFrame(s.raf); s.raf = 0; snap(); return; }
    if (!s.raf) { s.last = 0; s.raf = requestAnimationFrame(step); }
  }, [snap, step]);

  const impulse = React.useCallback((i: number, amount: number) => {
    const s = sim.current;
    if (live.current.reduced || i < 0 || i >= live.current.count) return;
    s.vsw[i] = (s.vsw[i] ?? 0) + amount;
    kick();
  }, [kick]);

  const tug = React.useCallback((i: number, amount: number) => {
    const s = sim.current;
    if (live.current.reduced || i < 0 || i >= live.current.count) return;
    s.vst[i] = (s.vst[i] ?? 0) + amount;
    kick();
  }, [kick]);

  React.useLayoutEffect(() => {
    if (!size.width) return;
    // The carousel is native scrolling (LanyardCarousel). Only the desktop rail runs this simulation.
    if (size.carousel) { sim.current.carousel = true; return; }
    const s = sim.current;
    const L = live.current;
    const center = size.carousel ? (active ?? L.carouselIndex) : null;
    const { xs, total } = layoutTargets(size.width, size.W, size.carousel, center, count);
    L.cyclic = total > 0;
    const fresh = s.x.length !== count || s.carousel !== size.carousel;
    s.carousel = size.carousel;
    for (let i = 0; i < count; i++) {
      const tx = (xs[i] ?? 0) + (size.carousel ? pointer.current.swipe : 0);
      if (!fresh && total > 0) {
        const shift = Math.round((tx - (s.tx[i] ?? tx)) / total) * total;
        if (shift) s.x[i] = (s.x[i] ?? 0) + shift;
      }
      s.tx[i] = tx;
      // In the carousel the badge in the middle faces front even before anyone has touched it.
      const centred = size.carousel && active === null && i === L.carouselIndex;
      const front = flipped === i || active === i || centred;
      s.tr[i] = flipped === i ? 180 : active === i || centred ? 0 : REST_Y[i % REST_Y.length] ?? 0;
      s.tz[i] = front ? 0 : REST_Z[i % REST_Z.length] ?? 0;
      s.tl[i] = front ? 1 : 0;
      s.tp[i] = flipped === i ? 1 : 0;
      if (fresh) {
        s.x[i] = tx; s.vx[i] = 0; s.px[i] = 0; s.sw[i] = 0; s.vsw[i] = 0; s.beta[i] = 0; s.st[i] = 0; s.vst[i] = 0;
        s.ry[i] = s.tr[i] ?? 0; s.vry[i] = 0; s.rz[i] = s.tz[i] ?? 0; s.vrz[i] = 0;
        s.lift[i] = s.tl[i] ?? 0; s.vlift[i] = 0; s.pop[i] = s.tp[i] ?? 0; s.vpop[i] = 0;
      }
    }
    for (const key of ["x", "vx", "px", "tx", "sw", "vsw", "beta", "ry", "vry", "tr", "rz", "vrz", "tz", "lift", "vlift", "tl", "pop", "vpop", "tp", "st", "vst"] as const) s[key].length = count;
    if (fresh) for (let i = 0; i < count; i++) paint(i);
    kick();
  }, [size, active, flipped, count, paint, kick]);

  React.useEffect(() => { if (reduced) kick(); }, [reduced, kick]);

  React.useEffect(() => () => { cancelAnimationFrame(sim.current.raf); sim.current.raf = 0; }, []);

  const previous = React.useRef({ active: null as number | null, flipped: null as number | null });
  React.useEffect(() => {
    const old = previous.current;
    if (live.current.size.carousel) { previous.current = { active, flipped }; return; }
    const wrap = (i: number) => (live.current.cyclic ? ((i % count) + count) % count : i);
    if (old.active !== active) {
      if (active !== null) { impulse(wrap(active - 1), 16); impulse(wrap(active + 1), -16); }
      if (old.active !== null) { impulse(wrap(old.active - 1), -6); impulse(wrap(old.active + 1), 6); }
    }
    if (old.flipped !== flipped) {
      if (flipped !== null) { impulse(flipped, flipped % 2 ? 9 : -9); tug(flipped, 70); }
      if (old.flipped !== null) tug(old.flipped, 40);
    }
    previous.current = { active, flipped };
  }, [active, flipped, count, impulse, tug]);

  React.useEffect(() => {
    if (flipped === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const stage = stageRef.current;
      if (stage && event.target instanceof Node && stage.contains(event.target)) return;
      setFlipped(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [flipped, setFlipped]);

  const toggle = React.useCallback((index: number) => {
    const next = live.current.flipped === index ? null : index;
    if (next !== null) setActive(index);
    setFlipped(next);
  }, [setActive, setFlipped]);

  const retarget = () => {
    const s = sim.current;
    const L = live.current;
    const { xs } = layoutTargets(L.size.width, L.size.W, L.size.carousel, L.size.carousel ? (L.active ?? L.carouselIndex) : null, L.count);
    for (let i = 0; i < L.count; i++) s.tx[i] = (xs[i] ?? 0) + (L.size.carousel ? pointer.current.swipe : 0);
    if (L.reduced) snap();
    else kick();
  };

  const feasible = (d: number) => {
    const s = sim.current;
    const L = live.current;
    const W = L.geo.W;
    const n = L.count;
    let [lo, hi] = stops(s, W, L.size.width, n);
    for (let k = 0; k < d; k++) lo += minGap(s, W, k, k + 1);
    for (let k = n - 1; k > d; k--) hi -= minGap(s, W, k - 1, k);
    return [lo, Math.max(lo, hi)] as const;
  };

  const nearest = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const box = stage.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    const g = live.current.geo;
    const s = sim.current;
    if (y < g.railY - 12) return null;
    let best = null as number | null;
    let distance = Infinity;
    for (let i = 0; i < live.current.count; i++) {
      if (y > (g.cardTops[i] ?? 0) + g.H + Math.max(0, s.st[i] ?? 0) + 8) continue;
      const d = Math.abs(x - (s.x[i] ?? 0));
      if (d < g.W / 2 + 6 && d < distance) { best = i; distance = d; }
    }
    return best;
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const p = pointer.current;
    const s = sim.current;
    const L = live.current;
    const stage = stageRef.current;
    const now = performance.now();
    if (p.id === event.pointerId && stage) {
      const dx = event.clientX - p.x;
      const dy = event.clientY - p.y;
      if (!p.mode && Math.hypot(dx, dy) > 8) {
        if (Math.abs(dy) > Math.abs(dx)) p.mode = dy > 0 && p.index >= 0 ? "pull" : "none";
        else p.mode = L.size.carousel ? "swipe" : p.index >= 0 && !L.reduced ? "drag" : "none";
        if (p.mode !== "none") {
          if (stage.isConnected) stage.setPointerCapture(event.pointerId);
        }
        if (p.mode === "pull") s.pull = p.index;
        if (p.mode === "drag") {
          s.drag = p.index;
          s.grab = event.clientX - stage.getBoundingClientRect().left - (s.x[p.index] ?? 0);
        }
      }
      const elapsed = Math.max(1, now - p.lastT);
      p.v = p.v * 0.6 + ((event.clientX - p.lastX) / elapsed) * 0.4;
      p.lastX = event.clientX;
      p.lastY = event.clientY;
      p.lastT = now;
      if (p.mode === "pull") {
        const i = p.index;
        s.st[i] = soft(Math.max(0, dy), L.geo.maxStretch);
        s.vst[i] = 0;
        const angle = clamp((-Math.atan2(dx, (L.geo.pendulum[i] ?? 200) + (s.st[i] ?? 0)) * 180) / Math.PI, -16, 16);
        s.vsw[i] = ((angle - (s.sw[i] ?? 0)) / elapsed) * 1000 * 0.5;
        s.sw[i] = angle;
        if (L.reduced) paint(i);
        else kick();
      } else if (p.mode === "drag" && s.drag >= 0) {
        const [lo, hi] = feasible(s.drag);
        s.x[s.drag] = clamp(event.clientX - stage.getBoundingClientRect().left - s.grab, lo, hi);
        s.vx[s.drag] = p.v * 1000;
        s.free = now + 900;
        kick();
      } else if (p.mode === "swipe") {
        p.swipe = dx;
        retarget();
      }
      return;
    }
    if (event.pointerType !== "mouse" || p.id >= 0) return;
    const hit = nearest(event.clientX, event.clientY);
    const hoverV = (event.clientX - p.hoverX) / Math.max(1, now - p.hoverT);
    p.hoverX = event.clientX;
    p.hoverT = now;
    if (L.size.carousel) {
      const center = L.active ?? L.carouselIndex;
      if (hit !== null && hit === center && L.active !== hit) { setActive(hit); }
      return;
    }
    if (hit !== null && hit !== p.hoverHit) impulse(hit, clamp(-hoverV * 22, -24, 24));
    p.hoverHit = hit ?? -1;
    if (hit !== null && hit !== L.active) { setActive(hit); }
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    const hit = nearest(event.clientX, event.clientY);
    const now = performance.now();
    pendingOpen.current = -1;
    pointer.current = { ...pointer.current, id: event.pointerId, index: hit ?? -1, x: event.clientX, y: event.clientY, mode: "", kind: event.pointerType, lastX: event.clientX, lastY: event.clientY, lastT: now, v: 0, swipe: 0 };
  };

  const finishPointer = (event: React.PointerEvent, cancelled: boolean) => {
    const p = pointer.current;
    if (p.id !== event.pointerId) return;
    const s = sim.current;
    const L = live.current;
    const stage = stageRef.current;
    if (stage?.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    pointer.current = { ...p, id: -1 };
    if (p.mode === "pull") {
      const i = s.pull;
      s.pull = -1;
      if (L.reduced) { s.st[i] = 0; s.vst[i] = 0; s.sw[i] = 0; s.vsw[i] = 0; s.beta[i] = 0; paint(i); }
      else kick();
      return;
    }
    if (p.mode === "drag") {
      s.drag = -1;
      s.free = performance.now() + 700;
      kick();
      return;
    }
    if (p.mode === "swipe") {
      const dx = event.clientX - p.x;
      const n = L.count;
      const current = L.active ?? L.carouselIndex;
      const by = Math.abs(dx) > 40 || Math.abs(p.v) > 0.45 ? (dx < 0 ? 1 : -1) : 0;
      pointer.current.swipe = 0;
      const next = L.cyclic ? (((current + by) % n) + n) % n : clamp(current + by, 0, n - 1);
      if (next === L.active) retarget();
      else setActive(next);
      return;
    }
    if (cancelled || p.mode || p.index < 0) return;
    // Tapping the badge in the middle turns it over at once. Tapping a neighbour brings it to the middle.
    const middle = L.active ?? (L.size.carousel ? L.carouselIndex : null);
    if ((p.kind !== "mouse" || L.size.carousel) && middle !== p.index) setActive(p.index);
    else pendingOpen.current = p.index;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const L = live.current;
    if (event.key === "Escape") {
      if (L.flipped !== null) { event.preventDefault(); setFlipped(null); }
      return;
    }
    const target = event.target instanceof HTMLElement ? event.target : null;
    const badge = target?.dataset.badge;
    if (event.key === "ArrowDown") {
      if (badge === undefined) return;
      event.preventDefault();
      tug(Number(badge), 300);
      return;
    }
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const from = L.active ?? focusIndex;
    const next = event.key === "Home" ? 0 : event.key === "End" ? L.count - 1 : clamp(from + (event.key === "ArrowRight" ? 1 : -1), 0, L.count - 1);
    setFocusIndex(next);
    setActive(next);
    buttons.current[next]?.focus({ preventScroll: true });
  };

  const g = geo;
  const W = g.W;
  const base = W / EM;
  const current = active ?? flipped;
  const person = current === null ? null : items[current] ?? null;
  const showingBack = current !== null && current === flipped;
  const centerIndex = size.carousel ? (active ?? live.current.carouselIndex) : null;
  const line1 = person ? `${person.name}, ${person.role}` : (size.carousel && captionCarousel ? captionCarousel : caption);
  const line2 = person ? (showingBack ? labels.back : labels.flip) : "";

  // Before the first measurement (the server and the first client render) there is nothing to draw. Rendering badges at
  // zero width would stack them all at the left edge. The page reserves the height and keeps its contact list outside.
  if (!mounted) return <section {...rest} data-slot="team-lanyard-rail" data-mode="pending" className={`lr ${className ?? ""}`} />;

  return (
    <section
      {...rest}
      data-slot="team-lanyard-rail"
      data-mode={size.carousel ? "carousel" : "rail"}
      data-active={active ?? ""}
      data-flipped={flipped ?? ""}
      className={`lr ${className ?? ""}`}
    >
      <div aria-hidden="true" className="lr-vignette" />

      <div
        ref={stageRef}
        data-stage
        role="group"
        aria-label={label ?? "Team"}
        aria-roledescription="lanyard rail"
        className="lr-stage"
        style={{ height: g.height, overflowX: "clip" }}
        {...(size.carousel ? {} : {
          onPointerMove,
          onPointerDown,
          onPointerUp: (event: React.PointerEvent) => finishPointer(event, false),
          onPointerCancel: (event: React.PointerEvent) => finishPointer(event, true),
          onPointerLeave: (event: React.PointerEvent) => {
            pointer.current.hoverHit = -1;
            if (event.pointerType === "mouse" && pointer.current.id < 0 && !document.activeElement?.matches("[data-badge]:focus-visible")) setActive(null);
          },
          onKeyDown,
        })}
      >
        <div aria-hidden="true" data-rail className="lr-rail" style={{ top: g.railY - g.railR, height: g.railR * 2 }}>
          <div className="lr-rail-shadow" style={{ top: g.railR * 2 + 2 }} />
          <div className="lr-rail-body" style={{ background: "linear-gradient(to bottom, color-mix(in oklab, var(--color-muted-foreground) 35%, white) 0%, white 20%, color-mix(in oklab, var(--color-muted-foreground) 70%, white) 40%, var(--color-muted-foreground) 64%, color-mix(in oklab, var(--color-muted-foreground) 55%, black) 100%)", boxShadow: "0 1px 0 color-mix(in oklab, var(--color-foreground) 18%, transparent)" }} />
          <div className="lr-rail-grain" />
          {!size.carousel && [0, 1].map((side) => (
            <div key={side} className="lr-rail-end" style={{ [side ? "right" : "left"]: 6, background: "linear-gradient(to right, color-mix(in oklab, var(--color-muted-foreground) 60%, white), var(--color-muted-foreground) 55%, color-mix(in oklab, var(--color-muted-foreground) 60%, black))", boxShadow: "0 3px 6px color-mix(in oklab, var(--color-foreground) 18%, transparent)" }}>
              <span className="lr-pin lr-pin--top" />
              <span className="lr-pin lr-pin--bottom" />
            </div>
          ))}
        </div>

        {size.carousel ? (
          <LanyardCarousel
            items={items}
            geo={g}
            width={size.width}
            centre={active ?? live.current.carouselIndex}
            flipped={flipped}
            reduced={reduced}
            uid={uid}
            captionId={`${uid}-caption`}
            apiRef={carouselApi}
            buttons={buttons}
            onCentre={handleCentre}
            onToggle={toggle}
            onEscape={() => setFlipped(null)}
          />
        ) : (
        <>
        {items.map((item, i) => {
          const tone = TONES[((item.tone ?? (i % 4) + 1) - 1) % TONES.length] ?? TONES[0];
          const isActive = active === i;
          const isFlipped = flipped === i;
          const strap = g.straps[i] ?? 0;
          const reelTop = g.reelTops[i] ?? 0;
          const clipTop = g.clipTops[i] ?? 0;
          const cardOffset = (g.cardTops[i] ?? 0) - clipTop;
          const links = (item.links ?? []).slice(0, 3);
          return (
            <div
              key={item.id}
              ref={(node) => { slots.current[i] = node; }}
              data-lanyard={i}
              className={`lr-slot ${tone}`}
              style={{ width: W, height: g.height, zIndex: isFlipped ? 40 : isActive ? 30 : 10 + i, transform: `translate3d(${((sim.current.x[i] ?? 0) - W / 2).toFixed(2)}px,0,0)` }}
            >
              <span aria-hidden="true" className="lr-ring" style={{ left: W / 2 - 4.5 * g.u, top: g.railY - g.ring, width: 9 * g.u, height: g.ring * 2, border: `${Math.max(1.6, 2.2 * g.u).toFixed(2)}px solid color-mix(in oklab, var(--color-muted-foreground) 45%, white)`, boxShadow: "inset 1px 0 0 color-mix(in oklab, black 25%, transparent), 1px 1px 2px color-mix(in oklab, black 20%, transparent)" }} />
              <span ref={(node) => { swings.current[i] = node; }} data-swing className="lr-swing" style={{ transformOrigin: `${W / 2}px ${g.pivotY}px` }}>
                <StrapAssembly g={g} W={W} i={i} strapRef={(node) => { straps.current[i] = node; }} cordRef={(node) => { cords.current[i] = node; }} />
                <span ref={(node) => { hangs.current[i] = node; }} data-hang className="lr-hang" style={{ top: clipTop, width: W, height: cardOffset + g.H, transformOrigin: `${W / 2}px 0px` }}>
                  <span aria-hidden="true" className="lr-shadow-wrap" style={{ top: cardOffset, width: W, height: g.H, filter: `blur(${Math.max(4, 8 * g.u).toFixed(1)}px)` }}>
                    <span ref={(node) => { shadows.current[i] = node; }} data-shadow className="lr-shadow" />
                  </span>
                  <button
                    ref={(node) => { buttons.current[i] = node; }}
                    type="button"
                    data-badge={i}
                    data-flipped={isFlipped ? "true" : "false"}
                    data-active={isActive || undefined}
                    tabIndex={i === (active ?? focusIndex) ? 0 : -1}
                    aria-describedby={`${uid}-caption`}
                    aria-pressed={isFlipped}
                    className="lr-badge"
                    style={{ top: cardOffset, width: W, height: g.H, fontSize: base }}
                    onFocus={() => { setFocusIndex(i); if (pointer.current.id < 0) { setActive(i); } }}
                    onClick={(event) => { const pending = pendingOpen.current; pendingOpen.current = -1; if (event.detail === 0 || pending === i) toggle(i); }}
                  >
                    <span ref={(node) => { flips.current[i] = node; }} data-flip className="lr-flip" style={{ transform: `perspective(${PERSPECTIVE}px) rotateY(${REST_Y[i % REST_Y.length] ?? 0}deg)` }}>
                      <BadgeFaces item={item} tone={tone} flipped={isFlipped} />
                    </span>
                  </button>
                  <ClipAssembly g={g} W={W} cardOffset={cardOffset} base={base} />
                  {isFlipped && links.length > 0 && (
                    <div ref={(node) => { linkLayers.current[i] = node; }} data-links className="lr-links-layer" style={{ top: cardOffset, width: W, height: g.H, fontSize: base, opacity: 0, visibility: "hidden" }}>
                      <div className="lr-links-stack">
                        {links.map((link) => (
                          <a key={link.label} href={link.href} data-contact={link.kind === "enquire" ? undefined : link.kind} data-service-link={link.kind === "enquire" ? "" : undefined} data-route={link.route} onPointerDown={(event) => { event.stopPropagation(); }} className="lr-link">
                            <LinkIcon kind={link.kind} />
                            {link.label}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </span>
              </span>
            </div>
          );
        })}
        </>
        )}

        {size.carousel && (
          <>
            <div aria-hidden="true" className="lr-fade lr-fade--l" />
            <div aria-hidden="true" className="lr-fade lr-fade--r" />
          </>
        )}
      </div>

      {size.carousel && count > 1 && (
        <div className="lr-dots" role="group" aria-label={labels.show}>
          {items.map((item, i) => (
            <button key={item.id} type="button" aria-label={`${labels.show} ${[item.name, item.team].filter(Boolean).join(", ")}`} aria-current={centerIndex === i} onClick={() => { carouselApi.current?.scrollTo(i); }} className="lr-dot" />
          ))}
        </div>
      )}

      <div className="lr-bottom">
        <div id={`${uid}-caption`} aria-live="polite" className="lr-caption">
          <p className="lr-cap1">{line1}</p>
          <p className="lr-cap2">{line2}</p>
          {showingBack && person?.bio && <span className="lr-sr">{person.bio}</span>}
        </div>
      </div>
    </section>
  );
}

export default TeamLanyardRail;
