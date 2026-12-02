// talking-head-auto-edit engine, part 4b: the 9:16 stack (Lera's reels, Nerd 2026-12-02).
// In 9:16 a card never takes the presenter away. The frame is three tiers on a light stage:
//   - a header at the top: a plain first line and a second line in white on a black box ("MCP =" / "apps for AI agents");
//   - the card itself (any scene below, drawn small) in the middle, building up as it is said;
//   - the presenter in a rounded 16:9 window at the bottom, the captions as a black pill just above it.
// The presenter fills the frame only between stacked beats (the hook, a punchline, the last line), with big captions.
// Stacked beats that touch hand over inside the middle tier: the header and the window stay put.
// Beat fields: `head` ("first line|boxed line", or a string: the boxed line alone), `stack: false` keeps a card
// full-screen. `PLAN.stack: false` turns the stack off for the whole plan.
'use strict';

const STACK_TYPES = new Set(['list', 'compare', 'search', 'stat', 'bars', 'donut', 'table', 'roadmap', 'mindmap', 'post',
  'image', 'phone', 'code', 'notify', 'cards', 'meter', 'apps', 'tweet']);
// the tiers, in pixels of the 1080 x 1920 frame (measured off Lera's reels)
const ST = (() => {
  const ww = W * .89, wh = ww * 9 / 16, wy = H * .606;
  return { h1: H * .093, h2: H * .143, top: H * .185, bottom: H * .545, cap: H * .574, win: { x: (W - ww) / 2, y: wy, w: ww, h: wh, r: 26 * U } };
})();
let STACKING = false;
L.st = layer();          // scenes draw on a transparent stage while the stack draws them
const isStack = b => !!b && V && PLAN.stack !== false && b.stack !== false && STACK_TYPES.has(b.type);
const touching = (a, b) => a && b && Math.abs(a.end - b.start) < .05;

// where a scene's content sits in its full frame: measured once per beat, on a late frame (the card fully built)
async function stackBox(b) {
  if (b._box) return b._box;
  const c = layer(W, H), g = c.getContext('2d');
  const items = [...(b.items || []), ...(b.steps || []), ...(b.bars || []), ...(b.parts || []), ...(b.rows || []), ...(b.nodes || []), ...(b.lines || [])].map(x => x && x.at).filter(x => x != null);
  const late = clamp(Math.max(b.start + 1.2, ...items.map(a => a + .7)), b.start + .3, b.end - .05);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const at of [late, b.end - .05]) {
    clear(c); STACKING = true;
    try { await SCENES[b.type](g, at, b); } finally { STACKING = false; }
    const d = g.getImageData(0, 0, W, H).data, step = 4;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
  const m = 18 * U;
  return b._box = { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m), w: Math.min(W, x1 + m) - Math.max(0, x0 - m), h: Math.min(H, y1 + m) - Math.max(0, y0 - m) };
}

// the header: "first line|boxed line" (or the boxed line alone); taken from the card when the plan gives none
function headOf(b) {
  if (b._head) return b._head;
  let h = b.head;
  if (!h) h = b.title || b.center || b.query || (b.left && b.right ? `${b.left.title || ''} vs ${b.right.title || ''}` : '') || b.label || '';
  const parts = String(h).split('|').map(s => s.trim()).filter(Boolean);
  return b._head = parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : ['', parts[0] || ''];
}
function drawHead(g, head, t, from, keep) {
  const [l1, l2] = head, k1 = keep ? 1 : eOut(prog(t, from, .35)), k2 = keep ? 1 : eOut5(prog(t, from + .12, .45));
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (l1) {
    const s = fitFont(g, l1, W * .84, 54 * U, 600); g.font = font(s, 600); g.fillStyle = C.ink;
    withReveal(g, k1, () => txt(g, l1, W / 2, ST.h1 + (1 - k1) * 10 * U), 8 * U);
  }
  if (l2) {
    const s = fitFont(g, l2, W * .8, 62 * U, 800); g.font = font(s, 800);
    const tw = g.measureText(l2).width, px = s * .3, bh = s * 1.3, bx = W / 2 - tw / 2 - px, by = (l1 ? ST.h2 : (ST.h1 + ST.h2) / 2) - bh / 2;
    g.save(); g.fillStyle = C.ink; g.beginPath(); g.rect(bx, by, (tw + px * 2) * k2, bh); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(bx, by, (tw + px * 2) * k2, bh); g.clip();
    g.fillStyle = '#fff'; txt(g, l2, W / 2, by + bh / 2 + s * .03); g.restore();
  }
  g.restore();
}

// the presenter in the bottom window: the take framed 16:9 around the head, a slow push, soft shadow, rounded corners
async function drawWindow(g, t) {
  const img = await frame(t * FPS + 1), sw = INFO.width, sh = INFO.height, w = ST.win, asp = w.w / w.h;
  const aim = aimAt(t), cam = talkAt(t), zoom = 1.02 + .05 * clamp((cam.zoom - 1) / .22) + .012 * eIO(clamp(cam.since / 6));
  let cw = Math.min(sw, sh * asp) / zoom, ch = cw / asp;
  const cx = clamp(aim.x * sw, cw / 2, sw - cw / 2), cy = clamp(aim.y * sh + ch * .12, ch / 2, sh - ch / 2);
  g.save();
  shadow(g, 40 * U, 16 * U, .16); g.fillStyle = '#ddd'; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.fill(); noShadow(g);
  roundRect(g, w.x, w.y, w.w, w.h, w.r); g.clip();
  if (!INFO.graded) g.filter = 'contrast(1.06) saturate(1.08) brightness(1.01)';
  g.drawImage(img, cx - cw / 2, cy - ch / 2, cw, ch, w.x, w.y, w.w, w.h);
  g.restore();
}

// the captions of the stack: 2-4 words in a black pill above the window; words still to come are dim
function pillCaption(g, t) {
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  const size = 36 * U, words = c.words.map(w => clean(w.w));
  g.save(); g.font = font(size, 700); g.textBaseline = 'middle'; g.textAlign = 'left';
  const sp = g.measureText(' ').width, ws = words.map(x => g.measureText(x).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const px = size * .45, ph = size * 1.5, x0 = W / 2 - tw / 2, pop = eOut(prog(t, c.s - .02, .12));
  g.globalAlpha = .4 + .6 * pop;
  g.fillStyle = 'rgba(14,14,14,.92)'; roundRect(g, x0 - px, ST.cap - ph / 2, tw + px * 2, ph, 10 * U); g.fill();
  let x = x0;
  words.forEach((w, i) => { const said = t >= c.words[i].s - .03; g.fillStyle = said ? '#fff' : 'rgba(255,255,255,.42)'; txt(g, w, x, ST.cap + size * .04); x += ws[i] + sp; });
  g.restore();
}

// one stacked frame: stage, header, the card in the middle tier, the presenter window, the pill captions
async function drawStack(g, t, b) {
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  g.fillStyle = C.stage || '#EEEEEC'; g.fillRect(0, 0, W, H);
  // the card: drawn on a transparent stage, cut to its content, fitted into the middle tier
  const box = await stackBox(b), sv = clear(L.st), zw = W * .92, zh = ST.bottom - ST.top;
  STACKING = true;
  try { await SCENES[b.type](sv, t, b); } finally { STACKING = false; }
  const s = Math.min(zw / box.w, zh / box.h, b.scale || 1.15), dw = box.w * s, dh = box.h * s;
  const out = next && isStack(next) ? eIn(prog(t, b.end - .22, .22)) : 0;
  g.save(); g.globalAlpha = 1 - out; if (out > .02) g.filter = `blur(${(out * 10 * U).toFixed(1)}px)`;
  blit(g, L.st, box.x, box.y, box.w, box.h, W / 2 - dw / 2, (ST.top + ST.bottom) / 2 - dh / 2, dw, dh);
  g.restore();
  // the header: stays when the card before had the same one
  const head = headOf(b), same = prev && isStack(prev) && headOf(prev).join('|') === head.join('|');
  drawHead(g, head, t, b.start - .05, same);
  await drawWindow(g, t);
  pillCaption(g, t);
}

// ------------------------------------------------------------------ the cards Lera's reels use (small UI pieces)
// code: a dark editor typing its lines, then a run bar and a result toast
SCENES.code = function (g, t, b) {
  stage(g, t, b);
  const lines = b.lines || [], cw = W * .88, fs = 33 * U, lh = fs * 1.55, head = 64 * U, pad = 34 * U;
  const ch = head + pad + Math.max(4, lines.length) * lh + (b.run ? 90 * U : 30 * U), c = clear(L.card);
  cardBase(c, cw, ch, { fill: '#16171B', r: 24 * U });
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(pad + i * 30 * U, head / 2, 9 * U, 0, Math.PI * 2); c.fill(); });
  if (b.title) { c.font = font(22 * U, 600); c.fillStyle = 'rgba(255,255,255,.45)'; c.textAlign = 'right'; c.textBaseline = 'middle'; txt(c, b.title, cw - pad, head / 2); }
  c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, head, cw, 2 * U);
  const tint = s => /^\s*(const|let|await|return|if|for|def|import|async|function)\b/.test(s) ? '#C792EA' : '#E8E8E8';
  lines.forEach((ln, i) => {
    const text = String(ln.text ?? ln), at = ln.at ?? (b.start + .4 + i * .5), y = head + pad + i * lh + lh / 2;
    const typed = typeText(t, at - .1, text, b.cps || 40); if (!typed.s && t < at - .1) return;
    c.font = `500 ${Math.round(fs * .8)}px ui-monospace, Menlo, monospace`; c.fillStyle = 'rgba(255,255,255,.25)'; c.textAlign = 'right'; c.textBaseline = 'middle'; txt(c, String(i + 1), pad + 22 * U, y);
    c.font = `600 ${Math.round(fs)}px ui-monospace, Menlo, monospace`; c.textAlign = 'left';
    const parts = typed.s.split(/("[^"]*"?)/);
    let x = pad + 44 * U;
    parts.forEach(p => { if (!p) return; c.fillStyle = p.startsWith('"') ? '#C3E88D' : tint(typed.s); txt(c, p, x, y); x += c.measureText(p).width; });
    if (typed.caret) { c.fillStyle = '#FFD43B'; c.fillRect(x + 3 * U, y - fs * .5, 3 * U, fs); }
  });
  if (b.run) {
    const ra = b.run.at ?? b.end - 1.5, k = eIO(prog(t, ra, b.run.dur || 1)), y = ch - 50 * U;
    if (t >= ra - .2) {
      c.fillStyle = '#D9F45B'; roundRect(c, pad, y - 18 * U, 84 * U, 36 * U, 18 * U); c.fill();
      c.fillStyle = '#121212'; c.font = font(20 * U, 800); c.textBaseline = 'middle'; c.textAlign = 'center'; txt(c, '▶ ' + (b.run.label || 'Run'), pad + 42 * U, y + 1);
      c.fillStyle = 'rgba(255,255,255,.12)'; roundRect(c, pad + 104 * U, y - 4 * U, cw - pad * 2 - 104 * U, 8 * U, 4 * U); c.fill();
      c.fillStyle = '#D9F45B'; roundRect(c, pad + 104 * U, y - 4 * U, Math.max(8 * U, (cw - pad * 2 - 104 * U) * k), 8 * U, 4 * U); c.fill();
    }
  }
  const p = pose(t, b);
  gl3d(g, G => {
    drawCard(G, L.card, cw, ch, p);
    if (b.result && t >= (b.result.at ?? b.end - .8) - .1) {   // a small toast under the editor
      const r = clear(L.card2), rw = W * .5, rh = 76 * U, k = eOut5(prog(t, (b.result.at ?? b.end - .8) - .1, .4));
      cardBase(r, rw, rh, { r: rh / 2 }); r.fillStyle = C.green; r.beginPath(); r.arc(rh / 2, rh / 2, 18 * U, 0, Math.PI * 2); r.fill(); drawTick(r, rh / 2, rh / 2, 9 * U, 1, '#fff');
      r.font = font(26 * U, 700); r.fillStyle = C.ink; r.textBaseline = 'middle'; r.textAlign = 'left'; const f = fitFont(r, b.result.text || 'Done', rw - rh - 30 * U, 26 * U, 700); r.font = font(f, 700); txt(r, b.result.text || 'Done', rh, rh / 2 + 1);
      drawCard(G, L.card2, rw, rh, { ...p, y: p.y + ch / 2 + 80 * U, z: p.z - 30, alpha: p.alpha * k, ry: 0, rx: 0 });
    }
  });
};

// notify: notifications landing one by one, the newest on top (an app's own colour on its icon)
SCENES.notify = function (g, t, b) {
  stage(g, t, b);
  const items = b.items || [], rw = W * .8, rh = 118 * U, gap = 20 * U, at = (it, i) => it.at ?? (b.start + .3 + i * .7);
  const shown = items.map((it, i) => ({ it, a: at(it, i) })).filter(x => t >= x.a - .15);
  const p = pose(t, b, { flat: true });
  gl3d(g, G => {
    shown.slice().reverse().forEach((x, j) => {
      const c = clear(scratch('notify' + j, rw, rh)), k = eOut5(prog(t, x.a - .15, .45)), net = networkOf(x.it.app) || { fill: x.it.color || C.blue, ink: '#fff' };
      cardBase(c, rw, rh, { r: 26 * U });
      c.fillStyle = networkFill(c, net, 26 * U, 30 * U, 84 * U, 88 * U); roundRect(c, 26 * U, (rh - 58 * U) / 2, 58 * U, 58 * U, 14 * U); c.fill();
      c.fillStyle = net.ink; c.font = font(28 * U, 800); c.textBaseline = 'middle'; glyph(c, String(x.it.app || '•').slice(0, 1).toUpperCase(), 55 * U, rh / 2);
      c.textAlign = 'left'; c.font = font(22 * U, 600); c.fillStyle = C.mute; txt(c, String(x.it.app || ''), 108 * U, rh * .34);
      c.textAlign = 'right'; txt(c, x.it.when || 'now', rw - 28 * U, rh * .34);
      c.textAlign = 'left'; const f = fitWrap(c, x.it.text || '', rw - 140 * U, 30 * U, 700, SANS, 1); c.font = font(f.size, 700); c.fillStyle = C.ink; txt(c, f.lines[0], 108 * U, rh * .66);
      const y0 = p.y - ((Math.min(shown.length, 4) - 1) * (rh + gap)) / 2;
      G.plane(c, { ...p, w: rw, h: rh, y: y0 + j * (rh + gap) - (1 - k) * 40 * U, alpha: p.alpha * k * (j > 3 ? 0 : 1 - j * .12), s: 1 - j * .015 });
    });
    if (b.badge && shown.length) { const c = clear(L.card3), bw = 96 * U; c.fillStyle = C.red; roundRect(c, 0, 0, bw, 56 * U, 28 * U); c.fill(); c.fillStyle = '#fff'; c.font = font(30 * U, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, String(b.badge), bw / 2, 30 * U);
      G.plane(c, { ...p, w: bw, h: 56 * U, src: [0, 0, bw / c.canvas.width, 56 * U / c.canvas.height], x: W / 2 + rw / 2 - 20 * U, y: p.y - ((Math.min(shown.length, 4) - 1) * (rh + gap)) / 2 - rh / 2, z: p.z - 20 }); }
  });
};

// cards: a deck of coloured cards ("1/3 Be useful"), each new one lands on top of the last with a tick
SCENES.cards = function (g, t, b) {
  stage(g, t, b);
  const items = b.items || [], cw = W * .76, ch = cw * .52, at = (it, i) => it.at ?? (b.start + .2 + i * 1.2);
  const cols = ['#FFD84D', '#9ED2FF', '#FF9ED2', '#B6F09C', '#C9B6FF'];
  const p = pose(t, b, { flat: true });
  gl3d(g, G => {
    items.forEach((it, i) => {
      const a = at(it, i); if (t < a - .2) return;
      const k = eOut5(prog(t, a - .2, .5)), newer = items.filter((x, j) => j > i && t >= at(x, j) - .2).length;
      const c = clear(scratch('cards' + i, cw, ch)), pad = 40 * U;
      cardBase(c, cw, ch, { fill: it.color || cols[i % cols.length], r: 30 * U });
      c.fillStyle = C.ink; roundRect(c, pad, pad, 84 * U, 40 * U, 20 * U); c.fill();
      c.fillStyle = '#fff'; c.font = font(22 * U, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, `${i + 1} / ${items.length}`, pad + 42 * U, pad + 21 * U);
      c.fillStyle = C.ink; c.beginPath(); c.arc(cw - pad - 20 * U, pad + 20 * U, 20 * U, 0, Math.PI * 2); c.fill(); drawTick(c, cw - pad - 20 * U, pad + 20 * U, 10 * U, prog(t, a + .15, .3), '#fff');
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const f = fitWrap(c, it.title || it.text || '', cw - pad * 2, 64 * U, 800, SANS, 2); c.font = font(f.size, 800); c.fillStyle = C.ink;
      f.lines.forEach((ln, li) => txt(c, ln, pad, ch * .58 + li * f.size * 1.05));
      if (it.sub) { c.font = font(28 * U, 600); c.fillStyle = 'rgba(18,18,18,.6)'; txt(c, it.sub, pad, ch - pad); }
      G.plane(c, { ...p, w: cw, h: ch, x: p.x + newer * 26 * U, y: p.y - newer * 30 * U - (1 - k) * 60 * U, z: p.z + newer * 40, rz: (i % 2 ? 2 : -2) * (1 - k) + (newer ? (i % 2 ? 3 : -3) : 0), alpha: p.alpha * k * (newer > 2 ? 0 : 1) });
    });
  });
};

// meter: labelled bars that fill (memory, budget, progress); a bar past 90 % turns red
SCENES.meter = function (g, t, b) {
  stage(g, t, b);
  const bars = b.bars || [], cw = W * .84, pad = 48 * U, rowH = 150 * U, head = b.title ? 104 * U : 34 * U, ch = head + bars.length * rowH + pad;
  const c = clear(L.card); cardBase(c, cw, ch);
  if (b.title) { c.font = font(40 * U, 800); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.textAlign = 'left'; txt(c, b.title, pad, head / 2 + 14 * U); }
  bars.forEach((x, i) => {
    const a = x.at ?? (b.start + .3 + i * .8), k = eIO(prog(t, a - .1, x.dur || 1.1)), v = clamp(x.value ?? 1) * k, y = head + i * rowH + rowH * .3;
    c.font = font(34 * U, 700); c.fillStyle = C.ink2; c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, x.label || '', pad, y);
    c.textAlign = 'right'; c.fillStyle = v > .9 ? C.red : C.mute; txt(c, x.display && k >= 1 ? x.display : `${Math.round(v * 100)}%`, cw - pad, y);
    const by = y + 38 * U, bw = cw - pad * 2, bh = 30 * U;
    c.fillStyle = '#EFEEEB'; roundRect(c, pad, by, bw, bh, bh / 2); c.fill();
    c.fillStyle = x.color || (v > .9 ? C.red : C.green); roundRect(c, pad, by, Math.max(bh, bw * v), bh, bh / 2); c.fill();
    if (x.note && k >= 1) { c.font = font(28 * U, 700); c.fillStyle = v > .9 ? C.red : C.mute; c.textAlign = 'left'; txt(c, x.note, pad, by + bh + 24 * U); }
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// apps: a hub ("AI agent") wired to the apps it uses; each app pops in on its word in its own colour
SCENES.apps = function (g, t, b) {
  stage(g, t, b);
  const nodes = b.nodes || [], cw = W * .86, ch = 600 * U, c = clear(L.card), at = (n, i) => n.at ?? (b.start + .4 + i * .6);
  c.clearRect(0, 0, cw, ch);
  const hx = cw / 2, hy = 90 * U, mid = b.via ? 240 * U : null, ny = 480 * U;
  const pill = (x, y, text, fill, ink, k, size = 30 * U) => {
    if (k <= 0) return; c.save(); c.globalAlpha = clamp(k * 2); c.translate(x, y); const s = eBack(clamp(k)); c.scale(s, s);
    c.font = font(size, 800); const w = c.measureText(text).width + size * 1.4, h = size * 1.9;
    shadow(c, 18 * U, 6 * U, .14); c.fillStyle = fill; roundRect(c, -w / 2, -h / 2, w, h, h / 2); c.fill(); noShadow(c);
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, text, 0, size * .04); c.restore();
  };
  const xs = nodes.map((n, i) => cw * (nodes.length === 1 ? .5 : .14 + .72 * i / (nodes.length - 1)));
  c.strokeStyle = '#C9C7C2'; c.lineWidth = 3 * U;
  nodes.forEach((n, i) => {
    const k = eIO(prog(t, at(n, i) - .25, .4)); if (k <= 0) return;
    const fy = mid ?? hy; c.beginPath(); c.moveTo(hx, fy + 34 * U); c.bezierCurveTo(hx, lerp(fy, ny, .6), xs[i], lerp(fy, ny, .4), lerp(hx, xs[i], k), lerp(fy + 34 * U, ny - 40 * U, k)); c.stroke();
  });
  pill(hx, hy, b.center || 'AI agent', C.ink, '#fff', eOut(prog(t, b.start, .4)), 42 * U);
  if (b.via) { c.beginPath(); c.moveTo(hx, hy + 36 * U); c.lineTo(hx, mid - 30 * U); c.stroke(); pill(hx, mid, b.via, '#D9F45B', C.ink, eOut(prog(t, b.viaAt ?? b.start + .3, .4)), 36 * U); }
  nodes.forEach((n, i) => { const net = networkOf(n.text) || { fill: n.color || '#fff', ink: n.color ? '#fff' : C.ink }; pill(xs[i], ny, n.text, networkFill(c, net, xs[i] - 80 * U, ny - 30 * U, xs[i] + 80 * U, ny + 30 * U), net.ink, prog(t, at(n, i), .45), 38 * U); });
  gl3d(g, G => G.plane(L.card, pose(t, b, { w: cw, h: ch, src: [0, 0, cw / L.card.width, ch / L.card.height], flat: true })));
};

// tweet: a post card as it looks in the feed (author, handle, text, a quiet action row); `strike` crosses a word out
SCENES.tweet = function (g, t, b) {
  stage(g, t, b);
  const cw = W * .86, pad = 40 * U, c = clear(L.card), tmp = scratch('tweetMeasure', 8, 8).getContext('2d');
  const f = fitWrap(tmp, b.text || '', cw - pad * 2, 34 * U, 500, SANS, 7, 24 * U), lh = f.size * 1.35, ch = 130 * U + f.lines.length * lh + 90 * U;
  cardBase(c, cw, ch, { r: 24 * U });
  const net = networkOf(b.platform || 'x') || NETWORKS.x;
  c.fillStyle = b.avatarColor || '#D0D4DA'; c.beginPath(); c.arc(pad + 32 * U, 70 * U, 32 * U, 0, Math.PI * 2); c.fill();
  c.fillStyle = C.ink; c.font = font(30 * U, 800); c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, b.author || 'Author', pad + 80 * U, 56 * U);
  c.fillStyle = C.mute; c.font = font(24 * U, 500); txt(c, b.handle || '', pad + 80 * U, 90 * U);
  c.fillStyle = net.fill; c.font = font(34 * U, 800); c.textAlign = 'right'; txt(c, (b.platform || 'x').toLowerCase() === 'linkedin' ? 'in' : '𝕏', cw - pad, 64 * U);
  const k = eOut(prog(t, b.start + .2, .5)); c.globalAlpha = k; c.textAlign = 'left'; c.font = font(f.size, 500); c.fillStyle = C.ink;
  f.lines.forEach((ln, i) => txt(c, ln, pad, 150 * U + i * lh));
  c.globalAlpha = 1; c.fillStyle = C.mute; c.font = font(22 * U, 600);
  const m = b.metrics || {}; [['♡', m.likes], ['↻', m.reposts], ['💬', m.comments]].forEach(([s, v], i) => { if (v != null) txt(c, `${s} ${v}`, pad + i * 150 * U, ch - 40 * U); });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// punch: the hook or the last line over the full-frame presenter, big, sentence by sentence (the older one dims);
// `mark` words sit on a lime block. items: [{text, at, mark?}] or text / mark on the beat. Captions hide under it.
OVER.punch = function (g, t, b) {
  const items = b.items || [{ text: b.text, at: b.start, mark: b.mark }];
  const on = items.map((it, i) => ({ it, a: it.at ?? (b.start + i * 1.2) })).filter(x => t >= x.a - .1);
  if (!on.length) return;
  const env = 1 - eIn(prog(t, b.end - .25, .25)), size = (b.size || 84) * U, lh = size * 1.12, maxW = W * .84;
  const tmp = scratch('punchMeasure', 8, 8).getContext('2d');
  const blocks = on.map(x => ({ ...x, f: fitWrap(tmp, x.it.text || '', maxW, size, 800, SANS, 3, 40 * U) }));
  const total = blocks.reduce((a, x) => a + x.f.lines.length * lh, 0) + (blocks.length - 1) * size * .25;
  let y = H * (b.y || .72) - total / 2 + lh / 2;
  g.save(); g.globalAlpha = env; g.textBaseline = 'middle'; g.textAlign = 'left';
  blocks.forEach((x, bi) => {
    const k = eOut(prog(t, x.a - .1, .3)), last = bi === blocks.length - 1, marks = String(x.it.mark || '').toLowerCase().split(/\s+/).filter(Boolean);
    x.f.lines.forEach(ln => {
      g.font = font(x.f.size, 800); const sp = g.measureText(' ').width, ws = ln.split(' '), wd = ws.map(w => g.measureText(w).width);
      let px = W / 2 - (wd.reduce((a, c) => a + c, 0) + sp * (ws.length - 1)) / 2;
      ws.forEach((w, i) => {
        const mk = marks.includes(w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
        g.save(); g.globalAlpha = env * k * (last ? 1 : .45); g.translate(0, (1 - k) * 18 * U);
        if (mk && last) { g.fillStyle = '#D9F45B'; roundRect(g, px - x.f.size * .12, y - x.f.size * .6, wd[i] + x.f.size * .24, x.f.size * 1.18, x.f.size * .12); g.fill(); g.fillStyle = C.ink; }
        else { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 20 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; }
        txt(g, w, px, y + x.f.size * .03); g.restore(); px += wd[i] + sp;
      });
      y += lh;
    });
    y += size * .25;
  });
  g.restore();
};
