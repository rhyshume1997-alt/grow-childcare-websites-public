/**
 * LanyardCarousel: the touch and narrow screen mode of the CASS staff lanyard.
 *
 * Built for Clarkston After School Service on top of TeamLanyardRail (MIT, Copyright (c) DHxWhy, published on 21st.dev:
 * https://21st.dev/@dhxwhy/components/team-lanyard-rail). It reuses the badge, strap, reel, cord, clip and
 * geometry code (lanyard-shared.tsx), and keeps its swing model: the same pendulum equation, with the same constants, driven
 * by the acceleration of the scroll instead of by a dragged badge. The licence text is in TeamLanyardRail.tsx and
 * apps/cass/THIRD-PARTY-NOTICES.md.
 *
 * Why this exists. The original carousel tracked the finger itself with pointer events and a spring simulation of all the
 * badges, repainted every frame. Measured on a phone sized screen with real touch input and a 4x CPU slowdown (see
 * apps/cass/DESIGN-NOTES.md and evidence/results/lanyard-root-cause.json), that cost about 14 ms of every motion frame on the
 * main thread, a cancelled swipe was still committed as a swipe, and a downward drag that started on a badge pulled the cord
 * at the same time as the page scrolled. A first rewrite that kept per-frame JavaScript transforms was measured too: the
 * main thread still spent most of its time re-layerizing a 9,000 px page for every frame. So here the animation is moved off
 * the main thread altogether:
 *   - A native scroll-snap scroller. The browser decides horizontal against vertical, owns momentum, cancellation and the
 *     compositor thread, and never sends a click after a scroll, so a swipe cannot flip a badge.
 *   - No touch-action override, so a gesture that starts on the rail and goes down scrolls the page.
 *   - No pull gesture on touch (the desktop rail keeps it).
 *   - The resting tilt and the flip are CSS transitions, the cord tug is a CSS animation, and the sway is one Web Animations
 *     API damped pendulum per nearby badge, started when a swipe begins and again when it stops. The pendulum uses the
 *     the original constants. There is no per-frame JavaScript that writes styles, and no React state changes per frame.
 *   - Reduced motion: no sway, no flip transition. Badges still scroll, because the visitor is moving them.
 */
import * as React from "react";
import {
  BadgeFaces, ClipAssembly, ContactControls, DEFAULT_LABELS, StrapAssembly, EM, REST_Y, REST_Z, SWING_DAMP, TONES, clamp,
  type Geo, type LanyardMember, type TeamLanyardRailLabels,
} from "./lanyard-shared";

/** Badge pitch as a multiple of the badge width. The value used by the original carousel, so neighbours are partly visible. */
export const CAROUSEL_PITCH = 1.2;
const MAX_SWAY = 11; // degrees
const SETTLE_MS = 140; // no scroll for this long means the scroll has finished
const SWAY_FROM_SPEED = 0.004; // degrees of swing per px/s of scroll speed
const MIN_SPEED = 90; // px/s: slower than this is not a swipe

export interface CarouselApi {
  /** Scroll badge `index` to the middle (smoothly, or at once under reduced motion). */
  scrollTo: (index: number) => void;
}

export interface LanyardCarouselProps {
  items: LanyardMember[];
  geo: Geo;
  /** Width of the stage in px. */
  width: number;
  /** The badge in the middle, as the parent knows it. */
  centre: number;
  flipped: number | null;
  reduced: boolean;
  uid: string;
  captionId: string;
  apiRef: React.MutableRefObject<CarouselApi | null>;
  buttons: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  /** The scroller has settled on, or passed through, a new middle badge. */
  onCentre: (index: number) => void;
  /** The middle badge was tapped (or Enter pressed): turn it over or back. */
  onToggle: (index: number) => void;
  /** Escape was pressed while a badge is turned over. */
  onEscape: () => void;
  labels?: TeamLanyardRailLabels;
}

type SlotProps = {
  item: LanyardMember;
  i: number;
  count: number;
  g: Geo;
  tone: string;
  centre: boolean;
  near: boolean;
  flipped: boolean;
  reduced: boolean;
  tabbable: boolean;
  captionId: string;
  gap: number;
  registerButton: (i: number, node: HTMLButtonElement | null) => void;
  onBadgeClick: (event: React.MouseEvent, i: number) => void;
  onBadgeFocus: (i: number) => void;
  onTurnBack: (i: number) => void;
  labels: TeamLanyardRailLabels;
};

const CarouselSlot = React.memo(function CarouselSlot(p: SlotProps) {
  const { item, i, count, g, tone, centre, near, flipped, reduced, tabbable, captionId, gap } = p;
  const W = g.W;
  const base = W / EM;
  const clipTop = g.clipTops[i] ?? 0;
  const cardOffset = (g.cardTops[i] ?? 0) - clipTop;
  const links = (item.links ?? []).slice(0, 3);
  // "on" while the badge turns over, "off" while it turns back, "idle" before it has ever been touched. Drives the cord tug.
  const was = React.useRef(flipped);
  const turn = flipped ? "on" : was.current ? "off" : "idle";
  React.useEffect(() => { was.current = flipped; }, [flipped]);
  // The real links appear once the turn has finished. They are in the page (and reachable by Tab) from the start.
  const [linksOn, setLinksOn] = React.useState(false);
  React.useEffect(() => {
    if (!flipped) { setLinksOn(false); return; }
    if (reduced) { setLinksOn(true); return; }
    const id = window.setTimeout(() => setLinksOn(true), 480);
    return () => window.clearTimeout(id);
  }, [flipped, reduced]);
  return (
    <div
      data-lanyard={i}
      data-centre={centre ? "true" : undefined}
      data-near={near ? "true" : undefined}
      data-turn={turn}
      className={`lr-cslot ${tone}`}
      style={{ width: W, height: g.height, marginRight: i < count - 1 ? gap : 0, zIndex: flipped ? 40 : centre ? 30 : 10 + i, ["--cord" as string]: `${g.cordRest.toFixed(1)}px`, ["--ry" as string]: `${REST_Y[i % REST_Y.length] ?? 0}deg`, ["--rz" as string]: `${REST_Z[i % REST_Z.length] ?? 0}deg` }}
    >
      <span aria-hidden="true" className="lr-ring" style={{ left: W / 2 - 4.5 * g.u, top: g.railY - g.ring, width: 9 * g.u, height: g.ring * 2, border: `${Math.max(1.6, 2.2 * g.u).toFixed(2)}px solid color-mix(in oklab, var(--color-muted-foreground) 45%, white)` }} />
      <span data-swing className="lr-swing" style={{ transformOrigin: `${W / 2}px ${g.pivotY}px` }}>
        <StrapAssembly g={g} W={W} i={i} />
        <span data-hang className="lr-hang" style={{ top: clipTop, width: W, height: cardOffset + g.H, transformOrigin: `${W / 2}px 0px` }}>
          <span aria-hidden="true" className="lr-shadow-wrap lr-shadow-wrap--static" style={{ top: cardOffset, width: W, height: g.H }}>
            <span className="lr-shadow" style={{ transform: `translate3d(${(W * 0.045).toFixed(1)}px,${(g.H * 0.03).toFixed(1)}px,0)`, opacity: 0.8 }} />
          </span>
          <button
            ref={(node) => p.registerButton(i, node)}
            type="button"
            data-badge={i}
            data-flipped={flipped ? "true" : "false"}
            data-active={centre || undefined}
            tabIndex={tabbable ? 0 : -1}
            aria-describedby={captionId}
            aria-pressed={flipped}
            className="lr-badge"
            style={{ top: cardOffset, width: W, height: g.H, fontSize: base }}
            onFocus={() => p.onBadgeFocus(i)}
            onClick={(event) => p.onBadgeClick(event, i)}
          >
            <span data-flip className="lr-flip">
              <span className="lr-bob">
                <span className="lr-turn" data-links-on={linksOn ? "true" : undefined} style={{ ["--drawn" as string]: linksOn ? 0 : 1, transform: `rotateY(${flipped ? 180 : 0}deg) scale(${flipped ? 1.06 : 1})` }}>
                  <BadgeFaces item={item} tone={tone} flipped={flipped} labels={p.labels} />
                </span>
              </span>
            </span>
          </button>
          <ClipAssembly g={g} W={W} cardOffset={cardOffset} base={base} />
          {flipped && (
            <div data-links data-on={linksOn ? "true" : undefined} className="lr-links-layer" style={{ top: cardOffset, width: W, height: g.H, fontSize: base }}>
              <ContactControls links={links} labels={p.labels} onTurnBack={() => p.onTurnBack(i)} />
            </div>
          )}
        </span>
      </span>
    </div>
  );
});

/** Damped pendulum keyframes, the swing equation of the original rail (same stiffness and damping) solved in closed form. */
function swayKeyframes(from: number, stiffness: number): Keyframe[] {
  const w = Math.sqrt(stiffness);
  const zeta = SWING_DAMP / (2 * w);
  const wd = w * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  const frames: Keyframe[] = [];
  const steps = 18;
  const total = 2.2; // seconds; the swing has died to under 10 percent by then
  for (let k = 0; k <= steps; k++) {
    const t = (total * k) / steps;
    const angle = from * Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
    frames.push({ transform: `rotate(${angle.toFixed(2)}deg)`, offset: k / steps });
  }
  return frames;
}

export function LanyardCarousel(props: LanyardCarouselProps) {
  const { items, geo: g, width, centre, flipped, reduced, captionId, apiRef, buttons, onCentre, onToggle, onEscape, labels = DEFAULT_LABELS } = props;
  const n = items.length;
  const W = g.W;
  const pitch = W * CAROUSEL_PITCH;
  const pad = Math.max(0, (width - W) / 2);
  const scrollerRef = React.useRef(null as HTMLDivElement | null);
  const live = React.useRef({ pitch, n, reduced, centre, flipped, onCentre, onToggle, onEscape, g });
  live.current = { pitch, n, reduced, centre, flipped, onCentre, onToggle, onEscape, g };
  const st = React.useRef({
    reported: -1, target: -1, targetTimer: 0, dragged: 0,
    // the gesture in progress, from its few touch events (no per-frame callbacks while it runs)
    touch: { id: -1, x: 0, t: 0, moved: false, dir: 0, speed: 0, endTimer: 0, lastEnd: 0, didMove: false },
    anims: [] as (Animation | null)[],
    drag: { id: -1, x: 0, left: 0, moved: false, lastX: 0, lastT: 0, v: 0 },
  });

  /** Swing the badges near the middle. `from` is the starting angle in degrees (signed). One animation each, on the compositor. */
  const sway = React.useCallback((from: number) => {
    const L = live.current;
    if (L.reduced || Math.abs(from) < 0.4) return;
    const root = scrollerRef.current;
    if (!root) return;
    const S = st.current;
    const pos = root.scrollLeft / L.pitch;
    for (let i = 0; i < L.n; i++) {
      if (Math.abs(i - pos) > 1.6) continue;
      const el = root.querySelector<HTMLElement>(`[data-lanyard="${i}"] [data-swing]`);
      if (!el || !el.animate) continue;
      let start = from;
      // a swing already in progress carries on from where it is, so a new swipe never makes a badge jump
      if (S.anims[i]?.playState === "running") {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        start = clamp(Math.atan2(m.b, m.a) * (180 / Math.PI) + from * 0.6, -MAX_SWAY, MAX_SWAY);
      }
      const anim = el.animate(swayKeyframes(clamp(start, -MAX_SWAY, MAX_SWAY), L.g.swingK[i] ?? 28), { duration: 2200, easing: "linear" });
      S.anims[i]?.cancel();
      S.anims[i] = anim;
      anim.onfinish = () => { if (S.anims[i] === anim) S.anims[i] = null; };
    }
  }, []);

  /** A swipe has started: the badges lag behind it, so they lean the other way. */
  const swayStart = React.useCallback((dir: number, speed: number) => {
    sway(-dir * clamp(speed * SWAY_FROM_SPEED, 1.5, MAX_SWAY - 3));
  }, [sway]);
  /** It has stopped: the badges swing on past, then settle. */
  const swayStop = React.useCallback((dir: number, speed: number) => {
    sway(dir * clamp(speed * SWAY_FROM_SPEED * 0.9, 1.5, MAX_SWAY - 3));
  }, [sway]);

  const endGesture = React.useCallback(() => {
    const T = st.current.touch;
    window.clearTimeout(T.endTimer);
    if (!T.moved) return;
    T.moved = false;
    swayStop(T.dir, T.speed);
  }, [swayStop]);

  const scrollToIndex = React.useCallback((index: number) => {
    const root = scrollerRef.current;
    if (!root) return;
    const L = live.current;
    const S = st.current;
    const i = clamp(index, 0, L.n - 1);
    const from = Math.round(root.scrollLeft / L.pitch);
    S.target = i;
    window.clearTimeout(S.targetTimer);
    S.targetTimer = window.setTimeout(() => { S.target = -1; }, 900);
    root.scrollTo({ left: i * L.pitch, behavior: L.reduced ? "auto" : "smooth" });
    if (i !== from && !L.reduced) {
      const dir = Math.sign(i - from);
      swayStart(dir, 700);
      window.clearTimeout(S.touch.endTimer);
      S.touch.dir = dir; S.touch.speed = 700; S.touch.moved = true;
      S.touch.endTimer = window.setTimeout(endGesture, 380);
    }
  }, [swayStart, endGesture]);

  React.useImperativeHandle(apiRef, () => ({ scrollTo: scrollToIndex }), [scrollToIndex]);

  // Start at the centre badge the parent holds, and keep the same badge in the middle if the width changes.
  React.useLayoutEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const S = st.current;
    S.target = -1;
    root.scrollLeft = live.current.centre * pitch;
    S.reported = clamp(live.current.centre, 0, n - 1);
  }, [pitch, pad, n]);

  // Which badge is in the middle: an IntersectionObserver on a thin band down the centre of the scroller. It runs when a badge
  // crosses that band, not every frame, so a swipe needs no scroll listener and no animation frame loop.
  React.useEffect(() => {
    const root = scrollerRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const slots = Array.from(root.querySelectorAll<HTMLElement>("[data-lanyard]"));
    const io = new IntersectionObserver((entries) => {
      const S = st.current;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const idx = Number((entry.target as HTMLElement).dataset.lanyard);
        if (Number.isNaN(idx) || idx === S.reported) continue;
        if (S.target >= 0 && idx !== S.target) continue; // passing through on the way to a badge the code scrolled to
        S.reported = idx;
        live.current.onCentre(idx);
      }
    }, { root, rootMargin: "0px -48% 0px -48%", threshold: [0, 0.01] });
    slots.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [n, pitch, pad]);

  // The few touch events that start and end a swipe. The first touchmove starts the sway. The end of the scroll (scrollend, or
  // a timer where scrollend does not exist) lets the badges swing on and settle. Nothing runs between them.
  React.useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const T = st.current.touch;
    const onStart = (event: TouchEvent) => {
      const t = event.touches[0];
      if (!t) return;
      window.clearTimeout(T.endTimer);
      st.current.target = -1;
      T.id = t.identifier; T.x = t.clientX; T.t = performance.now(); T.didMove = false;
      root.addEventListener("touchmove", onFirstMove, { passive: true, once: true });
    };
    const onFirstMove = (event: TouchEvent) => {
      const t = Array.from(event.touches).find((x) => x.identifier === T.id);
      if (!t) return;
      const dx = t.clientX - T.x;
      if (Math.abs(dx) < 4) { root.addEventListener("touchmove", onFirstMove, { passive: true, once: true }); return; }
      T.didMove = true;
      T.dir = -Math.sign(dx); // content moves left when the finger moves left, so the scroll direction is the opposite sign
      if (!T.moved) {
        T.moved = true;
        const dt = Math.max(16, performance.now() - T.t);
        T.speed = clamp((Math.abs(dx) / dt) * 1000, 300, 2400);
        swayStart(T.dir, T.speed);
      }
    };
    const onEnd = (event: TouchEvent) => {
      root.removeEventListener("touchmove", onFirstMove);
      T.lastEnd = performance.now();
      if (!T.moved) return;
      const t = event.changedTouches[0];
      if (t) { const dt = Math.max(30, T.lastEnd - T.t); T.speed = clamp((Math.abs(t.clientX - T.x) / dt) * 1000, 300, 2400); }
      window.clearTimeout(T.endTimer);
      T.endTimer = window.setTimeout(endGesture, 320); // fallback where scrollend does not exist
    };
    const onScrollEnd = () => { if (T.moved) { window.clearTimeout(T.endTimer); endGesture(); } };
    root.addEventListener("touchstart", onStart, { passive: true });
    root.addEventListener("touchend", onEnd, { passive: true });
    root.addEventListener("touchcancel", onEnd, { passive: true });
    root.addEventListener("scrollend", onScrollEnd);
    return () => {
      root.removeEventListener("touchstart", onStart);
      root.removeEventListener("touchend", onEnd);
      root.removeEventListener("touchcancel", onEnd);
      root.removeEventListener("scrollend", onScrollEnd);
      root.removeEventListener("touchmove", onFirstMove);
      const S = st.current;
      window.clearTimeout(S.touch.endTimer);
      window.clearTimeout(S.targetTimer);
      S.anims.forEach((a) => a?.cancel());
    };
  }, [swayStart, endGesture]);

  // Reduced motion switched on: stop any swing at once.
  React.useEffect(() => { if (reduced) st.current.anims.forEach((a) => a?.cancel()); }, [reduced]);

  // A mouse cannot scroll a native scroller by dragging, so drag-to-scroll is added for the mouse only. Touch and pen are untouched.
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const root = scrollerRef.current;
    if (!root) return;
    st.current.drag = { id: event.pointerId, x: event.clientX, left: root.scrollLeft, moved: false, lastX: event.clientX, lastT: performance.now(), v: 0 };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const d = st.current.drag;
    const root = scrollerRef.current;
    if (d.id !== event.pointerId || !root) return;
    const dx = event.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      root.style.scrollSnapType = "none";
      try { root.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
    }
    if (d.moved) {
      const now = performance.now();
      d.v = d.v * 0.6 + ((event.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 0.4;
      d.lastX = event.clientX; d.lastT = now;
      root.scrollLeft = d.left - dx;
    }
  };
  const endDrag = (event: React.PointerEvent, cancelled: boolean) => {
    const d = st.current.drag;
    const root = scrollerRef.current;
    if (d.id !== event.pointerId || !root) return;
    d.id = -1;
    if (!d.moved) return;
    st.current.dragged = performance.now();
    try { root.releasePointerCapture(event.pointerId); } catch { /* already released */ }
    root.style.scrollSnapType = "";
    const L = live.current;
    const here = root.scrollLeft / L.pitch;
    // A cancelled drag returns to where it started. A finished one goes on by one badge if it was flung.
    const from = Math.round(d.left / L.pitch);
    const target = cancelled ? from : Math.abs(d.v) > 0.5 ? clamp(Math.round(here - Math.sign(d.v) * 0.45), 0, L.n - 1) : clamp(Math.round(here), 0, L.n - 1);
    scrollToIndex(target);
  };

  const registerButton = React.useCallback((i: number, node: HTMLButtonElement | null) => { buttons.current[i] = node; }, [buttons]);

  const onBadgeClick = React.useCallback((event: React.MouseEvent, i: number) => {
    const L = live.current;
    const S = st.current;
    // A click right after a scroll or a mouse drag is the end of that gesture, not a tap.
    if (event.detail !== 0 && ((S.touch.didMove && performance.now() - S.touch.lastEnd < 350) || performance.now() - S.dragged < 300)) return;
    // turned over: only Turn back, Esc or the keyboard turn it round, so a slip near a link never flips it
    if (L.flipped === i && event.detail !== 0) return;
    if (i !== L.centre && event.detail !== 0) { scrollToIndex(i); return; }
    if (i !== L.centre) scrollToIndex(i);
    L.onToggle(i);
  }, [scrollToIndex]);

  const onBadgeFocus = React.useCallback((i: number) => {
    // focus that arrives from somewhere else (a screen reader, a script) brings the badge to the middle
    const root = scrollerRef.current;
    if (!root) return;
    if (Math.round(root.scrollLeft / live.current.pitch) !== i && st.current.target !== i) scrollToIndex(i);
  }, [scrollToIndex]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const L = live.current;
    if (event.key === "Escape") {
      if (L.flipped !== null) { event.preventDefault(); L.onEscape(); }
      return;
    }
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const from = L.centre;
    const next = event.key === "Home" ? 0 : event.key === "End" ? L.n - 1 : clamp(from + (event.key === "ArrowRight" ? 1 : -1), 0, L.n - 1);
    scrollToIndex(next);
    buttons.current[next]?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={scrollerRef}
      data-scroller
      className="lr-scroller"
      style={{ height: g.height }}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => endDrag(event, false)}
      onPointerCancel={(event) => endDrag(event, true)}
    >
      <div className="lr-track" style={{ paddingInline: pad, width: pad * 2 + (n - 1) * pitch + W }}>
        {items.map((item, i) => {
          const tone = TONES[((item.tone ?? (i % TONES.length) + 1) - 1) % TONES.length] ?? TONES[0];
          return (
            <CarouselSlot
              key={item.id}
              item={item}
              i={i}
              count={n}
              g={g}
              tone={tone}
              centre={centre === i}
              near={Math.abs(centre - i) <= 1}
              flipped={flipped === i}
              reduced={reduced}
              tabbable={centre === i}
              captionId={captionId}
              gap={pitch - W}
              registerButton={registerButton}
              onBadgeClick={onBadgeClick}
              onBadgeFocus={onBadgeFocus}
              onTurnBack={onToggle}
              labels={labels}
            />
          );
        })}
      </div>
    </div>
  );
}

export default LanyardCarousel;
