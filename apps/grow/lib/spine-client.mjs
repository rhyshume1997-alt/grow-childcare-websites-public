// Browser side of the spine. Measures the real page, builds the plant to fit it, and grows it as the visitor scrolls.
// No library. Nothing here changes layout (the overlay is absolutely positioned and ignores the pointer), and nothing
// blocks scrolling. Reduced motion shows the finished plant at once.
import { layoutFromRects, buildSpine, reachLen } from './spine.mjs';
import { spineSvg } from './spine-svg.mjs';

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const lerp = (a, b, t) => a + (b - a) * t;
const WIDE_PX = 896; // 56rem: where the hero and the service bands go two-column

export function initSpine({ host, mount, services }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { head: 0, target: 0, raf: 0, last: 0, data: null, layout: null, drawn: [], u: [], els: null, art: null };

  const rel = (el) => { const r = el.getBoundingClientRect(), h = host.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
  const grow = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });

  function measure() {
    const startEl = host.querySelector('[data-spine-start]');
    const wide = window.innerWidth >= WIDE_PX;
    const start = rel(startEl), startWrap = rel(startEl.querySelector('.wrap'));
    const head = host.querySelector('.services-head .section-head');
    const sectionHead = head ? rel(head) : null;
    const lis = [...host.querySelectorAll('[data-service]')];
    const svc = lis.map((li) => ({ key: li.dataset.service, side: li.dataset.side, frame: rel(li.querySelector('.frame')), body: rel(li.querySelector('.svc-body')), label: rel(li.querySelector('.branch-link')) }));
    const avoid = [];
    const copy = startEl.querySelector('.hero-copy') ?? startEl.querySelector('.wrap > *');
    if (copy) avoid.push(grow(rel(copy), 8));
    if (sectionHead) avoid.push(grow(sectionHead, 8));
    svc.forEach((s) => { avoid.push(grow(s.body, 8), grow(s.frame, 16), grow(s.label, 6)); });
    const hostRect = host.getBoundingClientRect();
    const firstBodyX = svc[0] ? svc[0].body.x : 40;
    const art = startEl.querySelector('.hero-art'), artR = art ? rel(art) : null;
    return { rootX: artR ? Math.round(artR.x + artR.w / 2) : undefined, mode: wide ? 'wide' : 'narrow', width: Math.round(hostRect.width), height: Math.round(hostRect.height), start, startWrap, sectionHead, services: svc, avoid, gutterX: Math.max(10, Math.round(firstBodyX - 34)) };
  }

  function build() {
    const m = measure();
    // the plant only needs to reach the end of the services, not the whole page
    const lastSvc = m.services[m.services.length - 1];
    const stop = lastSvc ? Math.max(lastSvc.body.y + lastSvc.body.h, lastSvc.frame.y + lastSvc.frame.h) + 70 : m.height;
    m.height = Math.min(m.height, Math.round(stop));
    state.layout = layoutFromRects(m);
    state.data = buildSpine(state.layout, services);
    mount.style.height = `${state.data.height}px`;
    mount.innerHTML = spineSvg(state.data);
    state.art = mount.querySelector('svg');
    // every element exists twice (a light-ink copy over the hero, a dark-ink copy below it), and both are updated together
    const all = (sel) => [...state.art.querySelectorAll(sel)];
    const els = { stems: state.data.stems.map((_, i) => all(`[data-st="${i}"]`)), items: state.data.items.map((_, n) => all(`[data-it="${n}"]`)) };
    els.petals = els.items.map((list) => (list[0] && list[0].classList.contains('bloom') ? list.map((el) => [...el.querySelectorAll('.petal')]) : null));
    els.core = els.items.map((list) => (list[0] && list[0].classList.contains('bloom') ? list.map((el) => el.querySelector('.core')) : null));
    state.els = els;
    state.drawn = state.data.stems.map(() => -1);
    state.u = state.data.items.map(() => -1);
    mount.dataset.ready = '1';
  }

  function apply(headY) {
    const { stems, items } = state.data, drawn = [];
    stems.forEach((st, i) => { drawn[i] = st.kind === 'twig' ? 0 : reachLen(st.c, headY); });
    stems.forEach((st, i) => { if (st.kind === 'twig') drawn[i] = clamp((drawn[st.parent] - st.at) * 1.15, 0, st.c.L); });
    stems.forEach((st, i) => {
      if (Math.abs(drawn[i] - state.drawn[i]) < 0.4 && state.drawn[i] >= 0) return;
      state.drawn[i] = drawn[i];
      const off = String(1 - clamp(drawn[i] / (st.c.L || 1), 0, 1));
      for (const el of state.els.stems[i]) el.style.strokeDashoffset = off;
    });
    const unf = state.layout.mode === 'wide' ? 78 : 40;
    items.forEach((it, n) => {
      const list = state.els.items[n]; if (!list.length) return;
      const span = it.type === 'bloom' ? unf * 1.5 : it.type === 'seed' ? 10 : unf;
      const tip = drawn[it.stem] >= stems[it.stem].c.L - 0.5 && it.s >= stems[it.stem].c.L - 1; // a bloom at the very tip opens once its stem is complete
      const u = tip ? 1 : clamp((drawn[it.stem] - it.s) / span, 0, 1), q = Math.round(u * 50) / 50;
      if (q === state.u[n]) return;
      state.u[n] = q;
      const e = 1 - Math.pow(1 - u, 3);
      list.forEach((el, c) => {
        el.style.opacity = u > 0 ? '1' : '0';
        if (it.type === 'leaf' || it.type === 'bud') el.style.transform = u >= 1 ? 'none' : `rotate(${(it.fold * (1 - e)).toFixed(1)}deg) scale(${lerp(0.2, 1, e).toFixed(3)}, ${lerp(0.04, 1, e).toFixed(3)})`;
        else if (it.type === 'seed') el.style.transform = `scale(${lerp(0.3, 1, e).toFixed(3)})`;
        else {
          state.els.petals[n][c].forEach((p, k) => { const pu = clamp(u * 1.6 - k * 0.14, 0, 1), pe = 1 - Math.pow(1 - pu, 3); p.style.opacity = pu > 0 ? '1' : '0'; p.style.transform = pu >= 1 ? 'none' : `scale(${lerp(0.1, 1, pe).toFixed(3)})`; });
          const core = state.els.core[n][c]; const cu = clamp(u * 1.6 - 0.7, 0, 1); core.style.opacity = cu > 0 ? '1' : '0'; core.style.transform = `scale(${lerp(0.2, 1, cu).toFixed(3)})`;
        }
      });
    });
    state.head = headY;
  }

  function frontNow() {
    const top = host.getBoundingClientRect().top + window.scrollY;
    const intro = state.layout ? state.layout.split + 20 : 0; // the hero part grows on arrival
    return Math.max(state.target, intro, window.scrollY + window.innerHeight * 0.78 - top);
  }

  function tick(t) {
    state.raf = 0;
    const dt = Math.min(0.05, state.last ? (t - state.last) / 1000 : 0.016); state.last = t;
    const goal = frontNow();
    state.target = Math.max(state.target, goal);
    const gap = state.target - state.head;
    if (gap < 0.5) { apply(state.target); state.last = 0; return; }
    const step = Math.max(gap * (1 - Math.exp(-dt / 0.32)), Math.min(gap, 95 * dt));
    apply(state.head + step);
    state.raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!state.raf && !reduced) state.raf = requestAnimationFrame(tick); };

  function start() {
    build();
    if (reduced) { apply(Infinity); } else { apply(0); state.head = 0; kick(); }
    document.documentElement.classList.add('spine-on');
  }

  let timer = 0;
  const rebuild = () => {
    const keep = state.head;
    const active = [...document.querySelectorAll('.is-active[data-svc]')].map((e) => e.getAttribute('data-svc'));
    build();
    active.forEach((k) => mark(k, true)); // the new drawing keeps a highlight that was on when it was replaced
    if (reduced) apply(Infinity); else { state.drawn = state.data.stems.map(() => -1); apply(keep); kick(); }
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(rebuild, 160); };

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(host);

  // measurements are only right once the web fonts have loaded
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => { start(); });

  // a link and its branch highlight each other (pointer and keyboard)
  const mark = (key, on) => { document.querySelectorAll(`[data-svc="${key}"]`).forEach((el) => el.classList.toggle('is-active', on)); };
  document.querySelectorAll('.routes a[data-svc], .branch-link[data-svc], .hero-label[data-svc]').forEach((el) => {
    const key = el.getAttribute('data-svc') ?? '';
    el.addEventListener('mouseenter', () => mark(key, true)); el.addEventListener('mouseleave', () => mark(key, false));
    el.addEventListener('focus', () => mark(key, true)); el.addEventListener('blur', () => mark(key, false));
  });

  window.__growSpine = { state, rebuild, apply: (y) => apply(y), measure };
  return state;
}
