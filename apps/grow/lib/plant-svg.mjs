// Turns the data from botanical.mjs into markup. Pure, so the site and any demo or test render it identically.
// The drawing is decorative (aria-hidden). Printed labels are pointer-only links: the real, keyboard-reachable
// service links are plain HTML elsewhere on the page.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (dl, du) => `--dl:${dl}ms${du ? `;--du:${du}ms` : ''}`;

export function plantHtml(data, { cls = '', labels = true } = {}) {
  const { width: W, height: H, dy, ground, trunk, branches } = data;
  const out = [];
  out.push(`<div class="plant-box ${cls}" data-plant aria-hidden="true" style="aspect-ratio:${W} / ${H}">`);
  out.push(`<svg class="plant" viewBox="0 0 ${W} ${H}" focusable="false" preserveAspectRatio="xMidYMax meet"><g transform="translate(0 ${dy})">`);
  if (ground) {
    const s = ground.seed;
    out.push(`<g class="ground"><path class="hatch grow-in" style="${t(0)}" d="${ground.lines}"/><g transform="translate(${s.x} ${s.y}) rotate(${s.a})"><g class="seed" style="${t(s.dl, s.du)}"><path class="lo" d="${s.d}"/><path class="lv" d="${s.line}"/></g></g></g>`);
  }
  out.push(`<g class="trunk">${trunk.edges.map((d) => `<path class="stem draw" pathLength="1" style="${t(trunk.dl, trunk.du)}" d="${d}"/>`).join('')}<path class="hatch grow-in" style="${t(trunk.dl + 300)}" d="${trunk.hatch}"/></g>`);
  for (const b of branches) {
    out.push(`<g class="branch" data-svc="${esc(b.key)}">`);
    out.push(b.edges.map((d) => `<path class="stem draw" pathLength="1" style="${t(b.dl, b.du)}" d="${d}"/>`).join(''));
    out.push(`<path class="hatch grow-in" style="${t(b.dl + 200)}" d="${b.hatch}"/>`);
    for (const w of b.twigs) out.push(w.edges.map((d) => `<path class="stem twig draw" pathLength="1" style="${t(w.dl, w.du)}" d="${d}"/>`).join(''));
    for (const it of b.items) {
      const pos = `translate(${it.x} ${it.y}) rotate(${it.a})`;
      if (it.type === 'bloom') {
        const sh = it.shape;
        out.push(`<g transform="${pos}" class="bloom">${sh.petals.map((p, k) => `<g transform="rotate(${p.a})"><g class="petal" style="${t(it.dl + k * 90)}"><path class="lo" d="${p.d}"/><path class="lv" d="${p.rib}"/></g></g>`).join('')}<g class="bloom-core" style="${t(it.dl + 5 * 90 + 60)}"><path class="lv" d="${sh.stamens}"/><circle class="lo" r="${sh.centre}" cx="0" cy="0"/></g></g>`);
      } else {
        out.push(`<g transform="${pos}"><g class="item leaf" style="${t(it.dl)};--fold:${it.fold}deg"><path class="lo" d="${it.shape.outline}"/><path class="lv" d="${it.shape.veins}"/>${it.shape.hatch ? `<path class="lh" d="${it.shape.hatch}"/>` : ''}</g></g>`);
      }
    }
    out.push('</g>');
  }
  if (labels) for (const l of data.labels) out.push(`<path class="leader draw" pathLength="1" data-svc="${esc(l.key)}" style="${t(l.dl, l.du)}" d="${l.leader}"/>`);
  out.push('</g></svg>');
  if (labels) for (const l of data.labels) {
    out.push(`<a class="plant-label" data-svc="${esc(l.key)}"${l.href ? ` href="${esc(l.href)}" data-cross-site="${esc(l.siteKey)}"` : ''} tabindex="-1" style="left:${r(l.ax / W * 100)}%;top:${r((l.ay + dy) / H * 100)}%;${t(l.dl)}"><i>${esc(l.numeral)}</i> ${esc(l.name)}</a>`);
  }
  out.push('</div>');
  return out.join('');
}
const r = (n) => Math.round(n * 100) / 100;
