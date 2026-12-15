// talking-head-auto-edit engine, part 4d: live scenes, written for one video (Nerd 08.12: "the screens are boring;
// what if each video got its own new elements, or the library's plus new ones where needed?").
//
// A beat {"type": "live", "brief": ..., "height": 560, "code": "...", "fallback": {...}} draws a card whose content is
// a small JavaScript function Claude wrote for this video (references/live-scenes.md). The code gets a 2D context
// already scaled to card units (950 wide, `height` tall, the 1080-wide frame's pixels), the seconds since the beat
// started and the helper API below; it runs on every frame and must be pure (no state between frames, no randomness:
// A.noise). The card stands like every other card (cardBase, pose, the stack / split), so a live scene is just
// another card in the edit. A thrown error is logged once ("LIVE <i> ...") and the frame shows the empty card: the
// edit step (avatar/edit.py) renders stills of every live scene first and puts the plan's `fallback` card in its
// place when its code fails.
'use strict';

const LIVE_FN = {};
function liveFn(b) {
  if (b.i in LIVE_FN) return LIVE_FN[b.i];
  try { LIVE_FN[b.i] = new Function('c', 't', 'A', String(b.code || '')); }
  catch (e) { console.error(`LIVE ${b.i} compile: ${e.message}`); LIVE_FN[b.i] = null; }
  return LIVE_FN[b.i];
}

// the helper API; units are card units (the card is A.w x A.h)
function liveApi(c, b, w, h, t) {
  const fam = f => f === 'serif' ? SERIF : f === 'mono' ? 'ui-monospace, Menlo, monospace' : f === 'head' ? HEAD : SANS;
  const setFont = (size, weight = 800, family = 'sans') => { c.font = `${weight} ${Math.round(size)}px ${fam(family)}`; };
  // Lera's look (Clean 9:16): ink, lime and greys only, whatever the scene asks for (abc r6 11.12: a scene kept its
  // red through three rewrites): good is the lime marker, bad is ink, the other colours are greys
  const lera = typeof LERA_STACK === 'function' && LERA_STACK() && (PLAN.style || 'clean') === 'clean';
  // the links look (links.js): drawn on the dark teal stage, so the ink is light; coral is the one signal
  const lk = typeof LINKS === 'function' && LINKS() ? LP() : null;
  const LC = lk ? { ...C, ink: lk.tx, ink2: lk.mut, mute: lk.mut, paper: lk.deep, paper2: lk.deep, line: lk.line, accent: lk.hot, red: lk.hot, green: lk.tx, yellow: lk.hot, blue: lk.line, stage: lk.st }
    : lera ? { ...C, red: C.ink, green: MARK(), yellow: MARK(), blue: C.ink2, accent: MARK() } : C;
  const A = {
    w, h, dur: b.end - b.start, C: LC, accent: LC.accent, ink: LC.ink, mute: LC.mute,
    ease: { out: eOut, in: eIn, inOut: eIO, back: eBack, out5: eOut5 },
    prog: (tt, start, d) => prog(tt, start, d), clamp, lerp, noise: (x, s = 0) => noise1(x, s),
    font: setFont,
    // text at (x, y): {size, weight, color, align: left|center|right, base: middle|top|alphabetic, maxW, family};
    // shrinks to maxW; returns its width
    text(s, x, y, o = {}) {
      s = String(s ?? ''); let size = o.size || 40; setFont(size, o.weight ?? 800, o.family);
      if (o.maxW) { const mw = c.measureText(s).width; if (mw > o.maxW) { size *= o.maxW / mw; setFont(size, o.weight ?? 800, o.family); } }
      c.fillStyle = o.color || LC.ink; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'middle';
      txt(c, s, x, y); return c.measureText(s).width;
    },
    // lines that fit maxW at up to `size` (smaller when they must), at most `lines` of them: {lines, size}
    wrap(s, maxW, size = 40, weight = 800, lines = 3, family = 'sans') { return fitWrap(c, String(s ?? ''), maxW, size, weight, fam(family), lines, 16); },
    rect(x, y, ww, hh, r = 16) { roundRect(c, x, y, ww, hh, r); },
    // a panel: {fill, r, shadow (0..1), stroke}
    panel(x, y, ww, hh, o = {}) {
      c.save(); if (o.shadow) shadow(c, 30, 10, o.shadow); c.fillStyle = o.fill || (lk ? lk.deep : '#fff'); roundRect(c, x, y, ww, hh, o.r ?? 18); c.fill(); noShadow(c);
      if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 2; roundRect(c, x, y, ww, hh, o.r ?? 18); c.stroke(); } c.restore();
    },
    chip(x, y, s, color = C.accent, o = {}) { return chip(c, x, y, String(s), color, { size: o.size || 26, fill: o.fill }); },
    // one of the beat's own pictures (`images`: a post's or a page's shot, a photo) in the box x, y, w, h:
    // {fit: 'contain' | 'cover', crop: {x, y, w, h} (0..1 of the picture), r (corner radius), opacity, shadow (0..1)};
    // false when it is not there. A revision redraws a card as a live scene with its real pictures (Lera 14.12: "all
    // the users' notes must be made": less opacity, no empty space, a cleaner screenshot)
    image(src, x, y, ww, hh, o = {}) {
      const im = IMG[src]; if (!im) return false;
      const cr = o.crop || { x: 0, y: 0, w: 1, h: 1 }, sx = im.width * cr.x, sy = im.height * cr.y, sw = im.width * cr.w, sh = im.height * cr.h;
      let dw = ww, dh = hh, dx = x, dy = y, k = sw / sh;
      if ((o.fit || 'contain') === 'contain') { if (ww / hh > k) { dw = hh * k; dx = x + (ww - dw) / 2; } else { dh = ww / k; dy = y + (hh - dh) / 2; } }
      c.save(); if (o.opacity != null) c.globalAlpha *= clamp(o.opacity);
      if (o.shadow) { shadow(c, 30, 10, o.shadow); c.fillStyle = '#fff'; roundRect(c, dx, dy, dw, dh, o.r ?? 0); c.fill(); noShadow(c); }
      if (o.r) { roundRect(c, dx, dy, dw, dh, o.r); c.clip(); }
      if ((o.fit || 'contain') === 'cover') {   // fill the box, cut what overflows
        const s2 = Math.max(ww / sw, hh / sh), cw2 = ww / s2, ch2 = hh / s2;
        c.drawImage(im, sx + (sw - cw2) / 2, sy + (sh - ch2) / 2, cw2, ch2, x, y, ww, hh);
      } else c.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
      c.restore(); return true;
    },
    // a real logo (as fetched for the plan's `logos`) centred at (x, y), `size` wide; false when there is none
    logo(name, x, y, size = 90, o = {}) { const lg = logoOf(name); if (!lg) return false; drawLogoTile(c, lg, x, y, size, o); return true; },
    tick(x, y, r, k, color = LC.green, cross = false) { drawTick(c, x, y, r, k, color, cross); },
    // a progress bar filled to k (0..1)
    bar(x, y, ww, hh, k, color = LC.accent, back = lk ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.08)') {
      c.save(); c.fillStyle = back; roundRect(c, x, y, ww, hh, hh / 2); c.fill(); c.fillStyle = color; roundRect(c, x, y, Math.max(hh, ww * clamp(k)), hh, hh / 2); c.fill(); c.restore();
    },
    // an arrow from (x1, y1) to (x2, y2), drawn to k; {color, lw, head, curve (px of bend)}
    arrow(x1, y1, x2, y2, k = 1, o = {}) {
      if (k <= 0) return; const bend = o.curve || 0, mx = (x1 + x2) / 2 - (y2 - y1) * bend / Math.hypot(x2 - x1, y2 - y1 || 1), my = (y1 + y2) / 2 + (x2 - x1) * bend / Math.hypot(x2 - x1 || 1, y2 - y1);
      const pt = u => [(1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2];
      c.save(); c.strokeStyle = o.color || LC.ink; c.lineWidth = o.lw || 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1);
      const n = 24, kk = clamp(k); for (let i = 1; i <= n * kk; i++) c.lineTo(...pt(i / n)); const [ex, ey] = pt(kk), [px, py] = pt(Math.max(0, kk - .05)); c.lineTo(ex, ey); c.stroke();
      if (kk > .9 && o.head !== false) { const a = Math.atan2(ey - py, ex - px), al = (o.lw || 5) * 3.4; c.beginPath(); c.moveTo(ex - Math.cos(a - .5) * al, ey - Math.sin(a - .5) * al); c.lineTo(ex, ey); c.lineTo(ex - Math.cos(a + .5) * al, ey - Math.sin(a + .5) * al); c.stroke(); }
      c.restore();
    },
    // a mouse pointer at (x, y), pressed while press > 0 (0..1)
    cursor(x, y, press = 0) {
      c.save(); c.translate(x, y); const s = 1 - .12 * Math.sin(Math.PI * clamp(press)); c.scale(s, s); shadow(c, 10, 3, .3);
      c.fillStyle = '#111'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 46); c.lineTo(12, 35); c.lineTo(21, 54); c.lineTo(29, 50); c.lineTo(20, 32); c.lineTo(36, 32); c.closePath(); c.fill();
      noShadow(c); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.restore();
    },
    // a number counting from a to b as k goes 0..1, as text
    count(a, bb, k, decimals = 0) { return fmtNum(a + (bb - a) * clamp(k), decimals); },
    // seconds from the beat's start when `word` is said in it (the first time from the beat start on), or null
    word(wd) {
      const k = String(wd).toLowerCase().replace(/[^a-z0-9']/g, '');
      const w = WORDS.find(x => x.s >= b.start - .3 && x.s <= b.end + .3 && String(x.w).toLowerCase().replace(/[^a-z0-9']/g, '') === k);
      return w ? w.s - b.start : null;
    },
  };
  // the glow look: the reference's own moves (glow.js glowLiveApi: springs, glowing tiles and logos, red plates, dotted
  // links, the matrix, the beam, the spotlight, typing), so a scene moves like the rest of the film
  if (typeof GLOW === 'function' && GLOW() && typeof glowLiveApi === 'function') Object.assign(A, glowLiveApi(c, b, w, h, t));
  return A;
}

// lime text is unreadable on white or grey (Nerd's pairs 11.12, references/taste.md: "2 commits" in lime): while a live
// scene draws in Lera's look, text in the marker colour is drawn in ink unless what lies under it is dark (lime on
// an ink panel reads)
let LIVE_INK = false;
(() => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText;
  P.fillText = function (s, x, y, ...rest) {
    if (LIVE_INK && typeof this.fillStyle === 'string' && this.fillStyle.toLowerCase() === MARK().toLowerCase()) {
      let dark = false;
      try { const m = this.getTransform(), px = m.a * x + m.c * y + m.e, py = m.b * x + m.d * y + m.f, d = this.getImageData(Math.round(px), Math.round(py), 1, 1).data;
        dark = d[3] > 128 && (.2126 * d[0] + .7152 * d[1] + .0722 * d[2]) < 110; } catch (e) { /* tainted or off the canvas: ink */ }
      if (!dark) { const was = this.fillStyle; this.fillStyle = C.ink; f0.call(this, s, x, y, ...rest); this.fillStyle = was; return; }
    }
    return f0.call(this, s, x, y, ...rest);
  };
})();

SCENES.live = function (g, t, b) {
  stage(g, t, b);
  const cw = CW * .88, ch = clamp(b.height || 560, 320, 760) * U, c = clear(L.card);
  if (b.bare !== true) cardBase(c, cw, ch);
  const fn = liveFn(b);
  if (fn) {
    c.save(); c.beginPath(); roundRect(c, 0, 0, cw, ch, 28 * U); c.clip(); c.scale(U, U);
    LIVE_INK = typeof LERA_STACK === 'function' && LERA_STACK() && (PLAN.style || 'clean') === 'clean';
    try { fn(c, t - b.start, liveApi(c, b, cw / U, ch / U, t)); }
    catch (e) { if (!b._err) { b._err = 1; console.error(`LIVE ${b.i} at ${(t - b.start).toFixed(2)}s: ${e.message}`); } }
    finally { LIVE_INK = false; }
    c.restore();
    // a scene that leaves its card mostly white once it is going reads as empty (Nerd 08.12, the Cursor video's
    // harness scene): measured on a small copy, reported once as an error the edit step sends back to its writer
    if (!b._sparse && t - b.start > Math.min(1.6, (b.end - b.start) * .5)) {
      const sw = 95, sh = Math.round(95 * ch / cw), s2 = scratch('liveProbe', sw, sh), x = s2.getContext('2d');
      x.clearRect(0, 0, sw, sh); x.drawImage(L.card, 0, 0, cw, ch, 0, 0, sw, sh);
      const d = x.getImageData(0, 0, sw, sh).data; let n = 0, ink = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; n++; if (d[i] + d[i + 1] + d[i + 2] < 700) ink++; }
      const share = n ? ink / n : 0;
      if (share < (b.minInk ?? .1)) { b._sparse = 1; console.error(`LIVE ${b.i} sparse: only ${Math.round(share * 100)}% of the card is drawn ${(t - b.start).toFixed(1)} s in; make the elements bigger and fill the card (panels, big type, 80+ unit shapes)`); }
    }
  }
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};
