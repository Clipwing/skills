// talking-head-auto-edit engine, part 4f: the `glow` look (styles/glow, references/style-glow.md).
// Nerd 15.12: "copy this reference entirely" - a dark creator reel; then "more dynamics, next-gen 10/10 animation, take
// the reference's cards and transitions, not only its palette". What the reference does, and this file draws:
//   - a near-black stage with a faint dot grid; a centred head typing in word by word, line 2 on a red plate that
//     wipes in under it (one line: a red underline); `*words*` in the italic serif;
//   - EVERY card lives in a layer: it pushes, zooms through or rises into the next one with motion blur; the camera
//     pushes slowly into it while it is up; the whole picture blooms (a soft glow over the bright parts);
//   - elements spring in from a dot (overshoot, blur to sharp); hero tiles catch a glint;
//   - `logos`: the subject pops, then EXPLODES into an orbit of real app tiles that spins fast and settles;
//   - `apps` / `mindmap`: a tree that REFLOWS - the centre sits alone, then rises as its nodes drop in under it;
//   - `big`: the reference's matrix - a dot-matrix panel, a red glow band sweeping it, the number counting up over
//     it, red tags flying in on thin lines from the sides, the label typing into an outlined pill;
//   - real pages and posts in a glowing blue frame: they zoom in from small, a light beam scans down them, the camera
//     travels to the quote, the rest of the page dims and the quote gets a glowing red box;
//   - presenter and cards change on hard cuts; over the full-frame presenter the frame lands with a short punch and
//     drifts in; one spoken word at a time, popping in.
// Cards of words alone are not used in this look (Nerd 15.12: "fewer text inserts"; check_plan).
'use strict';

const GLOW = () => typeof STYLE !== 'undefined' && STYLE && STYLE.name === 'glow';
const GK = {};   // glow's own card drawings (fall back to LK)
// the presenter's window sits above the social apps' bottom overlay (Lera 15.12: "in the feed the description will cover
// me up to the forehead"): its bottom 380 px over the frame's bottom (H - 380 of 1920), the word over it, the cards above
// The presenter's framing (Nerd 15.12: "too much empty space under her - other framings?"): PLAN.glowLayout or the
// style's glow.layout -
//   window: a rounded window, its bottom 380 px over the frame's bottom, dark under it;
//   edge:   the take full width from 56 % of the height down to the frame's bottom, her face high in it, the head
//           breaking out of its top (her body runs under the feed's overlay: no empty band);
//   half:   the same from 50 % down (a bigger presenter, smaller cards);
//   cutout: no window - she is cut out by the matte and stands on the stage from the frame's bottom up;
//   full:   she fills the frame behind everything, darkened towards the top; the cards float over the top half.
const GL_LAYOUT = () => (typeof PLAN !== 'undefined' && PLAN.glowLayout) || (STYLE.glow && STYLE.glow.layout) || 'edge';   // Nerd 15.12 chose B (edge)
const GL_WIN = () => {
  const M = MU(), L = GL_LAYOUT();
  if (L === 'edge') return { x: 0, y: 430 * M, w: W, h: H - 430 * M, r: 0 };   // (Lera 15.12: the head breaks out clearly, as before)
  if (L === 'half') return { x: 0, y: 360 * M, w: W, h: H - 360 * M, r: 0 };
  if (L === 'cutout') return { x: 0, y: 420 * M, w: W, h: H - 420 * M, r: 0, bare: true };
  return { x: 27 * M, y: 427 * M, w: 351 * M, h: 150 * M, r: 16 * M };
};
// the word said: over the window (or over the head breaking out of it); in `full`, over her chest
const GL_CAP = () => { const L = GL_LAYOUT(); return L === 'full' ? 440 : L === 'cutout' ? 362 : GL_WIN().y / MU() - (L === 'window' ? 39 : 50); };
const GL_TR = .42;      // a card into the next one
const GL_TYPE = .085;   // s between two words of a head

// ------------------------------------------------------------------ easing
const glBack = (x, s = 1.7) => { x = clamp(x); const c = s + 1; return 1 + c * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const glExpo = x => (x = clamp(x)) >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
// a spring in: 0 -> overshoot -> 1 (the scale of an element popping in from a dot)
const glPop = k => k >= 1 ? 1 : k <= 0 ? 0 : .18 + .82 * k + .2 * Math.sin(Math.PI * k) * (1 - k * .35);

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
// (Nerd 15.12: "the neon glow spreads a bit too far": every glow at 0.6 of its first radius, the bloom softer)
const GL_GLOW = .6;
function glowShadow(g, col, blur) { g.shadowColor = col; g.shadowBlur = blur * GL_GLOW * MU(); g.shadowOffsetX = 0; g.shadowOffsetY = 0; }
const glowBlur = (g, k, px) => { const bl = (1 - clamp(k)) * px * MU(); if (bl > .4) g.filter = `blur(${bl.toFixed(1)}px)`; };
// arrival: a fade out of a blur with a small rise (the reference's labels sharpen in)
function glowArrive(g, k, fn) {
  if (k <= 0) return; g.save(); g.globalAlpha *= clamp(k * 1.3); g.translate(0, (1 - k) * 7); glowBlur(g, k, 9);
  fn(); g.restore();
}
// a glint: a soft white band crossing a rounded square once (x, y centre, s side), p 0..1
function glowGlint(g, x, y, s, r, p) {
  if (!(p > 0 && p < 1)) return;
  g.save(); roundRect(g, x - s / 2, y - s / 2, s, s, r); g.clip();
  const gx = lerp(x - s * 1.2, x + s * 1.2, eIO(p)), gr = g.createLinearGradient(gx - s * .35, y - s * .35, gx + s * .35, y + s * .35);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - s / 2, y - s / 2, s, s); g.restore();
}
// a tile: a rounded square of side d centred on (x, y); style fill | hot | line | dash | white. It springs in from a dot.
function glowTile(g, x, y, d, style = 'line', k = 1) {
  if (k <= 0) return; const P = LP(), s = d * .9, r = s * .24, s0 = glPop(clamp(k));
  g.save(); g.globalAlpha *= Math.min(1, k * 1.6); g.translate(x, y); g.scale(s0, s0); glowBlur(g, k, 8);
  roundRect(g, -s / 2, -s / 2, s, s, r);
  if (style === 'hot') { glowShadow(g, hexA(P.hot, .8), 28); g.fillStyle = P.hot; g.fill(); }
  else if (style === 'white') { glowShadow(g, 'rgba(255,255,255,.35)', 22); g.fillStyle = P.node; g.fill(); }
  else if (style === 'fill') { glowShadow(g, 'rgba(255,255,255,.14)', 18); g.fillStyle = '#16171B'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(); }
  else { g.fillStyle = 'rgba(14,16,20,.92)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.34)'; if (style === 'dash') g.setLineDash([4, 4]); g.stroke(); }
  g.restore();
}
const glLum = hex => { const n = parseInt(String(hex || '#000').slice(1), 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; };
// a brand: its real logo as an app tile that glows in its own colour. A fetched picture fills the tile; a glyph is
// white on its brand colour (a near-black brand: white on black with a thin white rim; a near-white one: dark on white).
// o.glint: 0..1, a glint crossing it
function glowBrand(g, x, y, d, name, k = 1, o = {}) {
  if (k <= 0) return; const P = LP(), lg = name ? logoOf(name) : null;
  if (!lg) return glowNode(g, x, y, d, initials(name, d), o.hot ? 'hot' : 'fill', k, { size: o.size });
  const s = d * .9, r = s * .24, s0 = glPop(clamp(k));
  g.save(); g.globalAlpha *= Math.min(1, k * 1.6) * (o.fade ? .4 : 1); g.translate(x, y); g.scale(s0, s0); glowBlur(g, k, 8);
  const hex = lg.hex || '#000000', L = glLum(hex), dark = L < .14 || lg.img, light = L > .86;
  const halo = o.ring ? hexA(P.hot, .85) : lg.img ? 'rgba(255,255,255,.26)' : hexA(L < .14 ? '#FFFFFF' : hex, L < .14 ? .28 : .65);
  roundRect(g, -s / 2, -s / 2, s, s, r); glowShadow(g, halo, o.ring ? 32 : 26);
  if (lg.img) {   // a fetched picture keeps a margin inside its white tile, whole (Nerd 15.12: "Slack barely fits")
    g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; const im = lg.img, wide = im.width > im.height * 1.4, f = Math.min(s * (wide ? .82 : .68) / im.width, s * .68 / im.height);   // a wide wordmark (MIT's) spends the tile's width, not 68% of it (Lera 15.12)
    g.drawImage(im, -im.width * f / 2, -im.height * f / 2, im.width * f, im.height * f); }
  else {
    g.fillStyle = light ? '#FFFFFF' : dark ? '#0B0B0D' : hex; g.fill(); g.shadowColor = 'transparent';
    if (dark) { g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }
    const m = s * (lg.draw ? .62 : .54);
    if (lg.draw) drawLogoMark(g, lg, -m / 2, -m / 2, m); else drawLogoMark(g, lg, -m / 2, -m / 2, m, light ? hex : '#FFFFFF');
  }
  if (o.ring) { g.lineWidth = 2.4; g.strokeStyle = P.hot; roundRect(g, -s / 2 - 4, -s / 2 - 4, s + 8, s + 8, r + 3); g.stroke(); }
  g.filter = 'none'; if (o.glint) glowGlint(g, 0, 0, s, r, o.glint);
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
// a link: a thin dotted line drawing itself fast (red and solid with a glow when hot), a bright dot running at its head
function glowLink(g, x1, y1, x2, y2, r1, r2, k, o = {}) {
  if (k <= 0) return; const P = LP();
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const ax = x1 + ux * (r1 + 4), ay = y1 + uy * (r1 + 4), bx = x2 - ux * (r2 + 5), by = y2 - uy * (r2 + 5);
  const kk = glExpo(k), ex = lerp(ax, bx, kk), ey = lerp(ay, by, kk);
  g.save(); g.lineCap = 'round';
  if (o.hot) { glowShadow(g, hexA(P.hot, .9), 12); g.strokeStyle = P.hot; g.lineWidth = o.w ? Math.min(o.w, 3) : 2.4; }
  else { g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1.5; g.setLineDash([2.5, 4.5]); }
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
  if (kk < .98) { glowShadow(g, o.hot ? P.hot : '#fff', 10); g.fillStyle = o.hot ? '#FFD7D9' : '#fff'; g.beginPath(); g.arc(ex, ey, 2.4, 0, Math.PI * 2); g.fill(); }
  else if (o.arrow !== false) {
    const s = 6.5; g.beginPath(); g.moveTo(ex - ux * s + uy * s * .7, ey - uy * s - ux * s * .7); g.lineTo(ex, ey); g.lineTo(ex - ux * s - uy * s * .7, ey - uy * s + ux * s * .7); g.stroke();
  }
  g.restore();
}
// a plate: the reference's red tag (small radius, a red glow) or a dark outlined box; it springs in. Returns its width.
function glowPill(g, x, y, text, style = 'fill', k = 1, o = {}) {
  if (k <= 0) return 0; const P = LP(), h = o.h || 36, size = o.size || 16;
  let sz = size; g.save(); g.font = HF(sz); const s = String(text ?? ''), maxW = o.w || o.maxW || 340, pad = 28 + (o.logo ? h : 0) + (o.indent || 0);
  while (sz > 10 && g.measureText(s).width + pad > maxW) { sz -= .5; g.font = HF(sz); }
  let two = null;
  if (g.measureText(s).width + pad > maxW) { sz = Math.min(sz, (h - 8) / 2.2); g.font = HF(sz); two = wrap(g, s, maxW - pad).slice(0, 2); }
  const w = o.w || (two ? maxW : g.measureText(s).width + 28 + (o.logo ? h - 6 : 0)), x0 = o.align === 'left' ? x : x - w / 2;
  const kk = clamp(k), sc = glPop(kk);
  g.globalAlpha *= Math.min(1, kk * 1.6); g.translate(x0 + w / 2, y); g.scale(sc, sc); g.translate(-(x0 + w / 2), -y); glowBlur(g, kk, 7);
  roundRect(g, x0, y - h / 2, w, h, Math.min(6, h * .18));
  if (style === 'hot') { glowShadow(g, hexA(P.hot, .85), 24); g.fillStyle = P.hot; g.fill(); }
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
// a glowing frame round a real page or post (the reference's screenshots): red round a source (Lera 15.12: "the red
// frame round the whole article"), blue round an app window (o.app)
function glowFrame(g, x, y, w, h, k = 1, o = {}) {
  if (k <= 0 || h <= 0) return; const fc = o.app ? ((STYLE.glow && STYLE.glow.frame) || '#4D6BFF') : LP().hot;
  g.save(); g.globalAlpha *= clamp(k);
  roundRect(g, x - 3, y - 3, w + 6, h + 6, 10); glowShadow(g, hexA(fc, .8), 36); g.lineWidth = 2; g.strokeStyle = hexA(fc, .95); g.stroke();
  g.shadowColor = 'transparent'; g.lineWidth = 1; g.strokeStyle = 'rgba(190,205,255,.55)'; roundRect(g, x - 1, y - 1, w + 2, h + 2, 8); g.stroke();
  g.restore();
}
// a light beam scanning down a rect once (p 0..1): an orange-white band of added light
function glowBeam(g, x, y, w, h, p) {
  if (!(p > 0 && p < 1)) return;
  const by = lerp(y - 40, y + h + 40, eIO(p)), a = Math.sin(Math.PI * p);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, by - 46, 0, by + 46);
  gr.addColorStop(0, 'rgba(255,90,40,0)'); gr.addColorStop(.42, `rgba(255,120,60,${(.45 * a).toFixed(3)})`); gr.addColorStop(.5, `rgba(255,236,210,${(.9 * a).toFixed(3)})`);
  gr.addColorStop(.58, `rgba(255,120,60,${(.45 * a).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,90,40,0)');
  g.fillStyle = gr; g.fillRect(x, by - 46, w, 92); g.restore();
}

// ------------------------------------------------------------------ the head: centred, typed word by word, a red plate
function glowWords(s) {   // [{w, serif}]: `*` opens / closes the serif anywhere in a word ("*ship*?" is ship + "?")
  const out = []; let serif = false;
  for (const tok of String(s || '').split(/\s+/).filter(Boolean)) {
    let w = '', on = null;
    for (const ch of tok) { if (ch === '*') { serif = !serif; continue; } if (on === null) on = serif; w += ch; }
    if (w) out.push({ w, serif: on ?? serif });
  }
  return out;
}
const glowSerif = sz => `italic 400 ${Math.round(sz * 1.12)}px ${SERIF}`;
// a head word's font: Inter tracked in a little (as the reference), the serif as it is; measure and draw with the same
function glowFont(g, wd, sz) { g.font = wd.serif ? glowSerif(sz) : HF(sz); if ('letterSpacing' in g) g.letterSpacing = wd.serif ? '0px' : `${(-sz * .025).toFixed(2)}px`; }
function glowWidth(g, wd, sz) { glowFont(g, wd, sz); const w = g.measureText(wd.w).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return w; }
function glowHeadLayout(g, l1, l2) {   // one size so both lines fit 340 mock units
  const fit = (ws, size) => { let sz = size; for (; sz > 12; sz -= .5) { let w = 0; ws.forEach((x, i) => { w += glowWidth(g, x, sz) + (i ? sz * .24 : 0); }); if (w <= 340) break; } return sz; };
  const a = glowWords(l1), b = glowWords(l2), s = Math.min(a.length ? fit(a, 21) : 21, b.length ? fit(b, 21) : 21);
  return { a, b, s };
}
// one line typed from `from`: each word drops in a little large out of a blur, grey to white
function glowLine(g, ws, cx, y, sz, from, t, o = {}) {
  const widths = ws.map(x => glowWidth(g, x, sz)), gap = sz * .24;
  const tw = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, ws.length - 1); let x = cx - tw / 2; const x0 = x;
  ws.forEach((wd, i) => {
    const k = o.still ? 1 : clamp(prog(t, from + i * GL_TYPE, .2));
    if (k > 0) {
      const e = eOut(k), sc = 1 + .22 * (1 - glBack(k, 2.2));
      g.save(); g.globalAlpha *= Math.min(1, k * 2.2); glowFont(g, wd, sz); g.textAlign = 'left'; g.textBaseline = 'middle'; glowBlur(g, e, 5);
      g.translate(x + widths[i] / 2, y); g.scale(sc, sc); g.translate(-(x + widths[i] / 2), -y);
      g.fillStyle = k < 1 ? `rgba(245,245,245,${(.5 + .5 * e).toFixed(3)})` : LP().tx;
      glowShadow(g, 'rgba(0,0,0,.6)', 10); txt(g, wd.w, x, y + (wd.serif ? sz * .02 : 0)); g.restore();
    }
    x += widths[i] + gap;
  });
  return { x0, x1: x0 + tw, end: from + ws.length * GL_TYPE };
}
function sameHead(a, b) { return !!(a && b && isStack(a) && isStack(b) && headOf(a).join('|') === headOf(b).join('|')); }
function glowHead(g, t, b, prev) {
  const P = LP(), ha = typeof headAt === 'function' ? headAt(b, t) : null, [l1, l2] = ha ? ha.head : headOf(b);
  const same = !ha && sameHead(prev, b);
  const from = ha ? ha.from : b.start + .04, { a, b: bw, s } = glowHeadLayout(g, l1, l2);
  const y1 = 52;
  if (!a.length && !bw.length) return y1;
  if (!(a.length && bw.length)) {   // one line: white, a glowing red underline drawing under it
    const ws = a.length ? a : bw, r = glowLine(g, ws, 202, y1, s, from, t, { still: same });
    underline(r, from + ws.length * GL_TYPE * .5, y1 + s * .74);
    return y1 + s * .74 + 18;
  }
  glowLine(g, a, 202, y1, s, from, t, { still: same });
  const y = y1 + s * 1.22, from2 = from + a.length * GL_TYPE;
  // line 2: the plate wipes in under the words as they type (its leading edge a hot white line), then the words
  const widths = bw.map(x => glowWidth(g, x, s)), tw = widths.reduce((p, w) => p + w, 0) + s * .24 * Math.max(0, bw.length - 1);
  const px = 202 - tw / 2 - 7, pw = tw + 14, ph = s * 1.16, kp = same ? 1 : glExpo(prog(t, from2 - .06, bw.length * GL_TYPE + .2));
  if (kp > 0) {
    g.save(); glowShadow(g, hexA(P.hot, .9), 28); g.fillStyle = P.hot; g.fillRect(px, y - ph / 2, pw * kp, ph);
    if (kp < .995) { g.shadowColor = '#fff'; g.shadowBlur = 12 * MU(); g.fillStyle = '#FFE3E5'; g.fillRect(px + pw * kp - 2, y - ph / 2, 2.5, ph); }
    g.restore();
  }
  glowLine(g, bw, 202, y, s, from2, t, { still: same });
  return y + ph / 2 + 16;
  function underline(r, at, uy) {
    const k = same ? 1 : glExpo(prog(t, at, .5)); if (k <= 0) return;
    g.save(); glowShadow(g, hexA(P.hot, .95), 14); g.strokeStyle = P.hot; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(r.x0, uy); g.lineTo(lerp(r.x0, r.x1, k), uy); g.stroke(); g.restore();
  }
}

// ------------------------------------------------------------------ the composition
// the area a card's graph lives in (mock units), under the head and over the word above the window
const glowArea = hb => { const y = Math.max(hb, 100), bot = GL_LAYOUT() === 'full' ? 392 : GL_CAP() - 28; return { x: 22, y, w: 361, h: bot - y }; };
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
// the head's bottom without drawing it
function glowHeadBottom(t, b, prev) { const sc = scratch('glowMeasure', 8, 8).getContext('2d'); sc.save(); sc.globalAlpha = 0; const y = glowHead(sc, t, b, prev); sc.restore(); return y; }
// a card drawn into its own layer (screen pixels), so it can move, smear and zoom as one picture
function glowCardLayer(key, t, b, A) {
  const c = scratch(key, W, H), x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.filter = 'none'; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
  x.save(); x.scale(MU(), MU()); glowGraph(x, t, b, A); x.restore();
  return c;
}
// a layer moved / scaled about (cx, cy); a velocity (vx, vy px) softens it while it moves fast (motion blur)
function glowPut(g, c, o = {}) {
  const s = o.s ?? 1, dx = o.dx || 0, dy = o.dy || 0, cx = o.cx ?? W / 2, cy = o.cy ?? H / 2, a = o.alpha ?? 1, bl = o.blur || 0;
  if (a <= .002) return;
  const put = (ox, oy, al) => { g.save(); g.globalAlpha = al; g.translate(cx + dx + ox, cy + dy + oy); g.scale(s, s); g.translate(-cx, -cy);
    if (bl > .5) g.filter = `blur(${bl.toFixed(1)}px)`; g.drawImage(c, 0, 0); g.restore(); };
  // motion blur as one soft blur that grows with the speed (Nerd 15.12: the stacked copies read as ghosting)
  const sp = Math.hypot(o.vx || 0, o.vy || 0), mb = Math.min(12 * U, sp * .06);
  if (mb > bl + .5) { g.save(); g.globalAlpha = a; g.translate(cx + dx, cy + dy); g.scale(s, s); g.translate(-cx, -cy); g.filter = `blur(${mb.toFixed(1)}px)`; g.drawImage(c, 0, 0); g.restore(); return; }
  put(0, 0, a);
}
// how a card comes in from the card before it, by its place in the film (variety, as the reference)
function glowMode(b) {
  if (b._glMode) return b._glMode;
  const cards = BEATS.filter(x => x._full && isStack(x)), i = cards.indexOf(b);
  return (b._glMode = ['push', 'zoom', 'push', 'rise'][Math.max(0, i) % 4]);
}
// the card's content, settled (all its items in): measured once per card, so the card can sit in the middle of its area
// (Lera 15.12: "the margins are strange, make them logical" - cards hung from the top, a hole under them)
function glowBox(b, A) {
  const key = A.y + ':' + A.h; if (b._glBox && b._glBox.key === key) return b._glBox;
  const c = glowCardLayer('glowMeasureCard', Math.max(b.start + .05, b.end - .06), b, A), q = scratch('glowMeasureSmall', Math.ceil(W / 6), Math.ceil(H / 6)), x = q.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, q.width, q.height); x.drawImage(c, 0, 0, q.width, q.height);
  const d = x.getImageData(0, 0, q.width, q.height).data; let top = -1, bot = -1, left = q.width, right = -1;
  for (let yy = 0; yy < q.height; yy++) { let any = false; for (let xx = 0; xx < q.width; xx++) if (d[(yy * q.width + xx) * 4 + 3] > (b.type === 'live' ? 8 : 40)) { any = true; if (xx < left) left = xx; if (xx > right) right = xx; }
    if (any) { if (top < 0) top = yy; bot = yy; } }
  const toMock = v => v * 6 / MU();
  b._glBox = top < 0 ? { key, dy: 0, dx: 0, f: 1 } : { key, top: toMock(top), bot: toMock(bot + 1), left: toMock(left), right: toMock(right + 1), dx: 0, f: 1 };
  if (top >= 0) { const mid = (b._glBox.top + b._glBox.bot) / 2, want = A.y + A.h / 2; let dy = want - mid;
    dy = Math.min(dy, A.y + A.h - b._glBox.bot); dy = Math.max(dy, A.y - b._glBox.top); b._glBox.dy = dy;
    // a live scene is written by the planner and often sits small in a corner (Nerd 16.12, the abc worker run):
    // its settled picture is scaled up to fill the area (at most 1.45x) and centred both ways
    if (b.type === 'live') {
      const bw = b._glBox.right - b._glBox.left, bh = b._glBox.bot - b._glBox.top;
      const f = clamp(Math.min(.94 * A.w / Math.max(1, bw), .92 * A.h / Math.max(1, bh)), 1, 1.45);
      const ax = A.x + A.w / 2, ay = A.y + A.h / 2, mx = (b._glBox.left + b._glBox.right) / 2, my = mid;
      Object.assign(b._glBox, { f, dx: -(mx - ax) * f, dy: -(my - ay) * f });
    }
  }
  return b._glBox;
}
async function drawGlow(g, t, b) {
  const M = MU(), prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop();
  const fromCard = !!(prev && isStack(prev) && prev.end <= b.start + .05);
  if (GL_LAYOUT() === 'full') {
    await drawPresenter(g, t, { noVignette: true });
    const gr = g.createLinearGradient(0, 0, 0, H * .78); gr.addColorStop(0, 'rgba(6,6,6,.94)'); gr.addColorStop(.62, 'rgba(6,6,6,.82)'); gr.addColorStop(1, 'rgba(6,6,6,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  } else glowStage(g);
  g.save(); g.scale(M, M); const hb = glowHead(g, t, b, prev); g.restore();
  const A = glowArea(hb), acx = (A.x + A.w / 2) * M, acy = (A.y + A.h / 2) * M;
  // the camera pushes slowly into the card while it is up (the reference's tiles keep growing)
  // (a page or a post leans in on its own, towards what is read)
  const life = Math.max(1, b.end - b.start), push = ['article', 'tweet', 'browser'].includes(b.type) ? 1 : 1 + .055 * eIO(prog(t, b.start, life));
  const cur = glowCardLayer('glowCard', t, b, A), bx = glowBox(b, A), cdy = bx.dy * M, cdx = bx.dx * M, cf = bx.f;
  const k = fromCard ? prog(t, b.start, GL_TR) : 1;
  if (k < 1) {
    const mode = glowMode(b), e = eIO(k), v = (eIO(Math.min(1, k + .07)) - e) * W;   // the speed, for the smear
    const pA = glowArea(glowHeadBottom(prev.end - .02, prev, null)), old = glowCardLayer('glowCardOld', prev.end - .02, prev, pA), pbx = glowBox(prev, pA), ody = pbx.dy * M, odx = pbx.dx * M;
    const oldS = 1.055 * pbx.f;
    if (mode === 'push') {
      glowPut(g, old, { s: oldS, cx: acx, cy: acy, dx: odx - W * 1.05 * e, dy: ody, vx: -v * 1.5 });
      glowPut(g, cur, { s: push * cf, cx: acx, cy: acy, dx: cdx + W * 1.05 * (1 - e), dy: cdy, vx: -v * 1.5 });
    } else if (mode === 'zoom') {   // the old card flies off small to the top left, the new one comes up through it
      glowPut(g, old, { s: oldS * lerp(1, .3, e), cx: acx, cy: acy, dx: odx - W * .34 * e, dy: ody - H * .13 * e, alpha: 1 - eIn(k), blur: 6 * U * e });
      const p2 = prog(t, b.start + .08, GL_TR - .04), e2 = eOut(p2);
      glowPut(g, cur, { s: push * cf * lerp(.6, 1, glBack(p2, 1.2)), cx: acx, cy: acy, dx: cdx, dy: cdy, alpha: Math.min(1, e2 * 1.8), blur: 10 * U * (1 - e2) });
    } else {   // rise: the old card sinks back and blurs, the new one rises small from below
      glowPut(g, old, { s: oldS * lerp(1, .88, e), cx: acx, cy: acy, dx: odx, dy: ody, alpha: 1 - eOut(k), blur: 10 * U * e });
      const p2 = prog(t, b.start + .05, GL_TR), e2 = eOut(p2), v2 = (eOut(Math.min(1, p2 + .07)) - e2) * H * .24;
      glowPut(g, cur, { s: push * cf * lerp(.72, 1, glBack(p2, 1.1)), cx: acx, cy: acy, dx: cdx, dy: cdy + H * .24 * (1 - e2), alpha: Math.min(1, e2 * 2), vy: -v2 * 1.5 });
    }
  } else {
    // in from the presenter (a hard cut): the card lands with a short settle
    const land = fromCard ? 0 : 1 - eOut(prog(t, b.start, .3));
    glowPut(g, cur, { s: push * cf * (1 + .07 * land), cx: acx, cy: acy, dx: cdx, dy: cdy });
  }
  // no toast plates in this look (Lera 15.12: "the red plate is better gone")
  glowBloom(g);
  if (GL_LAYOUT() !== 'full') await glowPopWindow(g, t, GL_WIN());
  glowWindowWord(g, t);
}
// bloom: the bright parts of the picture spill a soft light (a quarter-size blurred copy, added)
function glowBloom(g) {
  const q = scratch('glowBloom', Math.ceil(W / 4), Math.ceil(H / 4)), x = q.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, q.width, q.height);
  x.filter = `blur(${Math.max(1.5, 3 * U).toFixed(1)}px)`; x.drawImage(g.canvas, 0, 0, q.width, q.height); x.filter = 'none';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .2; g.drawImage(q, 0, 0, W, H); g.restore();
}
// the word being said, centred just above the window
function glowWindowWord(g, t) {
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  glowWord(g, t, c, W / 2, GL_CAP() * MU(), (PLAN.captions?.size || 66) * U * .88);
}
// one word: pops in a little large out of a blur, white, a soft dark shadow
function glowWord(g, t, c, cx, cy, size) {
  const text = c.words.map(w => clean(w.w)).join(' '), k = clamp(prog(t, c.s - .03, .14)), e = glBack(k, 2);
  g.save(); g.font = font(size, 800, HEAD); g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = `${(-size * .02).toFixed(2)}px`;
  const w = g.measureText(text).width, s = Math.min(1, W * .86 / w) * (1.25 - .25 * e);
  g.translate(cx, cy); g.scale(s, s); g.globalAlpha = Math.min(1, .2 + k * 2);
  const bl = (1 - k) * 6 * U; if (bl > .4) g.filter = `blur(${bl.toFixed(1)}px)`;
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 18 * U; g.shadowOffsetY = 2 * U; g.fillStyle = '#FFFFFF'; txt(g, text, 0, 0);
  g.restore();
}
// captions.look "glow" over the full-frame presenter: the same single word
function glowCaptions(g, t, c) {
  const size = (PLAN.captions?.size || 66) * U;
  glowWord(g, t, c, W / 2, capY(t, size, PLAN.captions?.y || .67), size);
}
// the full-frame presenter (presenter.js multiplies its zoom by this): each time the film comes back to her from a card
// the frame lands with a short punch (a little close, settling in 0.35 s) and then drifts in slowly
function glowZoom(t) {
  if (!GLOW() || !V) return 1;
  if (BEATS.some(x => x._full && t >= x.start && t < x.end)) return 1;
  const back = BEATS.filter(x => x._full && x.end <= t + 1e-3).reduce((m, x) => Math.max(m, x.end), -1);
  const since = back < 0 ? t : t - back;
  // a gentle punch and drift: with the jump framing on top, more cut her head off (polish 15.12)
  return (1 + .055 * (1 - eOut(clamp(since / .35)))) * (1 + .025 * eIO(clamp(since / 5)));
}

// ------------------------------------------------------------------ glow's own cards
// logos: the subject pops in the middle, then the others EXPLODE out of it onto an orbit that spins fast and settles
// into a slow drift (the subject gives a little as they burst out); a red arc runs round the orbit
GK.logos = (g, t, b, A) => {
  const it = (b.items || []).slice(0, 7);
  if (it.length < 3 && !b.center) return LK.logos(g, t, b, A);
  const cx = 202, cy = A.y + A.h * .5, P = LP();
  const center = b.center || (b.group && b.group.label) || null, ring = center ? it : it.slice(1), mid = center || it[0];
  // sizes follow the area, and the ellipse keeps every brand clear of the subject (Lera 15.12: MIT ran into Anthropic)
  const dc = Math.min(98, A.h * .34), dr = Math.min(60, A.h * .22), n = ring.length;
  const rx = Math.min(160, A.w * .44), ry = Math.max(Math.min(A.h * .42, 124), dc / 2 + dr / 2 + 26);
  const c0 = b.viaAt ?? b.start + .04, t0 = Math.min(...ring.map((x, i) => atOf(b, x, i, .22)));
  const dt = Math.max(0, t - t0), spin = 3.1 * (1 - Math.exp(-dt * 1.9)) + .14 * dt;
  const ko = eOut(prog(t, t0, .6));
  if (ko > 0) {
    g.save(); g.globalAlpha *= ko * .5; g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.2; g.setLineDash([2, 5]); g.beginPath(); g.ellipse(cx, cy, rx * ko, ry * ko, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    const a0 = spin * 1.25 + Math.PI * .2, len = Math.PI * .95 * ko;
    g.save(); glowShadow(g, hexA(P.hot, .95), 16); g.strokeStyle = P.hot; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.ellipse(cx, cy, rx * ko, ry * ko, 0, a0, a0 + len); g.stroke();
    const hx = cx + Math.cos(a0 + len) * rx * ko, hy = cy + Math.sin(a0 + len) * ry * ko; g.fillStyle = '#FFE1E3'; g.beginPath(); g.arc(hx, hy, 3, 0, Math.PI * 2); g.fill(); g.restore();
  }
  const pos = ring.map((x, i) => { const out = Math.max(0, glBack(prog(t, atOf(b, x, i, .22), .55), 1.3)), a = -Math.PI / 2 + i * Math.PI * 2 / n + spin;
    return [cx + Math.cos(a) * rx * out, cy + Math.sin(a) * ry * out, Math.sin(a), out]; });
  const order = ring.map((x, i) => i).sort((p, q) => pos[p][2] - pos[q][2]);
  // every brand carries its name under its tile (Lera 15.12: MIT's mark alone was not read)
  const one = i => { const x = ring[i], [ox, oy, z, out] = pos[i]; if (out <= 0) return; const d = dr + z * 6;
    g.save(); glowBrand(g, ox, oy, d, logoName(x), Math.min(1, out * 1.2));   // never translucent (Nerd 15.12): depth by size only
    if (hasLogo(x)) glowArrive(g, Math.min(1, out), () => lab(g, nameOf(x), ox, oy + d / 2 + 10, { size: 11, bold: true, maxW: 110 })); g.restore(); };   // a name tile needs no label
  order.filter(i => pos[i][2] < 0).forEach(one);
  const kc = clamp(prog(t, c0, .5)), squash = 1 - .1 * Math.sin(Math.PI * clamp((t - t0) / .3));
  g.save(); g.translate(cx, cy); g.scale(squash, squash); g.translate(-cx, -cy);
  if (hasLogo(mid)) glowBrand(g, cx, cy, dc, logoName(mid), kc, { glint: prog(t, c0 + .45, .6) }); else glowNode(g, cx, cy, dc, nameOf(mid), 'hot', kc, { size: 15 });
  g.restore();
  glowArrive(g, kIn(t, c0 + .3), () => { if (hasLogo(mid)) lab(g, nameOf(mid), cx, cy + dc / 2 + 12, { size: 13, bold: true, maxW: 160 }); });
  order.filter(i => pos[i][2] >= 0).forEach(one);
};
// apps / mindmap: a tree that reflows - the centre stands alone in the middle, then rises as its nodes drop in under
// it on their words: a dotted line down, a dotted bus, a drop to each node
function glowTree(g, t, b, A, center, items) {
  const it = items.slice(0, 5), n = it.length; if (!n) return;
  const cx = 202, ats = it.map((x, i) => atOf(b, x, i)), first = Math.min(...ats);
  const lift = eIO(prog(t, first - .45, .6));
  const tyTop = A.y + Math.min(62, A.h * .24), ty = lerp(A.y + A.h * .46, tyTop, lift);
  const by = tyTop + Math.min(104, A.h * .38), ny = by + Math.min(70, A.h * .26);
  const gap = n > 1 ? Math.min(104, 260 / (n - 1)) : 0, xs = it.map((_, i) => cx + (i - (n - 1) / 2) * gap);   // close together, clear of the safe area (Lera 15.12)
  const c0 = b.viaAt ?? b.start + .05, kc = clamp(prog(t, c0, .5));
  if (hasLogo(center)) glowArrive(g, kIn(t, c0 + .2), () => lab(g, nameOf(center), cx, ty - 56, { size: 14, bold: true, maxW: 300 }));
  glowLink(g, cx, ty, cx, by, 42, 0, prog(t, first - .2, .3), { arrow: false });
  const kb = glExpo(prog(t, first, .5));
  if (n > 1 && kb > 0) { g.save(); g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1.5; g.setLineDash([2.5, 4.5]); g.beginPath();
    g.moveTo(cx, by); g.lineTo(lerp(cx, xs[0], kb), by); g.moveTo(cx, by); g.lineTo(lerp(cx, xs[n - 1], kb), by); g.stroke(); g.restore(); }
  it.forEach((x, i) => {
    const at = ats[i], k = clamp(prog(t, at, .5)), drop = (1 - glBack(k, 1.4)) * 34, last = i === n - 1 && t >= at;
    glowLink(g, xs[i], by, xs[i], ny - 30, 0, 0, prog(t, at - .15, .25), { arrow: false });
    if (k <= 0) return;
    g.save(); g.translate(0, drop);
    if (hasLogo(x)) glowBrand(g, xs[i], ny, 62, logoName(x), k, { ring: last && b.highlightLast, glint: prog(t, at + .3, .5) });
    else glowNode(g, xs[i], ny, 66, nameOf(x), 'fill', k, { size: 12 });
    if (hasLogo(x)) glowArrive(g, k, () => lab(g, nameOf(x), xs[i], ny + 45, { size: 12, bold: true, maxW: gap ? gap - 6 : 160 }));
    g.restore();
  });
  if (hasLogo(center)) glowBrand(g, cx, ty, 80, logoName(center), kc, { glint: prog(t, c0 + .4, .6) }); else glowNode(g, cx, ty, 84, nameOf(center), 'hot', kc, { size: 14 });
}
GK.apps = (g, t, b, A) => glowTree(g, t, b, A, b.center || '', b.nodes || []);
GK.mindmap = (g, t, b, A) => glowTree(g, t, b, A, b.center || '', b.nodes || []);

// big: the reference's matrix - a dot-matrix panel with a red glow band sweeping it, the number counting up over it,
// red tags (b.tags) flying in on thin lines from both sides, the label typing into an outlined pill below
function glowMatrix(g, t, b, A, num, unit, label, tags, at) {
  const P = LP(), pw = 250, ph = Math.min(170, A.h * .62), px = 202 - pw / 2, py = A.y + (A.h - ph) / 2 - 14;
  const kp = clamp(prog(t, b.start + .02, .5)), sc = .7 + .3 * glBack(kp, 1.2);
  g.save(); g.globalAlpha *= Math.min(1, kp * 2); g.translate(202, py + ph / 2); g.scale(sc, sc); g.translate(-202, -(py + ph / 2));
  roundRect(g, px, py, pw, ph, 10); glowShadow(g, 'rgba(255,255,255,.08)', 20); g.fillStyle = '#0A0B0F'; g.fill();
  g.shadowColor = 'transparent'; g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.2)'; g.stroke();
  // the dots, then the red band sweeping up and down, lighting the dots it crosses
  const st = 11, cols = Math.floor((pw - 16) / st), rows = Math.floor((ph - 16) / st), ox = px + (pw - (cols - 1) * st) / 2, oy = py + (ph - (rows - 1) * st) / 2;
  const sw = .5 + .5 * Math.sin((t - b.start) * 2.1 - Math.PI / 2), bandY = lerp(py + 18, py + ph - 18, sw), bandH = 30;
  for (let r = 0; r < rows; r++) {
    const y = oy + r * st, lit = Math.max(0, 1 - Math.abs(y - bandY) / bandH);
    g.fillStyle = lit > 0 ? `rgba(255,${Math.round(lerp(255, 80, lit))},${Math.round(lerp(255, 80, lit))},${(.2 + .75 * lit).toFixed(3)})` : 'rgba(255,255,255,.2)';
    for (let c = 0; c < cols; c++) { g.beginPath(); g.arc(ox + c * st, y, 1.5 + lit * .7, 0, Math.PI * 2); g.fill(); }
  }
  g.save(); g.beginPath(); roundRect(g, px, py, pw, ph, 10); g.clip(); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(0, bandY - bandH, 0, bandY + bandH); gr.addColorStop(0, 'rgba(229,35,47,0)'); gr.addColorStop(.5, 'rgba(229,35,47,.55)'); gr.addColorStop(1, 'rgba(229,35,47,0)');
  g.fillStyle = gr; g.fillRect(px, bandY - bandH, pw, bandH * 2); g.restore();
  g.restore();
  // the number over the panel
  if (num) {
    const kn = kIn(t, at), s2 = .8 + .2 * glBack(clamp(prog(t, at, .45)), 1.6);
    g.save(); g.globalAlpha *= kn; g.translate(202, py + ph / 2); g.scale(s2, s2); g.translate(-202, -(py + ph / 2));
    bigText(g, num, 202, py + ph / 2 - (unit ? 8 : 0), pw - 24, 78, P.tx, 1);
    if (unit) lab(g, unit, 202, py + ph / 2 + 40, { size: 16, bold: true, color: '#FFD0D3', maxW: pw - 30 });
    g.restore();
  }
  // tags fly in from the sides on thin red lines to a point of the panel
  const tg = (tags || []).slice(0, 4), rowsN = Math.ceil(tg.length / 2);
  tg.forEach((x, i) => {
    const left = i % 2 === 0, row = Math.floor(i / 2), ty = rowsN <= 1 ? py + ph * .3 : lerp(py + 26, py + ph - 26, row / (rowsN - 1));
    const ta = x.at ?? at + .35 + i * .22, k = clamp(prog(t, ta, .45)), e = glBack(k, 1.3);
    if (k <= 0) return;
    const ex = left ? px + 14 : px + pw - 14, sx = left ? 68 : 336, tx = lerp(left ? -70 : 475, sx, e);
    g.save(); glowShadow(g, hexA(P.hot, .9), 8); g.strokeStyle = P.hot; g.lineWidth = 1.4; g.beginPath(); g.moveTo(tx + (left ? 34 : -34), ty); g.lineTo(lerp(tx, ex, glExpo(prog(t, ta + .15, .35))), ty); g.stroke();
    g.fillStyle = '#FFE1E3'; g.beginPath(); g.arc(ex, ty, 2.6 * glExpo(prog(t, ta + .3, .2)), 0, Math.PI * 2); g.fill(); g.restore();
    glowPill(g, tx, ty, x.text || x, 'hot', k, { h: 26, size: 13, maxW: 100 });
  });
  // the label types into an outlined pill under the panel
  if (label) {
    const la = b.label_at ?? at + .5, kl = clamp(prog(t, la, .35));
    if (kl > 0) {
      const s = String(label), chars = Math.ceil(s.length * clamp(prog(t, la + .1, Math.min(.9, s.length * .035))));
      g.save(); g.font = HF(14); const full = g.measureText(s).width, w = Math.min(340, full + 26);
      g.globalAlpha *= kl; roundRect(g, 202 - w / 2, py + ph + 14, w, 28, 5); g.fillStyle = '#0D0E12'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke();
      g.fillStyle = P.tx; g.textAlign = 'left'; g.textBaseline = 'middle'; txt(g, s.slice(0, chars), 202 - Math.min(full, w - 26) / 2, py + ph + 28.5);
      g.restore();
    }
  }
  if (b.source) glowArrive(g, kIn(t, b.start + .4), () => lab(g, String(b.source), 202, py - 14, { size: 12, color: P.mut, maxW: 340 }));
}
GK.big = (g, t, b, A) => {
  if (b.value == null || b.letters || b.scene) return LK.big(g, t, b, A);
  const at = b.count_at ?? b.start + .2;
  glowMatrix(g, t, b, A, countText(b, t, at), b.unit || '', b.label || '', b.tags || [], at);
};

// a real page in its frame, alive: it zooms in from small, a light beam scans down it, then the camera travels to the
// quote and leans in, the rest of the page dims and the quote gets a glowing red box
GK.article = (g, t, b, A) => {
  const qi = b.quote_img && IMG[b.quote_img]; if (!qi || blankImg(qi)) return LK.article(g, t, b, A);
  const ti = b.top_img && !blankImg(IMG[b.top_img]) && IMG[b.top_img], hi = b.head_img && !blankImg(IMG[b.head_img]) && IMG[b.head_img];
  const x = 22, w = 361, pad = 10, iw = w - pad * 2, barH = 26, top = A.y + 4, maxH = A.h - 8;
  // the headline is shown whole, never cropped or half scrolled away (Lera 15.12: "not the full headline, so it reads as
  // nonsense"); focus "head": the headline is what the speaker says, so it is the point and no quote is shown under it
  const head = b.focus === 'head' && hi, th = ti ? iw * ti.height / ti.width : 0, hh = hi ? iw * hi.height / hi.width : 0, qh = head ? 0 : iw * qi.height / qi.width;
  const h = pad + barH + 10 + (th ? th + 8 : 0) + (hh ? hh + 8 : 0) + qh + pad, shown = Math.min(h, maxH), qy = h - pad - qh;
  const hy0 = pad + barH + 10 + (th ? th + 8 : 0), hy1 = hy0 + hh;
  let want = head ? clamp(hy0 + hh / 2 - shown / 2, 0, Math.max(0, h - shown)) : clamp(qy + qh / 2 - shown / 2, 0, Math.max(0, h - shown));
  if (!head && hh && want > hy0 - 4 && want < hy1 + 4) want = Math.min(Math.max(0, h - shown), hy1 + 6);   // past the headline, not through it
  const go = eIO(prog(t, b.start + 1.1, 1.0)), scroll = want * go;
  // no lean into the page: its lines run edge to edge, any zoom cuts them (Nerd 15.12); the camera only travels
  const lean = 1;
  const k = clamp(prog(t, b.start, .5)), sc = .8 + .2 * glBack(k, 1.2), fcx = x + w / 2, fcy = top + shown / 2;
  let host = ''; try { host = new URL(b.url).hostname.replace(/^www\./, ''); } catch { host = String(b.site || ''); }
  g.save(); g.globalAlpha *= Math.min(1, k * 2); g.translate(fcx, fcy); g.scale(sc, sc); g.translate(-fcx, -fcy); glowBlur(g, eOut(k), 8);
  g.save(); g.beginPath(); roundRect(g, x, top, w, shown, 10); g.clip();
  g.fillStyle = '#fff'; g.fillRect(x, top, w, shown);
  const qcy = top + qy - scroll + qh / 2; g.translate(fcx, qcy); g.scale(lean, lean); g.translate(-fcx, -qcy);
  g.translate(0, -scroll); let y = top + pad;
  g.fillStyle = '#F1F1EF'; roundRect(g, x + pad, y, iw, barH, barH / 2); g.fill();
  const lg = logoOf(b.site) || logoOf(host); let bx = x + pad + 10;
  if (lg) { drawLogoMark(g, lg, bx, y + barH / 2 - 7, 14); bx += 20; }
  g.fillStyle = '#121212'; g.font = BF(12, 700); g.textAlign = 'left'; g.textBaseline = 'middle'; txt(g, host, bx, y + barH / 2 + .5);
  y += barH + 10;
  if (ti) { g.drawImage(ti, x + pad, y, iw, th); y += th + 8; }
  const hTop = y; if (hi) { g.drawImage(hi, x + pad, y, iw, hh); y += hh + 8; }
  if (!head) g.drawImage(qi, x + pad, y, iw, qh); else y = hTop;
  const fh = head ? hh : qh;
  const ks = eOut(prog(t, b.start + 2.0, .45));
  if (ks > 0) {
    g.save(); g.fillStyle = `rgba(4,5,8,${(.6 * ks).toFixed(3)})`; g.beginPath(); g.rect(x - 60, top - 600, w + 120, h + 1200); g.rect(x + pad - 4, y - 4, iw + 8, fh + 8); g.fill('evenodd');
    g.restore();   // (Lera 15.12: the yellow marker is enough, no red box round the quote)
  }
  g.restore();
  glowBeam(g, x, top, w, shown, prog(t, b.start + .3, .9));
  g.restore();
  glowFrame(g, x, top, w, shown, Math.min(1, k * 2));
};
// a real post: zooms in from small, the beam scans it, it leans in slowly while it is read (links.js reads it)
GK.tweet = (g, t, b, A) => {
  const posts = b.posts && b.posts.length ? b.posts : [b], cur = [...posts].reverse().find(p => t >= (p.at ?? b.start)) || posts[0], img = cur.shot && IMG[cur.shot];
  const st = cur.at ?? b.start, k = clamp(prog(t, st, .5)), sc = (.8 + .2 * glBack(k, 1.2)) * (1 + .05 * eIO(prog(t, st + .5, 4)));
  const w = 361, h = img ? Math.min(img.height * w / img.width, A.h - 8) : A.h - 8, cx = 22 + w / 2, cy = A.y + 4 + h / 2;
  g.save(); g.globalAlpha *= Math.min(1, k * 2); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy); glowBlur(g, eOut(k), 8);
  LK.tweet(g, t, b, A); g.filter = 'none';
  if (img) { glowBeam(g, 22, A.y + 4, w, h, prog(t, st + .3, .9)); glowFrame(g, 22, A.y + 4, w, h, 1); }
  g.restore();
};
GK.browser = (g, t, b, A) => {
  const k = clamp(prog(t, b.start, .5)), sc = (.8 + .2 * glBack(k, 1.2)) * (1 + .05 * eIO(prog(t, b.start + .5, 4)));
  g.save(); g.globalAlpha *= Math.min(1, k * 2); g.translate(202, A.y + A.h / 2); g.scale(sc, sc); g.translate(-202, -(A.y + A.h / 2));
  LK.browser(g, t, b, A);
  if (b.shot && IMG[b.shot]) { glowBeam(g, 22, A.y + 40, 361, A.h - 44, prog(t, b.start + .6, .9)); glowFrame(g, 22, A.y + 40, 361, A.h - 44, 1); }
  g.restore();
};

// ------------------------------------------------------------------ sounds of this look
// typing ticks on each word of a head and a swish under its plate; a whoosh on each card-to-card move (the cut from
// the presenter is silent); the orbit's burst and sparkle;
// the matrix's count ticks, tags and label typing; the beam's shimmer and the spotlight's click on a page
function glowCues(b, add) {
  if (!GLOW() || !b._full || !isStack(b)) return;
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), [l1, l2] = headOf(b);
  const fromCard = !!(prev && isStack(prev) && prev.end <= b.start + .05);
  const w1 = glowWords(l1).length, w2 = glowWords(l2).length;
  if (!sameHead(prev, b)) {
    for (let i = 0; i < w1 + w2; i++) add(b.start + .04 + i * GL_TYPE, 'key', { g: .3 });
    if (w1 && w2) add(b.start + .04 + w1 * GL_TYPE - .04, 'wipe', { len: w2 * GL_TYPE + .25, g: .28 });
  }
  // no low hits (Lera 15.12: the cut from the presenter to the first card sounded like an explosion): a whoosh on a
  // card-to-card move only, the cut itself silent like the reference's
  if (fromCard) add(b.start - .06, 'whoosh', { len: GL_TR + .12, g: glowMode(b) === 'push' ? .5 : .42 });
  if (b.type === 'logos' && (b.items || []).length >= 3) {
    const t0 = Math.min(...(b.items || []).map((x, i) => atOf(b, x, i, .22)));
    // the burst's whoosh only when it is clear of the card's own entry whoosh (two at once read as one muddy sound)
    add(b.viaAt ?? b.start + .04, 'pop', { g: .5 }); if (!(fromCard && t0 - b.start < .5)) add(t0 - .05, 'whoosh', { len: .7, g: .45 }); add(t0 + .35, 'magic', { g: .28 });
  }
  if (b.type === 'big' && b.value != null) {
    const at = b.count_at ?? b.start + .2; for (let i = 0; i < 7; i++) add(at + i * .1, 'tick', { g: .2 });
    (b.tags || []).slice(0, 4).forEach((tg, i) => add((tg.at ?? at + .35 + i * .22) + .05, 'pop', { g: .38 }));
    if (b.label) add((b.label_at ?? at + .5) + .1, 'key', { len: Math.min(.9, String(b.label).length * .035), g: .28 });
  }
  if (['article', 'tweet', 'browser', 'code'].includes(b.type)) {
    add(b.start + .3, 'riser', { len: .9, g: .22 });
    if (b.type === 'article' && b.quote_img) add(b.start + 2.0, 'click', { g: .42 });
  }
}

// ------------------------------------------------------------------ an app window (chat, code): dark, a title bar, the blue frame
function glowWindow(g, x, y, w, h, title, k, o = {}) {
  if (k <= 0) return; const P = LP();
  g.save(); roundRect(g, x, y, w, h, 12); g.fillStyle = '#0C0E13'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#14171E'; g.fillRect(x, y, w, 28);
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 16 + i * 14, y + 14, 4.2, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y + 28, w, 1);
  let tx = x + w / 2;
  if (o.logo && logoOf(o.logo)) { glowBrand(g, x + w / 2 - (title ? 10 + Math.min(200, title.length * 4.2) : 0), y + 14, 22, o.logo, 1); tx += 12; }
  if (title) { g.font = o.mono ? `600 12px ui-monospace, Menlo, monospace` : HF(12); g.fillStyle = P.mut; g.textAlign = 'center'; g.textBaseline = 'middle'; txt(g, title, tx, y + 14.5); }
  g.restore(); g.restore();
  glowFrame(g, x, y, w, h, 1, { app: true });
}
// chat: an app window; my messages land on the right as red plates, the assistant's on the left in a dark bubble -
// three dots bounce while it "thinks", then its text types out with a caret; the window scrolls as messages come
GK.chat = (g, t, b, A) => {
  const P = LP(), ms = (b.messages || []).slice(-4), x = 22, w = 361, top = A.y + 4;
  const need = ms.reduce((m, x2) => { const { ls, sz } = lines(g, x2.text || '', x2.from !== 'ai' ? 250 : 262, x2.from !== 'ai' ? 19 : 20, true, x2.from !== 'ai' ? 3 : 5); return m + ls.length * sz * 1.25 + 32; }, 60);
  const h = clamp(need, A.h * .55, A.h - 8);
  const k = clamp(prog(t, b.start, .5)), sc = .82 + .18 * glBack(k, 1.2);
  g.save(); g.globalAlpha *= Math.min(1, k * 2); g.translate(202, top + h / 2); g.scale(sc, sc); g.translate(-202, -(top + h / 2)); glowBlur(g, eOut(k), 8);
  glowWindow(g, x, top, w, h, b.assistant || b.title || 'Chat', 1, { logo: b.assistant });
  g.filter = 'none';
  g.save(); roundRect(g, x, top + 29, w, h - 29, 12); g.clip();
  // lay the messages out, then scroll so the newest stays in view (eased: the window reflows as they come)
  const items = ms.map((m, i) => {
    const at = atOf(b, m, i, 1), me = m.from !== 'ai', { ls, sz } = lines(g, m.text || '', me ? 250 : 262, me ? 19 : 20, true, me ? 3 : 5);
    return { m, at, me, ls, sz, hgt: ls.length * sz * 1.25 + 20 };
  });
  let yy = top + 44; items.forEach(it => { it.y = yy; yy += it.hgt + 12; });
  const room = top + h - 14, shownBottom = items.reduce((m, it) => t >= it.at - .05 ? Math.max(m, it.y + it.hgt) : m, top + 44);
  const target = Math.max(0, shownBottom - room); let scroll = 0;
  items.forEach(it => { const need = Math.max(0, it.y + it.hgt - room); scroll = lerp(scroll, Math.max(scroll, need), eIO(prog(t, it.at - .1, .35))); });
  scroll = Math.min(scroll, target + 1e-6) || scroll;
  g.translate(0, -scroll);
  items.forEach(it => {
    const { m, at, me, ls, sz, hgt } = it, kk = clamp(prog(t, at, .45)); if (kk <= 0) return;
    const bw = Math.min(me ? 276 : 290, Math.max(...ls.map(l => { g.font = HF(sz); return g.measureText(l).width; })) + 26);
    const bx = me ? x + w - 14 - bw : x + 46, by = it.y, s = glPop(kk), ox = me ? bx + bw : bx;
    g.save(); g.globalAlpha *= Math.min(1, kk * 1.8); g.translate(ox, by); g.scale(s, s); g.translate(-ox, -by); glowBlur(g, kk, 6);
    roundRect(g, bx, by, bw, hgt, 12);
    if (me) { glowShadow(g, hexA(P.hot, .7), 18); g.fillStyle = P.hot; g.fill(); }
    else { g.fillStyle = '#191B22'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke(); }
    g.shadowColor = 'transparent'; g.filter = 'none';
    const think = me ? 0 : .5, tk = t - at;
    if (!me && tk < think) {   // the assistant thinks: three dots bounce
      [0, 1, 2].forEach(i => { const yb = Math.max(0, Math.sin((tk * 9) - i * .9)) * 4; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(bx + 18 + i * 11, by + hgt / 2 - yb, 3, 0, Math.PI * 2); g.fill(); });
    } else {
      const full = ls.join(' '), n = me ? full.length : Math.floor(full.length * clamp((tk - think) / Math.max(.5, (m.dur || full.length * .028))));
      g.font = HF(sz); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
      let left = n, ly = by + 10 + sz * .62, lastX = bx + 13;
      for (const l of ls) { if (left <= 0) break; const part = l.slice(0, left); txt(g, part, bx + 13, ly); lastX = bx + 13 + g.measureText(part).width; left -= l.length + 1; if (left > 0) ly += sz * 1.25; }
      if (!me && n < full.length && Math.floor(t * 4) % 2 === 0) { g.fillStyle = P.hot; g.fillRect(lastX + 2, ly - sz * .55, 2, sz * 1.1); }
    }
    g.restore();
    if (!me) { g.save(); g.translate(0, 0); if (logoOf(b.assistant)) glowBrand(g, x + 26, by + 14, 30, b.assistant, kk); else glowNode(g, x + 26, by + 14, 30, 'AI', 'hot', kk, { size: 10 }); g.restore(); }
  });
  g.restore();
  glowBeam(g, x, top, w, h, prog(t, b.start + .3, .8));
  g.restore();
};
// code: an editor window; the lines type in with a caret behind line numbers, a removed line goes red and is struck
// through as its replacement types; the line being said glows; the result drops out under the window as a red plate
GK.code = (g, t, b, A) => {
  const P = LP(), ls = (b.lines || []).slice(0, 7), lh = 25, x = 22, w = 361, top = A.y + 4;
  const ph = Math.min(A.h - (b.result ? 74 : 10), ls.length * lh + 46);
  const k = clamp(prog(t, b.start, .5)), sc = .82 + .18 * glBack(k, 1.2);
  g.save(); g.globalAlpha *= Math.min(1, k * 2); g.translate(202, top + ph / 2); g.scale(sc, sc); g.translate(-202, -(top + ph / 2)); glowBlur(g, eOut(k), 8);
  glowWindow(g, x, top, w, ph, b.file || b.title || (b.terminal ? 'Terminal' : ''), 1, { mono: true });
  g.filter = 'none';
  g.save(); roundRect(g, x, top + 29, w, ph - 29, 12); g.clip();
  g.font = `500 16px ui-monospace, Menlo, monospace`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const addAt = (ls.find(l => l.add) || {}).at; let caret = null, live = -1;
  ls.forEach((l, i) => { const at = l.del ? b.start : atOf(b, l, i, .6); if (t >= at - .05) live = i; });
  ls.forEach((l, i) => {
    const at = l.del ? b.start : atOf(b, l, i, .6), s = String(l.text || ''), typing = l.del ? 1 : clamp((t - at) / Math.max(.3, s.length * .028)), n = Math.floor(s.length * typing);
    if (t < at - .05) return; const y = top + 29 + 12 + i * lh + lh / 2;
    if (i === live && !l.del) { g.save(); glowShadow(g, hexA(P.hot, .5), 10); g.fillStyle = 'rgba(229,35,47,.14)'; g.fillRect(x + 1, y - lh / 2, w - 2, lh); g.restore(); }
    if (l.del || l.add) { g.fillStyle = l.del ? 'rgba(229,35,47,.24)' : 'rgba(77,107,255,.2)'; g.fillRect(x + 1, y - lh / 2 + 1, w - 2, lh - 2); }
    g.fillStyle = 'rgba(255,255,255,.28)'; txt(g, String(i + 1).padStart(2, ' '), x + 8, y);
    if (l.del || l.add) { g.fillStyle = l.del ? P.hot : '#8EA2FF'; txt(g, l.del ? '−' : '+', x + 30, y); }
    g.fillStyle = l.out ? P.mut : P.tx;
    const shown = (b.terminal && !l.out ? '$ ' : '') + s.slice(0, n); txt(g, shown, x + 42, y);
    if (n < s.length && !l.del) caret = [x + 42 + g.measureText(shown).width + 1, y];
    if (l.del && addAt != null) { const kk = glExpo(prog(t, addAt - .1, .35)); if (kk > 0) { g.fillStyle = P.hot; g.fillRect(x + 42, y + 1, g.measureText(shown).width * kk, 2); } }
  });
  if (caret && Math.floor(t * 4) % 2 === 0) { g.fillStyle = P.hot; g.fillRect(caret[0], caret[1] - 8, 8, 16); }
  g.restore();
  glowBeam(g, x, top, w, ph, prog(t, b.start + .3, .8));
  g.restore();
  if (b.result) {
    const at = b.result.at ?? b.end - 1.2, kk = clamp(prog(t, at + .15, .5));
    glowLink(g, 202, top + ph, 202, top + ph + 44 - (1 - glBack(kk, 1.3)) * 10, 0, 16, prog(t, at, .3), { hot: true, arrow: false });
    glowPill(g, 202, top + ph + 58 - (1 - glBack(kk, 1.3)) * 14, b.result.text || '', 'hot', kk, { size: 15, maxW: 340 });
  }
};

// ------------------------------------------------------------------ the live scenes' helpers in this look (live.js merges
// them into A): the reference's own moves, in card units (the card is 950 wide), so a scene written for one video moves
// like the rest of the film. Times are seconds from the beat start, like `t`.
function glowLiveApi(c, b, w, h, t) {
  const K = w / 361, P = LP();   // card units per mock unit
  t = t - b.start;   // liveApi gets the film's time; scenes count from the beat's start
  const at = (x, y, fn) => { c.save(); c.translate(x, y); c.scale(K, K); fn(); c.restore(); };
  const inK = fn => { c.save(); c.scale(K, K); fn(); c.restore(); };
  return {
    // a raw 0..1 progress (for springs) and the springs themselves
    pop: (start, d = .5) => clamp(prog(t, start, d)),
    spring: glPop, back: glBack, expo: glExpo,
    // a rounded tile springing in from a dot: style 'fill' (dark, white rim) | 'hot' (red, glowing) | 'line' | 'dash'
    tile(x, y, size, style = 'fill', k = 1) { at(x, y, () => glowTile(c, 0, 0, size / K / .9, style, k)); },
    // a tile with a word in it
    node(x, y, size, text, style = 'fill', k = 1, o = {}) { at(x, y, () => glowNode(c, 0, 0, size / K / .9, text, style, k, { size: o.size ? o.size / K : undefined })); },
    // a real logo as a glowing app tile springing in; {glint: 0..1 progress of a glint, ring: true}; false when none
    brand(name, x, y, size, k = 1, o = {}) { if (!logoOf(name)) return false; at(x, y, () => glowBrand(c, 0, 0, size / K / .9, name, k, o)); return true; },
    // a red tag plate (style 'hot') or a dark outlined box ('fill'), springing in; {size, h, maxW} in card units
    plate(text, x, y, k = 1, o = {}) { at(x, y, () => glowPill(c, 0, 0, text, o.style || 'hot', k, { h: (o.h || 76) / K, size: (o.size || 36) / K, maxW: (o.maxW || 700) / K })); },
    // a thin dotted line drawing itself with a bright dot at its head (hot: red, solid, glowing); {hot, arrow, r1, r2}
    link(x1, y1, x2, y2, k = 1, o = {}) { inK(() => glowLink(c, x1 / K, y1 / K, x2 / K, y2 / K, (o.r1 || 0) / K, (o.r2 || 0) / K, k, o)); },
    // the glowing blue frame (round a screenshot or a window)
    frame(x, y, ww, hh, k = 1) { inK(() => glowFrame(c, x / K, y / K, ww / K, hh / K, k)); },
    // an app window: dark, a title bar with three dots, the blue frame; {logo, mono}
    window(x, y, ww, hh, title = '', o = {}) { inK(() => glowWindow(c, x / K, y / K, ww / K, hh / K, title, 1, o)); },
    // a light beam scanning down a rect once, p 0..1 (e.g. A.pop(0.3, 0.9))
    beam(x, y, ww, hh, p) { inK(() => glowBeam(c, x / K, y / K, ww / K, hh / K, p)); },
    // a glint crossing a square tile of side `size` centred at (x, y), p 0..1
    glint(x, y, size, p) { glowGlint(c, x, y, size * .9, size * .9 * .24, p); },
    // the reference's matrix: a dark panel of dots with a red band sweeping up and down it, lighting the dots it crosses
    matrix(x, y, ww, hh, k = 1, o = {}) {
      if (k <= 0) return; const st = o.step || 30, cols = Math.max(2, Math.floor((ww - 30) / st)), rows = Math.max(2, Math.floor((hh - 30) / st));
      const ox = x + (ww - (cols - 1) * st) / 2, oy = y + (hh - (rows - 1) * st) / 2, sw = .5 + .5 * Math.sin(t * (o.speed || 2.1) - Math.PI / 2);
      const bandY = lerp(y + 40, y + hh - 40, sw), bandH = o.band || 80;
      c.save(); c.globalAlpha *= clamp(k); roundRect(c, x, y, ww, hh, 26); c.fillStyle = '#0A0B0F'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.2)'; c.stroke();
      for (let r = 0; r < rows; r++) { const yy = oy + r * st, lit = Math.max(0, 1 - Math.abs(yy - bandY) / bandH);
        c.fillStyle = lit > 0 ? `rgba(255,${Math.round(lerp(255, 80, lit))},${Math.round(lerp(255, 80, lit))},${(.2 + .75 * lit).toFixed(3)})` : 'rgba(255,255,255,.2)';
        for (let i = 0; i < cols; i++) { c.beginPath(); c.arc(ox + i * st, yy, 4 + lit * 2, 0, Math.PI * 2); c.fill(); } }
      c.save(); roundRect(c, x, y, ww, hh, 26); c.clip(); c.globalCompositeOperation = 'lighter';
      const gr = c.createLinearGradient(0, bandY - bandH, 0, bandY + bandH); gr.addColorStop(0, 'rgba(229,35,47,0)'); gr.addColorStop(.5, 'rgba(229,35,47,.55)'); gr.addColorStop(1, 'rgba(229,35,47,0)');
      c.fillStyle = gr; c.fillRect(x, bandY - bandH, ww, bandH * 2); c.restore(); c.restore();
    },
    // the spotlight: the whole card dims except a rect, which gets a glowing red box drawing round it (k 0..1)
    spotlight(x, y, ww, hh, k = 1) {
      if (k <= 0) return; c.save(); c.fillStyle = `rgba(4,5,8,${(.62 * clamp(k)).toFixed(3)})`; c.beginPath(); c.rect(-50, -50, w + 100, h + 100); c.rect(x, y, ww, hh); c.fill('evenodd');
      glowShadow(c, hexA(P.hot, .95), 18); c.strokeStyle = P.hot; c.lineWidth = 6; roundRect(c, x, y, ww, hh * glExpo(k), 14); c.stroke(); c.restore();
    },
    // text typed in letter by letter from `start` (s from the beat start) with a red caret while it types; returns its width
    type(s, x, y, start, o = {}) {
      s = String(s ?? ''); const n = Math.floor(s.length * clamp((t - start) / Math.max(.2, s.length * (o.speed || .03)))); if (n <= 0) return 0;
      c.save(); c.font = `${o.weight ?? 800} ${Math.round(o.size || 40)}px ${o.family === 'mono' ? 'ui-monospace, Menlo, monospace' : HEAD}`; c.fillStyle = o.color || P.tx; c.textAlign = 'left'; c.textBaseline = 'middle';
      const part = s.slice(0, n); txt(c, part, x, y); const wd = c.measureText(part).width;
      if (n < s.length && Math.floor(t * 4) % 2 === 0) { c.fillStyle = P.hot; c.fillRect(x + wd + 4, y - (o.size || 40) * .5, 5, (o.size || 40)); }
      c.restore(); return wd;
    },
    // an element arriving: a fade out of a blur, a small rise (k 0..1, from A.ease.out(A.pop(start)))
    arrive(k, fn) { if (k <= 0) return; c.save(); c.globalAlpha *= clamp(k * 1.3); c.translate(0, (1 - k) * 18); const bl = (1 - clamp(k)) * 9 * MU(); if (bl > .4) c.filter = `blur(${bl.toFixed(1)}px)`; fn(); c.restore(); },
  };
}

// ------------------------------------------------------------------ the presenter's window in this look
// Nerd 15.12: "the mask swims after Lera, it is not crisp; the speaker should stand out better". The matte is hardened
// (a slight blur, then a steep threshold a little inside its soft edge: no halo of the wall round her hair), the room
// behind her inside the window is dimmed so she reads first, and where she breaks out of the window a thin cool rim
// light runs round her. The crop of the take stays put (it does not follow her).
async function glowPopWindow(g, t, w) {
  const aim = popAim(), m = STYLE.popout === false || aim.top == null ? null : await matte(t * FPS + 1);
  if (!m) return drawWindow(g, t, w);
  const img = await frame(t * FPS + 1), sw = INFO.width, sh = INFO.height, asp = w.w / w.h, ht = aim.top * sh;
  // a tall full-width window (edge / half) frames her a little wider: the head breaks out less, the shoulders show
  const pop = w.r === 0 ? 118 : POP;
  let cw, ch, cx, cy;
  for (let zoom = 1; zoom <= 2.4; zoom += .04) {
    cw = Math.min(sw, sh * asp) / zoom; ch = cw / asp; const k = w.w / cw;
    cx = clamp(aim.x * sw, cw / 2, sw - cw / 2); cy = ht + pop * U / k + ch / 2;
    if (cy + ch / 2 <= sh && Math.abs(cx - aim.x * sw) < cw * .12) break;
  }
  cy = Math.min(cy, sh - ch / 2);
  const k = w.w / cw, ox = w.x - (cx - cw / 2) * k, oy = w.y - (cy - ch / 2) * k, dw = sw * k, dh = sh * k;
  // the hard matte, screen-sized
  const hm = scratch('glowHardMatte', W, H), hx = hm.getContext('2d');
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalCompositeOperation = 'source-over'; hx.clearRect(0, 0, W, H);
  hx.filter = `blur(${(.6 * U).toFixed(2)}px) brightness(.86) contrast(8)`; hx.drawImage(m, ox, oy, dw, dh); hx.filter = 'none';
  // the take, its room dimmed: the frame, then black over it everywhere but her
  const room = scratch('glowRoom', W, H), rx = room.getContext('2d');
  rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, W, H);
  rx.fillStyle = 'rgba(0,0,0,.5)'; rx.fillRect(0, 0, W, H); rx.globalCompositeOperation = 'destination-out'; rx.drawImage(hm, 0, 0); rx.globalCompositeOperation = 'source-over';
  if (!w.bare) { g.save(); shadow(g, 40 * U, 16 * U, .3); g.fillStyle = '#111'; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.fill(); noShadow(g);
  roundRect(g, w.x, w.y, w.w, w.h, w.r); g.clip(); g.drawImage(img, ox, oy, dw, dh); g.drawImage(room, 0, 0); g.restore(); }
  // her, cut out by the hard matte, over the window's top edge, with a thin rim light
  const c = clear(L.cut); c.drawImage(img, ox, oy, dw, dh); c.globalCompositeOperation = 'destination-in'; c.drawImage(hm, 0, 0); c.globalCompositeOperation = 'source-over';
  g.save(); g.beginPath(); if (w.bare) g.rect(0, 0, W, H); else g.rect(w.x - 40 * U, 0, w.w + 80 * U, w.y + w.r); g.clip();
  g.shadowColor = 'rgba(200,215,255,.55)'; g.shadowBlur = 10 * U; g.drawImage(L.cut, 0, 0); g.shadowColor = 'transparent'; g.drawImage(L.cut, 0, 0);
  g.restore();
}

// flow: a compact row (Lera 15.12: the gaps between the logos were wide and the row stuck to the block's bottom) -
// tiles close together, a dotted link drawing to each on its word, labels at one gap under them; the last one red/ringed
GK.flow = (g, t, b, A) => {
  const st = (b.steps || []).slice(0, 4), n = st.length; if (n > 4 || b.vertical || b.transfer) return LK.flow(g, t, b, A);
  const d = 78, gap = n > 1 ? Math.min(118, 300 / (n - 1)) : 0, y = A.y + A.h * .5 - 12, xs = st.map((_, i) => 202 + (i - (n - 1) / 2) * gap);
  st.forEach((s, i) => {
    const at = atOf(b, s, i), k = clamp(prog(t, at, .5)), last = i === n - 1;
    if (i) glowLink(g, xs[i - 1], y, xs[i], y, d * .45, d * .45, prog(t, at - .2, .35), { hot: last });
    if (hasLogo(s)) glowBrand(g, xs[i], y, d, logoName(s), k, { ring: last && t >= at, glint: prog(t, at + .3, .5) }); else glowNode(g, xs[i], y, d, nameOf(s), last ? 'hot' : 'fill', k, { size: 13 });
    glowArrive(g, k, () => lab(g, nameOf(s), xs[i], y + d / 2 + 14, { size: 13, bold: true, maxW: gap ? gap - 8 : 160 }));
  });
};

// stat: the number and its label on top, the trend under them in its own band (Nerd 15.12: the text ran into the
// line): points across the middle of the screen, the last one red, the note on a plate in the free space above it
GK.stat = (g, t, b, A) => {
  const P = LP(), at = b.start + .2, trend = b.trend || 'up', n = 6;
  const ys = { up: [.9, .8, .66, .55, .38, .08], down: [.08, .2, .38, .55, .72, .92], spike: [.82, .8, .76, .7, .6, .08], steady: [.72, .64, .56, .48, .4, .32], flat: [.5, .52, .48, .5, .49, .5] }[trend] || [.9, .8, .66, .55, .38, .08];
  const val = countText(b, t, at), sz = bigText(g, val, 202, A.y + 36, 330, 64, P.tx, kIn(t, at));
  let y = A.y + 36 + sz * .55 + 14;
  if (b.label) { glowArrive(g, kIn(t, at + .2), () => lab(g, b.label, 202, y, { size: 16, color: P.mut, maxW: 340 })); y += 22; }
  const top = y + 54, bot = A.y + A.h - 10, h = Math.max(60, bot - top), x0 = 70, x1 = 334;
  const pts = ys.map((v, i) => [x0 + i * (x1 - x0) / (n - 1), top + v * h]);
  pts.forEach(([x, yy], i) => {
    const k = clamp(prog(t, at + .3 + i * .12, .4)), last = i === n - 1;
    if (i) glowLink(g, pts[i - 1][0], pts[i - 1][1], x, yy, last ? 0 : 7, last ? 15 : 7, k, { hot: last, arrow: false });
    glowTile(g, x, yy, last ? 30 : 16, last ? 'hot' : 'fill', k);
  });
  if (b.note) { const [lx, ly] = pts[n - 1], up = trend !== 'down';
    glowPill(g, Math.min(lx, 370 - 60), up ? ly - 34 : ly + 34, b.note, 'hot', kIn(t, b.note_at ?? at + 1), { h: 28, size: 13, maxW: 150 }); }
};
