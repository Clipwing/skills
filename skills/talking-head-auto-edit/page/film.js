// film: the whole edit as ONE scene written for this video, instead of a row of cards (Nerd 22.12: "make the auto-edit
// better with the new model"). PLAN.film names a script next to the plan; it is the body of `function (F)` and returns
//   { presenter(t) -> {q, dim, zoom}   q 0 = she fills the frame, 1 = she stands in the bottom 40 %, anything between moves
//     stage(g, t)                      the world above her (clipped at the top edge of her take)
//     behind(g, t)                     drawn over her room and under her (type behind the head)
//     front(g, t)                      over everything but the captions
//     captions(t) -> {hide, y},  cues: [{t, name, g}] }
// Coordinates are pixels of 1080x1920. Everything is a pure function of t, so any frame can be asked for alone.
'use strict';
let FILM = null;

async function loadFilm() {
  if (!PLAN.film) return;
  for (const s of PLAN.film_images || []) if (!IMG[s]) { try { IMG[s] = await loadImage('/assets/' + s); } catch { console.error('film image missing: ' + s); } }
  { const f = new FontFace('JetBrains Mono', 'url(/fonts/JetBrainsMono-600.woff2)', { weight: '600' }); await f.load(); document.fonts.add(f); }
  const r = await fetch('/assets/' + PLAN.film); if (!r.ok) throw new Error('no film script ' + PLAN.film);
  FILM = new Function('F', await r.text())(filmApi());
}

function filmApi() {
  const mono = s => `600 ${s}px "JetBrains Mono", Menlo, "DejaVu Sans Mono", monospace`;
  const sans = (s, w = 800) => `${w} ${s}px ${SANS}`, serif = s => `700 ${s}px ${SERIF}`;
  const ease = { out: eOut, out5: eOut5, in: eIn, io: eIO, spring: eSpring, back: eBack, lin: k => k };
  // a value through keyframes [[t, v], [t, v, ease], ...]; numbers or arrays of numbers
  const keys = (t, ks) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) {
      const [a, va] = ks[i - 1], [b, vb, e] = ks[i], k = (ease[e] || eIO)((t - a) / (b - a));
      return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], k)) : lerp(va, vb, k);
    }
    return ks[ks.length - 1][1];
  };
  // the start of the n-th time a word is said at or after `from`
  const said = (w, from = 0, n = 0) => { const k = x => String(x).toLowerCase().replace(/[^a-z0-9']/g, ''); const hit = WORDS.filter(x => k(x.w) === k(w) && x.s >= from - .01)[n]; if (!hit) throw new Error(`film: "${w}" is not said after ${from}`); return hit.s; };
  const text = (g, s, x, y, o = {}) => {
    g.save(); g.font = o.font || sans(o.size || 40, o.weight || 800); g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
    if (o.track != null) g.letterSpacing = o.track + 'px';
    if (o.alpha != null) g.globalAlpha *= clamp(o.alpha);
    if (o.maxW) { const w = g.measureText(s).width; if (w > o.maxW) { g.translate(x, y); g.scale(o.maxW / w, o.maxW / w); x = y = 0; } }
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.glowR || 30; }
    if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = o.lw || 4; g.strokeStyle = o.stroke; g.strokeText(s, x, y); }
    if (o.color !== null) { g.fillStyle = o.color || '#fff'; txt(g, s, x, y); }
    g.restore();
  };
  const width = (g, s, font) => { g.save(); g.font = font; const w = g.measureText(s).width; g.restore(); return w; };
  const box = (g, x, y, w, h, r, fill, stroke, lw = 2) => { roundRect(g, x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
  const at = (g, x, y, s, fn, rot = 0, a = 1) => { if (s === 0 || a <= 0) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (Array.isArray(s)) g.scale(s[0], s[1]); else g.scale(s, s); g.globalAlpha *= clamp(a); fn(g); g.restore(); };
  // a brand's real mark, `s` px in its box centred at (x, y); false when there is none
  const logo = (g, name, x, y, s, color) => {
    const l = logoOf(name); if (!l) return false;
    g.save(); g.translate(x - s / 2, y - s / 2);
    if (l.draw) l.draw(g, s); else { g.scale(s / 24, s / 24); g.fillStyle = color || l.hex; g.fill(new Path2D(l.path)); }
    g.restore(); return true;
  };
  const glowDot = (g, x, y, r, col, a = 1) => { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha *= a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  return { W, H, clamp, lerp, prog, ease, keys, said, text, width, box, at, logo, glowDot, mono, sans, serif, hash, noise1, IMG, WORDS, DUR };
}

// her take between full frame (q 0) and the bottom band (q 1): one move, no cut
function filmXf(t, p) {
  const full = presenterXf(t, { handheld: .4, zoomMul: p.zoom || 1 }), aim = popAim(), sw = INFO.width, sh = INFO.height;
  const top = p.top ?? 1150, h = H - top, k = (p.bandScale || 1.06), dw = sw * k, dh = sh * k, ht = (aim.top ?? .1) * sh;
  const ox = clamp(W / 2 - aim.x * dw, W - dw, 0), oy = Math.max(H - dh, top - (p.pop ?? 118) - ht * k);
  const q = clamp(p.q), L = (a, b) => lerp(a, b, q);
  return { top: L(0, top), x: L(full.x, ox), y: L(full.y, oy), w: L(full.dw, dw), h: L(full.dh, dh) };
}
async function drawFilm(g, t) {
  const p = { q: 0, dim: 0, ...(FILM.presenter ? FILM.presenter(t) : {}) }, X = filmXf(t, p), f = t * FPS + 1;
  const img = await frame(f), m = await matte(f);
  g.save(); g.fillStyle = '#060607'; g.fillRect(0, 0, W, H);
  if (X.top > 1 && FILM.stage) { g.save(); FILM.stage(g, t); g.restore(); }
  // her room
  g.save(); g.beginPath(); g.rect(0, X.top, W, H - X.top); g.clip(); g.drawImage(img, X.x, X.y, X.w, X.h);
  const dim = Math.max(p.dim || 0, .55 * clamp(p.q)); if (m && dim > 0) { g.fillStyle = `rgba(5,5,8,${dim})`; g.fillRect(0, X.top, W, H - X.top); }
  if (X.top > 1) { const sh = g.createLinearGradient(0, X.top, 0, X.top + 150); sh.addColorStop(0, 'rgba(5,5,8,.75)'); sh.addColorStop(1, 'rgba(5,5,8,0)'); g.fillStyle = sh; g.fillRect(0, X.top, W, 150); }
  g.restore();
  if (m) {
    if (FILM.behind) { g.save(); FILM.behind(g, t); g.restore(); }
    const hm = scratch('filmMatte', W, H), hx = hm.getContext('2d'); hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalCompositeOperation = 'source-over'; hx.clearRect(0, 0, W, H);
    hx.filter = `blur(${(.7 * U).toFixed(2)}px) brightness(.9) contrast(4)`; hx.drawImage(m, X.x, X.y, X.w, X.h); hx.filter = 'none';
    const c = clear(L.cut); c.drawImage(img, X.x, X.y, X.w, X.h); c.globalCompositeOperation = 'destination-in'; c.drawImage(hm, 0, 0); c.globalCompositeOperation = 'source-over';
    g.save(); if (p.q > .5) { g.shadowColor = 'rgba(190,205,255,.45)'; g.shadowBlur = 9 * U; } g.drawImage(L.cut, 0, 0); g.restore();
  }
  if (FILM.front) { g.save(); FILM.front(g, t); g.restore(); }
  const cap = FILM.captions ? FILM.captions(t) || {} : {}, c = CHUNKS.find(x => t >= x.s - .02 && t < x.until);
  if (c && !cap.hide) glowWord(g, t, c, W / 2, cap.y ?? (p.q < .5 ? H * .67 : X.top - 132), (cap.size || (p.q < .5 ? 84 : 64)) * U);
  g.restore();
}
