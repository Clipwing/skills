// Lottie: animations made by motion designers (After Effects exported with Bodymovin, or the Lottie files shared on
// LottieFiles and in icon sets) drawn into the cards frame by frame (Nerd 14.12: "better motion for the auto-edit").
// The player is lottie-web's canvas build (vendor/lottie_canvas.min.js, MIT); the animations are JSON files in
// lottie/ (lottie/LICENSE-*.md says where each set comes from). The render steps the clock itself, so every frame is
// asked for by its time (goToAndStop): the film is exact whatever the machine's speed.
//
// A beat names an animation with `lottie: "gitBranch"` (on a node, a step, an item) or the card draws one itself.
// LOTTIE_DATA[name] is the JSON; lottieAt(name, color) a player recoloured for the look (an icon set's black strokes
// become the look's ink or its accent).
const LOTTIE_DATA = {}, LOTTIE_PLAYERS = {};

async function loadLotties(plan) {
  if (typeof lottie === 'undefined') return;
  const names = new Set();
  const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const k in v) {
    if ((k === 'lottie' || k === 'scene' || k === 'wait') && typeof v[k] === 'string') names.add(v[k]);
    else if (k === 'letters' && typeof v[k] === 'string') for (const ch of v[k].toUpperCase()) names.add('type-' + ch);
    else walk(v[k]); } };
  walk(plan.beats || []);
  for (const n of names) if (!LOTTIE_DATA[n] && /^[\w-]+$/.test(n)) LOTTIE_DATA[n] = await loadJSON(`lottie/${n}.json`, null);
}

// every stroke and fill colour of the animation set to one colour ([r, g, b] 0..1); static colours only. `rgb2`: a
// two-tone animation keeps its contrast: its dark colours take `rgb`, its light ones `rgb2`
function lottieRecolor(data, rgb, rgb2) {
  const d = JSON.parse(JSON.stringify(data));
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    if ((v.ty === 'st' || v.ty === 'fl') && v.c && !v.c.a && Array.isArray(v.c.k) && typeof v.c.k[0] === 'number') {
      const [r, g, b] = v.c.k, light = .2126 * r + .7152 * g + .0722 * b > .35;
      v.c.k = [...(rgb2 && light ? rgb2 : rgb), v.c.k[3] ?? 1];
    }
    for (const k in v) walk(v[k]);
  };
  walk(d); return d;
}
const hexRgb = h => { const s = String(h).replace('#', ''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255); };

function lottieAt(name, color, px = 256, color2 = null) {
  const key = `${name}|${color}|${color2}|${px}`;
  if (LOTTIE_PLAYERS[key]) return LOTTIE_PLAYERS[key];
  const data = LOTTIE_DATA[name]; if (!data || typeof lottie === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * (data.h || 1) / (data.w || 1));
  const ctx = cv.getContext('2d');
  const anim = lottie.loadAnimation({ renderer: 'canvas', loop: false, autoplay: false, animationData: color ? lottieRecolor(data, hexRgb(color), color2 ? hexRgb(color2) : null) : data,
    rendererSettings: { context: ctx, clearCanvas: true, preserveAspectRatio: 'xMidYMid meet' } });
  return (LOTTIE_PLAYERS[key] = { cv, anim, frames: Math.max(1, (data.op || 1) - (data.ip || 0)), fr: data.fr || 30 });
}

// the animation `name` centred at (x, y), `size` wide, started at time t0 and played at `speed` (an icon set's 0.3 s
// micro-animation reads better slowed on a phone); held on its last frame after it ends
function drawLottie(g, name, x, y, size, t0, t, o = {}) {
  const p = lottieAt(name, o.color, o.px || 256, o.color2); if (!p) return false;
  const f = clamp((t - t0) * p.fr * (o.speed ?? .5), 0, p.frames - 1);
  p.anim.goToAndStop(f, true);
  g.save(); if (o.alpha != null) g.globalAlpha *= o.alpha; const hh = size * p.cv.height / p.cv.width; g.drawImage(p.cv, x - size / 2, y - hh / 2, size, hh); g.restore();
  return true;
}
