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
  const code = await r.text(), F = filmApi(); if (/\bF\.T3\b/.test(code)) F.T3 = await loadFilm3d();
  FILM = new Function('F', code)(F);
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
    if (o.color !== null) { g.fillStyle = o.color || '#fff'; if (o.decor) g.fillText(s, x, y); else txt(g, s, x, y); }   // decor: a texture, not to be read (the layout check skips it)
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
  const F = { W, H, clamp, lerp, prog, ease, keys, said, text, width, box, at, logo, glowDot, mono, sans, serif, hash, noise1, IMG, WORDS, DUR };
  F.kit = filmKit(F); return F;
}


// ------------------------------------------------------------------ the looks: what makes a film Clean, Creator, Links or Glow
// win: her window when q = 1 [x, y, w, h, r]; pop: how far her head stands out of its top edge; room: how much the room
// behind her is dimmed there; one: one spoken word at a time (glow), else a line of two or three
const FILM_LOOKS = {
  clean: { bg: '#F4F4F1', bg2: '#FFFFFF', dot: 'rgba(18,18,18,.075)', ink: '#121212', mute: '#77736C', line: '#D5D1C9', panel: '#FFFFFF', hot: '#C6EE2B', hotInk: '#121212', ok: '#22A447', bad: '#E5484D', dark: false,
    win: [40, 1030, 1000, 620, 48], pop: 96, room: 0 },
  creator: { bg: '#121314', bg2: '#24191A', dot: 'rgba(255,255,255,.06)', ink: '#FFFFFF', mute: '#A2A2A8', line: '#3A3C42', panel: '#1D1E22', hot: '#E3312B', hotInk: '#FFFFFF', ok: '#3CCB7F', bad: '#E3312B', dark: true,
    win: [40, 1030, 1000, 620, 48], pop: 96, room: .35, rim: '#E3312B' },
  links: { bg: '#0F3B3A', bg2: '#165251', dot: 'rgba(234,242,239,.09)', ink: '#EAF2EF', mute: '#A9C4C0', line: '#5B8E8A', panel: '#0B2E2D', hot: '#F07F5F', hotInk: '#2A100A', ok: '#8FE0B0', bad: '#F07F5F', dark: true,
    win: [40, 1030, 1000, 620, 48], pop: 96, room: .3 },
  glow: { bg: '#0A0909', bg2: '#171514', dot: 'rgba(255,255,255,0)', ink: '#F1EEE9', mute: '#98928A', line: '#35322F', panel: '#1B1A19', hot: '#F2382F', hotInk: '#FFFFFF', ok: '#7FBF8E', bad: '#F2382F', dark: true, one: true,
    win: [0, 1150, 1080, 770, 0], pop: 118, room: .55 },
};
const filmLook = () => FILM_LOOKS[PLAN.style] || FILM_LOOKS.clean;

// the parts every film of a look shares, so four films of one look are one family
function filmKit(F) {
  const P = filmLook(), { text, width, box, at, logo, glowDot, sans, serif } = F, hf = s => `800 ${s}px ${HEAD}`;
  // the floor of the world: call it first in every scene with the scene's camera, so camera moves are felt
  const bg = (g, cx = 540, cy = 560, s = 1, a = 1) => {
    const step = 54 * Math.pow(2, Math.round(-Math.log2(s))) * s, ox = ((W / 2 - cx * s) % step + step) % step, oy = ((560 - cy * s) % step + step) % step;
    g.save(); g.globalAlpha *= a; const q = g.createRadialGradient(540, 520, 0, 540, 520, 820); q.addColorStop(0, P.bg2); q.addColorStop(1, P.bg); g.globalAlpha *= .8; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha /= .8;
    g.fillStyle = P.dot; for (let y = oy; y < H; y += step) for (let x = ox; x < W; x += step) g.fillRect(x - 2, y - 2, 4, 4); g.restore();
  };
  // the look's two-line head: line a word by word, line b on the look's band sliding open; from t0 to t1, b at tb
  const head = (g, t, a, b, y, t0, t1, tb = t0 + .25, sz = 64) => {
    if (t < t0 || t > t1 + .2) return; const out = 1 - prog(t, t1, .2), f = hf(sz), fb = PLAN.style === 'creator' ? serif(sz * 1.12) : f;
    g.save(); g.globalAlpha *= out; g.translate(0, -24 * (1 - out)); let x = W / 2 - width(g, a, f) / 2;
    a.split(' ').forEach((w, i) => { const k = eOut(prog(t, t0 + i * .07, .2)); text(g, w, x, y + 24 * (1 - k), { font: f, align: 'left', alpha: k, color: P.ink }); x += width(g, w + ' ', f); });
    if (b) { const w = width(g, b, fb) + 46, h = sz * 1.36, k = eOut5(prog(t, tb, .32)); if (k > 0) { const by = y + sz * .72; g.save(); box(g, W / 2 - w / 2, by, w * k, h, 14, P.hot); g.restore(); g.save(); g.beginPath(); g.rect(W / 2 - w / 2, by, w * k, h); g.clip(); text(g, b, W / 2, by + h * .52, { font: fb, color: P.hotInk }); g.restore(); } }
    g.restore();
  };
  // a brand's real mark on a white tile (a circle in links); o: {k scale, a alpha, glow colour, done 0..1 tick, label}
  const tile = (g, x, y, d, name, o = {}) => {
    const k = o.k ?? 1; if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.rotate(o.rot || 0); g.globalAlpha *= clamp(o.a ?? 1);
    if (o.glow && P.dark) glowDot(g, 0, 0, d * 1.15, o.glow, o.glowA ?? .5);
    g.shadowColor = P.dark ? 'rgba(0,0,0,.55)' : 'rgba(30,25,15,.2)'; g.shadowBlur = d * .16; g.shadowOffsetY = d * .06;
    const r = PLAN.style === 'links' ? d / 2 : d * .24; box(g, -d / 2, -d / 2, d, d, r, '#fff'); g.shadowColor = 'transparent';
    if (!logo(g, name, 0, 0, d * (PLAN.style === 'links' ? .52 : .6))) text(g, name, 0, 0, { size: d * .2, color: '#121212', maxW: d * .84 });
    if (o.done > 0) tick(g, d * .43, -d * .43, d * .2, o.done);
    g.restore(); if (o.label) text(g, o.label, x, y + d * .5 + 34, { size: 32, weight: 700, color: P.mute, alpha: k * (o.a ?? 1) });
  };
  const tick = (g, x, y, r, k = 1, col = P.ok) => at(g, x, y, k, c => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = r * .26; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-r * .42, 0); c.lineTo(-r * .1, r * .34); c.lineTo(r * .46, -r * .32); c.stroke(); });
  // a surface (a window, a panel, a row); o: {r, fill, edge, lw, glow}
  const panel = (g, x, y, w, h, o = {}) => { g.save(); if (o.glow && P.dark) { g.shadowColor = o.glow; g.shadowBlur = 44; } else if (o.shadow !== false) { g.shadowColor = P.dark ? 'rgba(0,0,0,.45)' : 'rgba(30,25,15,.16)'; g.shadowBlur = 40; g.shadowOffsetY = 14; } box(g, x, y, w, h, o.r ?? 40, o.fill || P.panel); g.restore(); box(g, x, y, w, h, o.r ?? 40, null, o.edge || P.line, o.lw || 3); };
  // a real page: its address, then the shots given (top bar, headline, paragraph) one under another, never cut sideways.
  // Returns the full height; o: {maxH, scroll, addr, k}. scroll in px moves the page inside maxH
  const page = (g, x, y, w, shots, o = {}) => {
    const ims = shots.map(s => IMG[s]).filter(Boolean), pad = 40, bar = o.addr ? 72 : 0, hs = ims.map((im, i) => (/top\.png$/.test(shots[i]) ? w : w - pad * 2) * im.height / im.width);
    const full = bar + hs.reduce((a, b) => a + b + 26, 14), h = Math.min(full, o.maxH || 1e9); g.save(); g.shadowColor = P.dark ? 'rgba(0,0,0,.6)' : 'rgba(30,25,15,.24)'; g.shadowBlur = 60; g.shadowOffsetY = 20; box(g, x, y, w, h, 34, '#fff'); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 34); g.clip(); g.fillStyle = '#fff'; g.fillRect(x, y, w, h); let yy = y + bar + 14 - Math.min(o.scroll || 0, Math.max(0, full - h));
    ims.forEach((im, i) => { const top = /top\.png$/.test(shots[i]); g.drawImage(im, top ? x : x + pad, yy, top ? w : w - pad * 2, hs[i]); yy += hs[i] + 26; });
    if (bar) { g.fillStyle = '#ECEEF2'; g.fillRect(x, y, w, bar); box(g, x + 28, y + 13, w - 56, 46, 23, '#fff'); text(g, o.addr, x + w / 2, y + 38, { size: 27, weight: 700, color: '#4A5060', maxW: w - 130 }); }
    g.restore(); return full;
  };
  // the mouse, its tip at (x, y); press 0..1
  const cursor = (g, x, y, press = 0, s = 3.5) => at(g, x, y, s * (1 - .14 * press), c => { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 24); c.lineTo(6, 18.5); c.lineTo(10, 27); c.lineTo(14, 25); c.lineTo(10.2, 17); c.lineTo(18, 16.5); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.6; c.strokeStyle = '#121212'; c.stroke(); });
  // letters as an outline only (big type behind the head); fill it with a clipped copy that goes all the way to 1
  const outs = {}; const outline = (g, s, x, y, font, col = '#fff', lw = 7, track = 0) => { const k = s + font + col; let c = outs[k]; if (!c) { c = outs[k] = document.createElement('canvas'); c.width = W; c.height = 560; const q = c.getContext('2d'); text(q, s, 540, 280, { font, track, color: null, stroke: col, lw: lw * 2 }); q.globalCompositeOperation = 'destination-out'; text(q, s, 540, 280, { font, track }); } g.drawImage(c, x - 540, y - 280); };
  // a stroke of a real marker through points, drawn from 0 to 1: the line wavers, thins and is never closed exactly
  const mark = (g, pts, k = 1, o = {}) => {
    if (k <= 0 || pts.length < 2) return; const w = o.w || 13, sd = o.seed || 1, L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const T = L[L.length - 1], n = Math.max(8, Math.round(T / 7)), P2 = []; let j = 1;
    for (let i = 0; i <= n; i++) { const d = T * i / n; while (j < L.length - 1 && L[j] < d) j++; const f = (d - L[j - 1]) / Math.max(1e-6, L[j] - L[j - 1]); P2.push([lerp(pts[j - 1][0], pts[j][0], f) + 2.6 * Math.sin(d / 47 + sd * 3) + 1.5 * Math.sin(d / 19 + sd), lerp(pts[j - 1][1], pts[j][1], f) + 3.2 * Math.sin(d / 61 + sd * 5) + 1.4 * Math.sin(d / 23 + sd * 2)]); }
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = o.color || P.hot; g.globalAlpha *= o.a ?? .94;
    const m = n * clamp(k); for (let i = 1; i <= m; i++) { g.lineWidth = w * (.82 + .18 * Math.sin(i / 9 + sd)) * (i > n - 5 ? .8 : 1); g.beginPath(); g.moveTo(...P2[i - 1]); g.lineTo(...P2[i]); g.stroke(); }
    g.restore();
  };
  // a loop round a thing, as a hand draws it: starts at the upper left, overshoots its own start
  const loop = (g, x, y, rx, ry, k = 1, o = {}) => { const pts = []; for (let i = 0; i <= 44; i++) { const u = i / 44, a = -2.5 + u * 6.95, r = 1 + .07 * u; pts.push([x + rx * r * Math.cos(a) + rx * .02 * i / 44, y + ry * r * Math.sin(a) - ry * .08 * u]); } mark(g, pts, k, o); };
  // the top of the frame as a SCREEN SEEN BY A CAMERA: draw(c) paints a surface W x h (its own pixels, edge to edge); it is
  // shown a little turned, held by hand, sharp where `focus` is (0 left .. 1 right) and soft at the far side.
  // o: {h, yaw (-.2...2), focus, soft px, zoom, x, y (what the zoom is centred on), bg, shake}
  const screen = (g, t, draw, o = {}) => {
    const h = o.h || 1240, yaw = o.yaw ?? .07, z = o.zoom || 1, zx = o.x ?? W / 2, zy = o.y ?? 520, sk = o.shake ?? 1, c = scratch('filmScreen', W, h), q = c.getContext('2d'); if (CHECK) c.__boxes = [];
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.fillStyle = o.bg || P.panel; q.fillRect(0, 0, W, h);
    q.save(); q.translate(W / 2, 520); q.scale(z, z); q.translate(-zx, -zy); draw(q); q.restore();
    const hx = sk * (5 * Math.sin(t * 1.27) + 2.6 * Math.sin(t * 3.1 + 1)), hy = sk * (4 * Math.sin(t * 1.61 + 2) + 2.2 * Math.sin(t * 3.7)), rot = sk * .0022 * Math.sin(t * .93 + .5);
    const put = (d, src) => { d.save(); d.translate(W / 2 + hx, 520 + hy); d.rotate(rot); const N = 90, sw = W / N, m = 1.02 + Math.abs(yaw) * .3; for (let i = 0; i < N; i++) { const u = (i + .5) / N - .5, v = m * (1 + yaw * u * 2); const X = i2 => { const a = i2 / N - .5; return W * m * (a + yaw * (a * a - .25)); }; d.drawImage(src, i * sw, 0, sw, h, X(i), -520 * v, X(i + 1) - X(i) + .8, h * v); } d.restore(); };
    g.fillStyle = o.bg || P.panel; g.fillRect(0, 0, W, 1150); put(g, c);
    if (CHECK) { g.canvas.__boxes ||= []; const m = 1.02 + Math.abs(yaw) * .3; for (const b of c.__boxes) g.canvas.__boxes.push({ ...b, pts: b.pts.map(([x, y]) => { const a = x / W - .5; return [W / 2 + W * m * (a + yaw * (a * a - .25)), 520 + (y - 520) * m * (1 + yaw * a * 2)]; }) }); }
    const soft = o.soft ?? 5; if (soft > 0) { const b = scratch('filmSoft', W / 2, h / 2), bq = b.getContext('2d'); bq.setTransform(1, 0, 0, 1, 0, 0); bq.globalCompositeOperation = 'source-over'; bq.clearRect(0, 0, W / 2, h / 2); bq.save(); bq.scale(.5, .5); bq.filter = `blur(${soft / 2}px)`; put(bq, c); bq.restore(); bq.filter = 'none';
      const f = o.focus ?? (yaw >= 0 ? .75 : .25), gr = bq.createLinearGradient(0, 0, W / 2, 0), al = x => clamp((Math.abs(x - f) - .38) / .4); for (let i = 0; i <= 10; i++) gr.addColorStop(i / 10, `rgba(0,0,0,${al(i / 10)})`); bq.globalCompositeOperation = 'destination-in'; bq.fillStyle = gr; bq.fillRect(0, 0, W / 2, h / 2); g.drawImage(b, 0, 0, W, h); }
    const vg = g.createRadialGradient(540, 470, 330, 540, 520, 980); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${o.vignette ?? (P.dark ? .34 : .1)})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    const sheen = g.createLinearGradient(yaw > 0 ? W : 0, 0, W / 2, 700); sheen.addColorStop(0, `rgba(255,240,222,${o.sheen ?? (P.dark ? .16 : 0)})`); sheen.addColorStop(1, 'rgba(255,240,222,0)'); g.fillStyle = sheen; g.fillRect(0, 0, W, 1000);
    const f0 = P.one ? 850 : 890, fl = g.createLinearGradient(0, f0, 0, f0 + 135); fl.addColorStop(0, hexA(P.bg, 0)); fl.addColorStop(1, P.bg); g.fillStyle = fl; g.fillRect(0, f0, W, H - f0);
  };
  // a spring in from t = a
  const pop = (t, a, d = .45) => t < a ? 0 : eSpring(prog(t, a, d));
  return { P, hf, bg, head, tile, tick, panel, page, cursor, outline, pop, mark, loop, screen };
}

// her cut-out: the matte's soft edge holds the room's light around her hair, a bright halo on a dimmed room (Nerd 22.12).
// Two alphas are made from it: `cut`, pulled in so the halo is outside, and `core`, further in: between the two her edge
// takes the room's dimming, so hair fades into the dark instead of glowing
let MATTE_F = -1, MATTE_C = null;
async function filmMatte(f) {
  const m = await matte(f); if (!m) return null; const i = Math.round(f); if (MATTE_F === i) return MATTE_C;
  const w = m.width, h = m.height, d = m.getContext('2d').getImageData(0, 0, w, h).data, n = w * h, a = new Float32Array(n), b = new Float32Array(n), R = 3, sm = (x, p, q) => { x = clamp((x - p) / (q - p)); return x * x * (3 - 2 * x); };
  for (let k = 0; k < n; k++) a[k] = d[k * 4 + 3] / 255;
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -R; x < w; x++) { if (x + R < w) s += a[y * w + x + R]; if (x - R - 1 >= 0) s -= a[y * w + x - R - 1]; if (x >= 0) b[y * w + x] = s / (Math.min(w - 1, x + R) - Math.max(0, x - R) + 1); } }
  const c2 = new Float32Array(n); for (let x = 0; x < w; x++) { let s = 0; for (let y = -R; y < h; y++) { if (y + R < h) s += b[(y + R) * w + x]; if (y - R - 1 >= 0) s -= b[(y - R - 1) * w + x]; if (y >= 0) c2[y * w + x] = s / (Math.min(h - 1, y + R) - Math.max(0, y - R) + 1); } }
  const mk = (key, fn) => { const c = scratch(key, w, h), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const im = g.createImageData(w, h); for (let k = 0; k < n; k++) im.data[k * 4 + 3] = 255 * fn(k); g.putImageData(im, 0, 0); return c; };
  MATTE_C = { cut: mk('filmCut', k => Math.min(sm(a[k], .35, .92), sm(c2[k], .3, .62))), core: mk('filmCore', k => sm(c2[k], .72, .99)) }; MATTE_F = i; return MATTE_C;
}
// her take between full frame (q 0) and the look's window (q 1): one move, no cut
function filmXf(t, p) {
  const full = presenterXf(t, { handheld: .4, zoomMul: p.zoom || 1 }), aim = popAim(), sw = INFO.width, sh = INFO.height, P = filmLook(), [wx, wy, ww, wh, wr] = p.win || P.win;
  const k = Math.max((p.bandScale || 1.06) * (ww === W ? 1 : .8), ww / sw, (wh + 10) / sh), dw = sw * k, dh = sh * k, ht = (aim.top ?? .1) * sh;
  const ox = clamp(wx + ww / 2 - aim.x * dw, wx + ww - dw, wx), oy = clamp(wy - (p.pop ?? P.pop) - ht * k, wy + wh - dh, wy + 0);
  const q = clamp(p.q), Z = (a, b) => lerp(a, b, q);
  return { wx: Z(0, wx), wy: Z(0, wy), ww: Z(W, ww), wh: Z(H, wh), wr: Z(0, wr), x: Z(full.x, ox), y: Z(full.y, oy), w: Z(full.dw, dw), h: Z(full.dh, dh) };
}
// two or three words at a time on her window (clean, creator, links): white with a soft shadow, a marked word on the band
function filmLine(g, t, c, cx, cy, size) {
  const P = filmLook(), pop = 1 + .06 * (1 - eOut(prog(t, c.s, .14))); g.save(); g.translate(cx, cy); g.scale(pop, pop); g.font = font(size, 800); g.textAlign = 'left'; g.textBaseline = 'middle';
  const tx = c.words.map(w => clean(w.w)), sp = g.measureText(' ').width, ws = tx.map(x => g.measureText(x).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (tx.length - 1), s = Math.min(1, W * .8 / tot); g.scale(s, s);
  let x = -tot / 2; tx.forEach((w, i) => { const said = t >= c.words[i].s - .03, mark = markedWord(c.words[i]) && said; if (mark) { const k = eOut(prog(t, c.words[i].s - .03, .15)); g.fillStyle = P.hot; roundRect(g, x - size * .14, -size * .62, (ws[i] + size * .28) * k, size * 1.2, size * .16); g.fill(); }
    g.save(); if (!mark) { g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 20; g.shadowOffsetY = 3; } g.globalAlpha *= said ? 1 : .55; g.fillStyle = mark ? P.hotInk : '#fff'; txt(g, w, x, size * .03); g.restore(); x += ws[i] + sp; });
  g.restore();
}
async function drawFilm(g, t) {
  const P = filmLook(), p = { q: 0, dim: 0, ...(FILM.presenter ? FILM.presenter(t) : {}) }, q = clamp(p.q), X = filmXf(t, p), f = clamp(Math.round(t * FPS + 1), 1, INFO.frames);
  const img = await frame(f), m = await filmMatte(f), dim = Math.max(p.dim || 0, P.room * q), dimCol = P.dark ? '5,5,8' : '20,18,14';
  g.save(); g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
  if (q > 0 && FILM.stage) { g.save(); FILM.stage(g, t); g.restore(); }
  const winPath = c => { c.beginPath(); c.roundRect(X.wx, X.wy, X.ww, X.wh, X.wr); };
  if (q > 0 && X.wr > 1) { g.save(); g.shadowColor = P.dark ? 'rgba(0,0,0,.6)' : 'rgba(30,25,15,.28)'; g.shadowBlur = 50; g.shadowOffsetY = 16; winPath(g); g.fillStyle = '#222'; g.fill(); g.restore(); }
  g.save(); winPath(g); g.clip(); g.drawImage(img, X.x, X.y, X.w, X.h); if (m && dim > 0) { g.fillStyle = `rgba(${dimCol},${dim})`; g.fillRect(0, 0, W, H); }
  if (q > .01 && P.dark) { const n = P.one ? 330 : 150, sh = g.createLinearGradient(0, X.wy, 0, X.wy + n); sh.addColorStop(0, P.one ? `rgba(10,9,9,${q})` : `rgba(5,5,8,${.6 * q})`); if (P.one) sh.addColorStop(.4, `rgba(10,9,9,${.55 * q})`); sh.addColorStop(1, 'rgba(5,5,8,0)'); g.fillStyle = sh; g.fillRect(0, X.wy, W, n); }
  g.restore();
  if (P.rim && q > .02 && X.wr > 1) { g.save(); winPath(g); g.lineWidth = 7 * q; g.strokeStyle = P.rim; g.stroke(); g.restore(); }   // under her head
  if (m) {
    if (FILM.behind) { g.save(); if (q > .5) { winPath(g); g.clip(); } FILM.behind(g, t); g.restore(); }
    const c = clear(L.cut); c.imageSmoothingQuality = 'high'; c.drawImage(img, X.x, X.y, X.w, X.h);
    const ed = scratch('filmEdge', W, H), ex = ed.getContext('2d'); ex.setTransform(1, 0, 0, 1, 0, 0); ex.globalCompositeOperation = 'source-over'; ex.clearRect(0, 0, W, H);
    const ead = Math.max(dim, P.dark ? .8 * q : 0); if (ead > 0) { if (ead > dim && P.one) { const eg = ex.createLinearGradient(0, X.wy, 0, X.wy + 260); eg.addColorStop(0, `rgba(${dimCol},${ead})`); eg.addColorStop(1, `rgba(${dimCol},${dim * .8})`); ex.fillStyle = eg; } else ex.fillStyle = `rgba(${dimCol},${ead})`; ex.fillRect(0, 0, W, H); ex.globalCompositeOperation = 'destination-out'; ex.drawImage(m.core, X.x, X.y, X.w, X.h); c.drawImage(ed, 0, 0); }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(m.cut, X.x, X.y, X.w, X.h); c.globalCompositeOperation = 'source-over';
    g.save(); g.beginPath(); if (X.wr > 1) { g.rect(X.wx + X.wr * .3, 0, X.ww - X.wr * .6, X.wy + X.wh / 2); winPathAdd(g, X); } else g.rect(0, 0, W, H); g.clip(); g.drawImage(L.cut, 0, 0); g.restore();
  }
  if (FILM.front) { g.save(); FILM.front(g, t); g.restore(); }
  const cap = FILM.captions ? FILM.captions(t) || {} : {}, c = CHUNKS.find(x => t >= x.s - .02 && t < x.until);
  if (c && !cap.hide && !(q > .04 && q < .8)) {
    if (P.one) glowWord(g, t, c, W / 2, cap.y ?? (q < .5 ? H * .67 : X.wy - 132), (cap.size || (q < .5 ? 84 : 64)) * U);
    else filmLine(g, t, c, W / 2, cap.y ?? (q < .5 ? H * .7 : X.wy + X.wh - 84), (cap.size || (q < .5 ? 78 : 62)) * U);
  }
  g.restore();
}
function winPathAdd(g, X) { g.roundRect(X.wx, X.wy, X.ww, X.wh, X.wr); }
// the film's sounds as the engine's typed cues: [{t, type, g, len}] or the older {t, name, g}
const FILM_CUES = { 'whoosh-soft': 'whoosh', 'whoosh-quiet': 'whoosh', 'whoosh-fast': 'whoosh', 'whoosh-long': 'whoosh', plug: 'click', slam: 'click', scroll: 'data', typing: 'key', 'pop-big': 'pop', rip: 'whoosh' };
function filmCues() {
  const ok = new Set(['whoosh', 'wipe', 'click', 'pop', 'tick', 'key', 'chime', 'success', 'magic', 'glass', 'camera', 'paper', 'data', 'error', 'coins', 'riser']);   // no low hits (Lera 15.12)
  return (FILM.cues || []).map(c => ({ ...c, type: c.type || FILM_CUES[c.name] || c.name })).filter(c => ok.has(c.type) && c.t >= 0 && c.t < DUR).map(({ name, ...c }) => ({ g: 1, ...c, t: +(+c.t).toFixed(3) })).sort((a, b) => a.t - b.t);
}
// --check: readable texts the frame cuts (partly in, partly out; one that is wholly outside is just off stage)
// also: what front() puts over her. A small thing at her side is fine; she is the picture (Nerd 22.12: "don't cover the
// speaker with characters, it looks overloaded"), and under y 1500 the feed's own text lies on it
function filmOver(t) {
  if (!FILM.front || !MATTE_C) return []; const w = 270, h = 480, a = scratch('filmOverA', w, h), b = scratch('filmOverB', w, h), full = scratch('filmOverF', W, H), fg = full.getContext('2d'); fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, W, H); fg.save(); FILM.front(fg, t); fg.restore();
  const X = filmXf(t, { q: 0, dim: 0, ...(FILM.presenter ? FILM.presenter(t) : {}) }), px = (c, im, ...xy) => { const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.drawImage(im, ...xy); return q.getImageData(0, 0, w, h).data; };
  const F1 = px(a, full, 0, 0, w, h), M1 = px(b, MATTE_C.cut, X.x / 4, X.y / 4, X.w / 4, X.h / 4); let her = 0, over = 0, low = 0;
  for (let k = 0; k < w * h; k++) { const f = F1[k * 4 + 3] > 60, m = M1[k * 4 + 3] > 128; her += m; over += f && m; low += f && k >= 375 * w; }
  return [...(over > .025 * her ? [['front() covers her', 'smaller, beside her or behind her head']] : []), ...(low > .004 * w * h ? [['front() stands under y 1500', "the feed's text lies there"]] : [])];
}
function filmCut(g) {
  const seen = b => b.a > .35, out = ([x, y]) => x < 4 || x > W - 4 || y < 4 || y > H - 4;
  return (g.canvas.__boxes || []).filter(b => seen(b) && b.pts.some(out) && !b.pts.every(out)).map(b => { const xs = b.pts.map(p => p[0]), ys = b.pts.map(p => p[1]); return [b.s, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => Math.round(v)).join(',')]; });
}
