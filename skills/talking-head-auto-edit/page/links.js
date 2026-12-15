// talking-head-auto-edit engine, part 4e: the `links` look (styles/links, Nerd 11.12: the "Связи" concept, picked from
// ten and drawn as 48 screens on the canvas "Creator cards — concepts"). Every card is a small graph: brands are white
// circles with their real logos, ideas are outlined circles, relations are labelled arrows, and one coral link marks
// what is being said right now. Deep teal stage, Rethink Sans for heads, Onest for labels.
//
// The layout is the split of the creator look (the presenter in a window at the bottom, the head breaking out of its
// top edge), but the top half is drawn here directly, not as a cropped card: a header (who / what) and the graph.
// Everything is laid out in "mock" units, the 405 x 720 phone of the design canvas (1 unit = W / 405 px).
//
// Motion (Hallmark's craft rules, github.com/Nutlope/hallmark, applied to video): each element arrives on its own word
// with ONE motion, a fade with a short rise (no scale, no bounce, no blur), eased out over ~0.4 s; links draw from their
// source and grow their arrowhead last; numbers count up eased out; the card leaves with a short fade (eased in).
'use strict';

const LINKS = () => typeof STYLE !== 'undefined' && STYLE && ['links', 'glow'].includes(STYLE.name) && typeof V !== 'undefined' && V;   // glow (glow.js) draws the same cards its own way
const LK = {};   // type -> function (g, t, b, area): draws the graph in mock units inside area {x, y, w, h}
const LP = () => {   // the palette (styles/links/style.json "links"), with the design canvas's values as defaults
  const s = (typeof STYLE !== 'undefined' && (STYLE.links || STYLE.glow)) || {};
  return { st: s.stage || '#0F3B3A', tx: s.text || '#EAF2EF', mut: s.mute || '#A9C4C0', line: s.line || '#5B8E8A',
    hot: s.hot || '#F07F5F', hotInk: s.hotInk || '#2A100A', deep: s.deep || '#0B2E2D', node: s.node || '#FFFFFF' };
};
const MU = () => W / 405;   // px per mock unit

// ------------------------------------------------------------------ timing
const ENTER = .42;
const atOf = (b, it, i, step = .45) => (it && it.at != null ? it.at : b.start + .25 + i * step);
const kIn = (t, at, d = ENTER) => eOut(prog(t, at - .04, d));
// one motion: fade + rise (3 mock units ~ 8 px)
function arrive(g, k, fn) { if (typeof GLOW === 'function' && GLOW()) return glowArrive(g, k, fn); if (k <= 0) return; g.save(); g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 3); fn(); g.restore(); }

// ------------------------------------------------------------------ text
const HF = (s, w = 800) => font(s, w, HEAD);
const BF = (s, w = 600) => font(s, w, SANS);
function lab(g, s, x, y, o = {}) {   // a label; o: size, color, bold, align (center|left|right), base (middle)
  const P = LP(); g.save(); g.font = o.bold ? HF(o.size || 15) : BF(o.size || 15, o.weight || 600);
  g.fillStyle = o.color || P.tx; g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  const s2 = String(s ?? '');
  // never cut a text (Nerd 12.12: "no three dots in a video"): shrink it, then break it over two lines
  if (o.maxW && g.measureText(s2).width > o.maxW) {
    let sz = o.size || 15; const min = Math.max(10, sz * .72), set = () => { g.font = o.bold ? HF(sz) : BF(sz, o.weight || 600); };
    while (sz > min && g.measureText(s2).width > o.maxW) { sz -= .5; set(); }
    if (g.measureText(s2).width > o.maxW) {
      const ls = wrap(g, s2, o.maxW).slice(0, 2), lh = sz * 1.08;
      ls.forEach((l, i) => txt(g, l, x, y + (i - (ls.length - 1) / 2) * lh));
      g.restore(); return o.maxW;
    }
  }
  txt(g, s2, x, y); const w = g.measureText(s2).width; g.restore(); return w;
}
function lines(g, s, maxW, size, bold = true, maxLines = 3) {   // wrap at size, shrinking until it fits maxLines
  let sz = size;
  for (; sz > 11; sz -= 1) { g.font = bold ? HF(sz) : BF(sz); const ls = wrap(g, String(s ?? ''), maxW); if (ls.length <= maxLines) return { ls, sz }; }
  g.font = bold ? HF(sz) : BF(sz); return { ls: wrap(g, String(s ?? ''), maxW).slice(0, maxLines), sz };
}

// ------------------------------------------------------------------ the parts of a graph
function circle(g, x, y, d, style = 'line', k = 1) {
  if (typeof GLOW === 'function' && GLOW()) return glowTile(g, x, y, d, style, k);
  const P = LP(); if (k <= 0) return; g.save(); g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 3);
  g.beginPath(); g.arc(x, y, d / 2, 0, Math.PI * 2);
  if (style === 'fill') { g.fillStyle = P.tx; g.fill(); }
  else if (style === 'hot') { g.fillStyle = P.hot; g.fill(); }
  else if (style === 'white') { g.fillStyle = P.node; g.fill(); }
  else { g.fillStyle = P.st; g.fill(); g.lineWidth = 2.4; g.strokeStyle = P.line; if (style === 'dash') g.setLineDash([5, 5]); g.stroke(); }
  g.restore();
}
// a node: a circle with its text inside (wrapped) or a logo; style fill | hot | line | dash
function node(g, x, y, d, text, style = 'line', k = 1, o = {}) {
  if (typeof GLOW === 'function' && GLOW()) return glowNode(g, x, y, d, text, style, k, o);
  if (k <= 0) return; const P = LP(); circle(g, x, y, d, style, k);
  if (text == null || text === '') return;
  g.save(); g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 3);
  const ink = style === 'fill' ? P.st : style === 'hot' ? P.hotInk : style === 'dash' ? P.mut : P.tx;
  const { ls, sz } = lines(g, text, d * .78, o.size || Math.min(18, d * .2), true, o.maxLines || 3);
  g.font = HF(sz); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  ls.forEach((l, i) => txt(g, l, x, y + (i - (ls.length - 1) / 2) * sz * 1.08));
  g.restore();
}
// a brand: its real logo on a white circle (or, with none, a filled node with its name); ring: a coral ring
function brand(g, x, y, d, name, k = 1, o = {}) {
  if (typeof GLOW === 'function' && GLOW()) return glowBrand(g, x, y, d, name, k, o);
  if (k <= 0) return; const P = LP(), lg = name ? logoOf(name) : null;
  if (!lg) return node(g, x, y, d, initials(name, d), o.hot ? 'hot' : 'fill', k, { size: o.size });
  g.save(); g.globalAlpha *= clamp(k) * (o.fade ? .45 : 1); g.translate(0, (1 - k) * 3);
  if (o.ring) { g.beginPath(); g.arc(x, y, d / 2 + 3.5, 0, Math.PI * 2); g.fillStyle = P.hot; g.fill(); }
  g.beginPath(); g.arc(x, y, d / 2, 0, Math.PI * 2); g.fillStyle = P.node; g.fill();
  const m = d * .58; drawLogoMark(g, lg, x - m / 2, y - m / 2, m);
  g.restore();
}
function initials(name, d) {
  const s = String(name || '').trim(); if (!s) return '';
  if (d >= 70 || s.length <= 7) return s;   // a big node holds the name itself
  return s.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
// a link from (x1, y1) to (x2, y2), leaving r1 / r2 free at the ends, drawn to k; o: hot, dash, w, arrow (default true)
function link(g, x1, y1, x2, y2, r1, r2, k, o = {}) {
  if (typeof GLOW === 'function' && GLOW()) return glowLink(g, x1, y1, x2, y2, r1, r2, k, o);
  if (k <= 0) return; const P = LP();
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const ax = x1 + ux * (r1 + 4), ay = y1 + uy * (r1 + 4), bx = x2 - ux * (r2 + 6), by = y2 - uy * (r2 + 6);
  const kk = clamp(k), ex = lerp(ax, bx, kk), ey = lerp(ay, by, kk);
  g.save(); g.strokeStyle = o.color || (o.hot ? P.hot : P.line); g.lineWidth = o.w || (o.hot ? 3.6 : 2.6); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.dash) g.setLineDash([6, 7]);
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
  if (o.arrow !== false && kk > .7) {   // the head grows in over the last 30 % of the draw
    const hk = (kk - .7) / .3, s = 10 * hk;
    g.beginPath(); g.moveTo(ex - ux * s + uy * s * .7, ey - uy * s - ux * s * .7); g.lineTo(ex, ey); g.lineTo(ex - ux * s - uy * s * .7, ey - uy * s + ux * s * .7); g.stroke();
  }
  g.restore();
}
const kLink = (t, at) => eOut(prog(t, at - .1, .45));
// a pill: text on a rounded bar; style fill | hot | line | dash | deep; returns its width
function pill(g, x, y, text, style = 'fill', k = 1, o = {}) {
  if (typeof GLOW === 'function' && GLOW()) return glowPill(g, x, y, text, style, k, o);
  if (k <= 0) return 0; const P = LP(), h = o.h || 40, size = o.size || 17;
  let sz = size; g.save(); g.font = HF(sz); const s = String(text ?? ''), maxW = o.w || o.maxW || 340, pad = 32 + (o.logo ? h : 0) + (o.indent || 0);
  while (sz > 13 && g.measureText(s).width + pad > maxW) { sz -= .5; g.font = HF(sz); }   // shrink first
  // still too long: two lines inside the same pill, never cut (Nerd 12.12)
  let two = null;
  if (g.measureText(s).width + pad > maxW) { sz = Math.min(sz, (h - 10) / 2.2); g.font = HF(sz); two = wrap(g, s, maxW - pad).slice(0, 2); }
  const w = o.w || (two ? maxW : g.measureText(s).width + 32 + (o.logo ? h - 6 : 0)), x0 = o.align === 'left' ? x : x - w / 2;
  g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 3);
  g.beginPath(); roundRect(g, x0, y - h / 2, w, h, h / 2);
  const ink = style === 'fill' ? P.st : style === 'hot' ? P.hotInk : style === 'dash' ? P.mut : P.tx;
  if (style === 'fill') { g.fillStyle = P.tx; g.fill(); } else if (style === 'hot') { g.fillStyle = P.hot; g.fill(); }
  else if (style === 'deep') { g.fillStyle = P.deep; g.fill(); }
  else { g.lineWidth = 2.4; g.strokeStyle = P.line; if (style === 'dash') g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
  let tx0 = x0 + 16 + (o.indent || 0);
  if (o.logo) { const lg = logoOf(o.logo); const d = h - 8; g.beginPath(); g.arc(x0 + 4 + d / 2, y, d / 2, 0, Math.PI * 2); g.fillStyle = P.node; g.fill(); if (lg) drawLogoMark(g, lg, x0 + 4 + d * .2, y - d * .3, d * .6); tx0 = x0 + d + 14; }
  g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (two) two.forEach((l, i) => txt(g, l, tx0, y + (i - (two.length - 1) / 2) * sz * 1.1)); else txt(g, s, tx0, y);
  g.restore(); return w;
}
// a count-up number: the value eased out over 0.7 s from its `at`
function countText(b, t, at) {
  const v = Number(b.value); if (!isFinite(v)) return `${b.prefix || ''}${b.text ?? b.value ?? ''}${b.suffix || ''}`;
  const k = b.count === false ? 1 : eOut(prog(t, at, .7)), from = Number(b.from ?? 0);
  return `${b.prefix || ''}${fmtNum(from + (v - from) * k, b.decimals || 0)}${b.suffix || ''}`;
}
function bigText(g, s, cx, cy, maxW, size, color, k = 1) {
  if (k <= 0) return size; g.save(); g.font = HF(size); let sz = size; const w = g.measureText(s).width; if (w > maxW) { sz = size * maxW / w; g.font = HF(sz); }
  g.globalAlpha *= clamp(k); g.fillStyle = color || LP().tx; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (typeof GLOW === 'function' && GLOW()) { g.shadowColor = hexA(LP().hot, .55); g.shadowBlur = 30 * MU(); }   // glow: big type glows red
  txt(g, s, cx, cy + (1 - k) * 3); g.restore(); return sz;
}
const nameOf = it => (it && typeof it === 'object') ? (it.text || it.title || it.label || it.app || '') : String(it ?? '');
const logoName = it => (it && typeof it === 'object') ? (it.logo || it.domain || it.text || it.app) : it;
const hasLogo = it => !!logoOf(logoName(it));

// ------------------------------------------------------------------ the composition: header, graph, window
function linksHead(g, t, b, prev) {
  const P = LP(), ha = typeof headAt === 'function' ? headAt(b, t) : null, [l1, l2] = ha ? ha.head : headOf(b);
  const same = !ha && prev && isStack(prev) && headOf(prev).join('|') === [l1, l2].join('|');
  const from = ha ? ha.from : b.start - .05; let y = 26;
  if (l1) { arrive(g, same ? 1 : kIn(t, from), () => lab(g, l1, 22, y + 2, { align: 'left', size: 15, color: P.mut, maxW: 361 })); y += 22; }
  if (l2) {
    const { ls, sz } = lines(g, l2, 361, 27, true, 2);
    ls.forEach((ln, i) => arrive(g, same ? 1 : kIn(t, from + .06 * (i + 1)), () => lab(g, ln, 22, y + sz * .55 + i * sz * 1.1, { align: 'left', size: sz, bold: true })));
    y += ls.length * sz * 1.1;
  }
  return y + 12;
}
async function drawLinks(g, t, b) {
  if (typeof GLOW === 'function' && GLOW()) return drawGlow(g, t, b);   // the glow look (glow.js)
  const P = LP(), M = MU();
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  g.fillStyle = P.st; g.fillRect(0, 0, W, H);
  const fromCard = prev && isStack(prev), toCard = next && isStack(next);
  const out = toCard ? 0 : eIn(prog(t, b.end - .22, .22)), cardOut = toCard ? eIn(prog(t, b.end - .16, .16)) : 0;
  g.save(); g.scale(M, M);
  // the header stays put between cards that share it; the graph hands over with a quick fade
  const hb = (() => { g.save(); g.globalAlpha = 1 - out; const y = linksHead(g, t, b, prev); g.restore(); return y; })();
  const area = { x: 22, y: Math.max(hb, 70), w: 361, h: 0 }; area.h = 318 - area.y;
  const fn = LK[b.type];
  g.save(); g.globalAlpha = (1 - out) * (1 - cardOut);
  try {
    if (fn) {
      // the graph fills the room between the header and the window (no empty band above her): measured once on the
      // card's finished frame, then scaled up (at most 1.45x) and centred
      const f = FIT_OK.has(b.type) && !(b.type === 'article' && b.quote_img && IMG[b.quote_img]) ? linksFit(b, fn, area) : null;   // a real page fills the width as it is
      if (f) { g.translate(f.dx, f.dy); g.translate(area.x, area.y); g.scale(f.s, f.s); g.translate(-area.x, -area.y); }
      fn(g, t, b, area);
    }
  } catch (e) { if (!b._lkErr) { b._lkErr = 1; console.error(`LINKS ${b.type}@${b.start}: ${e.message}`); } }
  g.restore();
  if (b.toast && t >= (b.toast.at ?? b.start + 1)) pill(g, 202, 300, b.toast.text || '', 'hot', kIn(t, b.toast.at ?? b.start + 1), { logo: b.toast.logo });
  g.restore();
  // the presenter's window: rises in from below when she was full frame (as in the creator look)
  const wk = fromCard ? 1 : eOut5(prog(t, b.start - .02, .36));
  g.save(); g.translate(0, (1 - wk) * H * .4); await drawPopWindow(g, t, SP.win); g.restore();
  if (wk > .9) windowWords(g, t);
}

// ------------------------------------------------------------------ fit: the finished graph's box, scaled into the area
const FIT_OK = new Set(['list', 'flow', 'big', 'beforeafter', 'swap', 'compare', 'logos', 'apps', 'mindmap', 'chat', 'notify', 'timer',
  'table', 'stat', 'roadmap', 'cards', 'calendar', 'donut', 'search', 'poll', 'checklist', 'meter', 'bars', 'article', 'quote']);
function linksFit(b, fn, area) {
  const key = `${area.y.toFixed(1)}`;
  if (b._lkfit && b._lkfit.key === key) return b._lkfit;
  const q = 2, cw = Math.ceil(405 * q), ch = Math.ceil(330 * q), c = scratch('linksFit', cw, ch), x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch); x.scale(q, q);
  try { fn(x, b.end - .3, b, area); } catch (e) { return (b._lkfit = { key, s: 1, dx: 0, dy: 0 }); }
  const d = x.getImageData(0, 0, cw, ch).data; let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
  for (let yy = 0; yy < ch; yy += 2) for (let xx = 0; xx < cw; xx += 2) if (d[(yy * cw + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  if (x1 < 0) return (b._lkfit = { key, s: 1, dx: 0, dy: 0 });
  const bx = x0 / q, by = y0 / q, bw = (x1 - x0) / q + 2, bh = (y1 - y0) / q + 2;
  const s = Math.max(1, Math.min(1.45, area.w / bw, area.h / bh));
  // where the box lands after scaling about the area's corner, then moved to the area's centre
  const nx = area.x + (bx - area.x) * s, ny = area.y + (by - area.y) * s;
  return (b._lkfit = { key, s, dx: area.x + (area.w - bw * s) / 2 - nx, dy: area.y + (area.h - bh * s) / 2 - ny });
}

// ------------------------------------------------------------------ cards
// list: a numbered chain going down, each row on its word; the hero row coral with its note
LK.list = (g, t, b, A) => {
  const P = LP(), items = (b.items || []).slice(0, 5), n = items.length || 1, hero = typeof b.highlight === 'number' ? b.highlight : items.findIndex(i => i.hero);
  const gap = Math.min(64, A.h / n), y0 = A.y + gap / 2;
  items.forEach((it, i) => {
    const at = atOf(b, it, i), k = kIn(t, at), y = y0 + i * gap, hot = i === hero && t >= at;
    if (i) link(g, 44, y - gap, 44, y, 18, 18, kLink(t, at), { hot });
    node(g, 44, y, 38, String(i + 1), hot ? 'hot' : 'fill', k, { size: 16 });
    arrive(g, k, () => { lab(g, nameOf(it), 76, y - (hot && it.note ? 8 : 0), { align: 'left', size: 20, bold: true, maxW: 300 });
      if (hot && it.note) lab(g, it.note, 76, y + 13, { align: 'left', size: 13, color: P.hot, maxW: 300 }); });
  });
};
// flow: a chain of steps; up to 3 across (logos where the step is an app), more going down
// transfer (a flow with `transfer: true`): things leaving one place for another, as she names them - "your repo" on
// the left, the place they go on the right, and each named thing (`steps` 2..n-1, with a `lottie` icon) travelling
// along the coral link on its word and landing as a row under it; the last step's node turns coral on its word.
// The icons are Lottie animations (lottie.js), played as they land (Nerd 14.12: motion a designer made)
function linksTransfer(g, t, b, A) {
  const P = LP(), st = b.steps || [], from = st[0] || {}, to = st[st.length - 1] || {}, mids = st.slice(1, -1);
  const y = A.y + Math.max(58, A.h * .2), xl = 70, xr = 335, d = 92, k0 = kIn(t, atOf(b, from, 0));
  const toAt = atOf(b, to, st.length - 1, .6), hotK = eOut(prog(t, toAt - .05, .35));
  // the two places: white circles with their animated icons
  arrive(g, k0, () => { circle(g, xl, y, d, 'fill', 1); if (from.lottie) drawLottie(g, from.lottie, xl, y, d * .5, atOf(b, from, 0), t, { color: P.st, speed: .6 });
    lab(g, from.text || '', xl, y + d / 2 + 16, { size: 15, bold: true, maxW: 130 }); });
  const firstAt = mids.length ? atOf(b, mids[0], 1) : toAt, kTo = kIn(t, firstAt - .35);   // the place they go is there before the first thing leaves
  link(g, xl, y, xr, y, d / 2 + 4, d / 2 + 6, kLink(t, firstAt - .25), { hot: true, w: 4 });
  arrive(g, kTo, () => {
    circle(g, xr, y, d, hotK > .5 ? 'hot' : 'dash', 1);
    if (to.lottie && hotK > 0) drawLottie(g, to.lottie, xr, y, d * .58, toAt, t, { color: P.hotInk, speed: .6, alpha: hotK });
    else if (to.wait) drawLottie(g, to.wait, xr, y, d * .5, firstAt, t, { color: P.mut, speed: .6 });
    lab(g, to.text || '', xr, y + d / 2 + 16, { size: 15, bold: true, color: hotK > .5 ? P.hot : P.tx, maxW: 130 });
  });
  // what goes: each thing flies along the link on its word, then lands as a row under it
  const r0 = y + d / 2 + 56, rowY = i => r0 + i * 52;
  mids.forEach((it, i) => {
    const at = atOf(b, it, i + 1, .7), fly = eIO(prog(t, at - .1, .55)), land = eOut(prog(t, at + .35, .4));
    if (fly > 0 && fly < 1) {   // the packet on the link: its icon in a small coral disc
      const px = lerp(xl + d / 2 + 10, xr - d / 2 - 10, fly);
      g.save(); g.beginPath(); g.arc(px, y, 18, 0, Math.PI * 2); g.fillStyle = P.hot; g.fill(); g.restore();
      if (it.lottie) drawLottie(g, it.lottie, px, y, 24, at - .1, t, { color: P.hotInk, speed: .8 });
    }
    arrive(g, land, () => {
      const ry = rowY(i), x0 = 92;
      g.save(); g.fillStyle = i === mids.length - 1 || t < atOf(b, mids[i + 1] || to, i + 2, .7) ? 'rgba(240,127,95,.16)' : 'rgba(234,242,239,.07)';
      roundRect(g, 40, ry - 22, 325, 44, 22); g.fill(); g.restore();
      if (it.lottie) drawLottie(g, it.lottie, 68, ry, 32, at + .35, t, { color: P.hot, speed: .5 });
      lab(g, it.text || '', 96, ry, { size: 19, bold: true, align: 'left', maxW: 260 });
    });
  });
}
LK.flow = (g, t, b, A) => {
  if (b.transfer && (b.steps || []).length >= 3) return linksTransfer(g, t, b, A);
  const P = LP(), st = (b.steps || []).slice(0, 5), n = st.length;
  if (n > 3 || b.vertical) return LK.list(g, t, { ...b, items: st, highlight: n - 1 }, A);
  const xs = n === 1 ? [202] : n === 2 ? [90, 314] : [62, 202, 344], y = A.y + A.h * .45, d = 74;
  st.forEach((s, i) => {
    const at = atOf(b, s, i), k = kIn(t, at), last = i === n - 1;
    if (i) link(g, xs[i - 1], y, xs[i], y, d / 2, d / 2, kLink(t, at), { hot: last });
    if (hasLogo(s)) brand(g, xs[i], y, d, logoName(s), k, { ring: last && t >= at }); else node(g, xs[i], y, d, nameOf(s), last ? 'hot' : 'line', k, { size: 14 });
    if (hasLogo(s)) arrive(g, k, () => lab(g, nameOf(s), xs[i], y + d / 2 + 16, { size: 15, bold: true, maxW: 120 }));
  });
};
// big: one number (or word) set huge, counting up; its unit and label under it; the source as a brand node linked in
LK.big = (g, t, b, A) => {
  const P = LP(), at = b.start + .15, cy = A.y + A.h * .5;
  const src = b.kicker ? (b.kicker.logo || b.kicker.text) : (b.source ? String(b.source).split('·')[0].trim() : '');
  const top = A.y + 18;
  if (src) {
    const k = kIn(t, at - .05);
    if (logoOf(src)) { brand(g, 46, top, 44, src, k); if (!b.kicker) link(g, 46, top, 150, cy - 40, 22, 0, kLink(t, at + .2), { w: 2.2 }); }
    arrive(g, k, () => lab(g, b.kicker ? (b.kicker.text || src) : b.source, logoOf(src) ? 78 : 22, top, { align: 'left', size: 15, color: P.mut, maxW: 290 }));
  }
  // `letters`: the word built by animated letters (a Lottie typeface, one file per letter), one after another from
  // `letters_at` - kinetic type a motion designer drew (Nerd 14.12, the Lottie trial)
  if (b.letters && typeof drawLottie === 'function') {
    const ls = String(b.letters).toUpperCase().split(''), lw = Math.min(56, 340 / ls.length), la = b.letters_at ?? at;
    ls.forEach((ch, i) => drawLottie(g, 'type-' + ch, 202 + (i - (ls.length - 1) / 2) * lw, cy - 10, lw * 2.3, la + i * .09, t, { color: P.tx, color2: P.hot, speed: 1, px: 512 }));
    if (b.label) arrive(g, kIn(t, b.label_at ?? la + .9), () => lab(g, b.label, 202, cy + lw * 1.1, { size: 20, color: P.mut, bold: true, maxW: 361 }));
    return;
  }
  // `scene`: an illustration that plays (a Lottie scene, its own colours) over the number or word
  if (b.scene && typeof drawLottie === 'function') {
    const sw = Math.min(250, A.h * 1.02), sx = 22 + sw / 2 - 18, sy = A.y + A.h * .5;
    arrive(g, kIn(t, at - .1), () => drawLottie(g, b.scene, sx, sy, sw, b.scene_at ?? at, t, { speed: b.scene_speed ?? 1, px: 720 }));
    const num = b.value != null ? countText(b, t, b.count_at ?? at) : String(b.text || ''), nx = 22 + sw - 20 + (383 - (22 + sw - 20)) / 2;
    const sz = bigText(g, num, nx, sy - 14, 383 - (22 + sw - 20), 80, P.tx, kIn(t, b.count_at ?? at));
    if (b.unit || b.label) arrive(g, kIn(t, b.label_at ?? at + .35), () => { const { ls: tl } = lines(g, [b.unit, b.label].filter(Boolean).join(' '), 383 - (22 + sw - 20), 16, true, 3);
      tl.forEach((l, i) => lab(g, l, nx, sy - 14 + sz * .55 + 14 + i * 19, { size: 16, color: P.mut, bold: true })); });
    return;
  }
  const num = b.value != null ? countText(b, t, at) : String(b.text || '');
  // `lottie`: an animated icon over the word in a coral circle, played on its own word (`lottie_at`): a lock that
  // springs open on "hacked" (Nerd 14.12, the Lottie trial)
  const lo = b.lottie && typeof drawLottie === 'function' ? b.lottie : null, ic = lo ? 96 : 0, wy = lo ? cy + 52 : cy;
  if (lo) { const la = b.lottie_at ?? at, kc = kIn(t, at - .1);
    arrive(g, kc, () => { g.beginPath(); g.arc(202, cy - 50, ic / 2, 0, Math.PI * 2); g.fillStyle = P.hot; g.fill();
      drawLottie(g, lo, 202, cy - 50, ic * .62, la, t, { color: P.hotInk, speed: b.lottie_speed ?? .35 }); }); }
  const sz = bigText(g, num, 202, wy, 361, b.value != null ? 110 : (lo ? 56 : 64), P.tx, kIn(t, at));
  if (b.unit || b.label) arrive(g, kIn(t, b.label_at ?? at + .35), () => lab(g, [b.unit, b.label].filter(Boolean).join(' '), 202, wy + sz * .55 + 14, { size: 17, color: P.mut, maxW: 361 }));
  if (b.strike != null) { const k = eOut(prog(t, b.strike, .35)); if (k > 0) { g.save(); g.strokeStyle = P.hot; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, cy); g.lineTo(lerp(40, 364, k), cy); g.stroke(); g.restore(); } }
  if (b.stamp && b.stamp.text) pill(g, 202, Math.min(A.y + A.h - 18, cy + sz * .55 + 44), b.stamp.text, 'hot', kIn(t, b.stamp.at ?? at + 1));
};
// beforeafter / swap: the old thing fades, a coral arrow carries it to the new one
function becomes(g, t, b, A, before, after) {
  const P = LP(), y = A.y + A.h * .48, kb = kIn(t, before.at ?? b.start + .2), at = after.at ?? b.start + 1, ka = kIn(t, at);
  const lb = hasLogo(before), la = hasLogo(after);
  if (lb) brand(g, 84, y, 86, logoName(before), kb, { fade: t >= at }); else node(g, 84, y, 92, nameOf(before), 'dash', kb, { size: 15 });
  link(g, 84, y, 322, y, 46, 54, kLink(t, at), { hot: true, w: 4 });
  if (la) brand(g, 322, y, 104, logoName(after), ka, { ring: true }); else node(g, 322, y, 108, nameOf(after), 'hot', ka, { size: 16 });
  // the value each side is about ("4", "$20", "3 s") big under it (Lera 12.12, "strange slides: said what?": the values were never drawn)
  const vb = before.value != null && String(before.value).trim() ? String(before.value).trim() : '', va = after.value != null && String(after.value).trim() ? String(after.value).trim() : '';
  arrive(g, kb, () => { let yy = y + (lb ? 62 : 58); if (lb) { lab(g, nameOf(before), 84, yy, { size: 15, bold: true, color: P.mut, maxW: 150 }); yy += 20; }
    if (vb) { lab(g, vb, 84, yy + 10, { size: 30, bold: true, color: P.mut, maxW: 150 }); yy += 34; } if (before.label) lab(g, before.label, 84, yy, { size: 13, color: P.mut, maxW: 150 }); });
  arrive(g, ka, () => { let yy = y + (la ? 70 : 64); if (la) { lab(g, nameOf(after), 322, yy, { size: 16, bold: true, maxW: 150 }); yy += 20; }
    if (va) { lab(g, va, 322, yy + 10, { size: 30, bold: true, color: P.hot, maxW: 150 }); yy += 34; } if (after.label) lab(g, after.label, 322, yy, { size: 13, color: P.mut, maxW: 150 }); });
  if (b.badge) arrive(g, kIn(t, at + .2), () => lab(g, b.badge, 203, y - 22, { size: 14, color: P.hot, bold: true }));
}
LK.beforeafter = (g, t, b, A) => becomes(g, t, b, A, b.before || {}, b.after || {});
LK.swap = (g, t, b, A) => becomes(g, t, b, A, { text: b.old, logo: b.old, at: b.start + .2 }, { text: b.new, logo: b.new, at: b.at, label: b.badge });
// compare: two titles, each with its points hanging under it
LK.compare = (g, t, b, A) => {
  const P = LP(), sides = [b.left || {}, b.right || {}], xs = [104, 300];
  sides.forEach((s, j) => {
    const at0 = (s.items && s.items[0] && s.items[0].at != null ? s.items[0].at : b.start + .2 + j * .8) - .25, k = kIn(t, at0), hot = !b.neutral && j === 1;
    const ty = A.y + 22;
    if (hasLogo(s.title)) brand(g, xs[j], ty, 44, s.title, k); else pill(g, xs[j], ty, s.title || '', hot ? 'hot' : 'line', k, { size: 16, maxW: 175 });
    (s.items || []).slice(0, 4).forEach((it, i) => {
      const at = atOf(b, it, i + j * 3), y = ty + 54 + i * 50;
      link(g, xs[j], i ? y - 50 : ty, xs[j], y, i ? 20 : 24, 20, kLink(t, at), { hot: hot && i === 0 });
      pill(g, xs[j], y, nameOf(it), i === 0 && hot ? 'hot' : 'fill', kIn(t, at), { size: 15, maxW: 175, w: 170 });
    });
  });
};
// logos: brands on their names; with `group` they are pulled into one ring with its label
LK.logos = (g, t, b, A) => {
  const P = LP(), it = (b.items || []).slice(0, 6), n = it.length, cy = A.y + A.h * .45;
  if (b.group && b.group.label && n) {
    const ga = b.group.at ?? b.end - 1, gk = eOut(prog(t, ga, .5)), r = 96;
    it.forEach((x, i) => {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n, ox = 202 + Math.cos(a) * r * 1.25, oy = cy + Math.sin(a) * r * .9;
      brand(g, ox, oy, 58, logoName(x), kIn(t, atOf(b, x, i)));
      link(g, ox, oy, 202, cy, 30, 42, gk, { hot: i === 0 });
    });
    node(g, 202, cy, 82, b.group.label, 'hot', gk, { size: 15 });
    return;
  }
  const cols = n <= 3 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), d = n <= 3 ? 86 : 64;
  it.forEach((x, i) => {
    const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols), x0 = 202 + (c - (inRow - 1) / 2) * (361 / Math.max(cols, 2.6));
    const y = rows === 1 ? cy : cy + (r - .5) * (d + 40), k = kIn(t, atOf(b, x, i));
    brand(g, x0, y, d, logoName(x), k); arrive(g, k, () => lab(g, nameOf(x), x0, y + d / 2 + 15, { size: 15, bold: true, maxW: 120 }));
  });
};
// apps / mindmap: a centre with what plugs into it, each arrow on its word
function hub(g, t, b, A, center, items) {
  const P = LP(), it = items.slice(0, 6), n = it.length, cx = 202, cy = A.y + A.h * .5, rx = 150, ry = Math.min(98, A.h * .42);
  const ck = kIn(t, b.viaAt ?? b.start + .1);
  const pos = it.map((x, i) => { const a = Math.PI + (i + .5) * Math.PI * 2 / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  it.forEach((x, i) => {
    const at = atOf(b, x, i), k = kIn(t, at), [ox, oy] = pos[i];
    link(g, ox, oy, cx, cy, 30, 44, kLink(t, at + .1), { hot: i === n - 1 });
    if (hasLogo(x)) { brand(g, ox, oy, 56, logoName(x), k); arrive(g, k, () => lab(g, nameOf(x), ox, oy + 40, { size: 13, bold: true, maxW: 110 })); }
    else node(g, ox, oy, 64, nameOf(x), 'line', k, { size: 13 });
  });
  if (hasLogo(center)) brand(g, cx, cy, 84, logoName(center), ck, { ring: true }); else node(g, cx, cy, 88, nameOf(center), 'fill', ck, { size: 16 });
}
LK.apps = (g, t, b, A) => hub(g, t, b, A, b.center || '', b.nodes || []);
LK.mindmap = (g, t, b, A) => hub(g, t, b, A, b.center || '', b.nodes || []);
// a quote: the speaker or the source on top, a thread down into the words, the words lit as they are read
function quoteBlock(g, t, b, A, words, who, whoSub, whoLogo) {
  const P = LP(), k0 = kIn(t, b.start + .05), tx = String(words || '').replace(/\s+/g, ' ').trim().replace(/^["“”']+|["“”']+$/g, '');
  if (whoLogo && logoOf(whoLogo)) brand(g, 40, A.y + 20, 44, whoLogo, k0); else node(g, 40, A.y + 20, 44, initials(who, 44), 'fill', k0, { size: 15 });
  arrive(g, k0, () => { lab(g, who || '', 72, A.y + 12, { align: 'left', size: 16, bold: true, maxW: 300 }); if (whoSub) lab(g, whoSub, 72, A.y + 31, { align: 'left', size: 13, color: P.mut, maxW: 300 }); });
  const top = A.y + 56, { ls, sz } = lines(g, '“' + tx + '”', 300, 25, true, Math.max(3, Math.floor((A.h - 60) / 29)));
  link(g, 40, A.y + 20, 40, Math.min(A.y + A.h - 4, top + ls.length * sz * 1.18), 26, 0, kLink(t, b.start + .2), { arrow: true });
  const toks = ls.join(' ').split(' '), times = typeof quoteTimes === 'function' ? quoteTimes(b, toks) : null;
  // `mark`: the phrase where it stands is the one coral thing on the card once it is said (Lera 12.12: the phrase, never
  // each of its words wherever it comes)
  const nm = w => String(w).toLowerCase().replace(/[^a-z0-9']/g, ''), mw = String(b.mark || '').split(/\s+/).map(nm).filter(Boolean);
  let m0 = -1; if (mw.length) for (let i = 0; i + mw.length <= toks.length && m0 < 0; i++) if (mw.every((w, j) => nm(toks[i + j]) === w)) m0 = i;
  const inMark = i => m0 >= 0 && i >= m0 && i < m0 + mw.length;
  let wi = 0; g.save(); g.font = HF(sz); g.textAlign = 'left'; g.textBaseline = 'middle';
  ls.forEach((ln, li) => {
    let x = 66; const y = top + li * sz * 1.18 + sz * .5;
    for (const w of ln.split(' ')) {
      const when = times ? times[wi] : lerp(b.start + .3, b.end - .6, wi / Math.max(1, toks.length - 1)), lit = t >= when;
      g.globalAlpha = kIn(t, b.start + .25); g.fillStyle = lit ? (inMark(wi) ? P.hot : P.tx) : P.mut; txt(g, w, x, y); x += g.measureText(w + ' ').width; wi++;
    }
  });
  g.restore();
}
// article: the real page, as Lera's look shows it (12.12, references/taste.md good-article-real-page: "we should see the
// site it's from, not a shot of text"): a white page under its address (the site's mark and domain), the site's own top
// bar, its headline picture, and the paragraph shot from the page with the quote on the marker; read at a line a
// second like a post when it is taller than the space. A page that could not be shot: its quote, lit as it is read
LK.article = (g, t, b, A) => {
  const qi = b.quote_img && IMG[b.quote_img];
  if (!qi || blankImg(qi)) return quoteBlock(g, t, b, A, b.quote_text || b.title || '', b.speaker || b.site || '', [b.speaker ? b.site : '', b.date].filter(Boolean).join(', '), b.site);
  const ti = b.top_img && !blankImg(IMG[b.top_img]) && IMG[b.top_img], hi = b.head_img && !blankImg(IMG[b.head_img]) && IMG[b.head_img];
  const x = 22, w = 361, pad = 10, iw = w - pad * 2, barH = 26, top = A.y + 4, maxH = A.h - 8;
  const th = ti ? iw * ti.height / ti.width : 0, hh = hi ? Math.min(iw * hi.height / hi.width, 120) : 0, qh = iw * qi.height / qi.width;
  const h = pad + barH + 10 + (th ? th + 8 : 0) + (hh ? hh + 8 : 0) + qh + pad, shown = Math.min(h, maxH);
  const hold = 2.2, run = Math.max(0, t - b.start - hold), scroll = h > maxH ? Math.min(h - maxH, 20 * (run - .5 * Math.min(run, 1))) : 0;
  let host = ''; try { host = new URL(b.url).hostname.replace(/^www\./, ''); } catch { host = String(b.site || ''); }
  const k = kIn(t, b.start + .05);
  g.save(); g.globalAlpha *= k; g.translate(0, (1 - k) * 3);
  g.beginPath(); roundRect(g, x, top, w, shown, 14); g.clip();
  g.fillStyle = '#fff'; g.fillRect(x, top, w, shown);
  g.translate(0, -scroll); let y = top + pad;
  g.fillStyle = '#F1F1EF'; roundRect(g, x + pad, y, iw, barH, barH / 2); g.fill();
  const lg = logoOf(b.site) || logoOf(host); let bx = x + pad + 10;
  if (lg) { drawLogoMark(g, lg, bx, y + barH / 2 - 7, 14); bx += 20; }
  g.fillStyle = '#121212'; g.font = BF(12, 700); g.textAlign = 'left'; g.textBaseline = 'middle'; txt(g, host, bx, y + barH / 2 + .5);
  y += barH + 10;
  if (ti) { g.drawImage(ti, x + pad, y, iw, th); y += th + 8; }
  if (hi) { g.save(); g.beginPath(); roundRect(g, x + pad, y, iw, hh, 8); g.clip(); const s2 = Math.max(iw / hi.width, hh / hi.height); g.drawImage(hi, x + pad + (iw - hi.width * s2) / 2, y + (hh - hi.height * s2) / 2, hi.width * s2, hi.height * s2); g.restore(); y += hh + 8; }
  g.drawImage(qi, x + pad, y, iw, qh);
  g.restore();
};
LK.quote = (g, t, b, A) => quoteBlock(g, t, b, A, b.text || '', b.speaker || '', '', b.speaker);
// a real post: X's own shot of it (dark, as on X), full width, nothing drawn around it (Lera 12.12: "a real tweet",
// our author circle and thread around it looked strange). It is read, never flicked through (Nerd 14.12: the whole
// long post scrolled in 7 s, "nothing can be read"): its top is held while it lands, then it moves down at reading
// pace, about a line a second, and stops where the card ends; the rest of a long post stays below. Marked words on
// the marker.
LK.tweet = (g, t, b, A) => {
  const posts = b.posts && b.posts.length ? b.posts : [b];
  const cur = [...posts].reverse().find(p => t >= (p.at ?? b.start)) || posts[0], img = cur.shot && IMG[cur.shot];
  if (!img) return quoteBlock(g, t, b, A, cur.text || '', cur.author || '', cur.handle || '', cur.logo || cur.author);
  const at = cur.at ?? b.start;
  const x = 22, w = 361, top = A.y + 4, maxH = A.h - 8, s = w / img.width, h = img.height * s, shown = Math.min(h, maxH);
  const hold = 2.2, pace = 20, run = Math.max(0, t - at - hold);   // 20 mock units a second: a line of the post a second
  const scroll = h > maxH ? Math.min(h - maxH, pace * (run - .5 * Math.min(run, 1))) : 0;   // eased in over its first second
  const k = kIn(t, at + .05);
  g.save(); g.globalAlpha *= k; g.translate(0, (1 - k) * 3);
  g.beginPath(); roundRect(g, x, top, w, shown, 14); g.clip();
  g.drawImage(img, x, top - scroll, w, h);
  const mk = markK(cur, t); if (mk > 0 && IMG[cur.shot_mark]) { g.globalAlpha *= mk; g.drawImage(IMG[cur.shot_mark], x, top - scroll, w, h); }
  g.restore();
};
// chat: who asked and who answered, as two nodes and a thread; the answer streams in
LK.chat = (g, t, b, A) => {
  const P = LP(), ms = (b.messages || []).slice(-3); let y = A.y + 14;
  ms.forEach((m, i) => {
    const at = atOf(b, m, i, 1), k = kIn(t, at), me = m.from !== 'ai';
    const { ls, sz } = lines(g, m.text || '', 280, me ? 17 : 19, !me ? true : false, me ? 2 : 4);
    if (me) node(g, 40, y + 14, 36, 'You', 'fill', k, { size: 11 }); else brand(g, 40, y + 14, 36, b.assistant || 'AI', k);
    const n = me ? ls.length : Math.max(1, Math.ceil(ls.length * clamp((t - at) / Math.max(.6, (m.dur || 1.6)))));
    arrive(g, k, () => ls.slice(0, n).forEach((ln, j) => lab(g, ln, 72, y + 14 + j * sz * 1.2, { align: 'left', size: sz, bold: !me, color: me ? P.mut : P.tx })));
    const hgt = Math.max(36, ls.length * sz * 1.2) + 18;
    if (i < ms.length - 1) link(g, 40, y + 14, 40, y + hgt + 14, 20, 20, kLink(t, atOf(b, ms[i + 1], i + 1, 1)));
    y += hgt;
  });
};
// code: the lines typed into a dark panel; the result lands under it on a coral pill
LK.code = (g, t, b, A) => {
  const P = LP(), ls = (b.lines || []).slice(0, 6), lh = 22, ph = Math.min(A.h - (b.result ? 70 : 10), ls.length * lh + 26);
  const k = kIn(t, b.start + .05);
  g.save(); g.globalAlpha *= k; g.fillStyle = P.deep; roundRect(g, 22, A.y + 4, 361, ph, 14); g.fill(); g.restore();
  g.save(); g.font = `500 15px ui-monospace, Menlo, monospace`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const addAt = (ls.find(l => l.add) || {}).at;
  ls.forEach((l, i) => {
    const at = l.del ? b.start : atOf(b, l, i, .6), s = String(l.text || ''), n = l.del ? s.length : Math.floor(s.length * clamp((t - at) / Math.max(.3, s.length * .03)));
    if (t < at - .05) return; const y = A.y + 4 + 13 + i * lh + lh / 2 - 4;
    g.globalAlpha = k;
    if (l.del || l.add) { g.fillStyle = l.del ? 'rgba(240,127,95,.22)' : 'rgba(234,242,239,.14)'; g.fillRect(26, y - lh / 2 + 1, 353, lh - 2);
      g.fillStyle = l.del ? P.hot : P.tx; txt(g, l.del ? '−' : '+', 28, y); }
    g.fillStyle = l.out ? P.mut : P.tx;
    const shown = (b.terminal && !l.out ? '$ ' : '') + s.slice(0, n); txt(g, shown, 38, y);
    if (l.del && addAt != null) { const kk = eIO(prog(t, addAt - .1, .35)); if (kk > 0) { g.fillStyle = P.hot; g.fillRect(38, y + 1, g.measureText(shown).width * kk, 2); } }
  });
  g.restore();
  if (b.result) { const at = b.result.at ?? b.end - 1.2; link(g, 202, A.y + 4 + ph, 202, A.y + ph + 46, 0, 18, kLink(t, at), { hot: true }); pill(g, 202, A.y + ph + 62, b.result.text || '', 'hot', kIn(t, at + .2)); }
};
// browser: the page itself (its shot) under its address; arrows point at what is said
LK.browser = (g, t, b, A) => {
  const P = LP(), img = b.shot && IMG[b.shot], k = kIn(t, b.start + .05), url = String(b.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const n = Math.floor(url.length * clamp((t - b.start) / .7));
  pill(g, 22, A.y + 16, url.slice(0, n) || ' ', 'deep', k, { align: 'left', size: 14, h: 32, w: 361 });
  const top = A.y + 40, h = A.h - 44;
  if (img) {
    g.save(); g.globalAlpha *= kIn(t, b.start + .5); g.beginPath(); roundRect(g, 22, top, 361, h, 12); g.clip();
    const s = 361 / img.width; g.drawImage(img, 22, top, 361, img.height * s); g.restore();
  } else {
    arrive(g, kIn(t, b.start + .5), () => { const { ls, sz } = lines(g, b.headline || b.site || '', 330, 30, true, 3); ls.forEach((l, i) => lab(g, l, 202, top + 40 + i * sz * 1.15, { size: sz, bold: true })); if (b.sub) lab(g, b.sub, 202, top + 52 + ls.length * sz * 1.15, { size: 14, color: P.mut, maxW: 340 }); });
  }
};
// notify: each notification lands as a pill with its app's mark, newest on top
LK.notify = (g, t, b, A) => {
  const items = (b.items || []).slice(0, 5), shown = items.map((it, i) => [it, atOf(b, it, i, .7)]).filter(([, at]) => t >= at - .05);
  shown.reverse().forEach(([it, at], j) => pill(g, 22, A.y + 26 + j * 54, `${it.app ? it.app + ': ' : ''}${it.text || ''}`, j === 0 ? 'hot' : 'fill', kIn(t, at), { align: 'left', logo: it.app, h: 44, size: 15, w: 361, maxW: 361 }));
};
// timer: a ring that runs round, the time in the middle; two rows race side by side
LK.timer = (g, t, b, A) => {
  const P = LP(), rows = b.rows && b.rows.length ? b.rows.slice(0, 2) : [{ label: b.label, from: b.from ?? 0, to: b.to ?? 30, at: b.start + .2, dur: b.end - b.start - .4 }];
  const cy = A.y + A.h * .48, r = rows.length > 1 ? 58 : 80;
  rows.forEach((rw, i) => {
    const cx = rows.length > 1 ? (i ? 300 : 104) : 202, at = rw.at ?? b.start + .2, d = rw.dur || (b.end - at - .3), k = clamp((t - at) / d), v = lerp(rw.from ?? 0, rw.to ?? 30, k);
    g.save(); g.globalAlpha *= kIn(t, at - .2); g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = hexA(P.line, .5); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = i === rows.length - 1 ? P.hot : P.tx; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.001, rw.done || k >= 1 ? 1 : k)); g.stroke(); g.restore();
    const s = Math.round(v), txt0 = rw.unit ? `${s} ${rw.unit}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    bigText(g, txt0, cx, cy, r * 1.5, rows.length > 1 ? 30 : 44, P.tx, kIn(t, at - .2));
    if (rw.label) arrive(g, kIn(t, at - .2), () => lab(g, rw.label, cx, cy + r + 20, { size: 14, color: P.mut, maxW: 170 }));
  });
};
// table: brands (or titles) across, rows down; a tick is a coral node, a cross a dashed one
LK.table = (g, t, b, A) => {
  const P = LP(), cols = (b.columns || []).slice(0, 4), rows = (b.rows || []).slice(0, 4), first = cols.length > 1 && (cols[0] === '' || !logoOf(cols[0])) && rows.every(r => r.cells && isNaN(Number(r.cells[0])));
  const heads = first ? cols.slice(1) : cols, x0 = first ? 190 : 60, cw = (383 - x0) / Math.max(1, heads.length), hy = A.y + 22;
  heads.forEach((h, j) => { const x = x0 + cw * (j + .5), k = kIn(t, b.start + .1 + j * .08); if (logoOf(h)) brand(g, x, hy, 40, h, k); else arrive(g, k, () => lab(g, h, x, hy, { size: 14, bold: true, maxW: cw - 6 })); });
  const rh = Math.min(52, (A.h - 50) / Math.max(1, rows.length));
  rows.forEach((r, i) => {
    const at = atOf(b, r, i, .6), y = hy + 42 + i * rh, cells = r.cells || [];
    if (first) arrive(g, kIn(t, at), () => lab(g, cells[0], 22, y, { align: 'left', size: 15, bold: true, maxW: 160 }));
    heads.forEach((h, j) => {
      const v = String(cells[first ? j + 1 : j] ?? ''), x = x0 + cw * (j + .5), k = kIn(t, at + j * .06), hot = b.highlightCol === (first ? j + 1 : j);
      if (/^(✓|✔|yes|true)$/i.test(v)) node(g, x, y, 24, '', 'hot', k); else if (/^(✗|✕|x|no|false|-|—)$/i.test(v)) node(g, x, y, 24, '', 'dash', k);
      else arrive(g, k, () => lab(g, v, x, y, { size: 15, bold: hot, color: hot ? P.hot : P.tx, maxW: cw - 6 }));
    });
  });
};
// stat: the number counts, its line draws through point nodes, the last step a coral arrow (up or down)
LK.stat = (g, t, b, A) => {
  const P = LP(), at = b.start + .2, trend = b.trend || 'up', n = 6;
  const ys = { up: [.9, .8, .66, .55, .38, .05], down: [.05, .15, .35, .55, .72, .95], spike: [.8, .78, .75, .7, .6, .05], steady: [.7, .62, .55, .48, .4, .32], flat: [.5, .52, .48, .5, .49, .5] }[trend] || [.9, .8, .66, .55, .38, .05];
  const val = countText(b, t, at), sz = bigText(g, val, 202, A.y + 26, 300, 46, P.tx, kIn(t, at));
  if (b.label) arrive(g, kIn(t, at + .2), () => lab(g, b.label, 202, A.y + 26 + sz * .6 + 10, { size: 14, color: P.mut, maxW: 340 }));
  const top = A.y + 78, h = A.h - 96, pts = ys.map((y, i) => [40 + i * 64, top + y * h]);
  pts.forEach(([x, y], i) => {
    const k = eOut(prog(t, at + .3 + i * .12, .3));
    if (i) link(g, pts[i - 1][0], pts[i - 1][1], x, y, 6, i === n - 1 ? 12 : 6, k, { hot: i === n - 1, arrow: i === n - 1, w: i === n - 1 ? 4 : 2.6 });
    node(g, x, y, i === n - 1 ? 22 : 12, '', i === n - 1 ? 'hot' : 'fill', k);
  });
  if (b.xlabels && b.xlabels.length) { arrive(g, kIn(t, at + .4), () => { lab(g, b.xlabels[0], pts[0][0], top + h + 16, { size: 12, color: P.mut }); lab(g, b.xlabels[b.xlabels.length - 1], pts[n - 1][0], top + h + 16, { size: 12, color: P.mut }); }); }
  if (b.note) arrive(g, kIn(t, at + 1), () => lab(g, b.note, pts[n - 1][0] - 8, pts[n - 1][1] + (trend === 'down' ? -22 : 22), { size: 14, bold: true, color: P.hot, align: 'right', maxW: 200 }));
};
// roadmap: stops along a line; the one being named coral
LK.roadmap = (g, t, b, A) => {
  const P = LP(), st = (b.steps || []).slice(0, 5), n = st.length;
  if (n > 4) return LK.list(g, t, { ...b, items: st, highlight: -1 }, A);
  const y = A.y + A.h * .42, xs = st.map((_, i) => n === 1 ? 202 : 50 + i * (305 / (n - 1)));
  let cur = -1; st.forEach((s, i) => { if (t >= atOf(b, s, i, .8)) cur = i; });
  st.forEach((s, i) => {
    const at = atOf(b, s, i, .8), k = kIn(t, at);
    if (i) link(g, xs[i - 1], y, xs[i], y, 13, 13, kLink(t, at), { hot: i === cur });
    node(g, xs[i], y, 26, '', i === cur ? 'hot' : i < cur ? 'fill' : 'line', k);
    arrive(g, k, () => { if (s.label) { const w2 = lines(g, s.label, n > 3 ? 82 : 104, 15, true, 2); w2.ls.forEach((l, j) => lab(g, l, xs[i], y - 26 - (w2.ls.length - 1 - j) * w2.sz * 1.1, { size: w2.sz, bold: true, color: i === cur ? P.hot : P.tx })); }
      const { ls, sz } = lines(g, s.text || '', 96, 14, false, 3); ls.forEach((l, j) => lab(g, l, xs[i], y + 34 + j * sz * 1.2, { size: sz, color: i === cur ? P.tx : P.mut })); });
  });
};
// cards: a deck; each new card lands on top, the earlier ones step back and dim; "2 / 3" counts them
LK.cards = (g, t, b, A) => {
  const P = LP(), it = (b.items || []).slice(0, 4), n = it.length; let cur = 0; it.forEach((c, i) => { if (t >= atOf(b, c, i, 1)) cur = i; });
  it.forEach((c, i) => {
    if (i > cur) return; const back = cur - i, k = kIn(t, atOf(b, c, i, 1)), y = A.y + A.h * .45 - back * 16, w = 330 - back * 24;
    g.save(); g.globalAlpha *= back ? Math.max(.15, .5 - back * .15) : 1;
    pill(g, 202, y, c.title || '', back ? 'line' : 'fill', k, { h: 96, w, size: 24, maxW: w });
    g.restore();
    if (!back && c.sub) arrive(g, kIn(t, atOf(b, c, i, 1) + .15), () => lab(g, c.sub, 202, y + 66, { size: 15, color: P.mut, maxW: 330 }));
  });
  arrive(g, kIn(t, b.start + .1), () => lab(g, `${cur + 1} / ${n}`, 383, A.y + 8, { align: 'right', size: 14, color: P.mut }));
};
// calendar: a week as a row of days; the marked days land coral with what happens on them
LK.calendar = (g, t, b, A) => {
  const P = LP(), days = b.days || ['M', 'T', 'W', 'T', 'F', 'S', 'S'], weeks = Math.min(3, b.weeks || 1), marks = b.marks || [];
  const dx = 361 / 7, top = A.y + 20, rh = Math.min(64, (A.h - 30) / weeks);
  days.slice(0, 7).forEach((d, i) => arrive(g, kIn(t, b.start + .05), () => lab(g, d, 22 + dx * (i + .5), top, { size: 13, color: P.mut })));
  for (let w = 0; w < weeks; w++) for (let i = 0; i < 7; i++) {
    const m = marks.find(x => (x.day ?? -1) === i && (x.week ?? 0) === w), x = 22 + dx * (i + .5), y = top + 30 + w * rh, at = m ? m.at ?? b.start + .5 : b.start + .1 + (w * 7 + i) * .02;
    if (m && m.logo && logoOf(m.logo)) brand(g, x, y, 34, m.logo, kIn(t, at)); else node(g, x, y, m ? 30 : 14, '', m ? 'hot' : 'line', kIn(t, at));
    if (m && m.text) arrive(g, kIn(t, at + .1), () => lab(g, m.text, x, y + 28, { size: 12, bold: true, color: P.hot, maxW: 90 }));
  }
};
// donut: the parts as a ring, the largest coral, its share in the middle
LK.donut = (g, t, b, A) => {
  const P = LP(), parts = (b.parts || []).slice(0, 4), sum = parts.reduce((s, p) => s + (Number(p.value) || 0), 0) || 1;
  const cx = 130, cy = A.y + A.h * .5, r = Math.min(80, A.h * .38); let a0 = -Math.PI / 2;
  const cols = [P.hot, P.tx, P.line, P.mut];
  parts.forEach((p, i) => {
    const at = atOf(b, p, i, .5), k = eOut(prog(t, at, .5)), a1 = a0 + Math.PI * 2 * (Number(p.value) || 0) / sum;
    g.save(); g.lineWidth = 20; g.strokeStyle = cols[i]; g.beginPath(); g.arc(cx, cy, r, a0 + .03, a0 + .03 + Math.max(0, (a1 - a0 - .06) * k)); g.stroke(); g.restore();
    arrive(g, kIn(t, at), () => { node(g, 238, A.y + 30 + i * 44, 14, '', i ? 'fill' : 'hot', 1); lab(g, `${p.label} ${Math.round((Number(p.value) || 0) * 100 / sum)}%`, 256, A.y + 30 + i * 44, { align: 'left', size: 15, bold: i === 0, maxW: 130 }); });
    a0 = a1;
  });
  if (b.center || parts[0]) bigText(g, b.center || `${Math.round((Number(parts[0].value) || 0) * 100 / sum)}%`, cx, cy, r * 1.3, 34, P.tx, kIn(t, b.start + .2));
};
// search: the query typed into a bar, the suggestions hanging under it, the one she picks coral
LK.search = (g, t, b, A) => {
  const P = LP(), q = String(b.query || ''), n = Math.floor(q.length * clamp((t - b.start - .1) / Math.max(.5, q.length * (b.cps ? 1 / b.cps : .05))));
  pill(g, 22, A.y + 20, (q.slice(0, n) || ' ') + (n < q.length ? '' : ''), 'line', kIn(t, b.start), { align: 'left', size: 17, h: 42, w: 361 });
  const typed = b.start + .2 + q.length * .05;
  (b.suggestions || []).slice(0, 4).forEach((s, i) => {
    const at = typed + .15 + i * .18, y = A.y + 76 + i * 46, hot = b.highlight === i;
    link(g, 44, i ? y - 46 : A.y + 40, 44, y, i ? 10 : 0, 10, kLink(t, at), { hot, arrow: false });
    node(g, 44, y, 14, '', hot ? 'hot' : 'fill', kIn(t, at));
    arrive(g, kIn(t, at), () => lab(g, s, 64, y, { align: 'left', size: 17, bold: hot, color: hot ? P.hot : P.tx, maxW: 310 }));
  });
};
// poll: the question as a node, an arrow to each option, its share as the size of its node
LK.poll = (g, t, b, A) => {
  const P = LP(), op = (b.options || []).slice(0, 3), n = op.length || 1, maxV = Math.max(...op.map(o => Number(o.value) || 0), 1), win = op.findIndex(o => (Number(o.value) || 0) === maxV);
  node(g, 202, A.y + 30, 50, '?', 'fill', kIn(t, b.start + .05), { size: 22 });
  const reveal = typeof b.reveal === 'number' ? b.reveal : b.start + 1.2;   // reveal: false is no time (12.12)
  op.forEach((o, i) => {
    const x = n === 1 ? 202 : 60 + i * (284 / (n - 1)), y = A.y + A.h * .66, at = atOf(b, o, i, .5), d = 46 + 40 * (Number(o.value) || 0) / maxV * eOut(prog(t, reveal, .6));
    link(g, 202, A.y + 30, x, y, 25, d / 2, kLink(t, at), { hot: i === win && t >= reveal });
    node(g, x, y, d, t >= reveal ? `${Math.round(Number(o.value) || 0)}%` : '', i === win && t >= reveal ? 'hot' : 'line', kIn(t, at), { size: 16 });
    arrive(g, kIn(t, at), () => lab(g, o.text, x, y + d / 2 + 14, { size: 14, bold: true, maxW: 120 }));
  });
  if (b.source || b.votes) arrive(g, kIn(t, reveal), () => lab(g, [b.votes, b.source].filter(Boolean).join(', '), 202, A.y + A.h - 6, { size: 12, color: P.mut, maxW: 360 }));
};
// checklist: pills ticked (or crossed) on their words, an arrow from each into what they lead to
LK.checklist = (g, t, b, A) => {
  const P = LP(), it = (b.items || []).slice(0, 5), gap = Math.min(56, (A.h - 6) / Math.max(1, it.length));
  it.forEach((x, i) => {
    const at = atOf(b, x, i, .6), y = A.y + gap / 2 + i * gap, k = kIn(t, at), done = x.done !== false, tk = eOut(prog(t, at + .15, .25));
    pill(g, 22, y, nameOf(x), done ? 'fill' : 'dash', k, { align: 'left', size: 17, h: 44, w: 300, indent: x.lottie ? 34 : 26 });
    if (x.lottie && typeof drawLottie === 'function') { if (k > 0) drawLottie(g, x.lottie, 44, y, 30, at + .1, t, { color: x.hot ? P.hot : P.st, speed: .45, alpha: k }); }
    else if (tk > 0) { g.save(); g.strokeStyle = done ? P.hot : P.mut; g.lineWidth = 3.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      if (done) { g.moveTo(34, y); g.lineTo(34 + 6 * Math.min(1, tk * 2), y + 6 * Math.min(1, tk * 2)); if (tk > .5) g.lineTo(40 + 12 * (tk - .5) * 2, y + 6 - 13 * (tk - .5) * 2); }
      else { const a = clamp(tk * 2), c2 = clamp(tk * 2 - 1); g.moveTo(34, y - 7); g.lineTo(34 + 14 * a, y - 7 + 14 * a); if (c2 > 0) { g.moveTo(48, y - 7); g.lineTo(48 - 14 * c2, y - 7 + 14 * c2); } }
      g.stroke(); g.restore(); }
  });
};
// meter / bars: a dotted scale per row, an arrow from the label to the value's node; no values: no numbers
function lollipops(g, t, b, A, rows, values) {
  const P = LP(), rs = rows.slice(0, 4), gap = Math.min(70, A.h / Math.max(1, rs.length)), hero = typeof b.hero === 'number' ? b.hero : 0;
  const maxV = Math.max(...rs.map(r => Number(r.value) || 0), values ? 1 : 0) || 1, x0 = 96, x1 = 360;
  rs.forEach((r, i) => {
    const at = atOf(b, r, i, .6), y = A.y + gap / 2 + 8 + i * gap, k = kIn(t, at), v = (Number(r.value) || 0) / (values ? maxV : 1);
    const xe = x0 + (x1 - x0) * clamp(v) * eOut(prog(t, at, .6)), hot = i === hero;
    g.save(); g.globalAlpha *= k; g.strokeStyle = P.line; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore();
    if (hasLogo(r.label)) brand(g, 46, y, 44, r.label, k); else node(g, 60, y, 16, '', 'fill', k);
    arrive(g, k, () => lab(g, r.label, x0, y - 20, { align: 'left', size: 14, bold: true, maxW: 250 }));
    link(g, x0 - 10, y, xe, y, 0, 20, eOut(prog(t, at, .6)), { hot, w: 3.4 });
    node(g, xe, y, 38, values ? (r.display || fmtNum(Number(r.value) || 0, 0)) : '', hot ? 'hot' : 'fill', k, { size: 13 });
  });
  if (!values) arrive(g, kIn(t, b.start + .3), () => lab(g, b.tag || 'illustrative', 383, A.y + A.h - 4, { align: 'right', size: 12, color: P.mut }));
}
LK.meter = (g, t, b, A) => lollipops(g, t, b, A, b.bars || [], b.values !== false && (b.bars || []).some(x => x.display || x.value > 1));
LK.bars = (g, t, b, A) => lollipops(g, t, b, A, b.bars || [], true);
// a live scene: written for this video (live.js), drawn on the stage with this look's palette and no card behind it
LK.live = (g, t, b, A) => {
  const M = MU(), cw = A.w * M, ch = A.h * M, c = clear(L.card), fn = liveFn(b);
  if (!fn) return;
  c.save(); c.beginPath(); c.rect(0, 0, cw, ch); c.clip(); c.scale(cw / 950, cw / 950);
  try { fn(c, t - b.start, liveApi(c, b, 950, ch * 950 / cw, t)); }
  catch (e) { if (!b._err) { b._err = 1; console.error(`LIVE ${b.i} at ${(t - b.start).toFixed(2)}s: ${e.message}`); } }
  c.restore();
  // a scene that draws almost nothing reads as empty (the same probe as live.js, on a transparent card)
  if (!b._sparse && t - b.start > Math.min(1.6, (b.end - b.start) * .5)) {
    const sw = 95, sh = Math.round(95 * ch / cw), s2 = scratch('liveProbe', sw, sh), x = s2.getContext('2d');
    x.clearRect(0, 0, sw, sh); x.drawImage(L.card, 0, 0, cw, ch, 0, 0, sw, sh);
    const d = x.getImageData(0, 0, sw, sh).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) ink++;
    const share = ink / (sw * sh);
    if (share < (b.minInk ?? .06)) { b._sparse = 1; console.error(`LIVE ${b.i} sparse: only ${Math.round(share * 100)}% of the area is drawn ${(t - b.start).toFixed(1)} s in; make the elements bigger and fill the area`); }
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.card, 0, 0, cw, ch, A.x * M, A.y * M, cw, ch); g.restore();
};

// ------------------------------------------------------------------ the lockup over the presenter, in this look:
// two heavy lines, no band (one motion each: fade + rise); the second line coral
function linksLockup(g, l1, l2, cx, top, maxW, size, k1, k2) {
  const P = LP(); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const s1 = l1 ? fitFont(g, l1, maxW, size, 800, HEAD) : 0, s2 = l2 ? fitFont(g, l2, maxW, l1 ? s1 : size, 800, HEAD) : 0;
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 3 * U;
  if (l1 && k1 > 0) { g.globalAlpha = clamp(k1); g.font = font(s1, 800, HEAD); g.fillStyle = P.tx; txt(g, l1, cx, top + s1 * .45 + (1 - eOut(k1)) * 8 * U); }
  if (l2 && k2 > 0) { g.globalAlpha = clamp(k2); g.font = font(s2, 800, HEAD); g.fillStyle = P.tx; txt(g, l2, cx, top + (l1 ? s1 * .95 : 0) + s2 * .45 + (1 - eOut(k2)) * 8 * U); }
  g.restore(); return (l1 ? s1 * .95 : 0) + (l2 ? s2 : 0);
}
