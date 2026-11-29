// Markup for the spine. Pure (a string in, a string out), so tests and the browser use the same code.
// The art is drawn once, in a single mid-tone ink that reads on both the dark hero and the pale sections, so it is one
// stem all the way down with no change of colour at the background seam. Everything is aria-hidden.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function spineSvg(data) {
  const { width: W, height: H, stems, items } = data;
  const byStem = stems.map(() => []);
  items.forEach((it, n) => byStem[it.stem].push([it, n]));
  const g = stems.map((st, si) => {
    const vars = '';
    const parts = [];
    parts.push(st.edges.map((d) => `<path class="stem${st.kind === 'twig' ? ' twig' : ''}" data-st="${si}" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1" d="${d}"/>`).join(''));
    if (st.hatch) parts.push(`<path class="hatch" data-st="${si}" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1" d="${st.hatch}"/>`);
    for (const [it, n] of byStem[si]) {
      const pos = `translate(${it.x} ${it.y}) rotate(${it.a})`;
      if (it.type === 'seed') {
        parts.push(`<g transform="${pos}"><g class="item seed" data-it="${n}" style="opacity:0"><path class="lo" d="M0 -9C7 -5 7 5 0 9C-7 5 -7 -5 0 -9Z"/><path class="lv" d="M0 -6Q2 0 0 6"/></g></g>`);
      } else if (it.type === 'bloom') {
        const sh = it.shape;
        parts.push(`<g transform="${pos}"><g class="item bloom" data-it="${n}" style="opacity:0">${sh.petals.map((p, k) => `<g transform="rotate(${p.a})"><g class="petal" data-p="${k}"><path class="lo" d="${p.d}"/><path class="lv" d="${p.rib}"/></g></g>`).join('')}<g class="core"><path class="lv" d="${sh.stamens}"/><circle class="lo" r="${sh.centre}" cx="0" cy="0"/></g></g></g>`);
      } else {
        parts.push(`<g transform="${pos}"><g class="item leaf" data-it="${n}" style="opacity:0;--fold:${it.fold}deg"><path class="lo" d="${it.shape.outline}"/><path class="lv" d="${it.shape.veins}"/>${it.shape.hatch ? `<path class="lh" d="${it.shape.hatch}"/>` : ''}</g></g>`);
      }
    }
    return `<g class="stem-g${st.kind === 'branch' ? ' branch' : ''}" data-svc="${esc(st.key ?? '')}"${vars}>${parts.join('')}</g>`;
  }).join('');
  return `<svg class="spine-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><g class="spine-ink">${g}</g></svg>`;
}
