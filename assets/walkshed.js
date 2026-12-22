// Walkshed map of a route. The build computes, for each path end, the walking distance from
// the nearest point of the route (pages.network_json). This script cuts each path where the
// chosen walk runs out, draws the reached paths as one pale band, and fills the buildings
// within reach.
(async function () {
  const root = document.querySelector('[data-explorer]');
  if (!root) return;
  const net = await (await fetch(root.dataset.src)).json();
  const $ = id => document.getElementById(id);
  const svg = $('ws-map');
  const dist = $('ws-dist');
  const footprints = new Map(Array.from(svg.querySelectorAll('[data-b]'), p => [Number(p.dataset.b), p]));
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const rows = Array.from(root.querySelectorAll('.reached li[data-b]'));

  // Cumulative lengths of each drawn path, to cut it at a share of its length.
  const drawn = net.edges.map(([, , , c]) => {
    const cum = [0];
    for (let k = 2; k < c.length; k += 2) {
      cum.push(cum[cum.length - 1] + Math.hypot(c[k] - c[k - 2], c[k + 1] - c[k - 1]));
    }
    return cum;
  });

  function union(spans) {
    spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const out = [];
    for (const [s, e] of spans) {
      if (out.length && s <= out[out.length - 1][1]) {
        out[out.length - 1][1] = Math.max(out[out.length - 1][1], e);
      } else out.push([s, e]);
    }
    return out;
  }

  // The same rule as geo.Network.reached_from.
  function reached(limit) {
    const parts = [];
    net.edges.forEach(([du, dv, length, , sources], i) => {
      const spans = [];
      const a = du < 0 ? -1 : limit - du;
      const b = dv < 0 ? -1 : limit - dv;
      if (a > 0) spans.push([0, Math.min(a, length)]);
      if (b > 0) spans.push([Math.max(0, length - b), length]);
      for (const o of sources) spans.push([Math.max(0, o - limit), Math.min(length, o + limit)]);
      for (const [s, e] of union(spans)) parts.push([i, s, e]);
    });
    return parts;
  }

  function cut(i, s, e) {
    const c = net.edges[i][3];
    const cum = drawn[i];
    const total = cum[cum.length - 1];
    const length = net.edges[i][2];
    const from = s / length * total;
    const to = e / length * total;
    const at = d => {
      let k = 1;
      while (k < cum.length - 1 && cum[k] < d) k++;
      const span = cum[k] - cum[k - 1] || 1;
      const t = Math.min(1, Math.max(0, (d - cum[k - 1]) / span));
      return [c[2 * k - 2] + t * (c[2 * k] - c[2 * k - 2]), c[2 * k - 1] + t * (c[2 * k + 1] - c[2 * k - 1])];
    };
    const pts = [at(from)];
    for (let k = 1; k < cum.length - 1; k++) if (cum[k] > from && cum[k] < to) pts.push([c[2 * k], c[2 * k + 1]]);
    pts.push(at(to));
    return 'M' + pts.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join('L');
  }

  function update() {
    const limit = Number(dist.value);
    const parts = reached(limit);
    const total = parts.reduce((sum, [, s, e]) => sum + e - s, 0);
    $('ws-band').setAttribute('d', parts.filter(([, s, e]) => e - s > 0.5).map(p => cut(...p)).join(''));
    const inside = new Set(net.buildings.filter(([, d]) => d <= limit).map(([n]) => n));
    for (const [n, p] of footprints) p.classList.toggle('is-in', inside.has(n));
    let named = 0;
    for (const li of rows) {
      li.hidden = Number(li.dataset.d) > limit;
      if (!li.hidden) named++;
    }
    $('ws-dist-out').textContent = `${fmt(limit)} ft along the paths`;
    $('ws-summary').textContent = `A ${fmt(limit)} ft walk from the route reaches ${fmt(total)} ft ` +
      `of path and ${inside.size} buildings.`;
    root.dataset.listed = String(named);
    root.dataset.length = total.toFixed(2);
    root.dataset.buildings = String(inside.size);
  }

  // Pointing at a building names it on the map and marks it in the panel. Pointing at a name
  // in the list does the same.
  const info = new Map(net.buildings.map(([n, d, name, place]) => [n, { d, name, place }]));
  const hover = $('ws-hover');
  const hoverText = hover.querySelector('text');
  const pointed = $('ws-pointed');
  const pointedDefault = pointed.textContent;
  let current = null;

  function sentence({ d, name, place }) {
    const walk = d < 25 ? `is beside ${place}` : `is a ${fmt(Math.round(d / 10) * 10)} ft walk from ${place}`;
    return name ? `${name} ${walk}.` : `This building has no name in OpenStreetMap. It ${walk}.`;
  }

  function point(n) {
    if (n === current) return;
    current = n;
    for (const el of root.querySelectorAll('.is-shown, .is-active')) {
      el.classList.remove('is-shown', 'is-active');
    }
    if (n == null) {
      hover.setAttribute('hidden', '');
      pointed.textContent = pointedDefault;
      return;
    }
    const p = footprints.get(n);
    const b = info.get(n);
    p.classList.add('is-shown');
    root.querySelector(`.reached li[data-b="${n}"]`)?.classList.add('is-active');
    const vb = svg.viewBox.baseVal;
    const k = vb.width / svg.clientWidth;
    const box = p.getBBox();
    const x = Math.min(Math.max(box.x + box.width / 2, vb.x + 130 * k), vb.x + vb.width - 130 * k);
    const y = box.y - 8 * k < vb.y + 26 * k ? box.y + box.height + 22 * k : box.y - 8 * k;
    hoverText.setAttribute('x', x.toFixed(0));
    hoverText.setAttribute('y', y.toFixed(0));
    hoverText.textContent = b.name || 'No name in OpenStreetMap';
    hover.removeAttribute('hidden');
    pointed.textContent = sentence(b);
  }

  const group = $('ws-buildings-map');
  group.addEventListener('pointerover', event => {
    const n = event.target.dataset?.b;
    if (n !== undefined) point(Number(n));
  });
  group.addEventListener('pointerleave', () => point(null));
  for (const li of rows) {
    const n = Number(li.dataset.b);
    li.addEventListener('mouseenter', () => point(n));
    li.addEventListener('focus', () => point(n));
    li.addEventListener('mouseleave', () => point(null));
    li.addEventListener('blur', () => point(null));
  }

  root.querySelector('.controls').hidden = false;
  dist.addEventListener('input', update);
  update();
  root.dataset.ready = 'true';
})();
