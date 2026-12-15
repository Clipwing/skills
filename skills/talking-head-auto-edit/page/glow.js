// talking-head-auto-edit engine, part 4f: the `glow` look (styles/glow, Nerd 15.12: "copy this reference entirely": a
// dark creator reel, references/style-glow.md). It reuses the links look's cards (links.js LK: the same plan, the same
// card types) and changes how they are drawn:
//   - a near-black stage with a faint dot grid;
//   - a centred head that types in word by word; its second line on a glowing red plate that wipes in under the words
//     (one line: a glowing red underline); `*words*` in a head are set in the italic serif;
//   - brands as rounded app tiles in their real logo, glowing in their own colour; ideas as dark outlined tiles; the
//     signal as a red plate with a red glow; links as thin dotted lines;
//   - real pages and posts inside a glowing blue frame;
//   - `logos` as an orbit around the subject (a red arc running round), `apps` / `mindmap` as a tree;
//   - cards push sideways into each other (the old one out to the left, the new one in from the right); presenter and
//     cards change on hard cuts (no window rising, no fade);
//   - the presenter in a wide window at the bottom with no rim, the head breaking out of its top edge, one spoken word
//     at a time centred just above it; over the full-frame presenter the same single word (captions.look "glow").
// Every element arrives with a short fade out of a blur (as the reference's labels sharpen in), eased out.
'use strict';

const GLOW = () => typeof STYLE !== 'undefined' && STYLE && STYLE.name === 'glow';
const GK = {};   // glow's own card drawings (fall back to LK)
const GL_WIN = () => { const M = MU(); return { x: 27 * M, y: 529 * M, w: 351 * M, h: 180 * M, r: 16 * M }; };
const GL_CAP_Y = 487;   // mock y of the word over the window
const GL_PUSH = .4;     // a card pushing the one before it out

// ------------------------------------------------------------------ the stage: near black, a dot grid, a soft vignette
function glowStage(g) {
  const P = LP(), key = `${W}x${H}`;
  if (!glowStage.c || glowStage.key !== key) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = P.st; x.fillRect(0, 0, W, H);
    const step = 9 * MU(), r = Math.max(.8, 1.05 * U);
    x.fillStyle = 'rgba(255,255,255,.07)';
    for (let yy = step / 2; yy < H; yy += step) for (let xx = step / 2; xx < W; xx += step) { x.beginPath(); x.arc(xx, yy, r, 0, Math.PI * 2); x.fill(); }
    const gr = x.createRadialGradient(W / 2, H * .38, W * .2, W / 2, H * .45, H * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.72)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    glowStage.c = c; glowStage.key = key;
  }
  g.drawImage(glowStage.c, 0, 0);
}

// ------------------------------------------------------------------ primitives (mock units; links.js calls these in glow)
function glowShadow(g, col, blur) { g.shadowColor = col; g.shadowBlur = blur * MU(); g.shadowOffsetX = 0; g.shadowOffsetY = 0; }
// arrival: a fade out of a blur with a small rise (the reference's labels sharpen in)
function glowArrive(g, k, fn) {
  if (k <= 0) return; g.save(); g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 4);
  const bl = (1 - clamp(k)) * 7 * MU(); if (bl > .4) g.filter = `blur(${bl.toFixed(1)}px)`;
  fn(); g.restore();
}
// a tile: a rounded square of side d centred on (x, y); style fill | hot | line | dash | white
function glowTile(g, x, y, d, style = 'line', k = 1) {
  if (k <= 0) return; const P = LP(), s = d * .9, r = s * .24, s0 = lerp(.86, 1, eOut(clamp(k)));
  g.save(); g.globalAlpha *= clamp(k); g.translate(x, y); g.scale(s0, s0);
  roundRect(g, -s / 2, -s / 2, s, s, r);
  if (style === 'hot') { glowShadow(g, hexA(P.hot, .75), 26); g.fillStyle = P.hot; g.fill(); }
  else if (style === 'white') { glowShadow(g, 'rgba(255,255,255,.35)', 22); g.fillStyle = P.node; g.fill(); }
  else if (style === 'fill') { glowShadow(g, 'rgba(255,255,255,.12)', 18); g.fillStyle = '#16171B'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke(); }
  else { g.fillStyle = 'rgba(14,16,20,.9)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.32)'; if (style === 'dash') g.setLineDash([4, 4]); g.stroke(); }
  g.restore();
}
const lum = hex => { const n = parseInt(String(hex || '#000').slice(1), 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; };
// a brand: its real logo as an app tile that glows in its own colour. A fetched picture fills the tile; a glyph is
// white on its brand colour (a near-black brand: white on black with a thin white rim; a near-white one: dark on white)
function glowBrand(g, x, y, d, name, k = 1, o = {}) {
  if (k <= 0) return; const P = LP(), lg = name ? logoOf(name) : null;
  if (!lg) return glowNode(g, x, y, d, initials(name, d), o.hot ? 'hot' : 'fill', k, { size: o.size });
  const s = d * .9, r = s * .24, s0 = lerp(.86, 1, eOut(clamp(k)));
  g.save(); g.globalAlpha *= clamp(k) * (o.fade ? .4 : 1); g.translate(x, y); g.scale(s0, s0);
  const hex = lg.hex || '#000000', L = lum(hex), dark = L < .14 || lg.img, light = L > .86;
  const halo = o.ring ? hexA(P.hot, .85) : lg.img ? 'rgba(255,255,255,.22)' : hexA(L < .14 ? '#FFFFFF' : hex, L < .14 ? .25 : .6);
  roundRect(g, -s / 2, -s / 2, s, s, r); glowShadow(g, halo, o.ring ? 30 : 24);
  if (lg.img) { g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; g.save(); roundRect(g, -s / 2, -s / 2, s, s, r); g.clip(); g.drawImage(lg.img, -s / 2, -s / 2, s, s); g.restore(); }
  else {
    g.fillStyle = light ? '#FFFFFF' : dark ? '#0B0B0D' : hex; g.fill(); g.shadowColor = 'transparent';
    if (dark) { g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }
    const m = s * (lg.draw ? .62 : .54);
    if (lg.draw) drawLogoMark(g, lg, -m / 2, -m / 2, m); else drawLogoMark(g, lg, -m / 2, -m / 2, m, light ? hex : '#FFFFFF');
  }
  if (o.ring) { g.lineWidth = 2.4; g.strokeStyle = P.hot; roundRect(g, -s / 2 - 4, -s / 2 - 4, s + 8, s + 8, r + 3); g.stroke(); }
  g.restore();
}
function glowNode(g, x, y, d, text, style = 'line', k = 1, o = {}) {
  if (k <= 0) return; const P = LP(); glowTile(g, x, y, d, style, k);
  if (text == null || text === '') return;
  glowArrive(g, k, () => {
    const ink = style === 'white' ? '#111' : style === 'dash' ? P.mut : P.tx;
    const { ls, sz } = lines(g, text, d * .74, o.size || Math.min(17, d * .19), true, o.maxLines || 3);
    g.font = HF(sz); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    ls.forEach((l, i) => txt(g, l, x, y + (i - (ls.length - 1) / 2) * sz * 1.1));
  });
}
// a link: a thin dotted line (red and solid with a glow when hot); the arrowhead small
function glowLink(g, x1, y1, x2, y2, r1, r2, k, o = {}) {
  if (k <= 0) return; const P = LP();
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const ax = x1 + ux * (r1 + 4), ay = y1 + uy * (r1 + 4), bx = x2 - ux * (r2 + 5), by = y2 - uy * (r2 + 5);
  const kk = clamp(k), ex = lerp(ax, bx, kk), ey = lerp(ay, by, kk);
  g.save(); g.lineCap = 'round';
  if (o.hot) { glowShadow(g, hexA(P.hot, .9), 12); g.strokeStyle = P.hot; g.lineWidth = o.w ? Math.min(o.w, 3) : 2.4; }
  else { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.setLineDash([2.5, 4.5]); }
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
  if (o.arrow !== false && kk > .75) {
    const s = 7 * (kk - .75) / .25; g.beginPath(); g.moveTo(ex - ux * s + uy * s * .7, ey - uy * s - ux * s * .7); g.lineTo(ex, ey); g.lineTo(ex - ux * s - uy * s * .7, ey - uy * s + ux * s * .7); g.stroke();
  }
  g.restore();
}
// a plate: the reference's red tag (small radius, a red glow) or a dark outlined box; returns its width
function glowPill(g, x, y, text, style = 'fill', k = 1, o = {}) {
  if (k <= 0) return 0; const P = LP(), h = o.h || 36, size = o.size || 16;
  let sz = size; g.save(); g.font = HF(sz); const s = String(text ?? ''), maxW = o.w || o.maxW || 340, pad = 28 + (o.logo ? h : 0) + (o.indent || 0);
  while (sz > 12 && g.measureText(s).width + pad > maxW) { sz -= .5; g.font = HF(sz); }
  let two = null;
  if (g.measureText(s).width + pad > maxW) { sz = Math.min(sz, (h - 8) / 2.2); g.font = HF(sz); two = wrap(g, s, maxW - pad).slice(0, 2); }
  const w = o.w || (two ? maxW : g.measureText(s).width + 28 + (o.logo ? h - 6 : 0)), x0 = o.align === 'left' ? x : x - w / 2;
  g.globalAlpha *= clamp(k); g.translate(0, (1 - k) * 4);
  const bl = (1 - clamp(k)) * 6 * MU(); if (bl > .4) g.filter = `blur(${bl.toFixed(1)}px)`;
  roundRect(g, x0, y - h / 2, w, h, Math.min(6, h * .18));
  const hot = style === 'hot';
  if (hot) { glowShadow(g, hexA(P.hot, .8), 22); g.fillStyle = P.hot; g.fill(); }
  else if (style === 'fill') { glowShadow(g, 'rgba(255,255,255,.1)', 14); g.fillStyle = '#121318'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.62)'; g.stroke(); }
  else if (style === 'deep') { g.fillStyle = P.deep; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke(); }
  else { g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.36)'; if (style === 'dash') g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
  g.shadowColor = 'transparent';
  let tx0 = x0 + 14 + (o.indent || 0);
  if (o.logo) { const lg = logoOf(o.logo); const d = h - 8; if (lg) glowBrand(g, x0 + 4 + d / 2, y, d / .9, o.logo, 1); tx0 = x0 + d + 12; }
  g.fillStyle = style === 'dash' ? P.mut : P.tx; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (two) two.forEach((l, i) => txt(g, l, tx0, y + (i - (two.length - 1) / 2) * sz * 1.1)); else txt(g, s, tx0, y);
  g.restore(); return w;
}
// a glowing blue frame around a real page or post (the reference's screenshots)
function glowFrame(g, x, y, w, h, k = 1) {
  if (k <= 0 || h <= 0) return; const P = LP(), fc = (STYLE.glow && STYLE.glow.frame) || '#4D6BFF';
  g.save(); g.globalAlpha *= clamp(k);
  roundRect(g, x - 3, y - 3, w + 6, h + 6, 10); glowShadow(g, hexA(fc, .75), 34); g.lineWidth = 2; g.strokeStyle = hexA(fc, .95); g.stroke();
  g.shadowColor = 'transparent'; g.lineWidth = 1; g.strokeStyle = 'rgba(190,205,255,.55)'; roundRect(g, x - 1, y - 1, w + 2, h + 2, 8); g.stroke();
  g.restore();
}

// ------------------------------------------------------------------ the head: centred, typed word by word, a red plate
// The head "line 1|line 2": line 1 white, line 2 white on a red plate that wipes in under its words as they type. One
// line only: white with a glowing red underline that draws under it. `*words*` are set in the italic serif (white).
const GL_TYPE = .1;   // s between two words of a head
function glowWords(s) {   // [{w, serif}]
  const out = []; let serif = false;
  for (const tok of String(s || '').split(/\s+/).filter(Boolean)) {
    let w = tok, on = serif; if (w.startsWith('*')) { on = true; w = w.slice(1); }
    let off = false; if (w.endsWith('*')) { off = true; w = w.slice(0, -1); }
    out.push({ w, serif: on }); serif = on && !off;
  }
  return out;
}
function glowHeadLayout(g, l1, l2) {   // sizes so both lines fit 360 mock units
  const fit = (ws, size) => { let sz = size; for (; sz > 12; sz -= .5) { let w = 0; ws.forEach((x, i) => { w += glowWidth(g, x, sz) + (i ? sz * .24 : 0); }); if (w <= 340) break; } return sz; };
  const a = glowWords(l1), b = glowWords(l2), s = Math.min(a.length ? fit(a, 21) : 21, b.length ? fit(b, 21) : 21);
  return { a, b, s };
}
const glowSerif = sz => `italic 400 ${Math.round(sz * 1.12)}px ${SERIF}`;
// a head word's font: Inter tracked in a little (as the reference), the serif as it is; measure and draw with the same
function glowFont(g, wd, sz) { g.font = wd.serif ? glowSerif(sz) : HF(sz); if ('letterSpacing' in g) g.letterSpacing = wd.serif ? '0px' : `${(-sz * .025).toFixed(2)}px`; }
function glowWidth(g, wd, sz) { glowFont(g, wd, sz); const w = g.measureText(wd.w).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return w; }
function glowLine(g, ws, cx, y, sz, from, t, o = {}) {   // draws one line typed from `from`; returns {x0, x1, end}
  const widths = ws.map(x => glowWidth(g, x, sz)), gap = sz * .24;
  const tw = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, ws.length - 1); let x = cx - tw / 2; const x0 = x;
  ws.forEach((wd, i) => {
    const k = o.still ? 1 : eOut(prog(t, from + i * GL_TYPE, .16));
    if (k > 0) {
      g.save(); g.globalAlpha *= clamp(k * 1.4); glowFont(g, wd, sz); g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = k < 1 ? `rgba(245,245,245,${(.45 + .55 * k).toFixed(3)})` : LP().tx;
      glowShadow(g, 'rgba(0,0,0,.6)', 10); txt(g, wd.w, x, y + (wd.serif ? sz * .02 : 0)); g.restore();
    }
    x += widths[i] + gap;
  });
  return { x0, x1: x0 + tw, end: from + ws.length * GL_TYPE };
}
function glowHead(g, t, b, prev) {
  const P = LP(), ha = typeof headAt === 'function' ? headAt(b, t) : null, [l1, l2] = ha ? ha.head : headOf(b);
  const same = !ha && prev && isStack(prev) && headOf(prev).join('|') === [l1, l2].join('|');
  const from = ha ? ha.from : b.start + .02, { a, b: bw, s } = glowHeadLayout(g, l1, l2);
  const y1 = 58;
  if (!a.length && !bw.length) return y1;
  if (!(a.length && bw.length)) {   // one line: white, a glowing red underline drawing under it
    const ws = a.length ? a : bw, r = glowLine(g, ws, 202, y1, s, from, t, { still: same });
    underline(r, from + ws.length * GL_TYPE * .5, y1 + s * .74);
    return y1 + s * .74 + 18;
  }
  glowLine(g, a, 202, y1, s, from, t, { still: same });
  const y = y1 + s * 1.22, from2 = from + a.length * GL_TYPE;
  // line 2: the plate wipes in under the words as they type, then the words over it
  const widths = bw.map(x => glowWidth(g, x, s)), tw = widths.reduce((p, w) => p + w, 0) + s * .24 * Math.max(0, bw.length - 1);
  const px = 202 - tw / 2 - 7, pw = tw + 14, ph = s * 1.16, kp = same ? 1 : eIO(prog(t, from2 - .04, bw.length * GL_TYPE + .14));
  if (kp > 0) { g.save(); glowShadow(g, hexA(P.hot, .85), 26); g.fillStyle = P.hot; g.fillRect(px, y - ph / 2, pw * kp, ph); g.restore(); }
  glowLine(g, bw, 202, y, s, from2, t, { still: same });
  return y + ph / 2 + 16;
  function underline(r, at, uy) {
    const k = same ? 1 : eIO(prog(t, at, .45)); if (k <= 0) return;
    g.save(); glowShadow(g, hexA(P.hot, .95), 14); g.strokeStyle = P.hot; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(r.x0, uy); g.lineTo(lerp(r.x0, r.x1, k), uy); g.stroke(); g.restore();
  }
}

// ------------------------------------------------------------------ the composition
// the area a card's graph lives in (mock units), under the head and over the word above the window
const glowArea = hb => { const y = Math.max(hb, 104); return { x: 22, y, w: 361, h: GL_CAP_Y - 30 - y }; };
function glowGraph(g, t, b, A) {
  const fn = GK[b.type] || LK[b.type]; if (!fn) return;
  g.save();
  try {
    const f = !GK[b.type] && FIT_OK.has(b.type) && !(b.type === 'article' && b.quote_img && IMG[b.quote_img]) ? linksFit(b, fn, A) : null;
    if (f) { g.translate(f.dx, f.dy); g.translate(A.x, A.y); g.scale(f.s, f.s); g.translate(-A.x, -A.y); }
    fn(g, t, b, A);
  } catch (e) { if (!b._lkErr) { b._lkErr = 1; console.error(`GLOW ${b.type}@${b.start}: ${e.message}`); } }
  g.restore();
}
async function drawGlow(g, t, b) {
  const M = MU(), prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop();
  glowStage(g);
  const fromCard = prev && isStack(prev);
  g.save(); g.scale(M, M);
  // measure the head without drawing it (the area depends on it), then draw it
  const hb = glowHead(g, t, b, prev), A = glowArea(hb);
  // the push: the card before slides out to the left while this one comes in from the right
  const kp = fromCard ? eIO(prog(t, b.start, GL_PUSH)) : 1;
  if (kp < 1) {
    const hp = (() => { const sc = scratch('glowMeasure', 8, 8).getContext('2d'); sc.save(); sc.globalAlpha = 0; const y = glowHead(sc, prev.end - .02, prev, null); sc.restore(); return y; })();
    g.save(); g.translate(-430 * kp, 0); g.globalAlpha = 1 - kp * .6; glowGraph(g, prev.end - .02, prev, glowArea(hp)); g.restore();
    g.save(); g.translate(430 * (1 - kp), 0); glowGraph(g, t, b, A); g.restore();
  } else glowGraph(g, t, b, A);
  if (b.toast && t >= (b.toast.at ?? b.start + 1)) glowPill(g, 202, A.y + A.h - 14, b.toast.text || '', 'hot', kIn(t, b.toast.at ?? b.start + 1), { logo: b.toast.logo });
  g.restore();
  await drawPopWindow(g, t, GL_WIN());
  glowWindowWord(g, t);
}
// the word being said, centred just above the window (the reference: one word at a time, white, a soft shadow)
function glowWindowWord(g, t) {
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  glowWord(g, t, c, W / 2, GL_CAP_Y * MU(), (PLAN.captions?.size || 66) * U * .88);
}
function glowWord(g, t, c, cx, cy, size) {
  const text = c.words.map(w => clean(w.w)).join(' '), k = eOut(prog(t, c.s - .02, .1));
  g.save(); g.font = font(size, 800, HEAD); g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, s = Math.min(1, W * .86 / w) * (1 + .06 * (1 - k));
  g.translate(cx, cy); g.scale(s, s); g.globalAlpha = clamp(.35 + k);
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 2 * U; g.fillStyle = '#FFFFFF'; txt(g, text, 0, 0);
  g.restore();
}
// captions.look "glow" over the full-frame presenter: the same single word
function glowCaptions(g, t, c) {
  const size = (PLAN.captions?.size || 66) * U;
  glowWord(g, t, c, W / 2, capY(t, size, PLAN.captions?.y || .67), size);
}

// ------------------------------------------------------------------ glow's own cards
// logos: the subject in the middle (b.center, the group's label, or the first brand) and the others on an orbit round
// it, turning; a red arc runs round the orbit. Two brands or fewer: side by side.
GK.logos = (g, t, b, A) => {
  const it = (b.items || []).slice(0, 7);
  if (it.length < 3 && !b.center) return LK.logos(g, t, b, A);
  const cx = 202, cy = A.y + A.h * .5, P = LP();
  const center = b.center || (b.group && b.group.label) || null, ring = center ? it : it.slice(1), mid = center || it[0];
  const rx = Math.min(150, A.w * .42), ry = Math.min(A.h * .38, 120), n = ring.length;
  const t0 = atOf(b, ring[0], 0), spin = 1.6 * eOut(prog(t, b.start, 2.6)) + .12 * Math.max(0, t - b.start);
  // the orbit and the red arc running round it
  const ko = eOut(prog(t, b.start + .05, .5));
  if (ko > 0) {
    g.save(); g.globalAlpha *= ko * .5; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.2; g.setLineDash([2, 5]); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    const a0 = spin * 1.3 + Math.PI * .2, len = Math.PI * .9 * ko;
    g.save(); glowShadow(g, hexA(P.hot, .95), 16); g.strokeStyle = P.hot; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, a0, a0 + len); g.stroke(); g.restore();
  }
  const pos = ring.map((x, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / n + spin; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, Math.sin(a)]; });
  // back half first, then the subject, then the front half
  const order = ring.map((x, i) => i).sort((p, q) => pos[p][2] - pos[q][2]);
  const one = i => { const x = ring[i], [ox, oy, z] = pos[i], d = 62 + z * 8; glowBrand(g, ox, oy, d, logoName(x), kIn(t, atOf(b, x, i, .3))); };
  order.filter(i => pos[i][2] < 0).forEach(one);
  const kc = kIn(t, b.viaAt ?? b.start + .02), dc = 98;
  if (hasLogo(mid)) glowBrand(g, cx, cy, dc, logoName(mid), kc); else glowNode(g, cx, cy, dc, nameOf(mid), 'hot', kc, { size: 15 });
  glowArrive(g, kIn(t, (b.viaAt ?? b.start) + .3), () => { if (hasLogo(mid)) lab(g, nameOf(mid), cx, cy + dc / 2 + 12, { size: 13, bold: true, maxW: 160 }); });
  order.filter(i => pos[i][2] >= 0).forEach(one);
};
// apps / mindmap: a tree - the centre on top, a dotted line down to a dotted bus, the nodes hanging under it on their words
function glowTree(g, t, b, A, center, items) {
  const it = items.slice(0, 5), n = it.length; if (!n) return;
  const cx = 202, ty = A.y + Math.min(60, A.h * .22), by = ty + Math.min(110, A.h * .42), ny = by + Math.min(70, A.h * .26);
  const xs = it.map((_, i) => n === 1 ? cx : 60 + i * (284 / (n - 1)));
  const kc = kIn(t, b.viaAt ?? b.start + .05), first = atOf(b, it[0], 0);
  if (hasLogo(center)) glowArrive(g, kc, () => lab(g, nameOf(center), cx, ty - 54, { size: 14, bold: true, maxW: 300 }));
  glowLink(g, cx, ty, cx, by, 40, 0, eOut(prog(t, first - .35, .35)), { arrow: false });
  const kb = eOut(prog(t, first - .1, .4));
  if (n > 1 && kb > 0) { g.save(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.setLineDash([2.5, 4.5]); g.beginPath();
    g.moveTo(cx, by); g.lineTo(lerp(cx, xs[0], kb), by); g.moveTo(cx, by); g.lineTo(lerp(cx, xs[n - 1], kb), by); g.stroke(); g.restore(); }
  it.forEach((x, i) => {
    const at = atOf(b, x, i), k = kIn(t, at), last = i === n - 1 && t >= at;
    glowLink(g, xs[i], by, xs[i], ny, 0, 30, eOut(prog(t, at - .12, .3)), { arrow: false });
    if (hasLogo(x)) glowBrand(g, xs[i], ny, 60, logoName(x), k, { ring: last && b.highlightLast });
    else glowNode(g, xs[i], ny, 64, nameOf(x), 'fill', k, { size: 12 });
    if (hasLogo(x)) glowArrive(g, k, () => lab(g, nameOf(x), xs[i], ny + 44, { size: 12, bold: true, maxW: 280 / Math.max(2, n) + 20 }));
  });
  if (hasLogo(center)) glowBrand(g, cx, ty, 78, logoName(center), kc); else glowNode(g, cx, ty, 82, nameOf(center), 'hot', kc, { size: 14 });
}
GK.apps = (g, t, b, A) => glowTree(g, t, b, A, b.center || '', b.nodes || []);
GK.mindmap = (g, t, b, A) => glowTree(g, t, b, A, b.center || '', b.nodes || []);
// a real post / page in its glowing frame (links.js draws the shot; the frame goes round what is shown)
GK.tweet = (g, t, b, A) => {
  LK.tweet(g, t, b, A);
  const posts = b.posts && b.posts.length ? b.posts : [b], cur = [...posts].reverse().find(p => t >= (p.at ?? b.start)) || posts[0], img = cur.shot && IMG[cur.shot];
  if (!img) return; const w = 361, h = Math.min(img.height * w / img.width, A.h - 8);
  glowFrame(g, 22, A.y + 4, w, h, kIn(t, (cur.at ?? b.start) + .05));
};
GK.article = (g, t, b, A) => {
  LK.article(g, t, b, A);
  const qi = b.quote_img && IMG[b.quote_img]; if (!qi || blankImg(qi)) return;
  const ti = b.top_img && !blankImg(IMG[b.top_img]) && IMG[b.top_img], hi = b.head_img && !blankImg(IMG[b.head_img]) && IMG[b.head_img];
  const iw = 341, th = ti ? iw * ti.height / ti.width : 0, hh = hi ? Math.min(iw * hi.height / hi.width, 120) : 0, qh = iw * qi.height / qi.width;
  const h = 10 + 26 + 10 + (th ? th + 8 : 0) + (hh ? hh + 8 : 0) + qh + 10;
  glowFrame(g, 22, A.y + 4, 361, Math.min(h, A.h - 8), kIn(t, b.start + .05));
};
GK.browser = (g, t, b, A) => { LK.browser(g, t, b, A); if (b.shot && IMG[b.shot]) glowFrame(g, 22, A.y + 40, 361, A.h - 44, kIn(t, b.start + .5)); };
GK.code = (g, t, b, A) => {
  LK.code(g, t, b, A);
  const ls = (b.lines || []).slice(0, 6), ph = Math.min(A.h - (b.result ? 70 : 10), ls.length * 22 + 26);
  glowFrame(g, 22, A.y + 4, 361, ph, kIn(t, b.start + .05));
};

// ------------------------------------------------------------------ sounds of this look
function glowCues(b, add) {
  if (!GLOW() || !b._full || !isStack(b)) return;
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), [l1, l2] = headOf(b);
  const same = prev && isStack(prev) && headOf(prev).join('|') === [l1, l2].join('|');
  const n = glowWords(l1).length + glowWords(l2).length;
  if (!same && n) add(b.start + .02, 'key', { len: n * GL_TYPE + .1, n: (l1 + ' ' + l2).trim().length, g: .45 });
  if (prev && isStack(prev)) add(b.start - .04, 'whoosh', { len: GL_PUSH + .1, g: .35 });
}
