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
  'image', 'phone', 'code', 'notify', 'cards', 'meter', 'apps', 'tweet', 'chat', 'flow', 'timer', 'browser', 'calendar', 'big', 'beforeafter', 'logos', 'swap', 'article', 'live', 'poll', 'checklist']);
// the tiers, in pixels of the 1080 x 1920 frame (measured off Lera's reels)
const ST = (() => {
  const ww = W * .89, wh = ww * 9 / 16, wy = H * .606;
  return { h1: H * .093, h2: H * .143, top: H * .185, bottom: H * .545, cap: H * .574, win: { x: (W - ww) / 2, y: wy, w: ww, h: wh, r: 26 * U } };
})();
let STACKING = false;
// how far a small card may grow to fill the middle tier (Nerd 07.12: less empty stage around the cards; was 1.15)
const STACK_GROW = 1.35;
// the UI cards are laid out on a 1080-wide card frame in both aspects (in 16:9, W-wide cards were thin strips with small print)
const CW = 1080 * U;
// 16:9 (03.12): the same UI cards go into a split: the presenter in a window on the left, the header and the card on
// the right. The classic 16:9 scenes (list, compare, roadmap...) keep their full-screen look. `PLAN.wide: false` or
// `stack: false` on a beat keeps a UI card full-screen in 16:9.
const WIDE_TYPES = new Set(['code', 'notify', 'cards', 'meter', 'apps', 'tweet', 'article', 'chat', 'flow', 'timer', 'browser', 'calendar', 'big', 'beforeafter', 'logos', 'swap', 'live', 'poll', 'checklist']);
const WS = { win: { x: W * .045, y: H * .12, w: W * .40, h: H * .76, r: 28 * U }, cx: W * .725, hw: W * .44, h1: H * .14, h2: H * .215, top: H * .29, bottom: H * .93, zw: W * .44 };
L.st = layer();          // scenes draw on a transparent stage while the stack draws them
// Lera's look: a `quote` (the presenter's own words of someone's quote) is a stacked card too
const leraLook = () => V && !(typeof isSplitLook === 'function' && isSplitLook()) && (typeof STYLE === 'undefined' || !STYLE || STYLE.name !== 'creator');
const isStack = b => !!b && b.stack !== false && !(b.type === 'tweet' && (b.screen || b.montage)) && (V ? PLAN.stack !== false && (STACK_TYPES.has(b.type) || (b.type === 'quote' && (leraLook() || (typeof LINKS === 'function' && LINKS())))) : PLAN.wide !== false && WIDE_TYPES.has(b.type));
const touching = (a, b) => a && b && Math.abs(a.end - b.start) < .05;

// where a scene's content sits in its full frame: measured once per beat, on a late frame (the card fully built)
async function stackBox(b) {
  if (b._box) return b._box;
  const c = layer(W, H), g = c.getContext('2d');
  const items = [...(b.items || []), ...(b.steps || []), ...(b.bars || []), ...(b.parts || []), ...(b.rows || []), ...(b.nodes || []), ...(b.lines || []), ...(b.messages || []), ...(b.marks || [])].map(x => x && x.at).filter(x => x != null);
  const late = clamp(Math.max(b.start + 1.2, ...items.map(a => a + .7)), b.start + .3, b.end - .05);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const at of [late, b.end - .05]) {
    clear(c); STACKING = true;
    try { await SCENES[b.type](g, at, b); } finally { STACKING = false; }
    const d = g.getImageData(0, 0, W, H).data, step = 4;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 48) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
  { // how much of that box the card covers solidly on its last frame (< .8: no card of its own; creator.js coverOf)
    const d = g.getImageData(0, 0, W, H).data; let n = 0, k = 0;
    for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) { n++; if (d[(y * W + x) * 4 + 3] > 200) k++; }
    b._cover = n ? k / n : 1;
  }
  // the card's own pixels, not its soft shadow (Nerd 07.12: the shadow counted as card made every stacked card ~40 %
  // smaller than its tier allows); the margin keeps the shadow's near part, its faint tail fades out before the cut
  const m = 56 * U;
  return b._box = { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m), w: Math.min(W, x1 + m) - Math.max(0, x0 - m), h: Math.min(H, y1 + m) - Math.max(0, y0 - m) };
}

// a card cut out of its full frame (stackBox) and drawn at dx,dy,dw,dh: the crop takes a pad around the box and fades
// out over it, so the card's soft shadow tails off instead of ending in a hard rectangle (Nerd 09.12: "the shadows
// are cut off at the edges, looks dirty"); a side that touches the frame's own edge is not faded
const SOFT_PAD = 110;
// `cutBottom`: the bottom edge is a straight cut with no pad (a tall post held in the tier: its own fade covers it)
function softBlit(g, src, box, dx, dy, dw, dh, cutBottom = false) {
  const P = SOFT_PAD * U, sx = dw / box.w, sy = dh / box.h;
  const x0 = Math.max(0, box.x - P), y0 = Math.max(0, box.y - P), x1 = Math.min(src.width, box.x + box.w + P), y1 = cutBottom ? box.y + box.h : Math.min(src.height, box.y + box.h + P);
  const w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0); if (w <= 0 || h <= 0) return;
  const m = scratch('softMask', w, h), mg = m.getContext('2d');
  const key = [w, h, box.x - x0, box.y - y0, box.w, box.h, +cutBottom].map(Math.round).join(',');
  if (m.__key !== key) {   // white where the box is, falling to clear across the pad (a blurred rectangle)
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, w, h); mg.filter = `blur(${(P / 4).toFixed(1)}px)`; mg.fillStyle = '#fff';
    const l = x0 > 0 ? box.x - x0 - P / 2 : -P, t = y0 > 0 ? box.y - y0 - P / 2 : -P;
    const r = x1 < src.width ? box.x - x0 + box.w + P / 2 : w + P, b = y1 < src.height && !cutBottom ? box.y - y0 + box.h + P / 2 : h + P;
    mg.fillRect(l, t, r - l, b - t); mg.filter = 'none'; m.__key = key;
  }
  const c = scratch('softCut', w, h), cg = c.getContext('2d');
  cg.setTransform(1, 0, 0, 1, 0, 0); cg.globalCompositeOperation = 'copy'; cg.drawImage(src, x0, y0, w, h, 0, 0, w, h);
  cg.globalCompositeOperation = 'destination-in'; cg.drawImage(m, 0, 0); cg.globalCompositeOperation = 'source-over';
  blit(g, c, 0, 0, w, h, dx - (box.x - x0) * sx, dy - (box.y - y0) * sy, w * sx, h * sy);
}

// the header: "first line|boxed line" (or the boxed line alone); taken from the card when the plan gives none
// `heads: [{at, head}]`: the header moves on while the card stays and keeps building (Lera 09.12: "Plus a list of /
// famous open problems" -> "Last month: / the Riemann hypothesis" over the same list)
function headAt(b, t) { const h = (b.heads || []).filter(x => x && x.head && x.at != null && x.at <= t + .02).pop(); return h ? { head: splitHead(h.head), from: h.at - .05 } : null; }
function headOf(b) {
  if (b._head) return b._head;
  if (b.kicker && !b.head) return (b._head = ['', '']);   // the hook card carries its own kicker line
  let h = b.head;
  if (!h) h = b.title || b.center || b.query || (b.left && b.right ? `${b.left.title || ''} vs ${b.right.title || ''}` : '') || b.label || '';
  const parts = String(h).split('|').map(s => s.trim()).filter(Boolean);
  return b._head = parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : ['', parts[0] || ''];
}
function drawHead(g, head, t, from, keep, geo) {
  const GX = geo || { cx: W / 2, hw: W, h1: ST.h1, h2: ST.h2 };
  const [l1, l2] = head, k1 = keep ? 1 : eOut(prog(t, from, .35)), k2 = keep ? 1 : eOut5(prog(t, from + .12, .45));
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (l1) {
    const s = fitFont(g, l1, GX.hw * .84, 54 * U, 600); g.font = font(s, 600); g.fillStyle = C.ink;
    withReveal(g, k1, () => txt(g, l1, GX.cx, GX.h1 + (1 - k1) * 10 * U), 8 * U);
  }
  if (l2) {
    const s = fitFont(g, l2, GX.hw * .8, 62 * U, 800); g.font = font(s, 800);
    const tw = g.measureText(l2).width, px = s * .3, bh = s * 1.3, bx = GX.cx - tw / 2 - px, by = (l1 ? GX.h2 : (GX.h1 + GX.h2) / 2) - bh / 2;
    g.save(); g.fillStyle = C.ink; g.beginPath(); g.rect(bx, by, (tw + px * 2) * k2, bh); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(bx, by, (tw + px * 2) * k2, bh); g.clip();
    g.fillStyle = '#fff'; txt(g, l2, GX.cx, by + bh / 2 + s * .03); g.restore();
  }
  g.restore();
}

// the presenter in the bottom window: the take framed 16:9 around the head, a slow push, soft shadow, rounded corners
let WIN_AIM = null;
function windowAim() {
  if (WIN_AIM) return WIN_AIM;
  if (!AIM || !AIM.x || !AIM.x.length) return (WIN_AIM = { x: FACE.cx, y: FACE.cy });
  const med = a => { const v = [...a].sort((p, q) => p - q); return v[Math.floor(v.length / 2)]; };
  return (WIN_AIM = { x: med(AIM.x), y: med(AIM.y) });
}
async function drawWindow(g, t, win) {
  const img = await frame(t * FPS + 1), sw = INFO.width, sh = INFO.height, w = win || ST.win, asp = w.w / w.h;
  // a still camera in the window (Nerd 04.12: following her face made the picture jumpy): one framing for the whole
  // video, on where her face is most of the time; she moves inside the frame as on a locked-off shot
  const aim = windowAim(), cam = { zoom: 1 };
  // the face sits in the middle of the window: zoom in just enough that the crop can be centred on it (03.12: at
  // ~1.02 the crop was the whole width and the face stayed where it was in the take, off to the right)
  const fx = aim.x * sw, base = Math.min(sw, sh * asp), room = Math.min(fx, sw - fx), need = room > 0 ? base / (2 * room) : 1;
  // framed like Lera's hand-edited reels (talking-head-reel: the split's window is ~58 % of the take's height, the face
  // big in it), not the whole wide take (Lera 12.12: "zoom me a bit on all split screen frames").
  // 16:9 keeps its own framing unless the plan sets window.zoom.
  // The zoom comes from the face's size in the take, not a fixed number: a wide take is pushed in until the face is
  // ~half the window's height, a take already shot close stays as it is (Lera 12.12: "if the original is already
  // zoomed, will it zoom too?"). `window.zoom` is relative to that: 1.2 = a bit closer, .85 = a bit wider
  const fh = clamp(FACE.h || .3, .08, 1), auto = V ? clamp(.5 / fh, 1, 1.8) : 1.02 + .05 * clamp((cam.zoom - 1) / .22);
  const want = auto * clamp(+(PLAN.window?.zoom) || 1, .6, 1.6);
  const zoom = Math.max(1, Math.min(2.2, .8 / fh, Math.max(need * 1.01, 1, want)));   // the face never over ~80 % of the window; no creeping push-in (Lera 04.12)
  let cw = base / zoom, ch = cw / asp;
  const cx = clamp(aim.x * sw, cw / 2, sw - cw / 2), cy = clamp(aim.y * sh + ch * (zoom > 1.3 ? .02 : .12), ch / 2, sh - ch / 2);   // room over the head when framed close
  g.save();
  shadow(g, 40 * U, 16 * U, .16); g.fillStyle = '#ddd'; roundRect(g, w.x, w.y, w.w, w.h, w.r); g.fill(); noShadow(g);
  roundRect(g, w.x, w.y, w.w, w.h, w.r); g.clip();
  if (PLAN.vfx?.grade) g.filter = PLAN.vfx.grade;   // no grade unless the plan asks (Lera 02.12)
  g.drawImage(img, cx - cw / 2, cy - ch / 2, cw, ch, w.x, w.y, w.w, w.h);
  g.restore();
}

// the captions of the stack: 2-4 words in a black pill above the window; words still to come are dim
function pillCaption(g, t, y = ST.cap, px0 = 36) {
  if ((PLAN.captions?.enabled ?? V) === false || capsForced(t) === 'off') return;
  const c = CHUNKS.find(x => t >= x.s - .02 && t < x.until); if (!c) return;
  const size = px0 * U, words = c.words.map(w => clean(w.w));
  g.save(); g.font = font(size, 700); g.textBaseline = 'middle'; g.textAlign = 'left';
  const sp = g.measureText(' ').width, ws = words.map(x => g.measureText(x).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const px = size * .45, ph = size * 1.5, x0 = W / 2 - tw / 2, pop = eOut(prog(t, c.s - .02, .12));
  g.globalAlpha = .4 + .6 * pop;
  g.fillStyle = 'rgba(14,14,14,.92)'; roundRect(g, x0 - px, y - ph / 2, tw + px * 2, ph, 10 * U); g.fill();
  let x = x0;
  words.forEach((w, i) => { const said = t >= c.words[i].s - .03; g.fillStyle = '#fff'; txt(g, w, x, y + size * .04); x += ws[i] + sp; });
  g.restore();
}

// one stacked frame: stage, header, the card in the middle tier, the presenter window, the pill captions
async function drawStack(g, t, b) {
  if (!V) return drawWide(g, t, b);
  if (isSplitLook()) return drawSplit(g, t, b);   // the creator look: card on a dark stage over the presenter (creator.js)
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  g.fillStyle = C.stage || '#EEEEEC'; g.fillRect(0, 0, W, H);
  // the card: drawn on a transparent stage, cut to its content, fitted into the middle tier
  const tz = b.toast ? 130 * U : 0;   // a toast under the card takes the bottom of the middle tier
  const box = await stackBox(b), sv = clear(L.st), zw = W * .92, zh = ST.bottom - ST.top - tz;
  STACKING = true;
  try { await SCENES[b.type](sv, t, b); } finally { STACKING = false; }
  // a real post is read, so it fills the width (Nerd 03.12: too small to read); taller than the tier, it scrolls down
  // through the post while it is up, with a soft fade at the tier's bottom edge
  const tall = b.type === 'tweet' || (b.type === 'article' && !!b.quote_img), s = tall ? Math.min(W * .96 / box.w, 1.4) : Math.min(zw / box.w, zh / box.h, b.scale || STACK_GROW), dw = box.w * s, dh = box.h * s;
  const out = next && isStack(next) ? eIn(prog(t, b.end - .22, .22)) : 0;
  g.save(); g.globalAlpha = 1 - out; if (out > .02) g.filter = `blur(${(out * 10 * U).toFixed(1)}px)`;
  // an article page that does not fit goes without the header above it: the card starts at the safe top and takes
  // that room, and what still does not fit scrolls by slowly (Lera 12.12: "the header leaves the shot too little
  // room, not all the text is seen"); `head_keep: true` keeps the header, `scroll: false` holds it still
  const bare = b.type === 'article' && tall && dh > zh && !b.head_keep, top = bare ? H * .13 : ST.top, zv = bare ? ST.bottom - top - tz : zh;
  const cy = (ST.top + ST.bottom - tz) / 2;
  if (tall && dh > zh) {
    // held still from the top (Lera: cards arrive and hold; the post's head and text are what is read), unless
    // `scroll: true` asks to run down through it
    const shown = Math.min(box.h, zv / s), run = box.h - shown, k = run > 1 && (b.scroll ?? bare) ? eIO(prog(t, b.start + 1.4, Math.max(.8, b.end - b.start - 2.4))) : 0, zh2 = shown * s;
    // cut softly at the sides and the top (Lera 12.12, "make shadows smooth": a straight cut through the post's wide
    // soft shadow left a grey rectangle around it); the bottom is the fade below
    softBlit(g, L.st, { x: box.x, y: box.y + run * k, w: box.w, h: shown }, W / 2 - dw / 2, top, dw, zh2, true);
    const fade = 120 * U, stc = C.stage || '#EEEEEC';
    if (k < .995 && run > 1) { const gr = g.createLinearGradient(0, top + zh2 - fade, 0, top + zh2); gr.addColorStop(0, hexA(stc, 0)); gr.addColorStop(1, stc); g.fillStyle = gr; g.fillRect(0, top + zh2 - fade, W, fade); g.fillStyle = stc; g.fillRect(0, top + zh2 - 1, W, 6 * U); }
    if (k > .005) { const gr = g.createLinearGradient(0, top, 0, top + fade * .6); gr.addColorStop(0, stc); gr.addColorStop(1, hexA(stc, 0)); g.fillStyle = gr; g.fillRect(0, top, W, fade * .6); }
  } else softBlit(g, L.st, box, W / 2 - dw / 2, cy - dh / 2, dw, dh);
  if (b.toast) drawToast(g, t, b.toast, Math.min(cy + dh / 2 + 70 * U, ST.bottom - 50 * U), b);
  g.restore();
  // the header: stays when the card before had the same one
  // the header sits just above its card (~44 px gap), clear of the platform's top bar (250 px) unless the card is tall
  // (Lera's safe area, 04.12); a header carried over from the card before stays where it was
  const ha = headAt(b, t), head = ha ? ha.head : headOf(b), same = !ha && prev && isStack(prev) && headOf(prev).join('|') === head.join('|');
  const gap = ST.h2 - ST.h1, h2 = Math.max(150 * U + gap, (await chainTop(b)) - 44 * U - 36 * U), geo = { cx: W / 2, hw: W, h1: h2 - gap, h2 };
  if (!bare) drawHead(g, head, t, ha ? ha.from : b.start - .05, same, geo);
  await drawWindow(g, t);
  pillCaption(g, t);
}

// 16:9 split: stage, the presenter window on the left, header + card on the right; the same hand-overs as the stack
async function drawWide(g, t, b) {
  const prev = BEATS.filter(x => x._full && x !== b && touching(x, b)).pop(), next = BEATS.find(x => x._full && x !== b && touching(b, x));
  g.fillStyle = C.stage || '#EEEEEC'; g.fillRect(0, 0, W, H);
  const tz = b.toast ? 130 * U : 0, box = await stackBox(b), sv = clear(L.st), zh = WS.bottom - WS.top - tz;
  STACKING = true;
  try { await SCENES[b.type](sv, t, b); } finally { STACKING = false; }
  const s = Math.min(WS.zw / box.w, zh / box.h, b.scale || 1.1), dw = box.w * s, dh = box.h * s, cy = (WS.top + WS.bottom - tz) / 2;
  const out = next && isStack(next) ? eIn(prog(t, b.end - .22, .22)) : 0;
  g.save(); g.globalAlpha = 1 - out; if (out > .02) g.filter = `blur(${(out * 10 * U).toFixed(1)}px)`;
  softBlit(g, L.st, box, WS.cx - dw / 2, cy - dh / 2, dw, dh);
  if (b.toast) { g.save(); g.translate(WS.cx - W / 2, 0); drawToast(g, t, b.toast, Math.min(cy + dh / 2 + 70 * U, WS.bottom - 40 * U), b); g.restore(); }
  g.restore();
  const head = headOf(b), same = prev && isStack(prev) && headOf(prev).join('|') === head.join('|');
  drawHead(g, head, t, b.start - .05, same, WS);
  await drawWindow(g, t, WS.win);
}

// where a stacked card's top edge lands (the same sums as drawStack), and the highest top along the run of touching
// cards that share the header, so a carried-over header never moves and never sits on a taller card
async function cardTopOf(x) {
  const tz = x.toast ? 130 * U : 0, box = await stackBox(x), zw = W * .92, zh = ST.bottom - ST.top - tz, tall = x.type === 'tweet' || (x.type === 'article' && !!x.quote_img);
  const s = tall ? Math.min(W * .96 / box.w, 1.4) : Math.min(zw / box.w, zh / box.h, x.scale || STACK_GROW), dh = box.h * s;
  return tall && dh > zh ? ST.top : (ST.top + ST.bottom - tz) / 2 - dh / 2;
}
async function chainTop(b) {
  const key = headOf(b).join('|'), run = [b];
  for (let x = b; ;) { const p = BEATS.filter(y => y._full && y !== x && touching(y, x)).pop(); if (!p || !isStack(p) || headOf(p).join('|') !== key) break; run.unshift(p); x = p; }
  for (let x = b; ;) { const n = BEATS.find(y => y._full && y !== x && touching(x, y)); if (!n || !isStack(n) || headOf(n).join('|') !== key) break; run.push(n); x = n; }
  let top = Infinity; for (const x of run) top = Math.min(top, await cardTopOf(x));
  return top;
}

// a toast under a stacked card (Lera's "Claude Code setup imported"): a white pill, a green tick or the app's logo,
// a small label over the text. toast: {text, sub?, logo?, at}
function drawToast(g, t, ts, y, b) {
  const at = ts.at ?? (b.start + 1.2), k = prog(t, at - .05, .4); if (k <= 0) return;
  const s = eBack(clamp(k)), lg = ts.logo ? logoOf(ts.logo) : null, fs = 32 * U, sub = ts.sub ? 22 * U : 0;
  g.save(); g.font = font(fs, 700); const tw = Math.max(g.measureText(ts.text || '').width, sub ? (g.font = font(sub, 600), g.measureText(ts.sub).width) : 0);
  const h = 92 * U, w = tw + 150 * U, x = W / 2 - w / 2;
  g.translate(W / 2, y); g.scale(s, s); g.translate(-W / 2, -y); g.globalAlpha = clamp(k * 2);
  shadow(g, 30 * U, 10 * U, .14); g.fillStyle = '#fff'; roundRect(g, x, y - h / 2, w, h, h / 2); g.fill(); noShadow(g);
  const ix = x + 52 * U;
  if (lg) drawLogoTile(g, lg, ix, y, 56 * U, { flat: true });
  else { g.fillStyle = C.green; g.beginPath(); g.arc(ix, y, 24 * U, 0, Math.PI * 2); g.fill(); drawTick(g, ix, y, 12 * U, prog(t, at + .1, .3), '#fff'); }
  g.textAlign = 'left'; g.textBaseline = 'middle';
  if (sub) { g.font = font(sub, 600); g.fillStyle = C.mute; txt(g, ts.sub, ix + 46 * U, y - 18 * U); }
  g.font = font(fs, 700); g.fillStyle = C.ink; txt(g, ts.text || '', ix + 46 * U, y + (sub ? 14 * U : 2 * U));
  g.restore();
}

// ------------------------------------------------------------------ the cards Lera's reels use (small UI pieces)
// code: a dark editor typing its lines, then a run bar and a result toast
SCENES.code = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return uiCode(g, t, b);   // the interface at Lera's scale (ui.js)
  const lines = b.lines || [], cw = CW * .88, fs = 33 * U, lh = fs * 1.55, head = 64 * U, pad = 34 * U;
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
      const rl = '▶ ' + (b.run.label || 'Run'); c.font = font(20 * U, 800); const rw = Math.max(84 * U, c.measureText(rl).width + 32 * U);   // as wide as its label
      c.fillStyle = MARK(); roundRect(c, pad, y - 18 * U, rw, 36 * U, 18 * U); c.fill();
      c.fillStyle = '#121212'; c.textBaseline = 'middle'; c.textAlign = 'center'; txt(c, rl, pad + rw / 2, y + 1);
      c.fillStyle = 'rgba(255,255,255,.12)'; roundRect(c, pad + rw + 20 * U, y - 4 * U, cw - pad * 2 - rw - 20 * U, 8 * U, 4 * U); c.fill();
      c.fillStyle = MARK(); roundRect(c, pad + rw + 20 * U, y - 4 * U, Math.max(8 * U, (cw - pad * 2 - rw - 20 * U) * k), 8 * U, 4 * U); c.fill();
    }
  }
  const p = pose(t, b);
  gl3d(g, G => {
    drawCard(G, L.card, cw, ch, p);
    if (b.result && t >= (b.result.at ?? b.end - .8) - .1) {   // a small toast under the editor
      const r = clear(L.card2), rw = CW * .5, rh = 76 * U, k = eOut5(prog(t, (b.result.at ?? b.end - .8) - .1, .4));
      cardBase(r, rw, rh, { r: rh / 2 }); r.fillStyle = C.green; r.beginPath(); r.arc(rh / 2, rh / 2, 18 * U, 0, Math.PI * 2); r.fill(); drawTick(r, rh / 2, rh / 2, 9 * U, 1, '#fff');
      r.font = font(26 * U, 700); r.fillStyle = C.ink; r.textBaseline = 'middle'; r.textAlign = 'left'; const f = fitFont(r, b.result.text || 'Done', rw - rh - 30 * U, 26 * U, 700); r.font = font(f, 700); txt(r, b.result.text || 'Done', rh, rh / 2 + 1);
      drawCard(G, L.card2, rw, rh, { ...p, y: p.y + ch / 2 + 80 * U, z: p.z - 30, alpha: p.alpha * k, ry: 0, rx: 0 });
    }
  });
};

// notify: notifications landing one by one, the newest on top (an app's own colour on its icon)
SCENES.notify = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return uiNotify(g, t, b);   // the interface at Lera's scale (ui.js)
  const items = b.items || [], rw = CW * .8, rh = 118 * U, gap = 20 * U, at = (it, i) => it.at ?? (b.start + .3 + i * .7);
  const shown = items.map((it, i) => ({ it, a: at(it, i) })).filter(x => t >= x.a - .15);
  const p = pose(t, b, { flat: true });
  gl3d(g, G => {
    shown.slice().reverse().forEach((x, j) => {
      const c = clear(scratch('notify' + j, rw, rh)), k = eOut5(prog(t, x.a - .15, .45)), net = networkOf(x.it.app) || { fill: x.it.color || C.blue, ink: '#fff' };
      cardBase(c, rw, rh, { r: 26 * U });
      const lg = logoOf(x.it.logo || x.it.app);
      if (lg) drawLogoTile(c, lg, 55 * U, rh / 2, 64 * U, { flat: true });
      else { c.fillStyle = networkFill(c, net, 26 * U, 30 * U, 84 * U, 88 * U); roundRect(c, 26 * U, (rh - 58 * U) / 2, 58 * U, 58 * U, 14 * U); c.fill();
        c.fillStyle = net.ink; c.font = font(28 * U, 800); c.textBaseline = 'middle'; glyph(c, String(x.it.app || '•').slice(0, 1).toUpperCase(), 55 * U, rh / 2); }
      c.textAlign = 'left'; c.font = font(22 * U, 600); c.fillStyle = C.mute; txt(c, String(x.it.app || ''), 108 * U, rh * .34);
      c.textAlign = 'right'; txt(c, x.it.when || 'now', rw - 28 * U, rh * .34);
      c.textAlign = 'left'; const f = fitWrap(c, x.it.text || '', rw - 140 * U, 30 * U, 700, SANS, 1); c.font = font(f.size, 700); c.fillStyle = C.ink; txt(c, f.lines[0], 108 * U, rh * .66);
      const y0 = p.y - ((Math.min(shown.length, 4) - 1) * (rh + gap)) / 2;
      G.plane(c.canvas || c, { ...p, w: rw, h: rh, y: y0 + j * (rh + gap) - (1 - k) * 40 * U, alpha: p.alpha * k * (j > 3 ? 0 : 1 - j * .12), s: 1 - j * .015 });
    });
    if (b.badge && shown.length) { const c = clear(L.card3), bw = 96 * U; c.fillStyle = C.red; roundRect(c, 0, 0, bw, 56 * U, 28 * U); c.fill(); c.fillStyle = '#fff'; c.font = font(30 * U, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, String(b.badge), bw / 2, 30 * U);
      G.plane(c.canvas || c, { ...p, w: bw, h: 56 * U, src: [0, 0, bw / c.canvas.width, 56 * U / c.canvas.height], x: W / 2 + rw / 2 - 20 * U, y: p.y - ((Math.min(shown.length, 4) - 1) * (rh + gap)) / 2 - rh / 2, z: p.z - 20 }); }
  });
};

// cards: a deck of coloured cards ("1/3 Be useful"), each new one lands on top of the last with a tick
SCENES.cards = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return leraDeck(g, t, b);   // Lera's look (lera-more.js)
  const items = b.items || [], cw = CW * .76, ch = cw * .52, at = (it, i) => it.at ?? (b.start + .2 + i * 1.2);
  const cols = ['#C6EE2B', '#9ED2FF', '#FF9ED2', '#B6F09C', '#C9B6FF'];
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
      G.plane(c.canvas || c, { ...p, w: cw, h: ch, x: p.x + newer * 26 * U, y: p.y - newer * 30 * U - (1 - k) * 60 * U, z: p.z + newer * 40, rz: (i % 2 ? 2 : -2) * (1 - k) + (newer ? (i % 2 ? 3 : -3) : 0), alpha: p.alpha * k * (newer > 2 ? 0 : 1) });
    });
  });
};

// meter: labelled bars that fill (memory, budget, progress); a bar past 90 % turns red
SCENES.meter = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.values === false) return leraMeter(g, t, b);   // an illustration: ink, marked "illustrative"
  const bars = b.bars || [], cw = CW * .84, pad = 48 * U, rowH = 150 * U, head = b.title ? 104 * U : 34 * U, ch = head + bars.length * rowH + pad;
  const c = clear(L.card); cardBase(c, cw, ch);
  if (b.title) { c.font = font(40 * U, 800); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.textAlign = 'left'; txt(c, b.title, pad, head / 2 + 14 * U); }
  bars.forEach((x, i) => {
    const a = x.at ?? (b.start + .3 + i * .8), k = eIO(prog(t, a - .1, x.dur || 1.1)), v = clamp(x.value ?? 1) * k, y = head + i * rowH + rowH * .3;
    c.font = font(34 * U, 700); c.fillStyle = C.ink2; c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, x.label || '', pad, y);
    c.textAlign = 'right'; c.fillStyle = v > .9 ? C.red : C.mute; if (b.values !== false) txt(c, x.display && k >= 1 ? x.display : `${Math.round(v * 100)}%`, cw - pad, y);   // values: false = bars only (an illustration, no real numbers)
    const by = y + 38 * U, bw = cw - pad * 2, bh = 30 * U;
    c.fillStyle = '#EFEEEB'; roundRect(c, pad, by, bw, bh, bh / 2); c.fill();
    if (k > 0) { c.fillStyle = x.color || (v > .9 ? C.red : C.green); roundRect(c, pad, by, Math.max(bh, bw * v), bh, bh / 2); c.fill(); }
    if (x.note && k >= 1) { c.font = font(28 * U, 700); c.fillStyle = v > .9 ? C.red : C.mute; c.textAlign = 'left'; txt(c, x.note, pad, by + bh + 24 * U); }
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// apps: a hub ("AI agent") wired to the apps it uses; each app pops in on its word in its own colour
SCENES.apps = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card' && (b.nodes || []).filter(n => logoOf(n.logo || n.text) || brandIn(n.text)).length * 2 < (b.nodes || []).length) return leraHub(g, t, b);   // ideas, not apps: rows
  const nodes = b.nodes || [], cw = CW * .86, ch = (b.nodes || []).length >= 5 ? 760 * U : 660 * U, c = clear(L.card), at = (n, i) => n.at ?? (b.start + .4 + i * .6);
  c.clearRect(0, 0, cw, ch);
  const hx = cw / 2, hy = 90 * U, mid = b.via ? 240 * U : null;
  const pill = (x, y, text, fill, ink, k, size = 30 * U, maxW = cw * .9) => {
    if (k <= 0) return;
    size = Math.min(size, fitFont(c, text, maxW - size * 1.4, size, 800)); c.font = font(size, 800); const w = c.measureText(text).width + size * 1.4, h = size * 1.9;
    x = Math.max(w / 2 + 10 * U, Math.min(cw - w / 2 - 10 * U, x));   // the whole pill inside the card
    c.save(); c.globalAlpha = clamp(k * 2); c.translate(x, y); const s = eBack(clamp(k)); c.scale(s, s);
    shadow(c, 18 * U, 6 * U, .14); c.fillStyle = fill; roundRect(c, -w / 2, -h / 2, w, h, h / 2); c.fill(); noShadow(c);
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, text, 0, size * .04); c.restore();
  };
  // 5+ nodes go on two rows; each label fits its own slot (10.12: five long names overlapped and ran off the card)
  const two = nodes.length >= 5, perRow = two ? Math.ceil(nodes.length / 2) : nodes.length, slot = Math.min(cw * .9 / Math.max(1, perRow), cw * .6);
  const rowOf = i => two && i >= perRow ? 1 : 0, colOf = i => rowOf(i) ? i - perRow : i, inRow = r => r ? nodes.length - perRow : perRow;
  const xs = nodes.map((n, i) => { const m = inRow(rowOf(i)); return cw * (m === 1 ? .5 : .17 + .66 * colOf(i) / (m - 1)); });
  const nys = nodes.map((n, i) => (two ? 420 * U + rowOf(i) * 200 * U : 480 * U));
  c.strokeStyle = '#A8A59F'; c.lineWidth = 6 * U; c.lineCap = 'round';   // thin grey lines vanished on a phone (10.12)
  nodes.forEach((n, i) => {
    const k = eIO(prog(t, at(n, i) - .25, .4)); if (k <= 0) return;
    const fy = mid ?? hy, ny = nys[i]; c.beginPath(); c.moveTo(hx, fy + 34 * U); c.bezierCurveTo(hx, lerp(fy, ny, .6), xs[i], lerp(fy, ny, .4), lerp(hx, xs[i], k), lerp(fy + 34 * U, ny - 80 * U, k)); c.stroke();
  });
  pill(hx, hy, b.center || 'AI agent', C.ink, '#fff', eOut(prog(t, b.start, .4)), 52 * U);
  if (b.via) { c.beginPath(); c.moveTo(hx, hy + 36 * U); c.lineTo(hx, mid - 30 * U); c.stroke(); pill(hx, mid, b.via, MARK(), C.ink, eOut(prog(t, b.viaAt ?? b.start + .3, .4)), 44 * U); }
  nodes.forEach((n, i) => {
    const logo = logoOf(n.logo || n.text) || brandIn(n.text), k = prog(t, at(n, i), .45), ny = nys[i];
    if (logo && k > 0) {   // the app's real mark on a white tile, its name under it
      const ts = (two ? 110 : 132) * U, s2 = eBack(clamp(k)); c.save(); c.globalAlpha = clamp(k * 2); c.translate(xs[i], ny); c.scale(s2, s2);
      drawLogoTile(c, logo, 0, 0, ts); const fs2 = Math.min(38 * U, fitFont(c, n.text, slot, 38 * U, 700)); c.font = font(fs2, 700); c.fillStyle = C.ink2; c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, n.text, 0, ts / 2 + 40 * U); c.restore();
      return;
    }
    const net = networkOf(n.text) || { fill: n.color || '#fff', ink: n.color ? '#fff' : C.ink }; pill(xs[i], ny, n.text, networkFill(c, net, xs[i] - 80 * U, ny - 30 * U, xs[i] + 80 * U, ny + 30 * U), net.ink, k, 48 * U, slot);
  });
  gl3d(g, G => G.plane(L.card, pose(t, b, { w: cw, h: ch, src: [0, 0, cw / L.card.width, ch / L.card.height], flat: true })));
};

// tweet: a real post as it looks in the feed (author, handle · date, text with @mentions in blue, a quiet action row).
// The fields come only from scripts/find_tweets.py (verified through X's oEmbed by the post's link), never written by
// the planner or copied off a screenshot. `logo` (a brand account: "Cursor", "SpaceX") puts the brand's mark in the avatar, else the
// initial. `posts: [{author, handle, text, date, logo?, at}]` piles several posts up, each landing on the one before
// slightly turned ("Tech Twitter is talking"). The beat's own fields are the first post when `posts` is not given.
// a marked shot (`shot_mark`, shoot_post.mjs --mark) fades in over it at `mark_at`: the post's key words on the marker
const markK = (p, t) => p.shot_mark && IMG[p.shot_mark] && t != null ? eIO(prog(t, p.mark_at ?? ((p.at ?? 0) + 1.5), .35)) : 0;
function tweetCard(key, p, cw, t) {
  // the real post: X's own embed of it, screenshotted (scripts/shoot_post.mjs). Shown as it is, nothing drawn over it
  // or instead of it (Nerd 03.12: real posts, not posts that look like them)
  const im = p.shot && IMG[p.shot]; if (!im) return null;
  const ch = cw * im.height / im.width, c = scratch('tweet:' + key, cw, ch), g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  g.save(); roundRect(g, 0, 0, cw, ch, 24 * U); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(im, 0, 0, cw, ch);
  const mk = markK(p, t); if (mk > 0) { g.globalAlpha = mk; g.drawImage(IMG[p.shot_mark], 0, 0, cw, ch); }
  g.restore();
  return { c, ch };
}
SCENES.tweet = function (g, t, b) {
  stage(g, t, b);
  if (!STACKING && (b.screen || b.montage)) {   // a post on its own screen, no presenter; a montage: one after another
    // a montage is one post at a time (Nerd 04.12: fast switching read as noise, and a pile of overlapping posts too):
    // up to 3 posts, each at least 1.8 s alone on screen; the next swipes in from the right as the last swipes out
    const posts = (b.posts && b.posts.length ? b.posts : [b]).slice(0, 3), gapT = Math.max(1.8, (b.end - b.start - .3) / posts.length);
    const at = (p, i) => b.montage ? b.start + i * gapT : (p.at ?? b.start);
    let n = 0; while (n + 1 < posts.length && at(posts[n + 1], n + 1) <= t) n++;
    const k = eOut5(prog(t, at(posts[n], n) - .02, .32));
    const one = (p, x, a, pop) => {
      const im = p.shot && IMG[p.shot]; if (!im) return;
      const sc = Math.min(W * .9 / im.width, H * .62 / im.height), w = im.width * sc, h = im.height * sc;
      g.save(); g.translate(W / 2 + x, H * .46); g.scale(pop, pop); g.globalAlpha = clamp(a);
      shadow(g, 40 * U, 14 * U, .16); g.fillStyle = '#fff'; roundRect(g, -w / 2, -h / 2, w, h, 26 * U); g.fill(); noShadow(g);
      roundRect(g, -w / 2, -h / 2, w, h, 26 * U); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h);
      const mk = markK(p, t); if (mk > 0) { g.globalAlpha = clamp(a) * mk; g.drawImage(IMG[p.shot_mark], -w / 2, -h / 2, w, h); }
      g.restore();
    };
    if (n && k < 1) one(posts[n - 1], -k * W, 1 - k, 1);   // the one before leaves, never stays under the new one
    one(posts[n], n ? (1 - k) * W : 0, n ? 1 : k * 3, n ? 1 : .94 + .06 * k);
    return;
  }
  // several posts in the stack: one at a time too, each takes the place of the one before (no overlapping pile)
  const posts = b.posts && b.posts.length ? b.posts : [b], cw = CW * .86;
  const cards = posts.map((p, i) => { const tc = tweetCard(i, p, cw, t); return tc && { ...tc, at: p.at ?? (i ? b.start + i * Math.max(1.8, (b.end - b.start) / posts.length) : b.start) }; }).filter(Boolean);
  if (!cards.length) return;
  let n = 0; while (n + 1 < cards.length && cards[n + 1].at <= t) n++;
  const cd = cards[n], nx = cards[n + 1], out = nx ? eIn(prog(t, nx.at - .18, .18)) : 0;
  gl3d(g, G => { const p = pose(t, { ...b, start: cd.at, i: 0 }, { y: H / 2, z: 0, rz: 0 }); drawCard(G, cd.c, cw, cd.ch, { ...p, alpha: (p.alpha ?? 1) * (1 - out) }); });
};

// punch: the hook or the last line over the full-frame presenter, big. One line at a time: each new one takes the
// place of the one before (Nerd 02.12: no dimmed line hanging above). `mark` (a word or a phrase) sits on a lime block
// and never breaks across lines. items: [{text, at, mark?}] or text / mark on the beat. Captions hide under it.
OVER.punch = function (g, t, b) {
  // no blur under the line (Nerd 03.12: the presenter is talking, she is never blurred out); `blur` is ignored
  const items = (b.items || [{ text: b.text, at: b.start, mark: b.mark }]).map((it, i) => ({ ...it, a: it.at ?? (b.start + i * 1.2) }));
  const cur = items.filter(x => t >= x.a - .1).pop(); if (!cur) return;
  const next = items[items.indexOf(cur) + 1], env = (1 - eIn(prog(t, b.end - .25, .25))) * (next ? 1 - eIn(prog(t, next.a - .22, .12)) : 1);
  const k = eOut(prog(t, cur.a - .1, .3)), size = (b.size || 92) * U, lh = size * 1.14, maxW = W * .86;
  const mark = String(cur.mark || '').trim(), NB = '\u00A0';
  let text = String(cur.text || ''); if (mark) text = text.replace(new RegExp(mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), m => m.replace(/ /g, NB));
  const tmp = scratch('punchMeasure', 8, 8).getContext('2d'), f = fitWrap(tmp, text, maxW, size, 800, SANS, 3, 40 * U);
  const markKey = mark.toLowerCase().replace(/[^a-z0-9' ]/g, '');
  // the block starts under the chin (capY) and never runs off the bottom
  // one line at a time in every look (Lera 11.12: "сабы должны быть в одну строку"; Nerd 11.12: "всегда в одну
  // строчку, ни 2 ни 3 нельзя"): the line being said, by her words
  let lines = f.lines;
  if (lines.length > 1) {
    const until = next ? next.a : b.end, said = (typeof WORDS !== 'undefined' ? WORDS : []).filter(w => w.s >= cur.a - .15 && w.s < until);
    const n = said.filter(w => t >= w.s - .06).length, per = lines.map(ln => ln.split(' ').length);
    let li = 0, acc = 0; for (; li < lines.length - 1; li++) { acc += per[li]; if (n <= acc) break; }
    if (!said.length) li = Math.min(lines.length - 1, Math.floor(clamp((t - cur.a) / Math.max(.1, until - cur.a)) * lines.length));
    lines = [lines[li]];
  }
  let y = Math.min(typeof capY === 'function' ? capY(t, size * 1.2, b.y || .72) : H * (b.y || .72), H * .92 - (lines.length - 1) * lh);
  g.save(); g.textBaseline = 'middle'; g.textAlign = 'left';
  lines.forEach(ln => {
    g.font = font(f.size, 800); const sp = g.measureText(' ').width, ws = ln.split(' '), wd = ws.map(w => g.measureText(w).width);
    let px = W / 2 - (wd.reduce((a, c) => a + c, 0) + sp * (ws.length - 1)) / 2;
    ws.forEach((w, i) => {
      const mk = markKey && w.replace(new RegExp(NB, 'g'), ' ').toLowerCase().replace(/[^a-z0-9' ]/g, '') === markKey;
      g.save(); g.globalAlpha = env * k; g.translate(0, (1 - k) * 18 * U);
      if (mk) { const mkk = eOut(prog(t, cur.a + .1, .25)); g.fillStyle = (PLAN.style || 'clean') === 'clean' && typeof CAP_MARK === 'function' ? CAP_MARK() : (C.mark || MARK()); roundRect(g, px - f.size * .12, y - f.size * .6, (wd[i] + f.size * .24) * mkk, f.size * 1.18, f.size * .12); g.fill(); g.fillStyle = mkk > .5 ? (C.markInk || C.ink) : '#fff'; }
      else { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 20 * U; g.shadowOffsetY = 3 * U; g.fillStyle = '#fff'; }
      txt(g, w.replace(new RegExp(NB, 'g'), ' '), px, y + f.size * .03); g.restore(); px += wd[i] + sp;
    });
    y += lh;
  });
  g.restore();
};

// ------------------------------------------------------------------ more cards for a wide choice (Nerd 02.12)
// chat: a chat with an AI: the user's prompt lands, the answer streams in (logo of the assistant on its bubble)
SCENES.chat = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return uiChat(g, t, b);   // the interface at Lera's scale (ui.js)
  const msgs = b.messages || [], cw = CW * .86, pad = 36 * U, fs = 32 * U, c = clear(L.card), tmp = scratch('chatMeasure', 8, 8).getContext('2d');
  const asst = logoOf(b.assistant || 'chatgpt');
  const laid = msgs.map((m, i) => { const me = (m.from || (i % 2 ? 'ai' : 'me')) === 'me'; tmp.font = font(fs, me ? 600 : 500); return { m, me, at: m.at ?? (b.start + .3 + i * 1.2), lines: wrap(tmp, m.text || '', cw * .66) }; });
  const lh = fs * 1.36, hh = 76 * U, heights = laid.map(x => x.lines.length * lh + pad), ch = hh + pad + heights.reduce((a, h) => a + h + 22 * U, 0) + (b.input !== false ? 100 * U : 20 * U);
  cardBase(c, cw, ch, { r: 28 * U });
  if (asst) drawLogoTile(c, asst, pad + 22 * U, hh / 2 + 6 * U, 44 * U, { flat: true });
  c.font = font(28 * U, 800); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.textAlign = 'left'; txt(c, b.title || (asst ? asst.title : 'AI chat'), pad + 60 * U, hh / 2 + 6 * U);
  c.fillStyle = C.line; c.fillRect(0, hh + 6 * U, cw, 2 * U);
  let y = hh + pad;
  laid.forEach((x, i) => {
    const h = heights[i]; if (t < x.at - .1) { y += h + 22 * U; return; }
    const k = eOut5(prog(t, x.at - .1, .35)), bw = Math.max(...x.lines.map(l => { c.font = font(fs, x.me ? 600 : 500); return c.measureText(l).width; })) + pad * 1.2;
    const bx = x.me ? cw - pad - bw : pad;
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 20 * U);
    c.fillStyle = x.me ? C.ink : '#F1F1EF'; roundRect(c, bx, y, bw, h - 8 * U, 26 * U); c.fill();
    // the answer streams in word by word
    const words = (x.m.text || '').split(' ').length, shown = x.me ? 1e9 : Math.floor(clamp((t - x.at) / Math.max(.6, x.m.dur || words * .09)) * words);
    let n = 0; c.font = font(fs, x.me ? 600 : 500); c.fillStyle = x.me ? '#fff' : C.ink; c.textBaseline = 'middle';
    x.lines.forEach((ln, li) => { const ws = ln.split(' '), part = ws.filter(() => n++ < shown).join(' '); if (part) txt(c, part, bx + pad * .6, y + lh * .5 + pad * .3 + li * lh); });
    c.restore(); y += h + 22 * U;
  });
  if (b.input !== false) { c.fillStyle = '#F4F4F2'; roundRect(c, pad, ch - 84 * U, cw - pad * 2, 60 * U, 30 * U); c.fill(); c.fillStyle = C.mute; c.font = font(24 * U, 500); c.textBaseline = 'middle'; txt(c, 'Ask anything', pad + 28 * U, ch - 54 * U); }
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// flow: steps in a chain, arrows drawing from one to the next as each is said (logos when a step is an app)
SCENES.flow = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && (b.steps || []).length > 3 && b.look !== 'chain') return leraFlow(g, t, b);   // 4+ steps: rows
  const steps = b.steps || [], n = steps.length, cw = CW * .9, c = clear(L.card), at = (s, i) => s.at ?? (b.start + .3 + i * .8);
  // a long chain is tighter, so the stack does not shrink it into small print
  const vertical = n > 3 || b.vertical, long = vertical && n > 4, bh = (long ? 92 : 120) * U, gap = vertical ? (long ? 36 : 70) * U : 60 * U;
  const bw = vertical ? cw * (long ? .9 : .8) : (cw - gap * (n - 1)) / n, ch = vertical ? n * bh + (n - 1) * gap + 40 * U : bh + 120 * U;
  c.clearRect(0, 0, cw, ch);
  const pos = i => vertical ? { x: (cw - bw) / 2, y: 20 * U + i * (bh + gap) } : { x: i * (bw + gap), y: 60 * U };
  steps.forEach((s, i) => {
    const a = at(s, i), k = eOut5(prog(t, a - .15, .4)), p = pos(i), done = t >= a - .15, active = done && (i === n - 1 || t < at(steps[i + 1], i + 1) - .15);
    if (i > 0) { const q = pos(i - 1), ak = eIO(prog(t, a - .45, .35)); c.strokeStyle = done ? C.ink : '#D3D1CC'; c.lineWidth = 4 * U; c.lineCap = 'round'; c.beginPath();
      if (vertical) { const x = cw / 2, y0 = q.y + bh + 8 * U, y1 = p.y - 10 * U; c.moveTo(x, y0); c.lineTo(x, lerp(y0, y1, ak)); c.stroke(); if (ak > .95) { c.beginPath(); c.moveTo(x - 12 * U, y1 - 14 * U); c.lineTo(x, y1); c.lineTo(x + 12 * U, y1 - 14 * U); c.stroke(); } }
      else { const y = p.y + bh / 2, x0 = q.x + bw + 8 * U, x1 = p.x - 10 * U; c.moveTo(x0, y); c.lineTo(lerp(x0, x1, ak), y); c.stroke(); if (ak > .95) { c.beginPath(); c.moveTo(x1 - 14 * U, y - 12 * U); c.lineTo(x1, y); c.lineTo(x1 - 14 * U, y + 12 * U); c.stroke(); } } }
    c.save(); c.globalAlpha = .35 + .65 * k; c.translate(p.x + bw / 2, p.y + bh / 2); c.scale(.94 + .06 * k, .94 + .06 * k);
    shadow(c, 24 * U, 8 * U, done ? .14 : .05); c.fillStyle = active ? (s.color || MARK()) : '#fff'; roundRect(c, -bw / 2, -bh / 2, bw, bh, 24 * U); c.fill(); noShadow(c);
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 2 * U; c.stroke();
    const lg = logoOf(s.logo || s.text), lx = lg ? 70 * U : 0;
    if (lg) drawLogoTile(c, lg, -bw / 2 + 56 * U, 0, 72 * U, { flat: true });
    const f = fitWrap(c, s.text || '', bw - 50 * U - lx, 40 * U, 800, SANS, 2, 22 * U); c.font = font(f.size, 800); c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    f.lines.forEach((ln, li) => txt(c, ln, lx / 2, (li - (f.lines.length - 1) / 2) * f.size * 1.1));
    c.restore();
  });
  gl3d(g, G => G.plane(L.card, pose(t, b, { w: cw, h: ch, src: [0, 0, cw / L.card.width, ch / L.card.height], flat: true })));
};

// timer: a clock running (waiting, slowness, "Agent is working... 0:24"), optionally racing a second, faster one
SCENES.timer = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return uiTimer(g, t, b);   // the interface at Lera's scale (ui.js)
  const rows = b.rows || [{ label: b.label || 'Working…', from: b.from ?? 0, to: b.to ?? 24, at: b.start, color: b.color }];
  const cw = CW * .84, rh = 150 * U, pad = 40 * U, ch = rows.length * rh + pad, c = clear(L.card); cardBase(c, cw, ch);
  rows.forEach((r, i) => {
    const a = r.at ?? b.start, run = clamp((t - a) / Math.max(.5, (r.dur ?? (b.end - a - .4)))), sec = lerp(r.from ?? 0, r.to ?? 24, eIO(run)), y = pad / 2 + i * rh + rh / 2;
    const done = run >= 1 && r.done, col = r.color || (done ? C.green : C.ink);
    c.save(); c.translate(pad + 44 * U, y);
    c.strokeStyle = '#ECEBE8'; c.lineWidth = 9 * U; c.beginPath(); c.arc(0, 0, 36 * U, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 36 * U, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (done ? 1 : (t * 1.3) % 1)); c.stroke();
    if (done) drawTick(c, 0, 0, 16 * U, prog(t, a + (r.dur ?? 1), .3), C.green);
    c.restore();
    c.font = font(34 * U, 700); c.fillStyle = C.ink2; c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, r.label || '', pad + 110 * U, y);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60), label = r.unit === 'min' ? `${Math.round(sec)} min` : `${m}:${String(s).padStart(2, '0')}`;
    c.font = `800 ${Math.round(56 * U)}px ui-monospace, Menlo, monospace`; c.textAlign = 'right'; c.fillStyle = col; txt(c, label, cw - pad, y + 2 * U);
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// browser: a browser window, the address typed, then the page: a headline and a few blocks
SCENES.browser = function (g, t, b) {
  stage(g, t, b);
  // the interface at Lera's scale (ui.js), stacked or full screen: a full-screen browser ("make it bigger, full screen",
  // Lera 12.12) fell to this drawn page, which never shows the site's real shot and types a long address for seconds
  if ((LERA() || (V && leraLook() && !isSplitLook())) && b.look !== 'card') return uiBrowser(g, t, b);
  const cw = CW * .88, ch = cw * .78, c = clear(L.card), pad = 30 * U; cardBase(c, cw, ch, { r: 22 * U });
  c.fillStyle = '#F2F2F0'; roundRect(c, 0, 0, cw, 74 * U, [22 * U, 22 * U, 0, 0]); c.fill();
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(pad + i * 28 * U, 37 * U, 8 * U, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#fff'; roundRect(c, pad + 100 * U, 16 * U, cw - pad * 2 - 100 * U, 42 * U, 21 * U); c.fill();
  const url = typeText(t, b.start + .2, b.url || 'example.com', b.cps || 22);
  c.font = font(24 * U, 600); c.fillStyle = C.ink2; c.textBaseline = 'middle'; c.textAlign = 'left'; txt(c, url.s, pad + 124 * U, 38 * U);
  const k = eOut(prog(t, b.start + .2 + (b.url || '').length / (b.cps || 22) + .2, .5));
  c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 20 * U);
  const y0 = 120 * U, f = fitWrap(c, b.headline || '', cw - pad * 3, 60 * U, 800, SANS, 3, 30 * U); c.font = font(f.size, 800); c.fillStyle = C.ink; c.textBaseline = 'top';
  f.lines.forEach((ln, i) => txt(c, ln, pad * 1.5, y0 + i * f.size * 1.12));
  const yb = y0 + f.lines.length * f.size * 1.12 + 30 * U;
  if (b.sub) { c.font = font(28 * U, 500); c.fillStyle = C.mute; txt(c, b.sub, pad * 1.5, yb); }
  [[.62, 1], [.9, .85], [.74, .7]].forEach(([w, a2], i) => { c.fillStyle = `rgba(0,0,0,${.07 * a2})`; roundRect(c, pad * 1.5, yb + 70 * U + i * 40 * U, (cw - pad * 3) * w, 18 * U, 9 * U); c.fill(); });
  if (b.button) { c.font = font(28 * U, 800); const bw = c.measureText(b.button).width + 60 * U; c.fillStyle = b.color || C.blue; roundRect(c, pad * 1.5, ch - 110 * U, bw, 64 * U, 32 * U); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; txt(c, b.button, pad * 1.5 + 30 * U, ch - 78 * U); }
  c.restore();
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// calendar: a week (or month) grid; marks land on days as they are said (a post every week, a habit, a deadline)
SCENES.calendar = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return leraCalendar(g, t, b);   // Lera's look (lera-more.js)
  const days = b.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], weeks = b.weeks || 4, cw = CW * .86, pad = 36 * U, head = b.title ? 90 * U : 40 * U;
  const cell = (cw - pad * 2) / days.length, ch = head + 50 * U + weeks * cell + pad, c = clear(L.card); cardBase(c, cw, ch);
  if (b.title) { c.font = font(36 * U, 800); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.textAlign = 'left'; txt(c, b.title, pad, head / 2 + 8 * U); }
  c.font = font(22 * U, 700); c.fillStyle = C.mute; c.textAlign = 'center'; days.forEach((d, i) => txt(c, d, pad + cell * (i + .5), head + 20 * U));
  for (let w = 0; w < weeks; w++) for (let d = 0; d < days.length; d++) { c.fillStyle = '#F4F4F2'; roundRect(c, pad + d * cell + 5 * U, head + 50 * U + w * cell + 5 * U, cell - 10 * U, cell - 10 * U, 14 * U); c.fill(); }
  (b.marks || []).forEach((m, i) => {
    const a = m.at ?? (b.start + .4 + i * .5), k = eBack(clamp(prog(t, a - .1, .35))); if (k <= 0) return;
    const x = pad + (m.day ?? 0) * cell + cell / 2, y = head + 50 * U + (m.week ?? i) * cell + cell / 2, lg = m.logo ? logoOf(m.logo) : null;
    c.save(); c.translate(x, y); c.scale(k, k);
    if (lg) drawLogoTile(c, lg, 0, 0, cell * .72, { flat: true });
    else { c.fillStyle = m.color || C.green; roundRect(c, -cell * .36, -cell * .36, cell * .72, cell * .72, 14 * U); c.fill(); if (m.text) { c.fillStyle = '#fff'; c.font = font(20 * U, 800); c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, m.text, 0, 0); } else drawTick(c, 0, 0, cell * .14, 1, '#fff'); }
    c.restore();
  });
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// big: one huge number or word that counts up or lands (a price, a count, "10x"), a label under it
SCENES.big = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return leraBig(g, t, b);
  const cw = CW * .84, ch = 420 * U, c = clear(L.card); cardBase(c, cw, ch);
  const k = eOut(prog(t, b.start + .15, b.count ?? 1.1)), v = b.value != null && isYear(b) ? String(b.value) : b.value != null ? (b.prefix || '') + fmtNum((b.from ?? 0) + (b.value - (b.from ?? 0)) * k, b.decimals || 0) + (b.suffix || '') : (b.text || '');
  const s = fitFont(c, v, cw - 80 * U, 170 * U, 800); c.font = font(s, 800); c.fillStyle = b.color || C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, v, cw / 2, ch * .45);
  if (b.label) { c.font = font(34 * U, 600); c.fillStyle = C.mute; txt(c, b.label, cw / 2, ch * .8); }
  if (b.strike && t > b.strike) { const sk = eIO(prog(t, b.strike, .3)), w = c.measureText(v).width; c.strokeStyle = C.red; c.lineWidth = 12 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(cw / 2 - w / 2, ch * .45); c.lineTo(cw / 2 - w / 2 + w * sk, ch * .45); c.stroke(); }
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// beforeafter: the same thing twice, "before" greyed and crossed, "after" lands green beside or under it
SCENES.beforeafter = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.look !== 'card') return leraBA(g, t, b);   // two wide rows, the before one struck through
  const sides = [b.before || {}, b.after || {}], cw = CW * .88, half = (cw - 30 * U) / 2, ch = 420 * U, c = clear(L.card);
  c.clearRect(0, 0, cw, ch);
  sides.forEach((sd, i) => {
    const a = sd.at ?? (b.start + .2 + i * 1.4), k = eOut5(prog(t, a - .1, .45)); if (k <= 0) return;
    // "before" stands alone in the middle until "after" arrives and pushes it aside (Nerd 08.12: half a card empty)
    const ka = eOut5(prog(t, (sides[1].at ?? (b.start + 1.6)) - .1, .45)), x = i ? half + 30 * U : lerp(cw / 2 - half / 2, 0, ka);
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 24 * U);
    shadow(c, 26 * U, 10 * U, .12); c.fillStyle = '#fff'; roundRect(c, x, 0, half, ch, 26 * U); c.fill(); noShadow(c);
    // the pill is as wide as its label (Nerd 09.12: "MCP TOOLS" ran out of a fixed 140 px pill)
    const lab = (sd.label || (i ? 'After' : 'Before')).toUpperCase(), lfs = fitFont(c, lab, half - 92 * U, 24 * U, 800); c.font = font(lfs, 800);
    c.fillStyle = i ? hexA(C.green, .14) : '#F1F1EF'; roundRect(c, x + 26 * U, 26 * U, c.measureText(lab).width + 40 * U, 46 * U, 23 * U); c.fill();
    c.fillStyle = i ? C.green : C.mute; c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, lab, x + 46 * U, 50 * U);
    const lg = sd.logo ? logoOf(sd.logo) : null; if (lg) drawLogoTile(c, lg, x + half / 2, 160 * U, 96 * U, { flat: true });
    const f = fitWrap(c, sd.text || '', half - 60 * U, 50 * U, 800, SANS, 3, 24 * U); c.font = font(f.size, 800); c.fillStyle = i ? C.ink : C.mute; c.textAlign = 'center';
    const y0 = lg ? 250 * U : ch / 2 - (f.lines.length - 1) * f.size * .55 + 20 * U; f.lines.forEach((ln, li) => txt(c, ln, x + half / 2, y0 + li * f.size * 1.1));
    const aAt = sides[1].at ?? (b.start + 1.6);
    if (!i && t > aAt) { const sk = eIO(prog(t, aAt + .2, .35)), lw = Math.max(...f.lines.map(l => c.measureText(l).width)), ym = y0 + (f.lines.length - 1) * f.size * .55;
      c.strokeStyle = C.red; c.lineWidth = 8 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + half / 2 - lw / 2, ym); c.lineTo(x + half / 2 - lw / 2 + lw * sk, ym); c.stroke(); }
    if (sd.value) { c.font = font(64 * U, 800); c.fillStyle = i ? C.green : C.red; txt(c, sd.value, x + half / 2, ch - 70 * U); }
    c.restore();
  });
  gl3d(g, G => G.plane(L.card, pose(t, b, { w: cw, h: ch, src: [0, 0, cw / L.card.width, ch / L.card.height] })));
};

// logos: a grid of app tiles popping in on their names ("works with ..."), or the apps a workflow touches
SCENES.logos = function (g, t, b) {
  stage(g, t, b);
  // every item shows: its real mark, the mark of a brand in its words, else a white tile with its name (10.12: items
  // with no mark were dropped and the card stood empty)
  const markOf = it => logoOf(it.logo || it.text) || brandIn(it.text);
  const items = (b.items || []).filter(it => it.text || it.logo), n = items.length, cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols);
  // four in one row, as three are (Lera 12.12: a 2 x 2 grid came out small next to the row of three)
  const ts = (n <= 3 ? 200 : n === 4 ? 185 : 170) * U, gap = (n === 4 ? 45 : 70) * U, gh = b.group ? 130 * U : 0;
  const cw = cols * ts + (cols - 1) * gap + 60 * U + (b.group ? 60 * U : 0), ch = rows * (ts + 70 * U) + (rows - 1) * 30 * U + 40 * U + gh + (b.group ? 40 * U : 0), c = clear(L.card);
  c.clearRect(0, 0, cw, ch);
  // group: {at, label}: the tiles draw together into one frame and a label lands under it ("the harness" around the models)
  const gk = b.group ? eIO(prog(t, b.group.at ?? (b.end - 1.6), .5)) : 0, ox = b.group ? 30 * U : 0, oy = b.group ? 20 * U : 0;
  if (gk > 0) {
    const fh = ch - gh - 10 * U; c.save(); c.globalAlpha = gk; shadow(c, 30 * U, 10 * U, .1); c.fillStyle = '#fff'; roundRect(c, 6 * U, 6 * U, cw - 12 * U, fh, 34 * U); c.fill(); noShadow(c);
    c.strokeStyle = C.line; c.lineWidth = 3 * U; c.stroke(); c.restore();
    if (b.group.label) { const lk = eBack(prog(t, (b.group.at ?? (b.end - 1.6)) + .3, .4)); if (lk > 0) { c.save(); c.font = font(38 * U, 800); const lw = c.measureText(b.group.label).width + 60 * U;
      c.translate(cw / 2, fh + 70 * U); c.scale(lk, lk); c.fillStyle = MARK(); roundRect(c, -lw / 2, -36 * U, lw, 72 * U, 36 * U); c.fill();
      c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; txt(c, b.group.label, 0, 2 * U); c.restore(); } }
  }
  // one row: the tiles that are in stay centred and make room as the next one lands (not a gap where it will be)
  const inRow = rows === 1 && !b.group ? items.reduce((s2, it, i) => s2 + eIO(clamp(prog(t, (it.at ?? (b.start + .3 + i * .4)) - .1, .45))), 0) : n, shift = (n - inRow) * (ts + gap) / 2;
  items.forEach((it, i) => {
    const a = it.at ?? (b.start + .3 + i * .4), k = prog(t, a - .1, .45); if (k <= 0) return;
    // a short last row (five: three and two) sits in the middle, not under the left tiles (Lera 12.12)
    const lastRow = Math.floor(i / cols) === rows - 1 && rows > 1 ? (cols - (n - (rows - 1) * cols)) * (ts + gap) / 2 : 0;
    let x = 30 * U + ox + (i % cols) * (ts + gap) + ts / 2 + shift + lastRow, y = 20 * U + oy + Math.floor(i / cols) * (ts + 100 * U) + ts / 2; const s = eBack(clamp(k)) * (1 - .1 * gk);
    if (gk) { const mx = cw / 2, my = (ch - gh) / 2; x = mx + (x - mx) * (1 - .14 * gk); y = my + (y - my) * (1 - .14 * gk); }
    c.save(); c.globalAlpha = clamp(k * 2); c.translate(x, y); c.scale(s, s);
    const mk = markOf(it), name = it.text || (mk && mk.title) || '';
    if (mk) drawLogoTile(c, mk, 0, 0, ts);
    else { shadow(c, 18 * U, 6 * U, .1); c.fillStyle = '#fff'; roundRect(c, -ts / 2, -ts / 2, ts, ts, ts * .22); c.fill(); noShadow(c);
      const f = fitWrap(c, name, ts - 24 * U, 34 * U, 800, SANS, 2, 18 * U); c.font = font(f.size, 800); c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      f.lines.forEach((l, li) => txt(c, l, 0, (li - (f.lines.length - 1) / 2) * f.size * 1.1)); }
    c.font = font(30 * U, 700); c.fillStyle = C.ink2; c.textAlign = 'center'; c.textBaseline = 'middle'; if (mk) txt(c, name, 0, ts / 2 + 38 * U); c.restore();
  });
  gl3d(g, G => G.plane(L.card, pose(t, b, { w: cw, h: ch, src: [0, 0, cw / L.card.width, ch / L.card.height], flat: true })));
};

// tiles: app badges over the full-frame presenter, above the head (the hook "Cursor", the choice "Cursor or Grok Build").
// items: [{text, at, logo?, dark?}], join? (a small word between two, "or"), y? (0.17 of the height). Captions stay on.
OVER.tiles = function (g, t, b) {
  const items = b.items || [], env = 1 - eIn(prog(t, b.end - .25, .25)); if (!items.length || env <= 0) return;
  const sz = b.size || 1.3, fs = 52 * U * sz, h = 116 * U * sz, ls = 70 * U * sz, gapw = 34 * U;
  g.save(); g.font = font(fs, 800);
  const ws = items.map(it => (logoOf(it.logo || it.text) ? ls + 26 * U : 0) + g.measureText(it.text || '').width + 64 * U * sz);
  g.font = font(40 * U, 700); const jw = b.join ? g.measureText(b.join).width + gapw * 2 : gapw;
  const total = ws.reduce((a, w) => a + w, 0) + jw * (items.length - 1), sc = Math.min(1, W * .92 / total), y = H * (b.y || .17);
  g.translate(W / 2, y); g.scale(sc, sc); let x = -total / 2;
  items.forEach((it, i) => {
    const a = it.at ?? (b.start + i * .5), k = prog(t, a - .08, .4);
    if (i && b.join && k > 0) { g.save(); g.globalAlpha = env * clamp(k * 2); g.font = font(40 * U, 700); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16 * U; txt(g, b.join, x - jw / 2, 2 * U); g.restore(); }
    if (k > 0) {
      const s = eBack(clamp(k)), w = ws[i], lg = logoOf(it.logo || it.text), dark = !!it.dark;
      g.save(); g.globalAlpha = env * clamp(k * 2); g.translate(x + w / 2, 0); g.scale(s, s);
      shadow(g, 36 * U, 12 * U, .22); g.fillStyle = dark ? '#151515' : '#fff'; roundRect(g, -w / 2, -h / 2, w, h, 30 * U); g.fill(); noShadow(g);
      let lx = -w / 2 + 32 * U * sz;
      if (lg) { if (dark && !lg.draw) drawLogoMark(g, lg, lx, -ls / 2, ls, '#fff'); else drawLogoMark(g, lg, lx, -ls / 2, ls); lx += ls + 26 * U; }
      g.font = font(fs, 800); g.fillStyle = dark ? '#fff' : C.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; txt(g, it.text || '', lx, 3 * U);
      g.restore();
    }
    x += ws[i] + jw;
  });
  g.restore();
};

// swap: a team chat message where a mention is crossed out and a new one takes its place (a rename: "@Cursor" ->
// "@Build"). app? (logo: "Slack"), channel?, before?, old, new, after?, at (the swap), badge? (a date pill at the swap)
SCENES.swap = function (g, t, b) {
  stage(g, t, b);
  const cw = CW * .86, ch = 300 * U, pad = 44 * U, c = clear(L.card), at = b.at ?? (b.start + 1.2);
  cardBase(c, cw, ch, { r: 28 * U });
  const lg = logoOf(b.app || 'slack');
  if (lg) drawLogoTile(c, lg, pad + 24 * U, 66 * U, 48 * U, { flat: true });
  c.font = font(30 * U, 800); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; txt(c, b.channel ? '# ' + b.channel : (lg ? lg.title : ''), pad + 66 * U, 66 * U);
  if (b.badge) { const bk = eBack(prog(t, at, .4)); if (bk > 0) { c.save(); c.font = font(24 * U, 800); const bw = c.measureText(b.badge).width + 36 * U; c.translate(cw - pad - bw / 2, 66 * U); c.scale(bk, bk);
    c.fillStyle = C.ink; roundRect(c, -bw / 2, -22 * U, bw, 44 * U, 22 * U); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; txt(c, b.badge, 0, 1 * U); c.restore(); } }
  c.fillStyle = C.line; c.fillRect(0, 118 * U, cw, 2 * U);
  const fs = 50 * U, y = 205 * U, sk = eIO(prog(t, at, .35)), nk = eOut5(prog(t, at + .3, .45));
  c.font = font(fs, 700);
  const before = b.before ? b.before + ' ' : '', after = b.after ? ' ' + b.after.trim() : '', oldW = c.measureText(b.old || '').width, newW = c.measureText(b.new || '').width, sp = c.measureText(' ').width;
  const full = c.measureText(before).width + oldW + sp + newW + c.measureText(after).width, sc = Math.min(1, (cw - pad * 2) / full);
  c.save(); c.translate(pad, y); c.scale(sc, sc); let x = 0;
  c.fillStyle = C.ink; txt(c, before, x, 0); x += c.measureText(before).width;
  const mention = (text, w, k, dim) => { c.save(); c.globalAlpha = k; c.fillStyle = dim ? '#F1F1EF' : 'rgba(29,155,240,.14)'; roundRect(c, x - 8 * U, -fs * .62, w + 16 * U, fs * 1.24, 10 * U); c.fill();
    c.fillStyle = dim ? C.mute : '#1D9BF0'; txt(c, text, x, 0); c.restore(); };
  mention(b.old || '', oldW, 1, sk > .5);
  if (sk > 0) { c.strokeStyle = C.red; c.lineWidth = 7 * U; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4 * U, -2 * U); c.lineTo(x - 4 * U + (oldW + 8 * U) * sk, -2 * U); c.stroke(); }
  x += oldW;
  if (nk > 0) { x += sp * nk; c.save(); c.translate(0, (1 - nk) * 16 * U); mention(b.new || '', newW, nk, false); c.restore(); x += newW * nk; }
  c.fillStyle = C.ink; txt(c, after, x, 0);
  c.restore();
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b)));
};

// article: the real article as the site shows it: the site's name, its headline and the quoted paragraph with the
// quote highlighted, both screenshotted from the page (scripts/find_articles.py + shoot_page.mjs). Nothing redrawn.
SCENES.article = function (g, t, b) {
  stage(g, t, b);
  if (LERA() && b.quote_text && b.look !== 'shot') return leraArticle(g, t, { ...b, quoted: !!b.speaker });   // the page's own words (checked on the page): in quotes; set as text, lit as it is read
  const hi = b.head_img && !blankImg(IMG[b.head_img]) && IMG[b.head_img], qi = b.quote_img && IMG[b.quote_img]; if (!qi) return;
  // as wide as the frame allows, like a post (Lera 12.12: "make this screenshot wider, the text bigger")
  const cw = CW * .96, pad = 26 * U, iw = cw - pad * 2;
  const ti = b.top_img && !blankImg(IMG[b.top_img]) && IMG[b.top_img], th = ti ? iw * ti.height / ti.width : 0;   // the site's own bar (its logo)
  const hh = hi ? Math.min(iw * hi.height / hi.width, 260 * U) : 0, hw = hi ? hh * hi.width / hi.height : 0, qh = iw * qi.height / qi.width;
  // the page's address on top, as a browser shows it (Lera 12.12: "we should see the site it's from, not a shot of
  // text"): the site's own mark and its domain in an address bar, then its headline and the quoted paragraph
  const barH = 64 * U, ch = pad + barH + 26 * U + (th ? th + 22 * U : 0) + (hh ? hh + 22 * U : 0) + qh + pad, c = clear(L.card);
  cardBase(c, cw, ch, { r: 24 * U });
  let host = ''; try { host = new URL(b.url).hostname.replace(/^www\./, ''); } catch { host = String(b.site || ''); }
  c.fillStyle = '#F1F1EF'; roundRect(c, pad, pad, iw, barH, barH / 2); c.fill();
  const lg = logoOf(b.site) || logoOf(host); let bx = pad + 26 * U;
  if (lg) { drawLogoTile(c, lg, bx + 17 * U, pad + barH / 2, 34 * U, { flat: true }); bx += 48 * U; }
  else { c.strokeStyle = C.mute; c.lineWidth = 3 * U; roundRect(c, bx + 4 * U, pad + barH / 2 - 4 * U, 18 * U, 14 * U, 3 * U); c.stroke();
    c.beginPath(); c.arc(bx + 13 * U, pad + barH / 2 - 4 * U, 6 * U, Math.PI, 0); c.stroke(); bx += 36 * U; }   // a padlock when the site has no mark
  c.fillStyle = C.ink; c.font = font(28 * U, 700); c.textAlign = 'left'; c.textBaseline = 'middle';
  txt(c, host, bx, pad + barH / 2 + 1 * U);
  let y = pad + barH + 26 * U;
  if (ti) { c.save(); roundRect(c, pad, y, iw, th, 12 * U); c.clip(); c.drawImage(ti, pad, y, iw, th); c.restore(); y += th + 22 * U; }
  if (hi) { c.drawImage(hi, pad, y, hw, hh); y += hh + 22 * U; }
  c.drawImage(qi, pad, y, iw, qh);
  gl3d(g, G => drawCard(G, L.card, cw, ch, pose(t, b, { flat: true })));
};
